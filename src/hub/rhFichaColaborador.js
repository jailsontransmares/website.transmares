// Ficha cadastral completa do colaborador: monta o HTML de impressão (sem acesso ao navegador).

export const ROTULOS_FICHA_PDF = {
  id: 'Identificador do registro', colaborador_id: 'Identificador do colaborador', codigo: 'Matrícula',
  nome_completo: 'Nome completo', data_nascimento: 'Data de nascimento', estado_civil: 'Estado civil',
  nacionalidade: 'Nacionalidade', naturalidade: 'Naturalidade', nome_pai: 'Nome do pai', nome_mae: 'Nome da mãe',
  sexo: 'Sexo', escolaridade: 'Escolaridade', cor_raca: 'Cor/raça', telefone_celular: 'Telefone celular',
  email_contato: 'E-mail', contato_emergencia_nome: 'Contato de emergência', contato_emergencia_telefone: 'Telefone de emergência',
  endereco_logradouro: 'Logradouro', endereco_numero: 'Número', endereco_complemento: 'Complemento', endereco_bairro: 'Bairro',
  endereco_cidade: 'Cidade', endereco_uf: 'UF', endereco_cep: 'CEP', status: 'Status', observacoes: 'Observações',
  cpf: 'CPF', identidade_tipo: 'Tipo de identidade', identidade_numero: 'Número da identidade',
  identidade_data_emissao: 'Data de emissão', identidade_orgao_emissor: 'Órgão emissor', identidade_uf_emissor: 'UF emissora',
  cnh_categoria: 'Categoria CNH', titulo_eleitor: 'Título de eleitor', zona_eleitoral: 'Zona eleitoral', secao_eleitoral: 'Seção eleitoral',
  ctps_numero: 'Número CTPS', ctps_serie: 'Série CTPS', ctps_data_expedicao: 'Expedição CTPS', ctps_uf: 'UF CTPS',
  pis_numero: 'PIS/NIT', pis_data_cadastro: 'Data de cadastro do PIS', reservista_numero: 'Documento militar',
  reservista_categoria: 'Categoria de reservista', tipo_vinculo: 'Tipo de vínculo', data_admissao: 'Data de admissão',
  data_desligamento: 'Data de desligamento', cargo: 'Cargo', funcao: 'Função', cbo: 'CBO', departamento: 'Setor/Departamento',
  gestor_responsavel: 'Gestor responsável', situacao: 'Situação profissional', tipo_remuneracao: 'Tipo de remuneração',
  remuneracao_valor: 'Remuneração', modelo_jornada: 'Modelo de jornada', carga_horaria_semanal: 'Carga horária semanal',
  horario_entrada: 'Entrada', horario_saida: 'Saída', intervalo_inicio: 'Início do intervalo', intervalo_fim: 'Fim do intervalo',
  dias_trabalho: 'Dias de trabalho', tipo_conta: 'Tipo de conta', banco_codigo: 'Código do banco', banco_nome: 'Banco',
  agencia: 'Agência', conta: 'Conta', conta_digito: 'Dígito da conta', operacao: 'Operação', pix_tipo: 'Tipo de chave PIX',
  pix_chave: 'Chave PIX', titular_nome: 'Titular da conta', titular_cpf: 'CPF do titular', nome: 'Nome',
  data_nascimento: 'Data de nascimento', parentesco: 'Parentesco', ativo: 'Ativo', tipo: 'Tipo', operadora_fornecedor: 'Operadora/Fornecedor',
  valor_empresa: 'Valor empresa', valor_colaborador: 'Valor colaborador', inicio_em: 'Início', fim_em: 'Fim',
  data_efetivacao: 'Data de efetivação', titulo: 'Título', descricao: 'Descrição', dados_anteriores: 'Dados anteriores',
  dados_novos: 'Dados novos', referencia_externa: 'Referência externa', item_chave: 'Item', concluido_em: 'Concluído em',
  periodo_aquisitivo_inicio: 'Início do período aquisitivo', periodo_aquisitivo_fim: 'Fim do período aquisitivo',
  inicio_gozo: 'Início das férias', fim_gozo: 'Fim das férias', dias_gozo: 'Dias de gozo', abono_pecuniario: 'Abono pecuniário',
  retorno_em: 'Retorno em', retorno_resumo: 'Resumo do retorno', divergencia_descricao: 'Descrição da divergência',
  previsao_retorno_em: 'Previsão de retorno', cid_referencia: 'Referência CID', comunicacao_emitida: 'Comunicação emitida',
  data_ocorrencia: 'Data da ocorrência', categoria: 'Categoria', providencias: 'Providências',
  requer_acompanhamento: 'Requer acompanhamento', encerrada_em: 'Encerrada em', motivo_resumo: 'Resumo do motivo',
  comunicado_em: 'Comunicado em', ultimo_dia_trabalho: 'Último dia de trabalho', competencia: 'Competência', aviso_previo: 'Aviso prévio',
  enviado_em: 'Enviado em', retorno_contabilidade: 'Retorno da contabilidade', criado_em: 'Criado em',
  created_at: 'Criado em', updated_at: 'Atualizado em', created_by: 'Criado por (ID)', updated_by: 'Atualizado por (ID)',
  nome_arquivo: 'Arquivo', tipo_documento: 'Tipo de documento', mime_type: 'Tipo do arquivo', tamanho_bytes: 'Tamanho (bytes)',
  data_referencia: 'Data de referência', data_validade: 'Data de validade', retencao_ate: 'Retenção até',
  versao_atual: 'Versão', origem: 'Origem', status: 'Status', descartado_motivo: 'Motivo do descarte',
  descartado_drive_at: 'Descarte no Drive em', rh_checklist_desligamento: 'Checklist de desligamento',
  rh_arquivos_colaboradores_versoes: 'Histórico de versões'
};

export function valorFichaPdf(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não';
  if (typeof valor === 'object') return JSON.stringify(valor, null, 2);
  const texto = String(valor);
  const data = texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/);
  if (data) return `${data[3]}/${data[2]}/${data[1]}${data[4] ? ` ${data[4]}` : ''}`;
  return texto;
}

export function rotuloFichaPdf(chave) {
  if (ROTULOS_FICHA_PDF[chave]) return ROTULOS_FICHA_PDF[chave];
  return String(chave).replaceAll('_', ' ').replace(/\b\p{L}/gu, letra => letra.toLocaleUpperCase('pt-BR'));
}

const CAMPOS_OCULTOS = ['id', 'colaborador_id', 'codigo', 'created_by', 'updated_by', 'created_at', 'updated_at', 'criado_em'];
const CAMPOS_BRL = ['valor_empresa', 'valor_colaborador', 'remuneracao_valor'];
const CAMPOS_CPF = ['cpf', 'titular_cpf'];
const CAMPOS_OPCAO = [
  'tipo', 'categoria', 'status', 'parentesco', 'identidade_tipo', 'tipo_vinculo', 'situacao', 'tipo_remuneracao',
  'modelo_jornada', 'tipo_conta', 'pix_tipo', 'aviso_previo'
];
// Valores dos campos de opção que precisam de acento ou outra grafia.
const ROTULOS_OPCOES = {
  // benefícios e movimentações
  vale_transporte: 'Vale-transporte', vale_refeicao: 'Vale-refeição', vale_alimentacao: 'Vale-alimentação',
  plano_saude: 'Plano de saúde', seguro_vida: 'Seguro de vida', auxilio: 'Auxílio',
  admissao: 'Admissão', cargo_funcao: 'Cargo/função', remuneracao: 'Remuneração', beneficio: 'Benefício',
  dados_bancarios: 'Dados bancários', situacao: 'Situação', promocao: 'Promoção',
  // afastamentos, ocorrências e desligamentos
  atestado_medico: 'Atestado médico', doenca_ocupacional: 'Doença ocupacional', acidente_trabalho: 'Acidente de trabalho',
  licenca_maternidade: 'Licença-maternidade', licenca_paternidade: 'Licença-paternidade', seguranca: 'Segurança',
  pedido_colaborador: 'Pedido do colaborador', iniciativa_empresa: 'Iniciativa da empresa', termino_contrato: 'Término de contrato',
  // status
  pendente_envio: 'Pendente de envio', enviado_contabilidade: 'Enviado à contabilidade',
  confirmado_contabilidade: 'Confirmado pela contabilidade', nao_aplicavel: 'Não aplicável',
  concluido: 'Concluído', concluida: 'Concluída',
  // selects do cadastro (mesmos rótulos da tela)
  ativo: 'Ativo', inativo: 'Inativo', rg: 'RG', cnh: 'CNH', clt: 'CLT', estagio: 'Estágio', socio: 'Sócio', temporario: 'Temporário',
  experiencia: 'Em experiência', afastado: 'Afastado', desligado: 'Desligado', salario: 'Salário', pro_labore: 'Pró-labore',
  honorario: 'Honorário', flexivel: 'Flexível', hibrido: 'Híbrido', corrente: 'Conta corrente', poupanca: 'Poupança',
  pagamento: 'Conta de pagamento', cpf: 'CPF', email: 'E-mail', telefone: 'Telefone', aleatoria: 'Aleatória',
  nao_definido: 'Não definido', jornada: 'Jornada', outro: 'Outro', outros: 'Outros',
  // parentesco (texto livre no cadastro)
  conjuge: 'Cônjuge', companheiro: 'Companheiro', companheira: 'Companheira', mae: 'Mãe', irmao: 'Irmão', irma: 'Irmã'
};
const CAMPOS_ENDERECO = ['endereco_logradouro', 'endereco_numero', 'endereco_complemento', 'endereco_bairro', 'endereco_cidade', 'endereco_uf', 'endereco_cep'];
const CAMPOS_CONTATO_PAINEL = ['telefone_celular', 'email_contato', 'contato_emergencia_nome', 'contato_emergencia_telefone'];
const CAMPOS_VINCULO_PAINEL = ['cargo', 'departamento', 'gestor_responsavel', 'data_admissao'];
const SEM_REGISTRO = '<p class="vazio">Nenhum registro informado.</p>';

const preenchido = valor => valor !== null && valor !== undefined && valor !== '';

function humanizar(valor) {
  const texto = String(valor).replaceAll('_', ' ');
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

function rotuloOpcao(valor) {
  return ROTULOS_OPCOES[String(valor).toLocaleLowerCase('pt-BR')] || humanizar(valor);
}

function formatar(chave, valor) {
  if (!preenchido(valor)) return '';
  if (CAMPOS_BRL.includes(chave) && Number.isFinite(Number(valor))) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor));
  }
  if (CAMPOS_CPF.includes(chave)) {
    const numeros = String(valor).replace(/\D/g, '');
    if (numeros.length === 11) return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (CAMPOS_OPCAO.includes(chave)) return rotuloOpcao(valor);
  return valorFichaPdf(valor);
}

export function calcularTempoDeCasa(admissao, desligamento, hoje) {
  const partes = data => String(data || '').match(/^(\d{4})-(\d{2})-(\d{2})/)?.slice(1).map(Number);
  const inicio = partes(admissao);
  if (!inicio) return '';
  const [anoFim, mesFim, diaFim] = partes(desligamento) || [hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate()];
  const [ano, mes, dia] = inicio;
  const total = (anoFim - ano) * 12 + (mesFim - mes) - (diaFim < dia ? 1 : 0);
  if (total < 0) return '';
  const anos = Math.floor(total / 12);
  const meses = total % 12;
  return [
    anos ? `${anos} ${anos === 1 ? 'ano' : 'anos'}` : '',
    meses ? `${meses} ${meses === 1 ? 'mês' : 'meses'}` : ''
  ].filter(Boolean).join(' e ') || 'menos de 1 mês';
}

// Item do checklist sai como "item: status"; os demais dados preenchidos vão entre parênteses.
function descreverChecklist(itens) {
  return (Array.isArray(itens) ? itens : []).map(item => {
    const extras = Object.entries(item || {})
      .filter(([chave, valor]) => !['item_chave', 'status', 'desligamento_id', ...CAMPOS_OCULTOS].includes(chave) && preenchido(valor))
      .map(([chave, valor]) => `${rotuloFichaPdf(chave)}: ${formatar(chave, valor)}`);
    const principal = [
      preenchido(item?.item_chave) ? humanizar(item.item_chave) : '',
      formatar('status', item?.status)
    ].filter(Boolean).join(': ');
    return extras.length ? `${principal} (${extras.join('; ')})` : principal;
  }).filter(Boolean).join('; ');
}

function camposVisiveis(registro, usados = []) {
  return Object.entries(registro || {})
    .filter(([chave, valor]) => chave !== 'rh_colaboradores' && !CAMPOS_OCULTOS.includes(chave) && !usados.includes(chave) && preenchido(valor));
}

function iniciais(nome) {
  const palavras = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!palavras.length) return '';
  const escolhidas = palavras.length > 1 ? [palavras[0], palavras.at(-1)] : palavras;
  return escolhidas.map(palavra => Array.from(palavra)[0]).join('').toLocaleUpperCase('pt-BR');
}

const ESTILOS = `
  @page{size:A4;margin:0}
  *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{width:210mm;margin:0;background:#fff;color:#0B172A;font:10px/1.4 "Inter",ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;overflow-wrap:anywhere}
  .painel{position:fixed;top:0;left:0;bottom:0;width:56mm;background:#1F3676}
  .painel,.painel-primeira{color:#fff}
  .painel-topo{padding:10mm 7mm 5mm;text-align:center}
  .logo{display:block;max-width:100%;max-height:18mm;margin:0 auto 7mm;padding:2mm 3mm;background:#fff;border-radius:2mm}
  .iniciais{width:26mm;height:26mm;margin:0 auto 4mm;border:2px solid #294895;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700}
  .painel-topo h1{margin:0 0 2mm;font-size:14px;line-height:1.3}
  .painel-topo p{margin:0 0 2mm;font-size:9px}
  .status{display:inline-block;padding:1px 9px;border:1px solid #fff;border-radius:99px;font-size:8px;font-weight:700}
  .painel-primeira{position:absolute;top:0;left:0;width:56mm;z-index:1}
  .painel-primeira>.painel-topo{visibility:hidden}
  .painel-bloco{margin:0 7mm 4mm;padding-top:3mm;border-top:1px solid #294895}
  .painel-bloco h2{margin:0 0 2mm;font-size:8px;letter-spacing:.5px;text-transform:uppercase}
  .painel-bloco div{margin-bottom:2mm}
  .painel-bloco b{display:block;font-size:6.5px;text-transform:uppercase;opacity:.75}
  .painel-bloco span{font-size:8.5px}
  table{width:100%;border-collapse:collapse;table-layout:fixed}
  .conteudo{width:154mm;margin-left:56mm}
  .conteudo>thead>tr>td,.conteudo>tfoot>tr>td{height:10mm;padding:0}
  .conteudo>tbody>tr>td{padding:0 9mm;vertical-align:top}
  .cabecalho{margin-bottom:5mm;padding-bottom:2mm;border-bottom:2px solid #294895}
  .cabecalho strong{display:block;color:#1F3676;font-size:11px}
  .cabecalho small{color:#526273;font-size:8px}
  section{margin-bottom:5mm}
  section>h2{margin:0 0 2mm;padding-bottom:1mm;border-bottom:1px solid #294895;color:#1F3676;font-size:9px;letter-spacing:.35px;text-transform:uppercase;break-after:avoid}
  .campos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2mm 3mm}
  .campo{min-width:0;break-inside:avoid}
  .campo b{display:block;color:#64748B;font-size:6.5px;text-transform:uppercase}
  .campo span{font-size:8.5px;white-space:pre-wrap}
  .campo.largo{grid-column:1/-1}
  .registros th{padding:1mm;border-bottom:1px solid #294895;color:#64748B;font-size:6px;text-align:left;text-transform:uppercase;vertical-align:bottom}
  .registros td{padding:1mm;font-size:8px;vertical-align:top;white-space:pre-wrap}
  .registros tbody{border-bottom:1px solid #D8E0EF;break-inside:avoid}
  tr,.evento,.assinaturas{break-inside:avoid}
  .detalhe{color:#475569;font-size:7.5px;white-space:pre-wrap}
  .registros .detalhe{padding-top:0}
  .evento{margin-left:1mm;padding:0 0 3mm 4mm;border-left:2px solid #294895;font-size:8.5px}
  .evento time{display:block;color:#64748B;font-size:7.5px}
  .evento strong{display:block;color:#1F3676}
  .evento p{margin:0;white-space:pre-wrap}
  .vazio{margin:0;color:#64748B;font-size:8px;font-style:italic}
  .assinaturas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8mm;padding-top:12mm}
  .assinaturas div{padding-top:1mm;border-top:1px solid #0B172A;font-size:8px;text-align:center}
`;

export function renderFichaCompletaHtml(ficha, { logoUrl, hoje, escapeHtml }) {
  const colaborador = ficha?.colaborador || {};
  const vinculo = ficha?.vinculo || {};
  const nome = colaborador.nome_completo || 'Colaborador';
  const titulo = 'FICHA CADASTRAL COMPLETA DO COLABORADOR';

  const campo = (rotulo, texto, largo = false) =>
    `<div class="campo${largo ? ' largo' : ''}"><b>${escapeHtml(rotulo)}</b><span>${escapeHtml(texto)}</span></div>`;

  const secao = (nomeSecao, corpo) => `<section><h2>${escapeHtml(nomeSecao)}</h2>${corpo || SEM_REGISTRO}</section>`;

  const secaoCampos = (nomeSecao, registro, usados = []) => {
    let enderecoIncluido = false;
    const campos = camposVisiveis(registro, usados).map(([chave, valor]) => {
      if (chave.startsWith('endereco_')) {
        if (enderecoIncluido) return '';
        enderecoIncluido = true;
        return campo('Endereço', montarEndereco(registro), true);
      }
      const texto = formatar(chave, valor);
      return campo(rotuloFichaPdf(chave), texto, ['observacoes', 'descricao'].includes(chave) || texto.length > 60);
    }).join('');
    return secao(nomeSecao, campos && `<div class="campos">${campos}</div>`);
  };

  const detalhes = (registro, usados) => camposVisiveis(registro, usados)
    .map(([chave, valor]) => {
      const texto = chave === 'rh_checklist_desligamento' ? descreverChecklist(valor) : formatar(chave, valor);
      return texto && `${escapeHtml(rotuloFichaPdf(chave))}: ${escapeHtml(texto)}`;
    })
    .filter(Boolean).join(' · ');

  const listar = registros => (Array.isArray(registros) ? registros : registros ? [registros] : [])
    .filter(registro => camposVisiveis(registro).length);

  const coluna = (chave, rotulo = rotuloFichaPdf(chave)) => ({ rotulo, chaves: [chave], texto: registro => formatar(chave, registro[chave]) });
  const colunaPeriodo = (rotulo, inicio, fim) => ({
    rotulo,
    chaves: [inicio, fim],
    texto: registro => {
      const de = formatar(inicio, registro[inicio]);
      const ate = formatar(fim, registro[fim]);
      if (de && ate) return `${de}–${ate}`;
      return de ? `desde ${de}` : ate && `até ${ate}`;
    }
  });

  const secaoTabela = (nomeSecao, registros, colunas) => {
    const usados = colunas.flatMap(item => item.chaves);
    const corpo = listar(registros).map(registro => {
      const detalhe = detalhes(registro, usados);
      return `<tbody><tr>${colunas.map(item => `<td>${escapeHtml(item.texto(registro) || '')}</td>`).join('')}</tr>${detalhe ? `<tr><td class="detalhe" colspan="${colunas.length}">${detalhe}</td></tr>` : ''}</tbody>`;
    }).join('');
    return secao(nomeSecao, corpo && `<table class="registros"><thead><tr>${colunas.map(item => `<th>${escapeHtml(item.rotulo)}</th>`).join('')}</tr></thead>${corpo}</table>`);
  };

  const linhaDoTempo = registros => secao('Movimentações e alterações', listar(registros).map(registro => {
    const data = formatar('data_efetivacao', registro.data_efetivacao);
    const tipo = formatar('tipo', registro.tipo);
    const nomeMovimento = formatar('titulo', registro.titulo);
    const descricao = formatar('descricao', registro.descricao);
    const detalhe = detalhes(registro, ['data_efetivacao', 'tipo', 'titulo', 'descricao']);
    return `<div class="evento">${data ? `<time>${escapeHtml(data)}</time>` : ''}<strong>${escapeHtml([tipo, nomeMovimento].filter(Boolean).join(' · '))}</strong>${descricao ? `<p>${escapeHtml(descricao)}</p>` : ''}${detalhe ? `<div class="detalhe">${detalhe}</div>` : ''}</div>`;
  }).join(''));

  function montarEndereco(registro) {
    const chaves = [...CAMPOS_ENDERECO, ...Object.keys(registro).filter(chave => chave.startsWith('endereco_') && !CAMPOS_ENDERECO.includes(chave))];
    const partes = Object.fromEntries(chaves.map(chave => [chave, formatar(chave, registro[chave])]));
    partes.endereco_cidade = [partes.endereco_cidade, partes.endereco_uf].filter(Boolean).join(' - ');
    partes.endereco_uf = '';
    if (partes.endereco_cep) partes.endereco_cep = `CEP ${partes.endereco_cep}`;
    return chaves.map(chave => partes[chave]).filter(Boolean).join(', ');
  }

  const status = formatar('status', colaborador.status);
  const cargo = formatar('cargo', vinculo.cargo);
  const topoPainel = `<div class="painel-topo">${logoUrl ? `<img class="logo" src="${escapeHtml(logoUrl)}" alt="Transmares">` : ''}<div class="iniciais">${escapeHtml(iniciais(colaborador.nome_completo))}</div><h1>${escapeHtml(nome)}</h1>${cargo ? `<p>${escapeHtml(cargo)}</p>` : ''}${status ? `<span class="status">${escapeHtml(status)}</span>` : ''}</div>`;

  const blocoPainel = (nomeBloco, itens) => {
    const corpo = itens.filter(([, texto]) => texto)
      .map(([rotulo, texto]) => `<div><b>${escapeHtml(rotulo)}</b><span>${escapeHtml(texto)}</span></div>`).join('');
    return corpo ? `<div class="painel-bloco"><h2>${escapeHtml(nomeBloco)}</h2>${corpo}</div>` : '';
  };
  const doColaborador = chave => [rotuloFichaPdf(chave), formatar(chave, colaborador[chave])];
  const doVinculo = chave => [rotuloFichaPdf(chave), formatar(chave, vinculo[chave])];
  const contato = blocoPainel('Contato', CAMPOS_CONTATO_PAINEL.map(doColaborador));
  const resumoVinculo = blocoPainel('Vínculo', [
    [rotuloFichaPdf('codigo'), formatar('codigo', colaborador.codigo)],
    ...['departamento', 'gestor_responsavel', 'data_admissao'].map(doVinculo),
    ['Tempo de casa', calcularTempoDeCasa(vinculo.data_admissao, vinculo.data_desligamento, hoje)]
  ]);

  const conteudo = [
    secaoCampos('Dados pessoais', colaborador, ['nome_completo', 'status', ...CAMPOS_CONTATO_PAINEL]),
    secaoCampos('Documentos', ficha?.documentos),
    secaoCampos('Contrato e jornada', vinculo, CAMPOS_VINCULO_PAINEL),
    secaoCampos('Dados bancários', ficha?.bancarios),
    secaoTabela('Dependentes', ficha?.dependentes, ['nome_completo', 'parentesco', 'data_nascimento', 'cpf'].map(chave => coluna(chave))),
    secaoTabela('Benefícios', ficha?.beneficios, ['nome', 'tipo', 'operadora_fornecedor', 'valor_empresa', 'valor_colaborador', 'inicio_em']
      .map(chave => coluna(chave, chave === 'operadora_fornecedor' ? 'Operadora / Fornecedor' : undefined))),
    linhaDoTempo(ficha?.movimentacoes),
    secaoTabela('Férias', ficha?.ferias, [
      colunaPeriodo('Período aquisitivo', 'periodo_aquisitivo_inicio', 'periodo_aquisitivo_fim'),
      colunaPeriodo('Gozo', 'inicio_gozo', 'fim_gozo'),
      ...['dias_gozo', 'abono_pecuniario', 'retorno_em', 'status'].map(chave => coluna(chave))
    ]),
    secaoTabela('Afastamentos', ficha?.afastamentos, ['tipo', 'motivo', 'inicio_em', 'previsao_retorno_em', 'retorno_em', 'status'].map(chave => coluna(chave))),
    secaoTabela('Ocorrências', ficha?.ocorrencias, ['data_ocorrencia', 'categoria', 'titulo', 'status'].map(chave => coluna(chave))),
    secaoTabela('Desligamentos', ficha?.desligamentos, ['tipo', 'comunicado_em', 'ultimo_dia_trabalho', 'competencia', 'status'].map(chave => coluna(chave)))
  ].join('');

  const dataEmissao = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(hoje);

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(titulo)} - ${escapeHtml(nome)}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"><style>${ESTILOS}</style></head><body><aside class="painel">${topoPainel}</aside><div class="painel-primeira"><div class="painel-topo" aria-hidden="true">${topoPainel.slice('<div class="painel-topo">'.length)}${contato}${resumoVinculo}</div><table class="conteudo"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td><header class="cabecalho"><strong>${escapeHtml(titulo)}</strong><small>Transmares · RH &amp; DP · Emitida em ${escapeHtml(dataEmissao)}</small></header>${conteudo}<footer class="assinaturas"><div>Responsável pelo cadastro</div><div>Assinatura do colaborador</div></footer></td></tr></tbody></table><script>window.addEventListener('load',()=>document.fonts.ready.then(()=>setTimeout(()=>window.print(),150)));</script></body></html>`;
}
