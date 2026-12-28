import test from 'node:test';
import assert from 'node:assert/strict';
import {
  abreviarNome, agruparFaixas, celulasCoparticipacao, classificarCarencia, formatarTelefone,
  montarLinhaDoTempo, nomeCurtoCliente, prazoEmHoras, renderPropostaHtml, rotuloFaixa
} from './simuladorSaudeProposta.js';

test('abreviarNome mantém nomes curtos e tira iniciais do fim até caber', () => {
  assert.equal(abreviarNome('Adonis'), 'Adonis');
  assert.equal(abreviarNome('Maria Aparecida dos Santos Albuquerque Cavalcanti'), 'Maria A. S. Cavalcanti');
  assert.equal(abreviarNome('Francisco de Assis Nascimento Barbosa'), 'Francisco A. Barbosa');
  assert.ok(abreviarNome('Joãozinho Pedrolino Sobrenomegrande Cavalcantiwerk', 22).split(' ').length === 2);
});

test('nomeCurtoCliente tira sufixos societários e ajusta maiúsculas', () => {
  assert.equal(nomeCurtoCliente('G CONSTRUCOES LTDA'), 'G Construcoes');
  assert.equal(nomeCurtoCliente('ACME COMERCIO DE PECAS EIRELI - ME'), 'Acme Comercio de Pecas');
  assert.equal(nomeCurtoCliente('MARIA DA SILVA', true), 'Maria');
  assert.equal(nomeCurtoCliente(''), '');
});

test('formatarTelefone e rotuloFaixa', () => {
  assert.equal(formatarTelefone('82999694778'), '(82) 99969-4778');
  assert.equal(formatarTelefone('+55 82 3327-6969'), '(82) 3327-6969');
  assert.equal(rotuloFaixa('19-23'), '19–23 anos');
  assert.equal(rotuloFaixa('59+'), '59 anos ou mais');
});

test('agruparFaixas conta vidas na ordem das faixas', () => {
  const ordem = ['0-18', '19-23', '29-33', '54-58'];
  assert.deepEqual(agruparFaixas([{ faixa: '54-58' }, { faixa: '19-23' }, { faixa: '54-58' }, { faixa: '' }], ordem), [
    { faixa: '19-23', vidas: 1 }, { faixa: '54-58', vidas: 2 }
  ]);
});

test('celulasCoparticipacao usa o procedimento como rótulo e junta as demais colunas', () => {
  const tabela = {
    formato: 'simulador_saude.coparticipacao.tabela', versao: 1,
    colunas: [{ id: 'procedimento', label: 'Procedimento' }, { id: 'p', label: 'Parcial' }, { id: 't', label: 'Total' }],
    linhas: [
      { id: '1', celulas: { procedimento: 'Consulta', p: 'R$ 25,00', t: '' } },
      { id: '2', celulas: { procedimento: 'Internação', p: 'R$ 250,00', t: 'fixo' } },
      { id: '3', celulas: { procedimento: '', p: '', t: '' } }
    ]
  };
  assert.deepEqual(celulasCoparticipacao(tabela), [
    { rotulo: 'Consulta', valor: 'R$ 25,00' },
    { rotulo: 'Internação', valor: 'R$ 250,00 · fixo' }
  ]);
  assert.deepEqual(celulasCoparticipacao('Consulta: 30% até R$ 40,00'), [{ rotulo: 'Consulta', valor: '30% até R$ 40,00' }]);
  assert.deepEqual(celulasCoparticipacao(null), []);
});

test('classificarCarencia e prazoEmHoras', () => {
  assert.equal(classificarCarencia('Urgência e emergência').chave, 'urgencia');
  assert.equal(classificarCarencia('Consultas eletivas').chave, 'consultas');
  assert.equal(classificarCarencia('Exames simples').chave, 'consultas');
  assert.equal(classificarCarencia('Exames de alta complexidade').chave, 'internacao');
  assert.equal(classificarCarencia('Cirurgias eletivas').chave, 'internacao');
  assert.equal(classificarCarencia('Partos a termo').chave, 'parto');
  assert.equal(classificarCarencia('Doenças e lesões preexistentes').chave, 'preexistente');
  assert.equal(classificarCarencia('Transplantes').rotulo, 'Transplantes');
  assert.equal(prazoEmHoras('24 horas'), 24);
  assert.equal(prazoEmHoras('180 dias'), 4320);
  assert.equal(prazoEmHoras('24 meses'), 17280);
  assert.equal(prazoEmHoras('consultar'), Infinity);
});

test('montarLinhaDoTempo agrupa prazos entre operadoras e marca "todas"', () => {
  const tabela = linhas => ({ formato: 'simulador_saude.carencias.tabela', versao: 1, linhas: linhas.map(([regra, prazo], i) => ({ id: String(i), celulas: { regra, prazo } })) });
  const ops = [
    { chave: 'sula', nome: 'SulAmérica', carencias: tabela([['Urgência', '24 horas'], ['Consultas', '15 dias'], ['Parto', '300 dias']]) },
    { chave: 'brad', nome: 'Bradesco', carencias: tabela([['Urgência e emergência', '24 horas'], ['Consultas eletivas', '15 dias'], ['Doença preexistente', 'consultar']]) },
    { chave: 'hap', nome: 'Hapvida', carencias: tabela([['Urgência', '24h'], ['Consultas', '30 dias'], ['Parto', '300 dias']]) },
    { chave: 'sem', nome: 'Sem dados', carencias: null }
  ];
  const marcos = montarLinhaDoTempo(ops);
  assert.deepEqual(marcos.map(m => m.chave), ['urgencia', 'consultas', 'parto', 'preexistente']);
  const urgencia = marcos[0];
  assert.equal(urgencia.prazos.length, 1); // "24 horas" e "24h" são o mesmo prazo
  assert.equal(urgencia.prazos[0].todas, false); // "Sem dados" não tem carência, então não são todas
  assert.equal(montarLinhaDoTempo(ops.slice(0, 3))[0].prazos[0].todas, true);
  const consultas = marcos[1];
  assert.deepEqual(consultas.prazos.map(p => [p.prazo, p.operadoras.map(o => o.chave)]), [['15 dias', ['sula', 'brad']], ['30 dias', ['hap']]]);
  assert.equal(marcos[2].prazos[0].todas, false); // parto: 2 de 3 operadoras com dados
  assert.equal(marcos[3].prazos[0].semPrazo, true);
});

test('renderPropostaHtml gera 3 páginas, grupos e famílias', () => {
  const op = { nome: 'Bradesco', monograma: 'B', cor: '#c41426' };
  const plano = (chave, grupo, total) => ({ chave, grupo, nome: `Plano ${chave}`, abrangencia: 'Nacional', operadora: op, total, precosFaixa: { '19-23': 100 }, coparticipacao: grupo === 'c' ? [{ rotulo: 'Consulta', valor: 'R$ 25,00' }] : [] });
  const html = renderPropostaHtml({
    tituloDocumento: 'Proposta', codigo: '10', emitidaEm: '17/12/2026',
    corretora: { nome: 'Transmares', razaoSocial: 'TRANSMARES LTDA', cnpj: '00', telefone: '(82) 3327-6969', site: 'x.com' },
    consultor: { nome: 'Ana <script>', telefone: '82999990000' },
    cliente: { nome: 'G LTDA', nomeExibicao: 'G Ltda', nomeCurto: 'G', vidas: 2, titulares: 1, dependentes: 1, tipo: 'Empresarial (PJ)' },
    planoAtual: null, totalOperadoras: 1,
    faixas: [{ faixa: '19-23', vidas: 2 }],
    planos: [plano('a', 'c', 200), plano('b', 's', null)],
    familias: [{ numero: '01', totais: { a: 200, b: null }, vidas: [
      { nome: 'Maria Aparecida dos Santos Albuquerque Cavalcanti', titular: true, faixa: '19-23', precos: { a: 100, b: null } },
      { nome: '', titular: false, faixa: '19-23', precos: { a: 100, b: null } }
    ] }],
    carencias: [], operadorasSemCarencia: [op]
  }, { autoPrint: false });
  assert.equal((html.match(/<section class="page/g) || []).length, 3);
  assert.ok(html.includes('G, estas são as suas opções'));
  assert.ok(html.includes('Ana &lt;script&gt;'));
  assert.ok(html.includes('(82) 99999-0000'));
  assert.ok(html.includes('Maria A. S. Cavalcanti'));
  assert.ok(html.includes('Cotação incompleta'));
  assert.ok(!html.includes('window.print()},'));
});

test('renderPropostaHtml mostra a acomodação na página 1 (abaixo da abrangência) e na página 3 (abaixo do nome do plano)', () => {
  const op = { nome: 'Bradesco', monograma: 'B', cor: '#c41426' };
  const plano = (chave, acomodacao) => ({ chave, grupo: 'c', nome: `Plano ${chave}`, abrangencia: 'Nacional', acomodacao, operadora: op, total: 100, precosFaixa: { '19-23': 100 }, coparticipacao: [] });
  const html = renderPropostaHtml({
    tituloDocumento: 'Proposta', emitidaEm: '28/12/2026', corretora: { nome: 'Transmares' }, consultor: null,
    cliente: { nome: 'G', vidas: 1, titulares: 1, dependentes: 0 }, planoAtual: null, totalOperadoras: 1,
    faixas: [{ faixa: '19-23', vidas: 1 }],
    planos: [plano('a', 'Enfermaria'), plano('b', 'Apartamento'), plano('c', '')],
    familias: [{ numero: '01', totais: { a: 100, b: 100, c: 100 }, vidas: [{ nome: 'Ana', titular: true, faixa: '19-23', precos: { a: 100, b: 100, c: 100 } }] }],
    carencias: [], operadorasSemCarencia: []
  }, { autoPrint: false });
  const [, pagina1, , pagina3] = html.split('<section class="page');
  assert.match(pagina1, /<th>Abrangência<\/th>(<td>Nacional<\/td>){3}<\/tr><tr class="ac[^"]*"><th>Acomodação<\/th><td>Enfermaria<\/td><td>Apartamento<\/td><td>—<\/td><\/tr>/);
  assert.match(pagina3, /<strong>Plano a<\/strong><small class="acm">Enfermaria<\/small>/);
  assert.match(pagina3, /<strong>Plano b<\/strong><small class="acm">Apartamento<\/small>/);
  assert.match(pagina3, /<strong>Plano c<\/strong><\/th>/);
});
