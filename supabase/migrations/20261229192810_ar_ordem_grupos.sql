-- Ordem dos grupos da lista de produtos AR, única para toda a equipe (uma linha só).
create table if not exists public.ar_produtos_grupos_ordem (
  id boolean primary key default true check (id),
  grupos text[] not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

alter table public.ar_produtos_grupos_ordem enable row level security;

revoke all on public.ar_produtos_grupos_ordem from anon, authenticated;
grant select, insert, update on public.ar_produtos_grupos_ordem to authenticated;

create policy ar_produtos_grupos_ordem_select on public.ar_produtos_grupos_ordem
  for select to authenticated using (true);

create policy ar_produtos_grupos_ordem_insert on public.ar_produtos_grupos_ordem
  for insert to authenticated
  with check (public.app_tem_permissao('painel_ar.produtos', 'update'));

create policy ar_produtos_grupos_ordem_update on public.ar_produtos_grupos_ordem
  for update to authenticated
  using (public.app_tem_permissao('painel_ar.produtos', 'update'))
  with check (public.app_tem_permissao('painel_ar.produtos', 'update'));
