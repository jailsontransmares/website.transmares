import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarRascunho, renomearValidade } from './arProdutosMatriz.js';
import { renderCartaoEdicao, renderCartaoGrupo } from './arProdutosMatrizView.js';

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

  assert.match(html, /Com desconto[\s\S]*R\$ 139[\s\S]*Padrão[\s\S]*R\$ 169/);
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

test('título e rótulo acessível trazem a descrição, sem SKU', () => {
  const html = render();

  assert.match(html, /title="e-CPF A1 1 ano"/);
  assert.match(html, /aria-label="Selecionar e-CPF A1 1 ano, padrão R\$ 169, com desconto R\$ 139"/);
  assert.doesNotMatch(html, /SKU/);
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

  assert.match(html, /<th scope="col" class="ar-matriz-validade"><span class="ar-matriz-faixa">1 ano<\/span><\/th><th scope="col" class="ar-matriz-validade"><span class="ar-matriz-faixa">2 anos<\/span><\/th>/);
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

const opcoes = { modelos: ['A1', 'A3'], midias: ['Arquivo', 'Token'], validades: ['1 ano', '2 anos'], acs: ['AC Um'] };

const renderEdicao = ({ produtos = [produto({ ac: 'AC Um' })], novo = false, ajustar, ...estado } = {}) => {
  const dados = { nome: novo ? '' : 'e-CPF', produtos, novo };
  const original = criarRascunho(dados);
  const rascunho = criarRascunho(dados);
  ajustar?.(rascunho);
  return renderCartaoEdicao(rascunho, { original, alteracoes: 0, salvando: false, opcoes, ...estado }, helpers);
};

test('o rótulo da linha é editável, com datalist de modelo e mídia', () => {
  const html = renderEdicao();

  assert.match(html, /<input[^>]*list="ar-matriz-lista-modelos"[^>]*value="A1"/);
  assert.match(html, /<input[^>]*list="ar-matriz-lista-midias"[^>]*value="Arquivo"/);
  assert.match(html, /<datalist id="ar-matriz-lista-modelos"><option value="A1">/);
  assert.match(html, /<datalist id="ar-matriz-lista-midias">/);
});

test('célula vazia tem "Adicionar produto" e há "Adicionar modelo" e "Adicionar validade"', () => {
  const html = renderEdicao({
    produtos: [produto(), produto({ id: 'p2', modelo: 'A3', midia: 'Token', validade: '2 anos' })]
  });

  assert.equal(html.match(/>\+ Adicionar produto</g).length, 2);
  assert.match(html, />\+ Adicionar modelo</);
  assert.match(html, />\+ Adicionar validade</);
});

test('toda validade tem o nome editável; só a coluna sem produto salvo pode ser removida', () => {
  const atual = renderEdicao();
  assert.match(atual, /<input[^>]*list="ar-matriz-lista-validades"[^>]*value="1 ano"/);
  assert.doesNotMatch(atual, /Remover coluna|ar-matriz-alterado/);

  const nova = renderEdicao({ ajustar: rascunho => rascunho.validades.push('') });
  assert.equal(nova.match(/list="ar-matriz-lista-validades"/g).length, 2);
  assert.equal(nova.match(/Remover coluna/g).length, 1);
});

test('validade renomeada fica marcada como alterada e continua sem remover', () => {
  const html = renderEdicao({ ajustar: rascunho => renomearValidade(rascunho, 0, '18 meses') });

  assert.match(html, /<input[^>]*ar-matriz-alterado[^>]*value="18 meses"/);
  assert.doesNotMatch(html, /Remover coluna/);
});

test('só produto novo pode ser removido do rascunho', () => {
  assert.doesNotMatch(renderEdicao(), /removerProdutoMatrizAr/);
  assert.match(
    renderEdicao({ ajustar: rascunho => rascunho.linhas[0].celulas['1 ano'].push({ id: null }) }),
    /removerProdutoMatrizAr/
  );
});

test('grupo novo pede nome, AC e os dois códigos de link', () => {
  const html = renderEdicao({ produtos: [], novo: true });

  ['nome', 'ac', 'grupoComDesconto', 'grupoSemDesconto'].forEach(campo => {
    assert.match(html, new RegExp('<input[^>]*data-tipo="grupo"[^>]*data-campo="' + campo + '"'));
  });
  assert.match(html, />\+ Adicionar modelo</);
});

test('AC vira seletor só quando o grupo tem mais de uma', () => {
  assert.doesNotMatch(renderEdicao(), /<select/);
  assert.match(
    renderEdicao({ opcoes: { ...opcoes, acs: ['AC Um', 'AC Dois'] } }),
    /<select[^>]*data-campo="ac"[\s\S]*<option value="AC Um" selected>[\s\S]*<option value="AC Dois">/
  );
});

test('Salvar fica desabilitado sem alterações e durante a gravação', () => {
  const salvar = html => html.match(/<button[^>]*data-salvar[^>]*>/)[0];

  assert.match(salvar(renderEdicao()), /\sdisabled/);
  assert.doesNotMatch(salvar(renderEdicao({ alteracoes: 2 })), /\sdisabled/);
  assert.match(salvar(renderEdicao({ alteracoes: 2, salvando: true })), /\sdisabled/);
  assert.match(renderEdicao({ alteracoes: 1 }), />1 alteração não salva</);
  assert.match(renderEdicao({ alteracoes: 3 }), />3 alterações não salvas</);
  assert.match(renderEdicao({ salvando: true }), /<fieldset[^>]*\sdisabled/);
});

test('campo alterado fica destacado', () => {
  const html = renderEdicao({
    ajustar: rascunho => { rascunho.linhas[0].celulas['1 ano'][0].preco_com_desconto = '99,00'; }
  });

  assert.match(html, /class="[^"]*ar-matriz-alterado"[^>]*data-campo="preco_com_desconto"/);
  assert.doesNotMatch(html, /class="[^"]*ar-matriz-alterado"[^>]*data-campo="preco_sem_desconto"/);
});

test('produto sem classificação mostra modelo, mídia e validade', () => {
  const html = renderEdicao({ produtos: [produto({ modelo: '', midia: '', validade: '' })] });

  assert.match(html, /Sem classificação/);
  ['modelo', 'midia', 'validade'].forEach(campo => {
    assert.match(html, new RegExp('data-tipo="solto"[^>]*data-campo="' + campo + '"'));
  });
});

test('a edição escapa o texto e mostra o erro', () => {
  const malicioso = '"><img src=x onerror=alert(1)>';
  const html = renderEdicao({
    produtos: [
      produto({ descricao_comercial: malicioso, product_id: malicioso, modelo: malicioso, midia: malicioso, validade: malicioso, ac: malicioso }),
      produto({ id: 'p2', descricao_comercial: malicioso, modelo: '' })
    ],
    opcoes: { modelos: [malicioso], midias: [malicioso], validades: [malicioso], acs: [malicioso, 'AC'] },
    erro: malicioso
  });

  assert.doesNotMatch(html, /<img/);
  assert.match(html, /role="alert">&quot;&gt;&lt;img/);
});

test('só linha e coluna novas podem ser removidas', () => {
  assert.doesNotMatch(renderEdicao(), /removerLinhaMatrizAr|removerValidadeMatrizAr/);

  const html = renderEdicao({
    ajustar: rascunho => {
      rascunho.validades.push('2 anos');
      rascunho.linhas.push({ chave: '', modelo: '', midia: '', celulas: {} });
    }
  });

  assert.match(html, /removerLinhaMatrizAr\(1\)/);
  assert.match(html, /removerValidadeMatrizAr\(1\)/);
  assert.doesNotMatch(html, /removerLinhaMatrizAr\(0\)|removerValidadeMatrizAr\(0\)/);
});

test('o erro com alvo aparece junto ao campo, e não no topo', () => {
  const html = renderEdicao({ erro: 'Falta o SKU.', alvo: { tipo: 'item', linha: 0, coluna: 0, item: 0, campo: 'product_id' } });

  assert.equal(html.match(/aria-invalid="true"/g).length, 1);
  assert.match(html, /<input[^>]*data-campo="product_id"[^>]*aria-invalid="true" aria-describedby="ar-matriz-erro-campo"/);
  assert.match(html, /<p class="ar-matriz-erro-campo" id="ar-matriz-erro-campo" role="alert">Falta o SKU\.<\/p>/);
  assert.doesNotMatch(html, /class="ar-matriz-erro"/);
});

test('o erro alcança o nome da validade e o rótulo da linha', () => {
  const coluna = renderEdicao({ erro: 'x', alvo: { tipo: 'validade', coluna: 0 } });
  assert.match(coluna, /<input[^>]*data-coluna="0"[^>]*aria-invalid="true"/);

  const linha = renderEdicao({ erro: 'x', alvo: { tipo: 'linha', linha: 0, campo: 'midia' } });
  assert.match(linha, /<input[^>]*data-campo="midia"[^>]*aria-invalid="true"/);
  assert.equal(linha.match(/aria-invalid/g).length, 1);
});

test('cada célula em edição mostra a sua validade, para o layout empilhado', () => {
  const html = renderEdicao({ produtos: [produto(), produto({ id: 'p2', modelo: 'A3', validade: '2 anos' })] });

  assert.equal(html.match(/<span class="ar-matriz-celula-validade" data-celula-coluna="0">1 ano<\/span>/g).length, 2);
  assert.equal(html.match(/data-celula-coluna="1">2 anos</g).length, 2);
});

test('os botões de remover e incluir podem receber o foco de volta', () => {
  const html = renderEdicao({
    ajustar: rascunho => {
      rascunho.validades.push('2 anos');
      rascunho.linhas.push({ chave: '', modelo: '', midia: '', celulas: {} });
    }
  });

  assert.match(html, /data-remover-linha="1"/);
  assert.match(html, /data-remover-validade="1"/);
  assert.match(html, /data-incluir="modelo"/);
  assert.match(html, /data-incluir="validade"/);
});

test('a mensagem de erro fica fora do rótulo, para não entrar no nome do campo', () => {
  const html = renderEdicao({ erro: 'x', alvo: { tipo: 'item', linha: 0, coluna: 0, item: 0, campo: 'descricao_comercial' } });

  assert.match(html, /<div class="ar-matriz-com-erro ar-matriz-rotulo-largo">\s*<label class="ar-matriz-rotulo"><span>Descrição<\/span><input[^>]*><\/label><p class="ar-matriz-erro-campo"/);
});

test('Salvar indica o carregamento durante a gravação', () => {
  const salvar = html => html.match(/<button[^>]*data-salvar[^>]*>/)[0];

  assert.match(salvar(renderEdicao({ alteracoes: 1, salvando: true })), /aria-busy="true"/);
  assert.doesNotMatch(salvar(renderEdicao({ alteracoes: 1 })), /aria-busy/);
});
