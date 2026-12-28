// Proposta do Simulador Saúde: helpers puros e o HTML impresso (A4 paisagem, 3 páginas).
// `proposalHtml` (simuladorSaudeCotacao.js) monta o modelo a partir da cotação e chama `renderPropostaHtml`.
import { normalizeCoparticipacaoTable } from './simuladorSaudeCoparticipacao.js';
import { normalizeCarenciaTable } from './simuladorSaudeCarencias.js';

const FAIXAS_COMPACTAS = 4; // a partir de 4 faixas a página 1 entra em modo compacto
const VIDAS_COMPACTAS = 9; // de 9 a 15 vidas a página 3 entra em modo compacto
const VIDAS_POR_PAGINA = 15; // acima disso a tabela por família pode continuar na página seguinte
const MARCOS_POR_LINHA = 7;

function esc(value = '') {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
function semAcento(value = '') {
  return String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
function valor(value) {
  if (!Number.isFinite(value)) return '<span class="inc">—</span>';
  return `<span class="cur">R$</span> ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function plural(n, um, varios) { return `${n} ${n === 1 ? um : varios}`; }

// ---------- helpers de texto ----------

const CONECTIVOS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
// Primeiro nome, iniciais do meio e último sobrenome; tira iniciais do fim até caber.
export function abreviarNome(nome, max = 22) {
  const texto = String(nome || '').trim().replace(/\s+/g, ' ');
  if (texto.length <= max) return texto;
  const palavras = texto.split(' ');
  if (palavras.length < 2) return texto;
  const primeiro = palavras[0];
  const ultimo = palavras[palavras.length - 1];
  const meio = palavras.slice(1, -1).filter(p => !CONECTIVOS.has(p.toLowerCase())).map(p => `${p[0].toUpperCase()}.`);
  while (meio.length) {
    const tentativa = [primeiro, ...meio, ultimo].join(' ');
    if (tentativa.length <= max) return tentativa;
    meio.pop();
  }
  return `${primeiro} ${ultimo}`;
}

const SUFIXOS_EMPRESA = /\b(ltda|ltd|me|epp|eireli|s\/?a|s\.a\.?|mei|ss)\.?$/i;
function tituloPalavra(palavra) {
  if (CONECTIVOS.has(palavra.toLowerCase())) return palavra.toLowerCase();
  return palavra.charAt(0).toLocaleUpperCase('pt-BR') + palavra.slice(1).toLocaleLowerCase('pt-BR');
}
export function tituloNome(texto) {
  return String(texto || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean).map(tituloPalavra).join(' ');
}
// "G CONSTRUCOES LTDA" → "G Construcoes"; pessoa física → primeiro nome.
export function nomeCurtoCliente(nome, individual = false) {
  let texto = String(nome || '').trim().replace(/\s+/g, ' ');
  if (!texto) return '';
  if (individual) return tituloPalavra(texto.split(' ')[0]);
  for (let i = 0; i < 3 && SUFIXOS_EMPRESA.test(texto); i += 1) texto = texto.replace(SUFIXOS_EMPRESA, '').replace(/[\s,.-]+$/, '');
  return tituloNome(texto || nome);
}

export function formatarTelefone(valorTelefone) {
  const digitos = String(valorTelefone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (digitos.length === 11) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  if (digitos.length === 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  return String(valorTelefone || '').trim();
}

export function rotuloFaixa(faixa) {
  const texto = String(faixa || '');
  if (/\+$/.test(texto)) return `${texto.replace('+', '')} anos ou mais`;
  return `${texto.replace('-', '–')} anos`;
}
function faixaCurta(faixa) { return String(faixa || '—').replace('-', '–'); }

// ---------- coparticipação ----------

// Cada linha da tabela livre vira uma célula: o procedimento é o rótulo, as demais colunas o valor.
export function celulasCoparticipacao(value) {
  if (value == null || value === '') return [];
  const tabela = normalizeCoparticipacaoTable(value);
  const colunaProcedimento = tabela.colunas.find(coluna => coluna.id === 'procedimento' || /procedimento/i.test(coluna.label)) || tabela.colunas[0];
  const outras = tabela.colunas.filter(coluna => coluna !== colunaProcedimento);
  return tabela.linhas.map(linha => {
    let rotulo = String(linha.celulas[colunaProcedimento?.id] ?? '').trim();
    let texto = outras.map(coluna => String(linha.celulas[coluna.id] ?? '').trim()).filter(Boolean).join(' · ');
    if (!texto && rotulo.includes(':')) {
      const [antes, ...depois] = rotulo.split(':');
      rotulo = antes.trim();
      texto = depois.join(':').trim();
    }
    return { rotulo, valor: texto };
  }).filter(celula => celula.rotulo || celula.valor);
}

// ---------- carências ----------

const MARCOS = [
  { chave: 'urgencia', rotulo: 'Urgência e emergência', teste: /urgenc|emergenc/ },
  { chave: 'parto', rotulo: 'Parto', teste: /parto/ },
  { chave: 'preexistente', rotulo: 'Doença pré-existente', teste: /pre[\s-]?exist|lesao|\bdlp\b|\bcpt\b|cobertura parcial/ },
  { chave: 'internacao', rotulo: 'Internação e exames complexos', teste: /internac|cirurg|complex|alta complexidade|hospital/ },
  { chave: 'consultas', rotulo: 'Consultas e exames simples', teste: /consult|exames? simples|eletiv|exames? basic|simples/ }
];
const ORDEM_MARCOS = ['urgencia', 'consultas', 'internacao', 'parto', 'preexistente'];

export function classificarCarencia(regra) {
  const texto = semAcento(regra);
  const marco = MARCOS.find(item => item.teste.test(texto));
  if (marco) return { chave: marco.chave, rotulo: marco.rotulo };
  return { chave: `texto:${texto}`, rotulo: String(regra || '').trim() || 'Outros' };
}

export function prazoEmHoras(prazo) {
  const texto = semAcento(prazo);
  const match = texto.match(/(\d+(?:[.,]\d+)?)\s*(h|hora|dia|mes|ano)/);
  if (!match) return Number.POSITIVE_INFINITY;
  const numero = Number(match[1].replace(',', '.'));
  const fator = { h: 1, hora: 1, dia: 24, mes: 720, ano: 8640 }[match[2]];
  return numero * fator;
}

// operadoras: [{ chave, ...dados para o logo, carencias }] → marcos ordenados para a linha do tempo.
export function montarLinhaDoTempo(operadoras) {
  const comDados = operadoras.map(operadora => ({
    operadora,
    linhas: normalizeCarenciaTable(operadora.carencias).linhas
      .map(linha => ({ regra: linha.celulas.regra.trim(), prazo: linha.celulas.prazo.trim() }))
      .filter(linha => linha.regra || linha.prazo)
  })).filter(item => item.linhas.length);
  const total = operadoras.length; // "todas" só quando nenhuma operadora da proposta ficou de fora
  const marcos = new Map();
  comDados.forEach(({ operadora, linhas }) => {
    const vistos = new Set();
    linhas.forEach(linha => {
      const { chave, rotulo } = classificarCarencia(linha.regra);
      if (vistos.has(chave)) return; // uma operadora conta uma vez por marco (o primeiro prazo cadastrado)
      vistos.add(chave);
      if (!marcos.has(chave)) marcos.set(chave, { chave, rotulo, prazos: new Map() });
      const horas = prazoEmHoras(linha.prazo); // "24h" e "24 horas" contam como o mesmo prazo
      const chavePrazo = Number.isFinite(horas) ? `h:${horas}` : (semAcento(linha.prazo) || 'consultar');
      const marco = marcos.get(chave);
      if (!marco.prazos.has(chavePrazo)) marco.prazos.set(chavePrazo, { prazo: linha.prazo || 'consultar', horas: prazoEmHoras(linha.prazo), operadoras: [] });
      marco.prazos.get(chavePrazo).operadoras.push(operadora);
    });
  });
  const ordemCanonica = chave => { const indice = ORDEM_MARCOS.indexOf(chave); return indice < 0 ? ORDEM_MARCOS.length : indice; };
  return [...marcos.values()].map(marco => {
    const prazos = [...marco.prazos.values()].sort((a, b) => a.horas - b.horas).map(item => ({
      prazo: item.prazo,
      semPrazo: !Number.isFinite(item.horas),
      todas: total > 1 && item.operadoras.length === total,
      operadoras: item.operadoras
    }));
    return { chave: marco.chave, rotulo: marco.rotulo, prazos, horas: Math.min(...prazos.map(item => prazoEmHoras(item.prazo))) };
  }).sort((a, b) => (a.horas - b.horas) || (ordemCanonica(a.chave) - ordemCanonica(b.chave)))
    .map(({ horas, ...marco }) => marco);
}

// ---------- faixas ----------

// vidas: [{ faixa }] → [{ faixa, vidas }] na ordem de `ordem`.
export function agruparFaixas(vidas, ordem) {
  const contagem = new Map();
  vidas.forEach(vida => { if (vida.faixa) contagem.set(vida.faixa, (contagem.get(vida.faixa) || 0) + 1); });
  return ordem.filter(faixa => contagem.has(faixa)).map(faixa => ({ faixa, vidas: contagem.get(faixa) }));
}

// ---------- render ----------

function logoOperadora(operadora, classe = '') {
  const nome = operadora?.nome || 'Operadora';
  if (operadora?.logoUrl) return `<img class="oplogo ${classe}" src="${esc(operadora.logoUrl)}" alt="${esc(nome)}">`;
  return `<span class="opmono ${classe}" style="background:${esc(operadora?.cor || '#4f6d9a')}" title="${esc(nome)}">${esc(operadora?.monograma || nome.charAt(0).toUpperCase())}</span><span class="opname ${classe}">${esc(nome)}</span>`;
}
function cabecalhoPlano(plano) {
  return `<span class="opbox">${logoOperadora(plano.operadora)}</span><strong>${esc(plano.nome)}</strong>`;
}

function topo(modelo, titulo, subtitulo, pagina) {
  const { corretora, consultor } = modelo;
  const marca = corretora.logoUrl
    ? `<img class="broker-logo" src="${esc(corretora.logoUrl)}" alt="${esc(corretora.nome)}" onerror="this.outerHTML='<div class=&quot;logo&quot;>${esc(corretora.nome)}</div>'">`
    : `<div class="logo">${esc(corretora.nome)}</div>`;
  const contato = pagina === 1
    ? `Emitida em ${esc(modelo.emitidaEm)}${consultor?.nome ? `<div class="consultor">Seu consultor: <strong>${esc(consultor.nome)}</strong>${consultor.telefone ? `<br>WhatsApp ${esc(formatarTelefone(consultor.telefone))}` : ''}</div>` : ''}`
    : `Página ${pagina} de 3`;
  const eyebrow = pagina === 1
    ? `Proposta de plano de saúde${modelo.codigo ? ` · Cotação #${esc(modelo.codigo)}` : ''}`
    : `Proposta para ${esc(modelo.cliente.nomeCurto || modelo.cliente.nome || 'o cliente')}${modelo.codigo ? ` · Cotação #${esc(modelo.codigo)}` : ''}`;
  return `<div class="top"><div><div class="eyebrow">${eyebrow}</div><h1>${titulo}</h1>${subtitulo ? `<div class="sub">${subtitulo}</div>` : ''}</div><div class="broker">${marca}${contato}</div></div>`;
}

function rodape(modelo, texto, pagina) {
  const { corretora } = modelo;
  const linhaUm = [corretora.razaoSocial ? `<b>${esc(corretora.razaoSocial)}</b>` : '', corretora.cnpj ? `CNPJ ${esc(corretora.cnpj)}` : ''].filter(Boolean).join(' · ');
  const linhaDois = [corretora.telefone, corretora.whatsapp && `WhatsApp ${corretora.whatsapp}`, corretora.site].filter(Boolean).map(esc).join(' · ');
  return `<div class="foot"><span>${texto}</span><span class="foot-r">${linhaUm}${linhaUm ? '<br>' : ''}${linhaDois}${linhaDois ? ' · ' : ''}${pagina}/3</span></div>`;
}

const AVISO = 'Proposta indicativa, sem valor de oferta vinculante. Valores estimados pela faixa etária de cada beneficiário e pela tabela vigente da operadora; podem mudar sem aviso prévio. A aceitação depende da análise da operadora. Rede, carências e condições variam por região e contrato.';

const GRUPOS = [
  { id: 'c', classe: 'copart', titulo: 'Com coparticipação', p1: 'Você paga uma parte quando usa consultas, exames e internações.', p2: 'Além da mensalidade, você paga uma parte do procedimento quando usa o plano.' },
  { id: 's', classe: 'nocopart', titulo: 'Sem coparticipação', p1: 'Você não paga nada a mais quando usa o plano.', p2: 'Você paga só a mensalidade.' }
];

function paginaComparacao(modelo) {
  const { cliente, planos, faixas, planoAtual } = modelo;
  const denso = faixas.length >= FAIXAS_COMPACTAS;
  const fatos = [
    cliente.nome ? `<b>${esc(cliente.nomeExibicao)}</b>` : '',
    cliente.cnpj ? `CNPJ ${esc(cliente.cnpj)}` : '',
    cliente.cidade ? esc(cliente.cidade) : '',
    `<b>${plural(cliente.vidas, 'vida', 'vidas')}</b> (${plural(cliente.titulares, 'titular', 'titulares')}, ${plural(cliente.dependentes, 'dependente', 'dependentes')})`,
    cliente.tipo ? esc(cliente.tipo) : '',
    cliente.vigencia ? `Início da vigência em ${esc(cliente.vigencia)}` : '<span class="tbd">Início da vigência a definir</span>'
  ].filter(Boolean).join(' · ');
  const atual = planoAtual ? `<div class="current"><span class="cur-label">Seu plano atual</span><strong>${esc([planoAtual.operadora, planoAtual.plano].filter(Boolean).join(' · ') || 'Plano atual')}</strong><span class="cur-meta"><span class="cur-lives">${plural(cliente.vidas, 'vida', 'vidas')}</span>${cliente.tipo ? ` · ${esc(cliente.tipo)}` : ''} · ${planoAtual.coparticipacao ? 'com' : 'sem'} coparticipação · valor informado da fatura</span><span class="cur-price">${Number.isFinite(planoAtual.valor) ? `${valor(planoAtual.valor)}<small>/mês</small>` : '<small>valor não informado</small>'}</span></div>` : '';
  const grupos = GRUPOS.map(grupo => {
    const lista = planos.filter(plano => plano.grupo === grupo.id);
    if (!lista.length) return '';
    let zebra = 0;
    const z = () => (zebra++ % 2 === 0 ? ' z' : '');
    const linhas = [
      `<tr class="ab${z()}"><th>Abrangência</th>${lista.map(plano => `<td>${esc(plano.abrangencia || '—')}</td>`).join('')}</tr>`,
      `<tr class="ac${z()}"><th>Acomodação</th>${lista.map(plano => `<td>${esc(plano.acomodacao || '—')}</td>`).join('')}</tr>`,
      ...faixas.map(({ faixa, vidas }) => `<tr class="band${z()}"><th>${esc(rotuloFaixa(faixa))} <span class="hint">${plural(vidas, 'vida', 'vidas')}</span></th>${lista.map(plano => `<td>${valor(plano.precosFaixa[faixa])}</td>`).join('')}</tr>`),
      `<tr class="total"><th>Total mensal <span class="hint">${plural(cliente.vidas, 'vida', 'vidas')}</span></th>${lista.map(plano => `<td>${Number.isFinite(plano.total) ? valor(plano.total) : '<span class="inc">Cotação incompleta</span>'}</td>`).join('')}</tr>`
    ];
    return `<section class="grp ${grupo.classe}"><div class="grp-head"><h3><i></i>${grupo.titulo}</h3><p>${grupo.p1}</p></div><table class="gt"><colgroup><col style="width:20%"><col span="${lista.length}"></colgroup><thead><tr><th></th>${lista.map(plano => `<th>${cabecalhoPlano(plano)}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></section>`;
  }).join('');
  const titulo = cliente.nomeCurto ? `${esc(cliente.nomeCurto)}, estas são as suas opções` : 'Estas são as suas opções';
  const sub = `Comparamos ${plural(modelo.totalOperadoras, 'operadora', 'operadoras')} para ${cliente.vidas === 1 ? 'a vida informada' : `as ${cliente.vidas} vidas informadas`}. Valores mensais para todas as vidas, já com IOF.`;
  return `<section class="page p1${denso ? ' dense' : ''}">${topo(modelo, titulo, sub, 1)}<div class="facts-line">${fatos}</div><div class="groups">${atual}${grupos}</div><div class="fill"></div>${rodape(modelo, AVISO, 1)}</section>`;
}

function paginaFuncionamento(modelo) {
  const { planos, carencias, operadorasSemCarencia } = modelo;
  // Só os planos com coparticipação: os sem copart não cobram nada ao usar, então não há o que detalhar.
  const comCopart = planos.filter(plano => plano.grupo === 'c');
  const grupo = GRUPOS[0];
  const grupos = comCopart.length
    ? `<section class="grp ${grupo.classe}"><div class="grp-head"><h3><i></i>${grupo.titulo}</h3><p>${grupo.p2}</p></div><div class="p2c">${comCopart.map(plano => `<div class="pb"><header>${logoOperadora(plano.operadora)}<strong>${esc(plano.nome)}</strong>${plano.abrangencia ? `<small>${esc(plano.abrangencia)}</small>` : ''}</header><div class="pr"><span class="k">Ao usar</span>${plano.coparticipacao.length
      ? `<div class="cells">${plano.coparticipacao.map(celula => `<div title="${esc(celula.rotulo)}">${esc(celula.rotulo)}<b>${esc(celula.valor || '—')}</b></div>`).join('')}</div>`
      : '<span class="none">Valores de coparticipação não cadastrados para este plano.</span>'}</div></div>`).join('')}</div></section>`
    : '';
  const linhasTempo = [];
  for (let i = 0; i < carencias.length; i += MARCOS_POR_LINHA) linhasTempo.push(carencias.slice(i, i + MARCOS_POR_LINHA));
  const marcoHtml = marco => `<div class="cn"><i></i><div class="st">${esc(marco.rotulo)}${marco.chave === 'preexistente' ? '*' : ''}</div>${marco.prazos.map(prazo => `<div class="cv${prazo.semPrazo ? ' na' : ''}"><b>${esc(prazo.prazo)}</b>${prazo.todas ? 'todas as operadoras' : `<span class="ops">${prazo.operadoras.map(operadora => logoOperadora(operadora, 'sm')).join('')}</span>`}</div>`).join('')}</div>`;
  const semCarencia = operadorasSemCarencia.length ? `<div class="car-none">Carências não cadastradas: <span class="ops">${operadorasSemCarencia.map(operadora => logoOperadora(operadora, 'sm')).join('')}</span> · confirme com a operadora.</div>` : '';
  const secaoCarencias = carencias.length || semCarencia
    ? `<section class="car"><h3>Carências <small>Tempo de espera a partir do início do contrato. É o mesmo nos planos com e sem coparticipação de cada operadora.</small></h3>${linhasTempo.map(linha => `<div class="ctl" style="grid-template-columns:repeat(${Math.max(linha.length, 5)},1fr)">${linha.map(marcoHtml).join('')}</div>`).join('')}${semCarencia}</section>`
    : '';
  return `<section class="page p2">${topo(modelo, 'Como funciona cada plano no dia a dia', '', 2)}<div class="groups p2groups">${grupos}</div>${secaoCarencias}<div class="fill"></div><div class="glossary"><div><b>Coparticipação</b>Parte do custo de consultas e exames paga só quando o plano é usado.</div><div><b>Abrangência</b>Onde o plano atende: só na região (Regional/Estadual) ou em todo o país (Nacional).</div><div><b>Carência</b>Tempo entre o início do contrato e o direito a cada tipo de atendimento.</div><div><b>*Pré-existência</b>Doença já conhecida antes da contratação. Pode ter cobertura parcial temporária.</div></div>${rodape(modelo, 'Informações conforme cadastro das operadoras na data de emissão. A rede credenciada deve ser confirmada para a sua região e o seu contrato.', 2)}</section>`;
}

function paginaFamilias(modelo) {
  const { cliente, familias } = modelo;
  const planos = [...modelo.planos.filter(plano => plano.grupo === 'c'), ...modelo.planos.filter(plano => plano.grupo === 's')];
  const inicioSem = planos.findIndex(plano => plano.grupo === 's');
  const sep = indice => (indice === inicioSem && inicioSem > 0 ? ' sep' : '');
  const celulas = valores => planos.map((plano, indice) => `<td class="${plano.grupo}${sep(indice)}">${valor(valores[plano.chave])}</td>`).join('');
  const nome = vida => vida.nome
    ? `<span class="nm" title="${esc(vida.nome)}">${esc(abreviarNome(vida.nome))}</span>`
    : `<span class="nm dep">${vida.titular ? 'Titular' : 'Dependente'}</span>`;
  const linhas = [];
  familias.forEach((familia, indice) => {
    if (indice) linhas.push(`<tr class="sp"><td colspan="${planos.length + 2}"></td></tr>`);
    if (familia.vidas.length === 1) {
      const vida = familia.vidas[0];
      linhas.push(`<tr class="fam one"><th><b>Família ${esc(familia.numero)}</b><small>1 vida</small>${nome(vida)}</th><td class="fx">${esc(faixaCurta(vida.faixa))}</td>${celulas(vida.precos)}</tr>`);
      return;
    }
    linhas.push(`<tr class="fam"><th><b>Família ${esc(familia.numero)}</b><span>${plural(familia.vidas.length, 'vida', 'vidas')}</span></th><td class="fx tl">total</td>${celulas(familia.totais)}</tr>`);
    familia.vidas.forEach((vida, posicao) => linhas.push(`<tr class="mb${posicao === familia.vidas.length - 1 ? ' last' : ''}"><th>${nome(vida)}<small>${vida.titular ? '<span class="lg">Titular</span><span class="sh">Tit.</span>' : '<span class="lg">Dependente</span><span class="sh">Dep.</span>'}</small></th><td class="fx">${esc(faixaCurta(vida.faixa))}</td>${celulas(vida.precos)}</tr>`));
  });
  linhas.push(`<tr class="total"><th colspan="2">Total mensal <span class="hint">${plural(cliente.vidas, 'vida', 'vidas')} · ${plural(familias.length, 'família', 'famílias')}</span></th>${planos.map((plano, indice) => `<td class="${plano.grupo}${sep(indice)}">${Number.isFinite(plano.total) ? valor(plano.total) : '<span class="inc">Incompleta</span>'}</td>`).join('')}</tr>`);
  const qtdC = planos.filter(plano => plano.grupo === 'c').length;
  const qtdS = planos.length - qtdC;
  const cabecalhoGrupos = `<tr class="gh"><th colspan="2"></th>${qtdC ? `<th colspan="${qtdC}" class="c"><span class="pill"><i></i>Com coparticipação</span></th>` : ''}${qtdS ? `<th colspan="${qtdS}" class="s${qtdC ? ' sep' : ''}"><span class="pill"><i></i>Sem coparticipação</span></th>` : ''}</tr>`;
  const vidas = cliente.vidas;
  const classes = ['page', 'p3', vidas >= VIDAS_COMPACTAS ? 'fdense' : '', vidas > VIDAS_POR_PAGINA ? 'flow' : ''].filter(Boolean).join(' ');
  return `<section class="${classes}">${topo(modelo, 'Valores por família', 'Quanto custa cada beneficiário, pela faixa etária, e o total de cada família em cada plano. Valores mensais, já com IOF.', 3)}<table class="ft"><colgroup><col style="width:14%"><col style="width:5%"><col span="${planos.length}"></colgroup><thead>${cabecalhoGrupos}<tr class="pl"><th class="lbl">Beneficiário</th><th class="lbl">Faixa</th>${planos.map((plano, indice) => `<th class="${plano.grupo}${sep(indice)}">${cabecalhoPlano(plano)}${plano.acomodacao ? `<small class="acm">${esc(plano.acomodacao)}</small>` : ''}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table><div class="fill"></div>${rodape(modelo, AVISO, 3)}</section>`;
}

export function renderPropostaHtml(modelo, { autoPrint = true } = {}) {
  const impressao = autoPrint ? `<script>window.addEventListener('load',()=>{const imgs=[...document.images];Promise.all(imgs.map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r}))).then(()=>setTimeout(()=>window.print(),300))})</script>` : '';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(modelo.tituloDocumento)}</title><style>${PROPOSTA_CSS}</style></head><body>${paginaComparacao(modelo)}${paginaFuncionamento(modelo)}${paginaFamilias(modelo)}<div class="actions"><button onclick="window.print()">Imprimir / Salvar em PDF</button></div>${impressao}</body></html>`;
}

export const PROPOSTA_CSS = `
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box}
:root{--ink:#0b1b3c;--muted:#6b7a90;--line:#edf0f4;--rule:#d9dfe7;--soft:#f5f7fb;--brand:#294895;--warn:#9a6200;
--gc:#294895;--gc-soft:#e2e9f7;--gc-ink:#1f3676;--gc-zebra:#f1f4fb;--gs:#4b4e57;--gs-soft:#e8e9ed;--gs-ink:#33353c;--gs-zebra:#f5f5f7}
body{margin:0;background:#dfe4ec;color:var(--ink);font-family:"Segoe UI",Arial,Helvetica,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:297mm;height:210mm;margin:18px auto;background:#fff;padding:12mm 14mm 9mm;display:flex;flex-direction:column;position:relative;box-shadow:0 6px 24px #1b345026;overflow:hidden;font-variant-numeric:tabular-nums;font-feature-settings:"tnum"}
.page.flow{height:auto;min-height:210mm;overflow:visible}
.fill{flex:1}
.cur{font-size:.78em;color:var(--muted);font-weight:400;margin-right:1px}
.inc{color:var(--warn);font-weight:600}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px}
.eyebrow{font-size:8px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600}
.top h1{font-size:22px;font-weight:600;letter-spacing:-.5px;margin:4px 0 3px}
.top .sub{font-size:10px;color:var(--muted)}
.broker{text-align:right;font-size:8px;color:var(--muted);line-height:1.6;white-space:nowrap}
.broker .logo{font-size:13px;font-weight:700;color:var(--ink);letter-spacing:-.2px}
.broker-logo{display:block;max-height:28px;max-width:150px;margin:0 0 3px auto;object-fit:contain}
.broker .consultor{margin-top:6px;padding-top:6px;border-top:1px solid var(--line);font-size:9px;line-height:1.5}
.broker .consultor strong{color:var(--ink);font-weight:600;font-size:10px}
.facts-line{font-size:10px;color:var(--muted);margin:8px 0 14px}
.facts-line b{color:var(--ink);font-weight:600}
.facts-line .tbd{color:#9aa6b8}
.oplogo{display:block;max-height:22px;max-width:100%;object-fit:contain;margin:0 auto}
.opmono{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;color:#fff;font-size:9px;font-weight:700;vertical-align:middle}
.opname{font-size:10px;font-weight:700;margin-left:5px;vertical-align:middle;color:var(--ink)}
.opbox{display:block;text-align:center;line-height:1}
/* página 1 */
.groups{display:flex;flex-direction:column;gap:18px}
.current{display:flex;align-items:center;gap:10px;background:#f4f6f9;border-radius:8px;padding:8px 12px;font-size:10px;color:var(--muted)}
.cur-label{font-size:10px;font-weight:600;color:var(--muted)}
.current strong{color:var(--ink);font-size:10px;font-weight:600}
.cur-meta{color:#9aa6b8}
.cur-lives{color:var(--ink);font-weight:600}
.cur-price{margin-left:auto;font-size:13px;font-weight:600;color:var(--ink)}
.cur-price small{font-size:9px;font-weight:400;color:var(--muted)}
.grp.copart{--g:var(--gc);--g-soft:var(--gc-soft);--g-ink:var(--gc-ink);--g-zebra:var(--gc-zebra)}
.grp.nocopart{--g:var(--gs);--g-soft:var(--gs-soft);--g-ink:var(--gs-ink);--g-zebra:var(--gs-zebra)}
.groups .grp{border-left:3px solid var(--g);padding-left:12px}
.grp-head{display:flex;align-items:baseline;gap:10px;padding:0 0 6px}
.grp-head h3{margin:0;display:flex;align-items:center;gap:7px;background:var(--g-soft);color:var(--g-ink);padding:3px 11px 3px 9px;border-radius:999px;font-size:11.5px;font-weight:600}
.grp-head h3 i{width:7px;height:7px;border-radius:50%;background:var(--g);display:inline-block}
.grp-head p{margin:0;font-size:10px;color:var(--muted)}
table.gt{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:10px}
.gt th,.gt td{padding:5px 8px;text-align:center;vertical-align:middle;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gt thead th{padding:6px 8px 8px;vertical-align:bottom;font-weight:400}
.gt thead strong{display:block;font-size:10px;font-weight:600;margin-top:4px;white-space:normal}
.gt tbody th{text-align:left;font-size:10px;font-weight:400;color:#44536b}
.gt .hint{color:#a8b3c4;margin-left:4px}
.gt tr.z>*{background:var(--g-zebra)}
.gt tr.z>:first-child{border-radius:6px 0 0 6px}
.gt tr.z>:last-child{border-radius:0 6px 6px 0}
.gt tr.total th,.gt tr.total td{border-top:1px solid var(--g);padding-top:8px;padding-bottom:7px}
.gt tr.total th{color:var(--ink);font-weight:600}
.gt tr.total td{font-size:13px;font-weight:600;letter-spacing:-.2px}
.gt tr.total td .inc{font-size:10px}
.dense{padding:10mm 13mm 8mm}
.dense .top h1{font-size:18px;margin:2px 0 1px}
.dense .top .sub{font-size:9px}
.dense .broker .consultor{margin-top:3px;padding-top:3px}
.dense .facts-line{margin:4px 0 7px;font-size:9px}
.dense .current{padding:4px 12px;font-size:9px}
.dense .cur-price{font-size:11.5px}
.dense .groups{gap:8px}
.dense .grp-head{padding:0 0 2px}
.dense .grp-head h3{font-size:10px;padding:2px 9px 2px 7px}
.dense .grp-head p{font-size:8.5px}
.dense table.gt,.dense .gt tbody th{font-size:9px}
.dense .gt th,.dense .gt td{padding:2px 8px;line-height:1.3}
.dense .gt .hint{font-size:8px}
.dense .gt thead th{padding:2px 8px 3px}
.dense .gt .oplogo{max-height:16px}
.dense .gt thead strong{font-size:8.5px;margin-top:0}
.dense .gt tr.total td{font-size:11px;padding:3px 8px}
.dense .gt tr.total th{padding-top:3px}
.dense .foot{margin-top:4px;padding-top:4px}
/* página 1: cada grupo vira um painel com a cor do grupo */
.p1 .groups .grp{border-left-width:4px;background:color-mix(in srgb,var(--g) 6%,#fff);border-radius:10px;padding:8px 14px 6px 12px}
.p1 .grp-head h3{background:var(--g);color:#fff;font-weight:700;letter-spacing:.01em}
.p1 .grp-head h3 i{background:#fff}
.p1 .grp-head p{color:var(--g-ink)}
.p1 .gt thead th{border-bottom:1px solid color-mix(in srgb,var(--g) 30%,#fff)}
.p1 .gt tr.z>*{background:#fff}
.p1 .gt tbody tr:first-child>*{padding-top:6px}
.p1 .gt tr.total>*{background:var(--g-soft);border-top:2px solid var(--g)}
.p1 .gt tr.total>:first-child{border-radius:0 0 0 6px}
.p1 .gt tr.total>:last-child{border-radius:0 0 6px 0}
.p1 .gt tr.total td{color:var(--g-ink)}
.p1 .gt tr.total th{color:var(--g-ink)}
.p1.dense .groups .grp{padding:4px 12px 3px 10px}
.p1.dense .gt tbody tr:first-child>*{padding-top:3px}
/* página 2 */
.p2groups{margin-top:12px;gap:12px}
.p2c{display:grid;grid-template-columns:1fr;gap:6px;margin-top:2px}
.pb{display:grid;grid-template-columns:260px 1fr;align-items:stretch;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.pb header{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;min-width:0;padding:6px 12px;background:var(--soft);border-right:1px solid var(--line)}
.pb header .oplogo{max-height:18px;max-width:90px;margin:0}
.pb header strong{font-size:10.5px;font-weight:600;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb header .oplogo,.pb header .opmono,.pb header .opname{flex-shrink:0}
.pb header small{font-size:8.5px;color:var(--muted);flex-shrink:0;white-space:nowrap}
.pb header small:before{content:"·";margin-right:8px;color:#c3cad6}
.pr{display:grid;grid-template-columns:54px 1fr;align-items:center;gap:6px;padding:6px 12px}
.pr .k{font-size:8.5px;font-weight:600}
.cells{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:5px 4px}
.cells div{font-size:7px;color:var(--muted);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cells b{display:block;font-size:9px;font-weight:600;color:var(--ink);white-space:normal}
.pr .none{font-size:8.5px;color:var(--muted)}
.car{margin-top:14px}
.car h3{margin:0;font-size:11.5px;font-weight:600;display:flex;align-items:baseline;gap:10px}
.car h3 small{font-size:9.5px;font-weight:400;color:var(--muted)}
.ctl{display:grid;position:relative;margin-top:10px}
.ctl:before{content:"";position:absolute;left:6px;right:6px;top:6px;height:2px;background:var(--rule)}
.cn{position:relative;padding-right:14px}
.cn>i{display:block;width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid var(--brand);margin-bottom:6px;position:relative}
.cn .st{font-size:10px;font-weight:600;margin-bottom:4px}
.cv{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:9px;color:var(--muted);padding:2px 0}
.cv b{font-size:11px;font-weight:600;color:var(--ink);min-width:46px}
.cv.na b{color:var(--muted)}
.ops{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}
.ops .oplogo{max-height:13px;max-width:60px;margin:0;display:inline-block}
.ops .opname{font-size:8.5px;margin-left:2px}
.ops .opmono{width:13px;height:13px;font-size:7px}
.car-none{margin-top:8px;font-size:9px;color:var(--muted);display:flex;align-items:center;gap:6px}
.glossary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding-top:8px;font-size:8px;color:#33445f;line-height:1.3}
.glossary div{border-left:3px solid var(--brand);padding-left:7px}
.glossary b{display:block;color:var(--ink);font-size:9px}
/* página 3 */
table.ft{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:10px;margin-top:14px}
.ft th,.ft td{padding:5px 6px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ft thead{display:table-header-group}
.ft tbody th{text-align:left;font-weight:400;color:#44536b}
.ft tbody th small{display:block;font-size:8px;color:#9aa6b8}
.ft .nm{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
.ft .dep{color:var(--muted)}
.ft td.fx{color:var(--muted);font-size:9px}
.ft thead tr.gh th{font-size:10px;font-weight:600;padding:0 6px 5px;text-align:left}
.ft thead tr.gh th.c{color:var(--gc-ink);border-bottom:2px solid var(--gc)}
.ft thead tr.gh th.s{color:var(--gs-ink);border-bottom:2px solid var(--gs)}
.ft thead tr.gh th i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px}
.ft thead tr.gh th.c i{background:var(--gc)}.ft thead tr.gh th.s i{background:var(--gs)}
.ft thead tr.pl th{padding:8px 4px;vertical-align:bottom;font-weight:400}
.ft thead tr.pl th .oplogo{max-height:20px}
.ft thead tr.pl th strong{display:block;font-size:9px;font-weight:600;margin-top:3px;white-space:normal}
.ft thead tr.pl th .acm{display:block;font-size:8px;color:var(--muted);margin-top:1px}
.ft thead tr.pl th.lbl{text-align:left;font-size:8px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;font-weight:600}
.ft .sep{border-left:1px solid var(--rule)}
.ft tr.fam>*{background:#edf0f5;padding-top:6px;padding-bottom:6px;font-weight:600;color:var(--ink)}
.ft tr.fam>td.c{background:color-mix(in srgb,var(--gc) 12%,#fff)}
.ft tr.fam>td.s{background:color-mix(in srgb,var(--gs) 12%,#fff)}
.ft tr.fam>:first-child{border-radius:7px 0 0 7px;box-shadow:inset 3px 0 0 #8593a8}
.ft tr.fam>:last-child{border-radius:0 7px 7px 0}
.ft tr.fam th b{font-size:11px;font-weight:600;margin-right:6px}
.ft tr.fam th span:not(.nm){font-size:9px;color:var(--muted);font-weight:400}
.ft tr.fam .nm{font-weight:400}
.ft tr.fam.one th small{display:inline;font-size:9px;color:var(--muted);font-weight:400}
.ft tr.fam.one th .nm{display:block;font-size:9px;color:#44536b}
.fdense .ft tr.fam.one th .nm{display:inline;margin-left:6px}
.fdense .ft tr.fam.one th small{display:none}
.ft tr.fam td.tl{font-size:7.5px;font-weight:400;color:#a8b3c4;text-transform:uppercase;letter-spacing:.06em}
.ft tr.mb>*{border-bottom:1px dashed #e8ecf2}
.ft tr.mb>:first-child{box-shadow:inset 3px 0 0 #dde3ec;padding-left:14px}
.ft tr.mb.last>*{border-bottom:0}
.ft tr.sp td{height:7px;padding:0;border:0;background:none}
.ft tr.total th,.ft tr.total td{border-top:1.5px solid var(--ink);padding-top:10px;font-weight:600;color:var(--ink)}
.ft tr.total td{font-size:12px}
.ft tr.total th .hint{font-weight:400;color:#a8b3c4;margin-left:4px;font-size:9px}
/* página 3: mesmo destaque dos grupos da página 1 (colunas tingidas, pílula sólida, total na cor do grupo) */
.ft thead tr.gh th{padding:0 0 6px;border-bottom:0}
.ft thead tr.gh th.c,.ft thead tr.gh th.s{border-bottom:0}
.ft thead tr.gh .pill{display:inline-flex;align-items:center;gap:6px;padding:3px 11px 3px 9px;border-radius:999px;color:#fff;font-weight:700;font-size:10.5px}
.ft thead tr.gh th.c .pill{background:var(--gc)}.ft thead tr.gh th.s .pill{background:var(--gs)}
.ft thead tr.gh th i,.ft thead tr.gh th.c i,.ft thead tr.gh th.s i{background:#fff;margin-right:0}
.ft thead tr.pl th.c{background:color-mix(in srgb,var(--gc) 6%,#fff);border-top:3px solid var(--gc)}
.ft thead tr.pl th.s{background:color-mix(in srgb,var(--gs) 6%,#fff);border-top:3px solid var(--gs)}
.ft tr.mb>td.c{background:color-mix(in srgb,var(--gc) 4%,#fff)}
.ft tr.mb>td.s{background:color-mix(in srgb,var(--gs) 4%,#fff)}
.ft tr.sp td{background:none}
.ft .sep{border-left:6px solid #fff}
.ft tr.total td.c{background:var(--gc-soft);border-top:2px solid var(--gc);color:var(--gc-ink)}
.ft tr.total td.s{background:var(--gs-soft);border-top:2px solid var(--gs);color:var(--gs-ink)}
.ft tr.total td.c .cur,.ft tr.total td.s .cur{color:inherit;opacity:.7}
.fdense{padding:10mm 13mm 8mm}
.fdense .top h1{font-size:18px;margin:2px 0 1px}
.fdense .top .sub{font-size:9px}
.fdense table.ft{font-size:9px;margin-top:8px}
.fdense .ft th,.fdense .ft td{padding:2px 6px}
.ft small .sh{display:none}
.fdense .ft tbody th small{display:inline;margin-left:5px;font-size:7.5px}
.fdense .ft small .lg{display:none}
.fdense .ft small .sh{display:inline}
.fdense .ft thead tr.pl th{padding:4px}
.fdense .ft thead tr.pl th .oplogo{max-height:16px}
.fdense .ft thead tr.pl th strong{font-size:8.5px;margin-top:1px}
.fdense .ft tr.fam>*{padding-top:3px;padding-bottom:3px}
.fdense .ft tr.fam th b{font-size:9.5px}
.fdense .ft tr.sp td{height:5px}
.fdense .ft tr.mb>:first-child{padding-left:12px}
.fdense .ft tr.total>*{padding-top:6px}
.fdense .ft tr.total td{font-size:11px}
.fdense .foot{margin-top:4px;padding-top:4px}
/* rodapé e tela */
.foot{display:flex;justify-content:space-between;gap:16px;font-size:7.5px;color:#8a97ab;border-top:1px solid var(--line);padding-top:6px;margin-top:7px;line-height:1.4}
.foot b{color:var(--muted);font-weight:600}
.foot-r{text-align:right;white-space:nowrap}
.actions{position:sticky;bottom:0;text-align:right;width:297mm;max-width:calc(100% - 32px);margin:0 auto 18px}
.actions button{background:#1f3f8f;border:0;border-radius:6px;color:#fff;cursor:pointer;font-size:12px;font-weight:600;padding:9px 16px}
@media print{body{background:#fff}.page{margin:0;box-shadow:none;break-after:page}.page:last-of-type{break-after:auto}.actions{display:none}.ft tr{break-inside:avoid}}
@media screen and (max-width:760px){body{overflow-x:auto}.page{margin:12px}}
`;
