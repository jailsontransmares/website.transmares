-- Teste de ar_produtos_grupos_ordem. Tudo é desfeito no rollback final.
-- Para testar antes de aplicar a migração, coloque o conteúdo dela logo após o begin.
begin;

do $$
declare
  v_claims text;
begin
  select json_build_object('sub', u.auth_user_id, 'email', u.email, 'role', 'authenticated')::text
    into v_claims
  from public.usuarios u
  where u.status::text = 'ativo' and u.is_master and u.auth_user_id is not null
  limit 1;

  assert v_claims is not null, 'Nenhum usuário master ativo para o teste.';
  assert not has_table_privilege('anon', 'public.ar_produtos_grupos_ordem', 'select'), 'anon não pode ler.';
  assert not has_table_privilege('authenticated', 'public.ar_produtos_grupos_ordem', 'delete'), 'ninguém apaga.';

  perform set_config('request.jwt.claims', v_claims, true);
  perform set_config('request.jwt.claim.sub', v_claims::json ->> 'sub', true);
end;
$$;

set local role authenticated;

-- Quem pode editar produtos grava e regrava a linha única.
insert into public.ar_produtos_grupos_ordem (id, grupos) values (true, array['TESTE-B', 'TESTE-A'])
  on conflict (id) do update set grupos = excluded.grupos, updated_at = now();
insert into public.ar_produtos_grupos_ordem (id, grupos) values (true, array['TESTE-A', 'TESTE-B'])
  on conflict (id) do update set grupos = excluded.grupos, updated_at = now();

do $$
begin
  assert (select grupos from public.ar_produtos_grupos_ordem) = array['TESTE-A', 'TESTE-B'], 'A ordem não foi gravada.';

  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-000000000000","email":"sem-acesso@teste.invalid","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);

  begin
    insert into public.ar_produtos_grupos_ordem (id, grupos) values (true, array['TESTE-X'])
      on conflict (id) do update set grupos = excluded.grupos;
    raise exception 'A gravação deveria ter falhado.';
  exception when insufficient_privilege then
    null;
  end;

  assert (select grupos from public.ar_produtos_grupos_ordem) = array['TESTE-A', 'TESTE-B'], 'Usuário sem permissão alterou a ordem.';
end;
$$;

rollback;
