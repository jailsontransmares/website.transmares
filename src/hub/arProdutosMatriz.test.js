import test from 'node:test';
import assert from 'node:assert/strict';
import { parseValor, mesesDaValidade, montarMatriz, criarRascunho, contarAlteracoes, montarPayload, renomearValidade, grupoDesatualizado, alterouSku, focoAposRemover } from './arProdutosMatriz.js';

const p = (id, midia, validade, extra = {}) => ({
  id, modelo: 'A3', midia, validade, ac: 'AC X', tipo_certificado: 'e-CPF',
  descricao_comercial: `Produto ${id}`, product_id: `SKU-${id}`,
  preco_com_desconto: 100, preco_sem_desconto: 120, ...extra
});
const ctx = produtos => ({ produtos, grupos: ['e-CPF'] });
const novoItem = (extra = {}) => ({
  id: null, descricao_comercial: 'Novo', product_id: 'SKU-N',
  preco_com_desconto: '90,00', preco_sem_desconto: '1.234,56', ...extra
});
const editar = produtos => {
  const original = criarRascunho({ nome: 'e-CPF', produtos });
  return { original, atual: structuredClone(original) };
};
const item = (rascunho, linha = 0, validade = '1 ano') => rascunho.linhas[linha].celulas[validade][0];

test('interpreta valores em texto', () => {
  assert.equal(parseValor('R$ 1.234,56'), 1234.56);
  assert.equal(parseValor('1.234'), 1234);
  assert.equal(parseValor(''), null);
  assert.ok(Number.isNaN(parseValor('abc')));
});

test('aceita as formas válidas de valor', () => {
  const validos = [
    ['1.234,56', 1234.56], ['1234.56', 1234.56], ['1.000', 1000], ['99,9', 99.9],
    ['', null], ['R$ 100,00', 100], ['-1', -1]
  ];
  validos.forEach(([texto, valor]) => assert.equal(parseValor(texto), valor, texto));
});

test('recusa erros de digitação em vez de gravar outro preço', () => {
  ['1O0,00', '10-5', '12 ou 13', '100,999', '100,00-', '--5', 'R$', 'US$ 10'].forEach(texto => {
    assert.ok(Number.isNaN(parseValor(texto)), texto);
  });
});

test('ordena validades por duração', () => {
  assert.deepEqual(['30 meses', '1 ano', '2 anos', '18 meses'].map(mesesDaValidade), [30, 12, 24, 18]);
  assert.equal(mesesDaValidade(''), null);
  const m = montarMatriz([p('1', 'Token', '30 meses'), p('2', 'Token', '1 ano'), p('3', 'Token', '18 meses')]);
  assert.deepEqual(m.validades, ['1 ano', '18 meses', '30 meses']);
  assert.equal(m.linhas.length, 1);
});

test('separa produtos sem modelo ou validade', () => {
  const m = montarMatriz([p('1', 'Token', '1 ano'), p('2', '', '', { modelo: null })]);
  assert.deepEqual(m.semClassificacao.map(x => x.id), ['2']);
});

test('dois produtos na mesma posição ficam empilhados', () => {
  const m = montarMatriz([p('1', 'Token', '1 ano'), p('2', 'Token', '1 ano')]);
  assert.equal(m.linhas[0].celulas['1 ano'].length, 2);
});

test('linha e validade ignoram caixa e acentos', () => {
  const m = montarMatriz([p('1', 'Cartão', '1 ano'), p('2', 'cartao', '1 Ano')]);
  assert.equal(m.linhas.length, 1);
  assert.deepEqual(m.validades, ['1 ano']);
  assert.equal(m.linhas[0].celulas['1 ano'].length, 2);
});

test('rascunho traz preços em texto e dados do grupo', () => {
  const r = criarRascunho({ nome: 'e-CPF', produtos: [
    p('1', 'Token', '1 ano', { preco_sem_desconto: 1234.56, preco_com_desconto: null, grupo_com_desconto: 'G1' }),
    p('2', '', '', { modelo: null })
  ] });
  assert.deepEqual(item(r), {
    id: '1', descricao_comercial: 'Produto 1', product_id: 'SKU-1',
    preco_com_desconto: '', preco_sem_desconto: '1.234,56'
  });
  assert.equal(r.ac, 'AC X');
  assert.equal(r.grupoComDesconto, 'G1');
  assert.equal(r.semClassificacao[0].modelo, '');
});

test('rascunho sem mudanças não grava nada', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', '', '', { modelo: null })];
  const { original, atual } = editar(produtos);
  item(atual).preco_com_desconto = '100';
  const r = montarPayload(original, atual, ctx(produtos));
  assert.equal(r.erro, '');
  assert.deepEqual([r.atualizar, r.criar], [[], []]);
  assert.equal(contarAlteracoes(original, atual), 0);
});

test('só produtos alterados vão para atualizar', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Token', '2 anos')];
  const { original, atual } = editar(produtos);
  item(atual).preco_com_desconto = '80';
  item(atual).descricao_comercial = 'Outra';
  assert.deepEqual(montarPayload(original, atual, ctx(produtos)).atualizar, [{
    id: '1', descricao_comercial: 'Outra', product_id: 'SKU-1',
    preco_com_desconto: 80, preco_sem_desconto: 120
  }]);
  assert.equal(contarAlteracoes(original, atual), 2);
});

test('renomear a mídia da linha atualiza todos os produtos dela', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Token', '2 anos')];
  const { original, atual } = editar(produtos);
  atual.linhas[0].midia = 'Token USB';
  const r = montarPayload(original, atual, ctx(produtos));
  assert.equal(r.erro, '');
  assert.deepEqual(r.atualizar.map(x => x.midia), ['Token USB', 'Token USB']);
  assert.equal(r.atualizar.some(x => 'modelo' in x || 'validade' in x), false);
  assert.equal(contarAlteracoes(original, atual), 1);
});

test('recusa combinação repetida', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Cartão', '1 ano')];
  const { original, atual } = editar(produtos);
  atual.linhas.find(l => l.midia === 'Cartão').midia = 'Token';
  assert.match(montarPayload(original, atual, ctx(produtos)).erro, /mesm[oa]/i);
});

test('recusa linhas repetidas mesmo com validades diferentes', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Cartão', '2 anos')];
  const { original, atual } = editar(produtos);
  atual.linhas.find(l => l.midia === 'Cartão').midia = 'token';
  assert.match(montarPayload(original, atual, ctx(produtos)).erro, /mesmo modelo/i);
});

test('recusa produto novo em posição ocupada', () => {
  const produtos = [p('1', 'Token', '1 ano')];
  const { original, atual } = editar(produtos);
  atual.linhas[0].celulas['1 ano'].push(novoItem());
  assert.match(montarPayload(original, atual, ctx(produtos)).erro, /mesma combinação/i);
});

test('combinação repetida ignora produtos incompletos', () => {
  const produtos = [p('1', '', '1 ano'), p('2', '', '1 ano')];
  const { original, atual } = editar(produtos);
  assert.equal(montarPayload(original, atual, ctx(produtos)).erro, '');
});

test('recusa grupo novo com nome existente, sem AC ou sem produto', () => {
  const vazio = criarRascunho({ nome: 'E-CPF', produtos: [], novo: true });
  assert.match(montarPayload(vazio, vazio, ctx([])).erro, /já existe/i);
  const semAc = { ...vazio, nome: 'MEI' };
  assert.match(montarPayload(semAc, semAc, ctx([])).erro, /\bAC\b/);
  const outro = { ...vazio, nome: 'MEI', ac: 'AC X' };
  assert.match(montarPayload(outro, outro, ctx([])).erro, /ao menos um produto/i);
});

test('valida preços, SKU e descrição', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Token', '2 anos')];
  const fora = p('9', 'Token', '1 ano', { tipo_certificado: 'MEI' });
  const erro = alterar => {
    const { original, atual } = editar(produtos);
    alterar(item(atual));
    return montarPayload(original, atual, ctx([...produtos, fora])).erro;
  };
  assert.match(erro(x => { x.preco_com_desconto = '130'; }), /não pode superar/);
  assert.match(erro(x => { x.preco_com_desconto = '-1'; }), /negativo/);
  assert.match(erro(x => { x.preco_sem_desconto = 'abc'; }), /valor inválido/);
  assert.match(erro(x => { x.product_id = 'sku-2'; }), /repetido no grupo/);
  assert.match(erro(x => { x.product_id = 'SKU-9'; }), /já está vinculado/);
  assert.match(erro(x => { x.product_id = ' '; }), /precisam ter um SKU/);
  assert.match(erro(x => { x.descricao_comercial = ''; }), /precisam ter uma descrição/);
  assert.match(erro(x => { x.descricao_comercial = 'a'.repeat(301); }), /300 caracteres/);
  assert.match(erro(x => { x.product_id = 'a'.repeat(101); }), /100 caracteres/);
});

test('não reescreve a grafia que foi agrupada na mesma linha e coluna', () => {
  const produtos = [p('1', 'Cartão', '1 ano'), p('2', 'cartao', '2 Anos'), p('3', 'Cartão', '2 anos', { ac: 'AC B' })];
  const { original, atual } = editar(produtos);
  atual.linhas[0].celulas['2 Anos'][0].preco_com_desconto = '80';
  const r = montarPayload(original, atual, ctx(produtos));
  assert.equal(r.erro, '');
  assert.deepEqual(r.atualizar.map(x => Object.keys(x)), [[
    'id', 'descricao_comercial', 'product_id', 'preco_com_desconto', 'preco_sem_desconto'
  ]]);
});

test('alterouSku só acusa troca de SKU em produto já cadastrado', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', '', '', { modelo: null })];
  const { original, atual } = editar(produtos);
  atual.validades.push('2 anos');
  atual.linhas[0].celulas['2 anos'] = [novoItem()];
  item(atual).preco_com_desconto = '80';
  item(atual).product_id = ' SKU-1 ';
  assert.equal(alterouSku(original, atual), false);
  atual.semClassificacao[0].product_id = 'SKU-X';
  assert.equal(alterouSku(original, atual), true);
});

test('produto novo em célula vazia vai para criar', () => {
  const produtos = [p('1', 'Token', '1 ano', { grupo_com_desconto: 'G1', grupo_sem_desconto: 'G2' })];
  const { original, atual } = editar(produtos);
  atual.validades.push('2 anos');
  atual.linhas[0].celulas['2 anos'] = [novoItem()];
  const r = montarPayload(original, atual, ctx(produtos));
  assert.equal(r.erro, '');
  assert.deepEqual(r.atualizar, []);
  assert.deepEqual(r.criar, [{
    descricao_comercial: 'Novo', product_id: 'SKU-N',
    preco_com_desconto: 90, preco_sem_desconto: 1234.56,
    ac: 'AC X', modelo: 'A3', midia: 'Token', validade: '2 anos',
    grupo_com_desconto: 'G1', grupo_sem_desconto: 'G2'
  }]);
  assert.equal(contarAlteracoes(original, atual), 1);
});

test('célula, linha e validade sem produto preenchido não entram no envio nem na contagem', () => {
  const produtos = [p('1', 'Token', '1 ano')];
  const { original, atual } = editar(produtos);
  const vazio = novoItem({ descricao_comercial: '', product_id: '', preco_com_desconto: '', preco_sem_desconto: '' });
  atual.validades.push('2 anos');
  atual.linhas.push({ chave: 'nova', modelo: '', midia: '', celulas: { '2 anos': [vazio] } });
  const r = montarPayload(original, atual, ctx(produtos));
  assert.match(r.erro, /sem produto/);
  assert.deepEqual(r.criar, []);
  assert.equal(contarAlteracoes(original, atual), 0);
});

test('produto novo exige modelo e mídia; linha não pode perder o modelo', () => {
  const produtos = [p('1', 'Token', '1 ano')];
  const novo = editar(produtos);
  novo.atual.linhas.push({ chave: 'nova', modelo: '', midia: 'Cartão', celulas: { '1 ano': [novoItem()] } });
  assert.match(montarPayload(novo.original, novo.atual, ctx(produtos)).erro, /informe o modelo/i);
  const apagado = editar(produtos);
  apagado.atual.linhas[0].modelo = ' ';
  assert.match(montarPayload(apagado.original, apagado.atual, ctx(produtos)).erro, /informe o modelo/i);
});

test('classificar um produto sem classificação', () => {
  const produtos = [p('1', '', '', { modelo: null })];
  const { original, atual } = editar(produtos);
  Object.assign(atual.semClassificacao[0], { modelo: 'A1', midia: 'Sem mídia', validade: '1 ano' });
  const r = montarPayload(original, atual, ctx(produtos));
  assert.equal(r.erro, '');
  assert.deepEqual([r.atualizar[0].modelo, r.atualizar[0].midia, r.atualizar[0].validade], ['A1', 'Sem mídia', '1 ano']);
  assert.equal(contarAlteracoes(original, atual), 3);
});

test('limita a 200 produtos por gravação', () => {
  const { original, atual } = editar([]);
  atual.ac = 'AC X';
  atual.linhas = Array.from({ length: 201 }, (_, i) => (
    { chave: `n${i}`, modelo: 'A3', midia: `M${i}`, celulas: { '1 ano': [novoItem({ product_id: `N${i}` })] } }
  ));
  assert.match(montarPayload(original, atual, ctx([])).erro, /200/);
});

test('renomearValidade move as células no próprio rascunho e usa a grafia já cadastrada', () => {
  const { atual } = editar([p('a', 'Token', '1 ano')]);
  atual.validades.push('');
  const linha = atual.linhas[0];
  linha.celulas[''] = [novoItem()];

  assert.equal(renomearValidade(atual, 1, ' 2 Anos ', ['2 anos']), '');
  assert.deepEqual(atual.validades, ['1 ano', '2 anos']);
  assert.equal(atual.linhas[0], linha);
  assert.equal(linha.celulas['2 anos'].length, 1);
  assert.equal('' in linha.celulas, false);
});

test('renomear uma validade já cadastrada envia só a nova validade dos produtos dela', () => {
  const produtos = [{ id: 'p1', descricao_comercial: 'Um', product_id: 'S1', modelo: 'A1', midia: 'Arquivo', validade: '1 ano', ac: 'AC', preco_com_desconto: 90, preco_sem_desconto: 100 }];
  const original = criarRascunho({ nome: 'e-CPF', produtos });
  const atual = criarRascunho({ nome: 'e-CPF', produtos });

  assert.equal(renomearValidade(atual, 0, '18 meses'), '');

  const { erro, atualizar, criar } = montarPayload(original, atual, { produtos });
  assert.equal(erro, '');
  assert.equal(atualizar[0].validade, '18 meses');
  assert.equal(atualizar[0].modelo, undefined);
  assert.deepEqual(criar, []);
});

test('renomearValidade recusa nome de outra coluna sem mexer no rascunho', () => {
  const { atual } = editar([p('a', 'Token', '1 ano')]);
  atual.validades.push('');

  assert.match(renomearValidade(atual, 1, '1 ANO'), /já existe/);
  assert.deepEqual(atual.validades, ['1 ano', '']);
});

test('grupoDesatualizado ignora a ordem e acusa mudança, inclusão e saída de produto', () => {
  const produtos = [p('a', 'Token', '1 ano'), p('b', 'Token', '2 anos', { ac: 'AC A' }), p('c', '', '')];
  const original = criarRascunho({ nome: 'e-CPF', produtos });

  assert.equal(grupoDesatualizado(original, [...produtos].reverse()), false);
  assert.equal(grupoDesatualizado(original, produtos.map(x => ({ ...x, preco_com_desconto: '100.00' }))), false);
  assert.equal(grupoDesatualizado(original, [{ ...produtos[0], preco_com_desconto: 99 }, produtos[1], produtos[2]]), true);
  assert.equal(grupoDesatualizado(original, [{ ...produtos[0], midia: 'Cartão' }, produtos[1], produtos[2]]), true);
  assert.equal(grupoDesatualizado(original, produtos.slice(1)), true);
  assert.equal(grupoDesatualizado(original, [...produtos, p('d', 'Cartão', '1 ano')]), true);
});

test('linha ou coluna nova sem produto impede a gravação', () => {
  const produtos = [p('a', 'Token', '1 ano')];
  const { original, atual } = editar(produtos);
  item(atual).preco_com_desconto = '90,00';

  atual.linhas.push({ chave: '', modelo: 'A1', midia: 'Arquivo', celulas: {} });
  assert.match(montarPayload(original, atual, ctx(produtos)).erro, /modelo sem produto/);

  atual.linhas.pop();
  atual.validades.push('2 anos');
  assert.match(montarPayload(original, atual, ctx(produtos)).erro, /validade sem produto/);

  atual.validades.pop();
  assert.equal(montarPayload(original, atual, ctx(produtos)).erro, '');
});

test('o erro de um produto aponta a célula e o campo', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Token', '2 anos')];
  const alvo = alterar => {
    const { original, atual } = editar(produtos);
    alterar(item(atual, 0, '2 anos'));
    return montarPayload(original, atual, ctx(produtos)).alvo;
  };
  const em = campo => ({ tipo: 'item', linha: 0, coluna: 1, item: 0, campo });

  assert.deepEqual(alvo(x => { x.descricao_comercial = ''; }), em('descricao_comercial'));
  assert.deepEqual(alvo(x => { x.product_id = ''; }), em('product_id'));
  assert.deepEqual(alvo(x => { x.product_id = 'SKU-1'; }), em('product_id'));
  assert.deepEqual(alvo(x => { x.preco_sem_desconto = 'abc'; }), em('preco_sem_desconto'));
  assert.deepEqual(alvo(x => { x.preco_com_desconto = '-1'; }), em('preco_com_desconto'));
  assert.deepEqual(alvo(x => { x.preco_com_desconto = '999'; }), em('preco_com_desconto'));
});

test('o erro de linha, coluna, grupo ou produto sem classificação aponta o campo certo', () => {
  const produtos = [p('1', 'Token', '1 ano')];
  const { original, atual } = editar(produtos);
  atual.linhas.push({ chave: '', modelo: '', midia: '', celulas: {} });
  assert.deepEqual(montarPayload(original, atual, ctx(produtos)).alvo, { tipo: 'linha', linha: 1, campo: 'modelo' });

  const coluna = editar(produtos);
  coluna.atual.validades.push('');
  assert.deepEqual(montarPayload(coluna.original, coluna.atual, ctx(produtos)).alvo, { tipo: 'validade', coluna: 1 });

  const semMidia = editar(produtos);
  semMidia.atual.linhas[0].midia = '';
  assert.deepEqual(montarPayload(semMidia.original, semMidia.atual, ctx(produtos)).alvo, { tipo: 'linha', linha: 0, campo: 'midia' });

  const novo = criarRascunho({ nome: '', novo: true });
  assert.deepEqual(montarPayload(novo, novo, ctx([])).alvo, { tipo: 'grupo', campo: 'nome' });

  const soltos = [p('9', '', '', { modelo: null })];
  const solto = editar(soltos);
  solto.atual.semClassificacao[0].product_id = '';
  assert.deepEqual(montarPayload(solto.original, solto.atual, ctx(soltos)).alvo, { tipo: 'solto', solto: 0, campo: 'product_id' });
});

test('sem erro não há alvo, e a posição do produto não conta como mudança do grupo', () => {
  const produtos = [p('1', 'Token', '1 ano'), p('2', 'Token', '2 anos')];
  const { original, atual } = editar(produtos);

  assert.equal(montarPayload(original, atual, ctx(produtos)).alvo, null);
  assert.equal(grupoDesatualizado(original, [...produtos].reverse()), false);
});

test('depois de remover, o foco vai para o vizinho ou para o botão de incluir', () => {
  const { atual } = editar([p('1', 'Token', '1 ano'), p('2', 'Cartão', '2 anos')]);

  assert.equal(focoAposRemover(atual, 'linha', 0), '[data-tipo="linha"][data-linha="0"]');
  assert.equal(focoAposRemover(atual, 'linha', 2), '[data-tipo="linha"][data-linha="1"]');
  assert.equal(focoAposRemover(atual, 'validade', 2), 'input[data-coluna="1"]:not([data-tipo])');
  atual.linhas = [];
  atual.validades = [];
  assert.equal(focoAposRemover(atual, 'linha', 0), '[data-incluir="modelo"]');
  assert.equal(focoAposRemover(atual, 'validade', 0), '[data-incluir="validade"]');
});
