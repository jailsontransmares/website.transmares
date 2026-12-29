import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularTempoDeCasa, renderFichaCompletaHtml } from './rhFichaColaborador.js';

const escapeHtml = (valor = '') => String(valor)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
const hoje = new Date(2026, 11, 29);
const opcoes = { logoUrl: '/logo-exemplo.png', hoje, escapeHtml };

const tecnicos = { id: 'ID-TECNICO', colaborador_id: 'ID-TECNICO', created_by: 'ID-TECNICO', updated_by: 'ID-TECNICO', created_at: 'ID-TECNICO', updated_at: 'ID-TECNICO', criado_em: 'ID-TECNICO' };

const fichaExemplo = {
  colaborador: {
    ...tecnicos, codigo: 'MAT-0042', nome_completo: 'Maria Exemplo Souza', status: 'ativo',
    data_nascimento: '1990-03-15', estado_civil: 'Solteira-EX', telefone_celular: 'TEL-CELULAR',
    email_contato: 'maria@exemplo.test', contato_emergencia_nome: 'NOME-EMERGENCIA', contato_emergencia_telefone: 'TEL-EMERGENCIA',
    endereco_logradouro: 'RUA-EX', endereco_numero: 'NUM-EX', endereco_complemento: 'COMPL-EX', endereco_bairro: 'BAIRRO-EX',
    endereco_cidade: 'CIDADE-EX', endereco_uf: 'UF-EX', endereco_cep: 'CEP-EX',
    observacoes: 'OBS-COLABORADOR', campo_novo: 'VALOR-NOVO'
  },
  documentos: { ...tecnicos, cpf: '00000000000', identidade_numero: 'RG-EX', pis_numero: 'PIS-EX' },
  vinculo: { ...tecnicos, cargo: 'CARGO-EX', departamento: 'SETOR-EX', gestor_responsavel: 'GESTOR-EX', data_admissao: '2022-05-02', remuneracao_valor: 4200, horario_entrada: '08:00-EX' },
  bancarios: { ...tecnicos, banco_nome: 'BANCO-EX', conta: 'CONTA-EX', titular_cpf: '11111111111' },
  dependentes: [{ ...tecnicos, nome_completo: 'DEPENDENTE-EX', parentesco: 'filho', data_nascimento: '2015-01-20', cpf: '22222222222', ativo: true }],
  beneficios: [{ ...tecnicos, nome: 'BENEFICIO-EX', tipo: 'vale_refeicao', operadora_fornecedor: 'OPERADORA-EX', valor_empresa: 500, valor_colaborador: '50.5', inicio_em: '2022-06-01', observacoes: 'OBS-BENEFICIO' }],
  movimentacoes: [{ ...tecnicos, data_efetivacao: '2023-07-10', tipo: 'cargo_funcao', titulo: 'TITULO-MOV', descricao: 'DESC-MOV', dados_anteriores: { cargo: 'CARGO-ANTERIOR' } }],
  ferias: [{ ...tecnicos, periodo_aquisitivo_inicio: '2022-05-02', periodo_aquisitivo_fim: '2023-05-01', inicio_gozo: '2023-08-01', fim_gozo: '2023-08-20', dias_gozo: 20, abono_pecuniario: true, retorno_em: '2023-08-21', status: 'concluida', retorno_resumo: 'RESUMO-FERIAS' }],
  afastamentos: [{ ...tecnicos, tipo: 'atestado', motivo: 'MOTIVO-AFAST', inicio_em: '2024-02-05', previsao_retorno_em: '2024-02-09', retorno_em: '2024-02-10', status: 'encerrado', cid_referencia: 'CID-EX' }],
  ocorrencias: [{ ...tecnicos, data_ocorrencia: '2024-03-03', categoria: 'seguranca', titulo: 'TITULO-OCORRENCIA', status: 'aberta', providencias: 'PROVIDENCIAS-EX' }],
  desligamentos: [{
    ...tecnicos, tipo: 'sem_justa_causa', comunicado_em: '2025-01-02', ultimo_dia_trabalho: '2025-01-31', competencia: 'COMPETENCIA-EX', status: 'rascunho', motivo_resumo: 'MOTIVO-DESLIG',
    rh_checklist_desligamento: [{ ...tecnicos, desligamento_id: 'ID-TECNICO', item_chave: 'exame_demissional', status: 'pendente', observacoes: 'OBS-CHECKLIST' }]
  }]
};

test('tempo de casa', () => {
  assert.equal(calcularTempoDeCasa('2022-05-02', null, hoje), '4 anos e 7 meses');
  assert.equal(calcularTempoDeCasa('2022-05-02', '2023-05-02', hoje), '1 ano');
  assert.equal(calcularTempoDeCasa('2026-12-10', '', hoje), 'menos de 1 mês');
  assert.equal(calcularTempoDeCasa('', null, hoje), '');
});

test('nenhum valor impresso hoje se perde', () => {
  const html = renderFichaCompletaHtml(fichaExemplo, opcoes);
  const valoresEsperados = [
    'MAT-0042', 'Maria Exemplo Souza', '<span class="status">Ativo</span>', '15/03/1990', 'Solteira-EX', 'TEL-CELULAR', 'maria@exemplo.test',
    'NOME-EMERGENCIA', 'TEL-EMERGENCIA', 'RUA-EX', 'NUM-EX', 'COMPL-EX', 'BAIRRO-EX', 'CIDADE-EX', 'UF-EX', 'CEP-EX',
    'OBS-COLABORADOR', 'VALOR-NOVO',
    '000.000.000-00', 'RG-EX', 'PIS-EX',
    'CARGO-EX', 'SETOR-EX', 'GESTOR-EX', '<b>Data de admissão</b><span>02/05/2022</span>', '4 anos e 7 meses', '08:00-EX',
    'BANCO-EX', 'CONTA-EX', '111.111.111-11',
    'DEPENDENTE-EX', 'Filho', '20/01/2015', '222.222.222-22', 'Ativo: Sim',
    'BENEFICIO-EX', 'OPERADORA-EX', '01/06/2022', 'OBS-BENEFICIO',
    '10/07/2023', 'Cargo/função', 'TITULO-MOV', 'DESC-MOV', 'CARGO-ANTERIOR',
    '02/05/2022–01/05/2023', '01/08/2023–20/08/2023', '>20<', '<td>Sim</td>', '21/08/2023', 'Concluída', 'RESUMO-FERIAS',
    'Atestado', 'MOTIVO-AFAST', '05/02/2024', '09/02/2024', '10/02/2024', 'Encerrado', 'CID-EX',
    '03/03/2024', 'Segurança', 'TITULO-OCORRENCIA', 'Aberta', 'PROVIDENCIAS-EX',
    'Sem justa causa', '02/01/2025', '31/01/2025', 'COMPETENCIA-EX', 'Rascunho', 'MOTIVO-DESLIG',
    'Exame demissional: Pendente', 'OBS-CHECKLIST'
  ];
  for (const valor of valoresEsperados) assert.ok(html.includes(valor), valor);
  assert.ok(!html.includes('ID-TECNICO'));
  assert.ok(!html.includes('[object Object]'));
});

test('ficha vazia', () => {
  const html = renderFichaCompletaHtml({ colaborador: { nome_completo: 'Ana' } }, opcoes);
  assert.ok(html.includes('Nenhum registro informado.'));
  assert.doesNotMatch(html, />\s*(undefined|null|NaN)\s*</);
});

test('escapa texto livre', () => {
  const html = renderFichaCompletaHtml({
    colaborador: { nome_completo: '<b>Ana</b> & Cia', observacoes: '<script>x</script> & y' },
    beneficios: [{ nome: 'Plano', observacoes: '<img src=x> & z' }]
  }, opcoes);
  assert.ok(html.includes('&lt;script&gt;x&lt;/script&gt; &amp; y'));
  assert.ok(html.includes('<h1>&lt;b&gt;Ana&lt;/b&gt; &amp; Cia</h1>'));
  assert.ok(html.includes('Observações: &lt;img src=x&gt; &amp; z'));
  assert.ok(!html.includes('<b>Ana</b>'));
  assert.ok(!html.includes('<img src=x>'));
});

test('formata valores', () => {
  const html = renderFichaCompletaHtml(fichaExemplo, opcoes);
  assert.match(html, /R\$\s4\.200,00/);
  assert.ok(html.includes('000.000.000-00'));
  assert.ok(html.includes('<td>Vale-refeição</td>'));
});

test('rótulos das opções com acento', () => {
  const html = renderFichaCompletaHtml({
    colaborador: { nome_completo: 'Ana' },
    dependentes: [{ nome_completo: 'Bia', parentesco: 'conjuge' }],
    afastamentos: [{ tipo: 'licenca_maternidade', status: 'enviado_contabilidade' }],
    desligamentos: [{ tipo: 'termino_contrato', status: 'concluido' }],
    ocorrencias: [{ categoria: 'doenca_ocupacional', status: 'valor_desconhecido' }]
  }, opcoes);
  for (const rotulo of ['Cônjuge', 'Licença-maternidade', 'Enviado à contabilidade', 'Término de contrato', 'Concluído', 'Doença ocupacional', 'Valor desconhecido']) {
    assert.ok(html.includes('<td>' + rotulo + '</td>'), rotulo);
  }
});

test('opções dos selects do cadastro saem como na tela', () => {
  const casos = [
    ['documentos', 'identidade_tipo', 'rg', 'RG'],
    ['vinculo', 'tipo_vinculo', 'clt', 'CLT'],
    ['vinculo', 'situacao', 'experiencia', 'Em experiência'],
    ['vinculo', 'tipo_remuneracao', 'salario', 'Salário'],
    ['vinculo', 'modelo_jornada', 'hibrido', 'Híbrido'],
    ['bancarios', 'tipo_conta', 'corrente', 'Conta corrente'],
    ['bancarios', 'pix_tipo', 'email', 'E-mail']
  ];
  for (const [grupo, chave, valor, rotulo] of casos) {
    const html = renderFichaCompletaHtml({ colaborador: { nome_completo: 'Ana' }, [grupo]: { [chave]: valor } }, opcoes);
    assert.ok(html.includes(`<span>${rotulo}</span>`), chave);
  }
  const html = renderFichaCompletaHtml({
    colaborador: { nome_completo: 'Ana' },
    bancarios: { pix_chave: 'email_de.teste@exemplo.test', banco_nome: 'corrente' },
    desligamentos: [{ tipo: 'acordo', aviso_previo: 'nao_aplicavel' }],
    beneficios: [{ nome: 'Plano', operadora_fornecedor: 'cpf' }]
  }, opcoes);
  assert.ok(html.includes('<span>email_de.teste@exemplo.test</span>'));
  assert.ok(html.includes('<span>corrente</span>'));
  assert.ok(html.includes('<td>cpf</td>'));
  assert.ok(html.includes('Aviso prévio: Não aplicável'));
  assert.ok(html.includes('<th>Operadora / Fornecedor</th>'));
});
