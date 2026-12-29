-- Teste de ar_salvar_grupo_produtos. Tudo é desfeito no rollback final.
-- Para testar antes de aplicar a migração, coloque o conteúdo dela logo após o begin.
begin;

-- Assume um usuário master ativo, escolhido antes de trocar de papel.
do $$
declare
  v_claims text;
begin
  select json_build_object('sub', u.auth_user_id, 'email', u.email, 'role', 'authenticated')::text
    into v_claims
  from public.usuarios u
  where u.status::text = 'ativo'
    and u.is_master
    and u.auth_user_id is not null
  limit 1;

  assert v_claims is not null, 'Nenhum usuário master ativo para o teste.';

  assert not exists (
    select 1 from public.produtos_ar
    where lower(btrim(tipo_certificado)) like 'teste-plano%'
      or lower(btrim(product_id)) like 'teste-plano%'
  ), 'Já existem dados TESTE-PLANO.';

  assert not has_function_privilege('anon', 'public.ar_salvar_grupo_produtos(text, boolean, jsonb, jsonb)', 'execute'),
    'anon não pode executar a função.';

  perform set_config('request.jwt.claims', v_claims, true);
  perform set_config('request.jwt.claim.sub', v_claims::json ->> 'sub', true);
end;
$$;

set local role authenticated;

-- (a) Cria o grupo com 2 produtos, gravando modelo, mídia e validade.
do $$
declare
  v_resultado jsonb;
begin
  v_resultado := public.ar_salvar_grupo_produtos(
    'TESTE-PLANO',
    true,
    '[]'::jsonb,
    '[
      {"descricao_comercial":"Teste 1","product_id":"TESTE-PLANO-SKU-1","preco_com_desconto":90,"preco_sem_desconto":100,
       "ac":"AC TESTE","modelo":"e-CPF","midia":"A1","validade":"1 ano","grupo_com_desconto":"GRUPO-C","grupo_sem_desconto":"GRUPO-S"},
      {"descricao_comercial":"Teste 2","product_id":"TESTE-PLANO-SKU-2","preco_com_desconto":null,"preco_sem_desconto":null,
       "ac":"AC TESTE","modelo":"e-CPF","midia":"A3","validade":"2 anos","grupo_com_desconto":"","grupo_sem_desconto":""}
    ]'::jsonb
  );

  assert v_resultado ->> 'grupo' = 'TESTE-PLANO', v_resultado::text;
  assert (v_resultado ->> 'total')::int = 2, v_resultado::text;
  assert v_resultado -> 'produtos' -> 0 ->> 'product_id' = 'TESTE-PLANO-SKU-1', v_resultado::text;
  assert exists (
    select 1 from public.produtos_ar
    where product_id = 'TESTE-PLANO-SKU-1'
      and modelo = 'e-CPF' and midia = 'A1' and validade = '1 ano'
      and grupo_com_desconto = 'GRUPO-C' and grupo_sem_desconto = 'GRUPO-S'
  ), 'Produto 1 não foi gravado por completo.';
  assert exists (
    select 1 from public.produtos_ar
    where product_id = 'TESTE-PLANO-SKU-2'
      and modelo = 'e-CPF' and midia = 'A3' and validade = '2 anos'
  ), 'Produto 2 não foi gravado por completo.';
end;
$$;

-- Atualiza e inclui na mesma gravação; o novo herda os valores do grupo.
do $$
declare
  v_id uuid;
  v_resultado jsonb;
begin
  select id into v_id from public.produtos_ar where product_id = 'TESTE-PLANO-SKU-2';

  v_resultado := public.ar_salvar_grupo_produtos(
    'TESTE-PLANO',
    false,
    jsonb_build_array(jsonb_build_object(
      'id', v_id, 'descricao_comercial', 'Teste 2 alterado', 'product_id', 'TESTE-PLANO-SKU-2',
      'preco_com_desconto', 50, 'preco_sem_desconto', 60, 'validade', '3 anos'
    )),
    '[{"descricao_comercial":"Teste 3","product_id":"TESTE-PLANO-SKU-3","ac":"AC TESTE",
       "modelo":"e-CNPJ","midia":"A1","validade":"1 ano"}]'::jsonb
  );

  assert (v_resultado ->> 'total')::int = 2, v_resultado::text;
  assert exists (
    select 1 from public.produtos_ar
    where id = v_id and validade = '3 anos' and modelo = 'e-CPF' and midia = 'A3'
      and preco_com_desconto = 50
  ), 'Atualização parcial de modelo, mídia e validade falhou.';
  assert exists (
    select 1 from public.produtos_ar
    where product_id = 'TESTE-PLANO-SKU-3'
      and grupo_com_desconto = 'GRUPO-C' and grupo_sem_desconto = 'GRUPO-S'
  ), 'Produto novo não herdou os valores do grupo.';
end;
$$;

-- (b) SKU repetido no segundo item: nem o primeiro nem a atualização são gravados.
do $$
declare
  v_id uuid;
begin
  select id into v_id from public.produtos_ar where product_id = 'TESTE-PLANO-SKU-1';

  begin
    perform public.ar_salvar_grupo_produtos(
      'TESTE-PLANO',
      false,
      jsonb_build_array(jsonb_build_object(
        'id', v_id, 'descricao_comercial', 'Não pode gravar', 'product_id', 'TESTE-PLANO-SKU-1'
      )),
      '[
        {"descricao_comercial":"Teste 4","product_id":"TESTE-PLANO-SKU-4","ac":"AC TESTE","modelo":"e-CNPJ","midia":"A3","validade":"1 ano"},
        {"descricao_comercial":"Repetido","product_id":"teste-plano-sku-2","ac":"AC TESTE","modelo":"e-CNPJ","midia":"A3","validade":"2 anos"}
      ]'::jsonb
    );
    raise exception 'A gravação deveria ter falhado.';
  exception when others then
    assert sqlerrm like '%SKU já está cadastrado%', sqlerrm;
  end;

  assert not exists (select 1 from public.produtos_ar where product_id = 'TESTE-PLANO-SKU-4'),
    'O primeiro item foi gravado.';
  assert exists (select 1 from public.produtos_ar where id = v_id and descricao_comercial = 'Teste 1'),
    'A atualização não foi desfeita.';
end;
$$;

-- (c) Grupo novo com nome existente, e grupo novo sem produtos.
do $$
begin
  begin
    perform public.ar_salvar_grupo_produtos(
      '  teste-plano ',
      true,
      '[]'::jsonb,
      '[{"descricao_comercial":"Teste 5","product_id":"TESTE-PLANO-SKU-5","ac":"AC TESTE"}]'::jsonb
    );
    raise exception 'A gravação deveria ter falhado.';
  exception when others then
    assert sqlerrm like '%já existe%', sqlerrm;
  end;

  begin
    perform public.ar_salvar_grupo_produtos('TESTE-PLANO-VAZIO', true);
    raise exception 'A gravação deveria ter falhado.';
  exception when others then
    assert sqlerrm like '%ao menos um produto%', sqlerrm;
  end;
end;
$$;

-- (d) Combinação repetida, ignorando caixa e espaços.
do $$
begin
  begin
    perform public.ar_salvar_grupo_produtos(
      'TESTE-PLANO',
      false,
      '[]'::jsonb,
      '[{"descricao_comercial":"Teste 6","product_id":"TESTE-PLANO-SKU-6","ac":"AC TESTE",
         "modelo":" E-CPF ","midia":"a1","validade":"1 ANO"}]'::jsonb
    );
    raise exception 'A gravação deveria ter falhado.';
  exception when others then
    assert sqlerrm like '%mesma combinação%', sqlerrm;
  end;

  assert not exists (select 1 from public.produtos_ar where product_id = 'TESTE-PLANO-SKU-6'),
    'Produto com combinação repetida foi gravado.';
end;
$$;

-- Sem validade, o mesmo modelo e mídia pode se repetir.
do $$
declare
  v_resultado jsonb;
begin
  v_resultado := public.ar_salvar_grupo_produtos(
    'TESTE-PLANO',
    false,
    '[]'::jsonb,
    '[
      {"descricao_comercial":"Teste 8","product_id":"TESTE-PLANO-SKU-8","ac":"AC TESTE","modelo":"e-PJ","midia":"A1","validade":""},
      {"descricao_comercial":"Teste 9","product_id":"TESTE-PLANO-SKU-9","ac":"AC TESTE","modelo":"e-PJ","midia":"A1","validade":""}
    ]'::jsonb
  );

  assert (v_resultado ->> 'total')::int = 2, v_resultado::text;
end;
$$;

-- Dois produtos trocam de posição na mesma gravação.
do $$
declare
  v_atualizar jsonb;
  v_resultado jsonb;
begin
  select jsonb_agg(jsonb_build_object(
      'id', atual.id,
      'descricao_comercial', atual.descricao_comercial,
      'product_id', atual.product_id,
      'preco_com_desconto', atual.preco_com_desconto,
      'preco_sem_desconto', atual.preco_sem_desconto,
      'modelo', outro.modelo,
      'midia', outro.midia,
      'validade', outro.validade
    ))
    into v_atualizar
  from public.produtos_ar atual
  join public.produtos_ar outro
    on outro.product_id in ('TESTE-PLANO-SKU-1', 'TESTE-PLANO-SKU-2')
   and outro.id <> atual.id
  where atual.product_id in ('TESTE-PLANO-SKU-1', 'TESTE-PLANO-SKU-2');

  v_resultado := public.ar_salvar_grupo_produtos('TESTE-PLANO', false, v_atualizar);

  assert (v_resultado ->> 'total')::int = 2, v_resultado::text;
  assert exists (
    select 1 from public.produtos_ar
    where product_id = 'TESTE-PLANO-SKU-1' and modelo = 'e-CPF' and midia = 'A3' and validade = '3 anos'
  ), 'Produto 1 não assumiu a posição do produto 2.';
  assert exists (
    select 1 from public.produtos_ar
    where product_id = 'TESTE-PLANO-SKU-2' and modelo = 'e-CPF' and midia = 'A1' and validade = '1 ano'
  ), 'Produto 2 não assumiu a posição do produto 1.';
end;
$$;

-- Mais de 200 itens, e inclusão em grupo que não existe sem marcar como novo.
do $$
declare
  v_criar jsonb;
begin
  select jsonb_agg(jsonb_build_object(
      'descricao_comercial', 'Lote ' || n,
      'product_id', 'TESTE-PLANO-LOTE-' || n,
      'ac', 'AC TESTE'
    ))
    into v_criar
  from generate_series(1, 201) as n;

  begin
    perform public.ar_salvar_grupo_produtos('TESTE-PLANO', false, '[]'::jsonb, v_criar);
    raise exception 'A gravação deveria ter falhado.';
  exception when others then
    assert sqlerrm like '%no máximo 200%', sqlerrm;
  end;

  begin
    perform public.ar_salvar_grupo_produtos(
      'TESTE-PLANO-INEXISTENTE',
      false,
      '[]'::jsonb,
      '[{"descricao_comercial":"Teste 10","product_id":"TESTE-PLANO-SKU-10","ac":"AC TESTE"}]'::jsonb
    );
    raise exception 'A gravação deveria ter falhado.';
  exception when others then
    assert sqlerrm like '%não existe%', sqlerrm;
  end;

  assert not exists (select 1 from public.produtos_ar where product_id = 'TESTE-PLANO-SKU-10'),
    'Produto foi gravado em grupo inexistente.';
end;
$$;

-- (e) Usuário sem permissão.
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-000000000000","email":"sem-acesso@teste.invalid","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);

  begin
    perform public.ar_salvar_grupo_produtos(
      'TESTE-PLANO-SEM-ACESSO',
      true,
      '[]'::jsonb,
      '[{"descricao_comercial":"Teste 7","product_id":"TESTE-PLANO-SKU-7","ac":"AC TESTE"}]'::jsonb
    );
    raise exception 'A gravação deveria ter falhado.';
  exception when insufficient_privilege then
    assert sqlerrm like '%não possui permissão%', sqlerrm;
  end;
end;
$$;

rollback;
