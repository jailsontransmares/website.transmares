-- Escolhas de cada usuário sobre o que aparece na própria Home.
create table if not exists public.hub_home_preferencias (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  escolhas jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.hub_home_preferencias enable row level security;

grant select, insert, update on table public.hub_home_preferencias to authenticated;

drop policy if exists hub_home_preferencias_select_own on public.hub_home_preferencias;
create policy hub_home_preferencias_select_own on public.hub_home_preferencias
  for select to authenticated using (auth_user_id = (select auth.uid()));

drop policy if exists hub_home_preferencias_insert_own on public.hub_home_preferencias;
create policy hub_home_preferencias_insert_own on public.hub_home_preferencias
  for insert to authenticated with check (auth_user_id = (select auth.uid()));

drop policy if exists hub_home_preferencias_update_own on public.hub_home_preferencias;
create policy hub_home_preferencias_update_own on public.hub_home_preferencias
  for update to authenticated using (auth_user_id = (select auth.uid())) with check (auth_user_id = (select auth.uid()));

-- Submódulos nunca apareceram na Home: o padrão deles começa desmarcado.
update public.recursos_acesso set exibir_home = false
where chave in (
  'painel_ar.gerar_links',
  'painel_ar.crm_2',
  'painel_ar.crm2.cadastro_pf',
  'painel_ar.crm2.cadastro_pj',
  'painel_ar.crm2.vinculos',
  'painel_ar.crm2.pedidos',
  'painel_ar.crm2.oportunidades',
  'painel_ar.crm2.comunicacao',
  'painel_ar.crm2.automacoes',
  'painel_ar.produtos',
  'painel_ar.validacoes',
  'painel_ar.crm',
  'central_senhas.acessos',
  'central_senhas.links',
  'central_senhas.links_corretora',
  'central_senhas.links_ar',
  'central_senhas.links_gestao',
  'operacoes.corretora.visao_geral',
  'operacoes.corretora.consultoria_360',
  'operacoes.corretora.simulador_saude',
  'simulador_saude.catalogo',
  'financeiro.dashboard',
  'financeiro.lancamentos',
  'home.financeiro.lancamentos.titulos',
  'home.financeiro.lancamentos.receber',
  'home.financeiro.lancamentos.pagar',
  'home.financeiro.lancamentos.parcelas',
  'home.financeiro.lancamentos.recorrentes',
  'home.financeiro.lancamentos.rateios',
  'home.financeiro.lancamentos.baixas',
  'financeiro.conciliacao',
  'financeiro.cartoes',
  'financeiro.relatorios',
  'financeiro.cadastros',
  'home.financeiro.cadastros.pessoas',
  'home.financeiro.cadastros.contas',
  'home.financeiro.cadastros.categorias',
  'home.financeiro.cadastros.centros_custo',
  'home.financeiro.cadastros.linhas_negocio',
  'home.financeiro.cadastros.contratos',
  'financeiro.configuracoes',
  'home.financeiro.configuracoes.parametros',
  'home.financeiro.configuracoes.alertas',
  'home.financeiro.configuracoes.backups',
  'home.financeiro.configuracoes.auditoria',
  'home.financeiro.configuracoes.homologacao',
  'rh_dp.dashboard',
  'rh_dp.colaboradores',
  'rh_dp.demandas_contabilidade',
  'rh_dp.fechamentos',
  'admin.sistema.corretora',
  'admin.logs_integracoes',
  'admin.limites',
  'admin.categorias',
  'admin.grupos',
  'admin.usuarios',
  'admin.perfis',
  'admin.parceiros_indicacao'
);
