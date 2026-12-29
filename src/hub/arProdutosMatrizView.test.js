import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCartaoGrupo } from './arProdutosMatrizView.js';

const escapeHtml = texto => String(texto || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
const helpers = { escapeHtml, escapeAttr: escapeHtml, moeda: valor => `R$ ${valor}` };

const produto = (extra = {}) => ({
  id: 'p1',
  descricao_comercial: 'e-CPF A1 1 ano',
  product_id: 'SKU-1',
  modelo: 'A1',
  midia: 'Arquivo',
  validade: '1 ano',
  preco_sem_desconto: 169,
  preco_com_desconto: 139,
  ...extra
});

const render = (opcoes = {}) => renderCartaoGrupo(
  { nome: 'e-CPF', produtos: [produto()], selecionados: new Set(), podeEditar: true, bloqueado: false, ...opcoes },
  helpers
);

test('mostra os dois preços rotulados, sem risco', () => {
  const html = render();

  assert.match(html, /Padrão[\s\S]*R\$ 169[\s\S]*Com desconto[\s\S]*R\$ 139/);
  assert.doesNotMatch(html, /<(s|del|strike)[\s>]/);
});

test('preço ausente vira --', () => {
  const html = render({ produtos: [produto({ preco_com_desconto: null })] });

  assert.match(html, /Com desconto<\/small><strong>--<\/strong>/);
});

test('a célula traz a caixa de seleção com o id do produto e o estado marcado', () => {
  assert.match(render(), /data-produto-id="p1"[^>]*onchange="alternarProdutoListaSelecionadoAr\(this\.dataset\.produtoId\)"/);
  assert.doesNotMatch(render(), /\schecked/);
  assert.match(render({ selecionados: new Set(['p1']) }), /data-produto-id="p1"[^>]*\schecked/);
});

test('título e rótulo acessível trazem descrição e SKU', () => {
  const html = render();

  assert.match(html, /title="e-CPF A1 1 ano · SKU SKU-1"/);
  assert.match(html, /aria-label="Selecionar e-CPF A1 1 ano, SKU SKU-1, padrão R\$ 169, com desconto R\$ 139"/);
});

test('texto de produto sai escapado', () => {
  const malicioso = '<img src=x onerror=alert(1)>';
  const html = renderCartaoGrupo({
    nome: malicioso,
    produtos: [
      produto({ descricao_comercial: malicioso, product_id: malicioso, modelo: malicioso, midia: malicioso, validade: malicioso }),
      produto({ id: 'p2', descricao_comercial: malicioso, modelo: '' })
    ],
    selecionados: new Set(),
    podeEditar: true
  }, helpers);

  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test('monta linhas por modelo e mídia, colunas por validade e célula vazia', () => {
  const html = render({
    produtos: [produto(), produto({ id: 'p2', modelo: 'A3', midia: 'Token', validade: '2 anos' })]
  });

  assert.match(html, /<th scope="col">1 ano<\/th><th scope="col">2 anos<\/th>/);
  assert.match(html, /<th scope="row">A1 · Arquivo<\/th>/);
  assert.match(html, /<th scope="row">A3 · Token<\/th>/);
  assert.equal(html.match(/ar-matriz-vazia/g).length, 2);
  assert.match(html, /hub-ds-count">2</);
});

test('quatro validades ou mais ocupam a linha toda', () => {
  const comValidades = validades => render({
    produtos: validades.map((validade, indice) => produto({ id: `p${indice}`, validade }))
  });

  assert.doesNotMatch(comValidades(['1 ano', '18 meses', '2 anos']), /ar-matriz-card-larga/);
  assert.match(comValidades(['1 ano', '18 meses', '2 anos', '30 meses']), /ar-matriz-card-larga/);
});

test('produto sem modelo ou validade aparece em "Sem classificação" e é selecionável', () => {
  const html = render({
    produtos: [produto({ id: 'solto', descricao_comercial: 'Visita', modelo: '', validade: '' })],
    selecionados: new Set(['solto'])
  });

  assert.match(html, /Sem classificação/);
  assert.match(html, />Visita</);
  assert.match(html, /data-produto-id="solto"[^>]*\schecked/);
  assert.doesNotMatch(html, /<table/);
});

test('Editar só aparece para quem pode editar e respeita o bloqueio', () => {
  assert.match(render(), /data-group="e-CPF"[^>]*onclick="iniciarEdicaoMatrizProdutosAr\(this\.dataset\.group\)"/);
  assert.doesNotMatch(render({ podeEditar: false }), /Editar/);
  assert.match(render({ bloqueado: true }), /iniciarEdicaoMatrizProdutosAr\(this\.dataset\.group\)" disabled/);
});
