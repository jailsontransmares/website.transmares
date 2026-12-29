import test from 'node:test';
import assert from 'node:assert/strict';
import { montarBarra, renderItensBarra, encontrarNoBarra } from './barraGrupos.js';
import { HUB_MENU_TREE, flattenHubMenuTree } from './menuTree.js';

const porId = id => flattenHubMenuTree(HUB_MENU_TREE).find(item => item.id === id);
const nomes = nos => nos.map(no => no.label);
const barra = (rota, extra = {}) => montarBarra(HUB_MENU_TREE, {
  rota,
  href: item => item.route || '',
  normalizar: caminho => String(caminho).replace(/^\/+|\/+$/g, ''),
  ...extra
});

test('menu declara as abas internas a partir dos submódulos', () => {
  assert.deepEqual(nomes(porId('central-senhas').abas), ['Senhas Salvas', 'Links Úteis']);
  assert.deepEqual(nomes(porId('central-senhas').abas[1].abas), ['Corretora', 'AR', 'Gestão']);
  assert.ok(nomes(porId('financeiro').abas).includes('Lançamentos'));
  assert.ok(nomes(porId('rh-dp').abas).includes('Colaboradores'));
  assert.deepEqual(nomes(porId('operacoes-ar-painel_ar.validacoes').abas), ['Pendentes', 'Recibos emitidos', 'Importar']);
});

test('grupo com página própria ganha a entrada Visão geral', () => {
  assert.equal(porId('operacoes-ar-painel_ar.crm_2').abas[0].label, 'Visão geral');
  assert.deepEqual(nomes(porId('operacoes-simulador-saude').abas), ['Visão geral', 'Catálogo de Planos e Preços']);
});

test('tela de um grupo mostra os filhos do grupo e marca só o caminho atual', () => {
  const nos = barra('admin/cadastros/usuarios');
  assert.deepEqual(nomes(nos), ['Sistema', 'Parâmetros', 'Cadastros']);
  assert.deepEqual(nos.filter(no => no.atual).map(no => no.label), ['Cadastros']);
});

test('rota mais específica vence a rota que é seu prefixo', () => {
  const corretora = barra('operacoes/corretora/consultoria-360').find(no => no.label === 'Corretora');
  assert.deepEqual(corretora.filhos.filter(no => no.atual).map(no => no.label), ['Consultoria 360°']);
});

test('subrota de um registro continua na tela de origem', () => {
  assert.ok(barra('admin/cadastros/perfis/abc/permissoes').some(no => no.atual));
});

test('tela sem grupo mostra um botão com as abas na cascata', () => {
  const nos = barra('central-senhas/links/ar');
  assert.deepEqual(nomes(nos), ['Central de Senhas']);
  assert.deepEqual(nomes(nos[0].filhos), ['Senhas Salvas', 'Links Úteis']);
});

test('rota fora do menu não tem barra', () => {
  assert.deepEqual(barra(''), []);
  assert.deepEqual(barra('perfil'), []);
});

test('abas e itens sem permissão somem, junto com o grupo vazio', () => {
  const nos = barra('central-senhas', { permitido: item => !/links/.test(item.id) });
  assert.deepEqual(nomes(nos[0].filhos), ['Senhas Salvas']);
});

test('cascata abre nível para quem tem abas e link para quem não tem', () => {
  const nos = barra('central-senhas/acessos');
  const html = renderItensBarra(encontrarNoBarra(nos, 'central-senhas').filhos, { menuitem: true });
  assert.match(html, /<a role="menuitem" data-hub-nav-rota href="\/central-senhas\/acessos" aria-current="page">Senhas Salvas<\/a>/);
  assert.match(html, /<button type="button" role="menuitem" data-hub-nav-grupo="[^"]+" aria-haspopup="menu" aria-expanded="false">Links Úteis<\/button>/);
});

test('item planejado aparece desabilitado', () => {
  const html = renderItensBarra([{ id: 'x', label: 'Futuro', href: '', filhos: [] }], { menuitem: true });
  assert.match(html, /disabled>Futuro · Em breve/);
});
