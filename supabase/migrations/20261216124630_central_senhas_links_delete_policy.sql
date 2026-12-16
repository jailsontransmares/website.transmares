-- Quem tem "Central de Senhas: excluir" pode apagar links salvos, e somente links.
drop policy if exists itens_links_delete_central_senhas_permission on public.itens;
create policy itens_links_delete_central_senhas_permission
on public.itens
for delete
to authenticated
using (
  coalesce(dados ->> 'tipo', '') = 'link'
  and (select public.app_tem_permissao('central_senhas', 'delete'))
);
