-- Grava um grupo de produtos AR numa única transação, reaproveitando
-- ar_atualizar_produtos_grupo e ar_criar_produto. Qualquer erro desfaz tudo.
create or replace function public.ar_salvar_grupo_produtos(
  p_grupo text,
  p_novo boolean,
  p_atualizar jsonb default '[]'::jsonb,
  p_criar jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_grupo text := btrim(coalesce(p_grupo, ''));
  v_atualizar jsonb := coalesce(p_atualizar, '[]'::jsonb);
  v_criar jsonb := coalesce(p_criar, '[]'::jsonb);
  v_item jsonb;
  v_id uuid;
  v_ids uuid[] := '{}';
  v_grupo_com_desconto text;
  v_grupo_sem_desconto text;
  v_url_base text;
  v_combinacao text;
  v_produtos jsonb;
begin
  if not public.app_tem_permissao('painel_ar.produtos', 'update') then
    raise exception 'Seu usuário não possui permissão para editar produtos.'
      using errcode = '42501';
  end if;

  -- Uma gravação por vez: as checagens de grupo e combinação não têm constraint no banco.
  perform pg_advisory_xact_lock(hashtext('ar_salvar_grupo_produtos'));

  if v_grupo = '' then
    raise exception 'Grupo de produtos não informado.';
  end if;

  if jsonb_typeof(v_atualizar) <> 'array' or jsonb_typeof(v_criar) <> 'array' then
    raise exception 'Os produtos devem ser enviados em uma lista.';
  end if;

  if jsonb_array_length(v_atualizar) + jsonb_array_length(v_criar) > 200 then
    raise exception 'Grave no máximo 200 produtos por vez.';
  end if;

  if p_novo then
    if exists (
      select 1
      from public.produtos_ar produto
      where lower(btrim(coalesce(
        nullif(btrim(produto.tipo_certificado), ''),
        nullif(btrim(produto.ac), ''),
        'Produtos'
      ))) = lower(v_grupo)
    ) then
      raise exception 'O grupo % já existe.', v_grupo;
    end if;

    if jsonb_array_length(v_criar) = 0 then
      raise exception 'Inclua ao menos um produto no grupo.';
    end if;
  elsif jsonb_array_length(v_criar) > 0 and not exists (
    select 1
    from public.produtos_ar produto
    where coalesce(
      nullif(btrim(produto.tipo_certificado), ''),
      nullif(btrim(produto.ac), ''),
      'Produtos'
    ) = v_grupo
  ) then
    raise exception 'O grupo % não existe.', v_grupo;
  end if;

  if jsonb_array_length(v_atualizar) > 0 then
    perform public.ar_atualizar_produtos_grupo(v_grupo, v_atualizar);

    -- Só mexe no campo cuja chave veio no item.
    update public.produtos_ar produto
    set modelo = case
          when item.valor ? 'modelo' then nullif(btrim(item.valor ->> 'modelo'), '')
          else produto.modelo
        end,
        midia = case
          when item.valor ? 'midia' then nullif(btrim(item.valor ->> 'midia'), '')
          else produto.midia
        end,
        validade = case
          when item.valor ? 'validade' then nullif(btrim(item.valor ->> 'validade'), '')
          else produto.validade
        end,
        updated_at = now()
    from jsonb_array_elements(v_atualizar) as item(valor)
    where produto.id = (item.valor ->> 'id')::uuid;

    select array_agg((item.valor ->> 'id')::uuid order by item.ordem)
      into v_ids
    from jsonb_array_elements(v_atualizar) with ordinality as item(valor, ordem);
  end if;

  -- Valores que os produtos novos herdam: só quando o grupo tem um único valor.
  -- Calculados antes das inclusões, para que elas não interfiram no resultado.
  select
    case when count(distinct nullif(btrim(produto.grupo_com_desconto), '')) = 1
      then max(nullif(btrim(produto.grupo_com_desconto), '')) end,
    case when count(distinct nullif(btrim(produto.grupo_sem_desconto), '')) = 1
      then max(nullif(btrim(produto.grupo_sem_desconto), '')) end,
    case when count(distinct nullif(btrim(produto.url_base), '')) = 1
      then max(nullif(btrim(produto.url_base), '')) end
    into v_grupo_com_desconto, v_grupo_sem_desconto, v_url_base
  from public.produtos_ar produto
  where produto.status::text = 'ativo'
    and coalesce(
      nullif(btrim(produto.tipo_certificado), ''),
      nullif(btrim(produto.ac), ''),
      'Produtos'
    ) = v_grupo;

  for v_item in
    select item.valor
    from jsonb_array_elements(v_criar) with ordinality as item(valor, ordem)
    order by item.ordem
  loop
    v_id := (
      public.ar_criar_produto(
        v_grupo,
        v_item ->> 'descricao_comercial',
        v_item ->> 'product_id',
        nullif(v_item ->> 'preco_com_desconto', '')::numeric,
        nullif(v_item ->> 'preco_sem_desconto', '')::numeric,
        v_item ->> 'ac'
      ) -> 'produto' ->> 'id'
    )::uuid;

    -- O último termo do coalesce preserva o padrão da coluna.
    update public.produtos_ar produto
    set modelo = nullif(btrim(v_item ->> 'modelo'), ''),
        midia = nullif(btrim(v_item ->> 'midia'), ''),
        validade = nullif(btrim(v_item ->> 'validade'), ''),
        grupo_com_desconto = coalesce(
          nullif(btrim(v_item ->> 'grupo_com_desconto'), ''),
          v_grupo_com_desconto,
          produto.grupo_com_desconto
        ),
        grupo_sem_desconto = coalesce(
          nullif(btrim(v_item ->> 'grupo_sem_desconto'), ''),
          v_grupo_sem_desconto,
          produto.grupo_sem_desconto
        ),
        url_base = coalesce(
          nullif(btrim(v_item ->> 'url_base'), ''),
          v_url_base,
          produto.url_base
        ),
        updated_at = now()
    where produto.id = v_id;

    v_ids := v_ids || v_id;
  end loop;

  -- Conferida depois de todas as gravações, para aceitar trocas entre produtos.
  select concat_ws(
      ' ',
      min(btrim(produto.modelo)),
      min(btrim(produto.midia)),
      min(btrim(produto.validade))
    )
    into v_combinacao
  from public.produtos_ar produto
  where produto.status::text = 'ativo'
    and coalesce(
      nullif(btrim(produto.tipo_certificado), ''),
      nullif(btrim(produto.ac), ''),
      'Produtos'
    ) = v_grupo
    and nullif(btrim(produto.modelo), '') is not null
    and nullif(btrim(produto.midia), '') is not null
    and nullif(btrim(produto.validade), '') is not null
  group by
    lower(btrim(produto.modelo)),
    lower(btrim(produto.midia)),
    lower(btrim(produto.validade)),
    lower(btrim(coalesce(produto.ac, '')))
  having count(*) > 1
  limit 1;

  if v_combinacao is not null then
    raise exception 'Há dois produtos com a mesma combinação: %.', v_combinacao;
  end if;

  select jsonb_agg(to_jsonb(produto) order by array_position(v_ids, produto.id))
    into v_produtos
  from public.produtos_ar produto
  where produto.id = any(v_ids);

  return jsonb_build_object(
    'grupo', v_grupo,
    'total', cardinality(v_ids),
    'produtos', coalesce(v_produtos, '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.ar_salvar_grupo_produtos(text, boolean, jsonb, jsonb) from public;
revoke execute on function public.ar_salvar_grupo_produtos(text, boolean, jsonb, jsonb) from anon;
grant execute on function public.ar_salvar_grupo_produtos(text, boolean, jsonb, jsonb) to authenticated;
