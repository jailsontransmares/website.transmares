import { instalarCascataHub } from './menuCascata.js';
import { atualizarMenuLateral } from './menuLateral.js';
import './style.css';
import './design-system.css';
import './vidroOperational.css';
import './perfisVidro.css';
import './homeVidro.css';
import { ativarArrasteHome, juntarOrdem, ordenarPorChaves } from './homeOrdem.js';
import './centralVidro.css';
import './produtosVidro.css';
import './arProdutosMatriz.css';
import { renderCartaoEdicao, renderCartaoGrupo, textoAlteracoes, valorAlterado } from './arProdutosMatrizView.js';
import { contarAlteracoes, criarRascunho, grupoDesatualizado, montarPayload, renomearValidade } from './arProdutosMatriz.js';
import './validacoesVidro.css';
import './configModulosVidro.css';
import './hubNativeSelects.js';
import './hubToast.js';
import './crm2Phase2.css';
import './hubTableSorting.js';
import { atualizarTituloPagina } from './hubPageStructure.js';
import './crm2PessoaFisica.js';
import './crm2PessoaJuridica.js';
import './crm2PessoaJuridica.css';
import './crm2Vinculos.js';
import './crm2Vinculos.css';
import './crm2Pedidos.js';
import './crm2Pedidos.css';
import './cnpjLookupModal.js';
import './cnpjLookupModal.css';
import './crm2Timeline.js';
import './crm2Timeline.css';
import './crm2Oportunidades.js';
import './crm2Oportunidades.css';
import './crm2Comunicacao.js';
import './crm2Comunicacao.css';
import './crm2Automacoes.js';
import './crm2Automacoes.css';
import './crm2Vidro.css';
import { CONSULTORIA360_ROUTE, mountConsultoria360Page, renderCorretoraOperationalPage } from './consultoria360.js';
import {
  SIMULADOR_SAUDE_COTACAO_ROUTE,
  SIMULADOR_SAUDE_CATALOGO_ROUTE,
  SIMULADOR_SAUDE_ROUTE,
} from './simuladorSaudeRoutes.js';
import { mountSimuladorSaudeCatalogPage } from './simuladorSaudeCatalogo.js';
import { mountSimuladorSaudeHomePage } from './simuladorSaudeInicio.js';
import { mountSimuladorSaudeQuotePage } from './simuladorSaudeCotacao.js';
import { mountCartasPage } from './cartasPage.js';
import { getHubAttachmentPreviewKind } from './hubAttachmentManager.js';
import { initializeHubResizableTables } from './hubResizableTable.js';
import { chamarApi } from './api.js';
import { supabase } from './supabaseClient.js';
import { obterRotuloStatusHub } from './statusLabels.js';
import { entrarComSenha, obterSessaoAtual, sairDoHub, trocarSenhaProvisoria } from './services/authService.js';
import { canAccessModule, hasPermission, normalizarPermissoes, LINK_RESOURCES } from './services/permissionService.js';
import {
  atualizarContextoInicialHub,
  invalidarContextoAcessoHub,
  limparContextoAcessoHub
} from './services/hubAccessContext.js';
import { HUB_MENU_TREE } from './menuTree.js';
import { HOME_SUBMODULE_GROUPS, HOME_SUBMODULES } from './homeSubmodules.js';
import { HUB_ADMIN_ROUTE_TABS, HUB_ROUTE_ALIASES, obterBaseHub, obterRotaAdminPorAba } from './routeConfig.js';
import { resolveCrm2CadastroTab } from './crm2CadastroRoute.js';
import { renderCrm2CadastroPagination } from './crm2CadastroUi.js';
import { renderHubDataTable } from './hubDataTable.js';
import { abrirMenuAcaoGlobal, limparMenusAcoesGlobais } from './actionMenuPortal.js';
import {
  inicializarNotificacoesHub,
  renderHubNotificationBell,
  renderizarPaginaNotificacoesHub
} from './notificationsUi.js';
import { createIcons } from './icones/index.js';

const CRM_STATUS_OPTIONS = ['em prospecção', 'cliente ativo', 'finalizado', 'lead perdido'];
const SIDEBAR_PINNED_STORAGE_KEY = 'hub-sidebar-pinned';

// Mock visual da central de avisos. Substituir pela fonte de dados quando a integração for criada.
const MOCK_CENTRAL_AVISOS = [
  {
    id: 'mock-aviso-1',
    categoria: 'Comunicado',
    titulo: 'Reunião geral da equipe',
    descricao: 'A reunião mensal acontecerá na próxima sexta-feira, às 9h.',
    quando: 'Hoje, 08:30',
    prioridade: 'Alta',
    lido: false
  },
  {
    id: 'mock-aviso-2',
    categoria: 'Operacional',
    titulo: 'Atualização dos procedimentos internos',
    descricao: 'Os procedimentos revisados já estão disponíveis para consulta.',
    quando: 'Ontem, 16:10',
    prioridade: 'Normal',
    lido: false
  },
  {
    id: 'mock-aviso-3',
    categoria: 'Confraternização',
    titulo: 'Aniversário da empresa',
    descricao: 'Reserve a data para a confraternização da Transmares.',
    quando: '05/08/2026',
    prioridade: 'Normal',
    lido: true
  }
];

function sidebarMobileHub() {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(max-width: 600px)').matches;
}

function obterPreferenciaSidebarFixado() {
  if (typeof window === 'undefined' || sidebarMobileHub()) return false;

  try {
    return window.localStorage.getItem(SIDEBAR_PINNED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

const state = {
  usuario: null,
  config: null,
  cards: [],
  homeModuleSettings: { modules: [], submodules: [] },
  avisos: [],
  aniversariantes: [],
  favoritos: [],
  meta: null,
  permissions: normalizarPermissoes([]),
  sidebar: {
    collapsed: !obterPreferenciaSidebarFixado(),
    pinned: obterPreferenciaSidebarFixado(),
    searchQuery: '',
    openGroups: {},
    floatingGroupId: ''
  },
  auth: {
    email: '',
    identificador: '',
    loading: false,
    message: ''
  },
  modulosHome: {
    aberto: false,
    filtro: 'todos',
    busca: '',
    modules: [],
    submodules: [],
    profiles: [],
    profilePermissions: [],
    selectedProfileId: '',
    profilePermissionOriginals: {},
    profilePermissionDrafts: {},
    original: {},
    draft: {},
    returnPath: '',
    loading: false,
    saving: false,
    message: ''
  },
  admin: {
    aba: 'identidade',
    config: [],
    categorias: [],
    grupos: [],
    parceirosIndicacao: [],
    logsIntegracoes: [],
    logsIntegracoesLoading: false,
    logsIntegracoesFiltros: { sistema: '', nivel: '', status: '' },
    logsIntegracoesPagina: 1,
    logsIntegracoesLimite: 20,
    logsIntegracoesTotal: 0,
    logsIntegracoesDetalhe: null,
    modulos: [],
    usuarios: [],
    perfis: [],
    recursos: [],
    perfilPermissoes: [],
    usuarioPermissoes: [],
    perfilPermissoesId: '',
    usuarioPermissoesId: '',
    permissionModal: {
      expandedModules: {},
      applying: false,
      moduleUpdating: '',
      originalEffects: {},
      draftEffects: {},
      originalProfilePermissions: {},
      draftProfilePermissions: {},
      dirty: false,
      submitMode: ''
    },
    credencialModal: {
      senhaTemporaria: '',
      senhaCopiada: false
    },
    usuarioModalEtapa: 'dados',
    usuarioDraft: null,
    perfilModalEtapa: 'dados',
    perfilModalDraft: {
      slug: '',
      nome: '',
      descricao: '',
      status: 'ativo'
    },
    parceiroModal: {
      aberto: false,
      modo: 'create',
      aba: 'dados',
      id: '',
      dados: null,
      erros: {},
      salvando: false,
      salvo: false,
      focoAnterior: null
    },
    filtros: {
      categorias: 'todos',
      grupos: 'todos',
      modulos: 'todos',
      usuarios: 'todos',
      perfis: 'todos',
      parceirosIndicacao: 'todos'
    },
    buscaUsuariosDigitada: '',
    buscaUsuariosAplicada: '',
    buscaUsuariosTimer: null,
    paginaUsuarios: 1,
    limiteUsuarios: 15,
    buscaPerfisDigitada: '',
    buscaPerfisAplicada: '',
    buscaPerfisTimer: null,
    paginaPerfis: 1,
    limitePerfis: 15,
    buscaParceirosIndicacaoDigitada: '',
    buscaParceirosIndicacaoAplicada: '',
    buscaParceirosIndicacaoTimer: null,
    paginaParceirosIndicacao: 1,
    limiteParceirosIndicacao: 15,
    colunasParceirosIndicacao: [],
    colunasParceirosIndicacaoRascunho: [],
    seletorColunasParceirosAberto: false,
    loteParceirosModo: null,
    loteParceirosSelecionados: [],
    loteParceirosProcessando: false,
    editando: {
      categorias: '',
      grupos: '',
      usuarios: '',
      perfis: '',
      parceirosIndicacao: ''
    },
    modalNovo: '',
    moduloAtualizando: '',
    loading: false,
    message: ''
  },
  links: {
    escopo: 'corretora',
    titulo: '',
    categorias: [],
    grupos: [],
    items: [],
    limiteFavoritos: 5,
    filtros: {
      categoria: '',
      grupo: '',
      status: ''
    },
    modalNovo: false,
    modalLinkId: '',
    erros: {},
    salvando: false,
    salvo: false,
    loading: false,
    message: ''
  },
  passwords: {
    categorias: [],
    grupos: [],
    seguradoras: [],
    items: [],
    resumo: {
      total: 0,
      ativos: 0,
      inativos: 0
    },
    historico: [],
    aba: 'acessos',
    filtros: {
      seguradoraId: '',
      grupo: '',
      status: 'ativo',
      statusSeguradora: 'ativo'
    },
    filtrosAbertos: false,
    busca: '',
    cartoesAbertos: {},
    senhasVisiveis: {},
    modalAberto: false,
    cadastroSeguradoraAberto: false,
    seguradoraCadastroId: '',
    modalId: '',
    erros: {},
    salvando: false,
    salvo: false,
    loading: false,
    message: ''
  },
  ar: {
  produtos: [],
  parceiros: [],
  busca: '',
  buscaTimer: null,
  listaGrupos: [],
  listaAc: '',
  listaStatusProdutos: 'ativo',
  produtosInativos: [],
  produtosInativosCarregados: false,
  produtosInativosCarregando: false,
  alterandoStatusProdutos: false,
  filtrosListaAberto: false,
  produtosListaSelecionados: [],
  ordenacaoGruposProdutos: 'asc',
  ordenacaoGruposProdutosInicializada: false,
  gruposProdutosExpandidos: {},
  largurasColunasProdutos: null,
  redimensionamentoColunaProdutos: null,
  modalVisualizacaoProdutos: false,
  novoProdutoGrupo: null,
  edicaoMatriz: null,
  mensagemProdutosLista: '',
  tipoMensagemProdutosLista: '',
  edicaoProdutosGrupo: {
    nome: '',
    original: {},
    rascunho: {},
    alterado: false,
    salvando: false
  },
  validacoes: {
    aba: 'emitir',
    filtros: {
      parceiro: '',
      codigoEntidade: '',
      dataInicio: '',
      dataFim: '',
      produto: '',
      pedido: '',
      cliente: ''
    },
    filtrosModalAberto: false,
    filtrosRascunho: {
      codigoEntidade: '',
      produto: '',
      pedido: '',
      cliente: ''
    },
    lancamentoManual: {
      aberto: false,
      message: '',
      parceiros: [],
      parceirosCarregados: false,
      parceirosCarregando: false,
      form: {
        parceiro: '',
        codigo: '',
        data: '',
        produto: '',
        pedido: '',
        cliente: '',
        valor: ''
      }
    },
    pendentes: [],
    paginaPendentes: 1,
    tamanhoPaginaPendentes: 15,
    ordenacaoPendentes: { campo: 'data', direcao: 'desc' },
    selecionados: [],
    recibos: [],
    paginaRecibos: 1,
    tamanhoPaginaRecibos: 15,
    filtrosRecibos: { numero: '', parceiro: '', pedido: '', cliente: '', status: 'emitido' },
    reciboAtivo: null,
    impostos: {
      itens: [],
      aberto: false,
      loading: false,
      saving: false,
      message: '',
      form: { id: '', nome: '', percentual: '' }
    },
    importacaoRepasse: {
      mesBase: '',
      arquivoNome: '',
      cabecalhos: [],
      linhasOriginais: [],
      mapeamentos: {},
      tiposColunas: {},
      camposExtras: [],
      linhas: [],
      erros: [],
      resumo: null,
      loteExistente: null,
      loading: false,
      message: ''
    },
    loading: false,
    message: ''
  },
  crm: {
    aba: 'resumo',
    filtro: '',
    statusFiltro: '',
    syncFiltro: '',
    items: [],
    totalItens: 0,
    ultimaSincronizacao: null,
    configurado: false,
    tokenConfigurado: false,
    listasConfiguradas: 0,
    carregado: false,
    pagina: 1,
    itensPorPagina: 20,
    detalhe: null,
    editando: false,
    edicaoAlterada: false,
    salvandoEdicao: false,
    sincronizandoCadastro: false,
    cadastro: {
      aberto: false,
      salvando: false,
      message: '',
      draft: {}
    },
    pedidosRelacionados: {
      aberto: false,
      loading: false,
      cpf: '',
      items: [],
      message: ''
    },
    atividade: {
      loading: false,
      saving: false,
      savingAction: '',
      respondingTo: '',
      repliesCollapsed: {},
      reactionMenuFor: '',
      activeUsers: [],
      viewerId: '',
      mentionMenu: { campoId: '', query: '', index: 0 },
      requestId: '',
      comments: [],
      attachments: [],
      attachmentView: 'list',
      message: ''
    },
    sincronizando: false,
    loading: false,
    message: ''
  },
  produtoBusca: '',
  filtros: {
    ac: '',
    produto: '',
    midia: '',
    modelo: '',
    validade: ''
  },
  produtoId: '',
  parceiroId: '',
  parceiroBusca: '',
  resultado: null,
  alertas: [],
  aba: 'gerar',
  renderTimer: null,
  campoProdutoAtivo: '',
  loading: false,
  gerando: false,
  geracaoLinksToken: 0,
  message: ''
},
  temaAtual: 'claro'
};

window.addEventListener('hub:table-pagination-change', event => {
  const { key, page, pageSize } = event.detail || {};
  if (!key) return;

  if (key === 'admin-parceiros-indicacao') {
    state.admin.paginaParceirosIndicacao = page;
    state.admin.limiteParceirosIndicacao = pageSize;
  } else if (key === 'ar-validacoes-pendentes') {
    state.ar.validacoes.paginaPendentes = page;
    state.ar.validacoes.tamanhoPaginaPendentes = pageSize;
  } else if (key === 'ar-validacoes-recibos') {
    state.ar.validacoes.paginaRecibos = page;
    state.ar.validacoes.tamanhoPaginaRecibos = pageSize;
  }
});

const ADMIN_PARTNER_COLUMNS_STORAGE_KEY = 'hub-admin-partners-visible-columns-v1';
let renderizarRotaAtual;
let navegarParaModulo;
let renderPainelAr;
let selecionarAbaAr;
const ADMIN_PARTNER_SEARCH_DEBOUNCE_MS = 650;
const ADMIN_PARTNER_COLUMNS = [
  { id: 'parceiro', label: 'Parceiro', locked: true, size: '2.4fr' },
  { id: 'codigo_revendedor', label: 'CÓDIGO', locked: true, size: '0.55fr' },
  { id: 'contato', label: 'Contato', size: '0.85fr' },
  { id: 'email_cadastro_certificado', label: 'E-mail para cadastro', size: '1.2fr' },
  { id: 'empresa', label: 'Empresa', size: '1fr' },
  { id: 'remunerado', label: 'Remunerado', size: '0.7fr' },
  { id: 'status', label: 'Status', size: '0.65fr' }
];
const ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS = ['parceiro', 'codigo_revendedor', 'contato', 'email_cadastro_certificado', 'status'];

function sincronizarContextoInicialHub() {
  atualizarContextoInicialHub({
    usuario: state.usuario,
    perfil: state.usuario?.perfil,
    permissions: state.permissions,
    modulos: state.cards,
    config: state.config,
    meta: state.meta
  });
}

let atualizacaoContextoAcessoEmAndamento = null;
let atualizacaoContextoAcessoPendente = false;
let revalidarRotaAposAtualizacao = false;
let timerAtualizacaoContextoAcesso = null;
const motivosAtualizacaoContextoAcesso = new Set();

function obterAssinaturaAcessoAtual() {
  const mapaPermissoes = state.permissions?.map || {};

  return JSON.stringify({
    usuario: {
      id: state.usuario?.id || '',
      nome: state.usuario?.nome || '',
      email: state.usuario?.email || '',
      perfil: state.usuario?.perfil || ''
    },
    permissoes: Object.keys(mapaPermissoes)
      .filter(chave => Boolean(mapaPermissoes[chave]))
      .sort(),
    modulos: state.cards.map(({ id, titulo }) => [id, titulo])
  });
}

async function atualizarContextoAcessoHub(motivo = '', revalidarRota = true) {
  if (motivo) {
    motivosAtualizacaoContextoAcesso.add(motivo);
  }
  revalidarRotaAposAtualizacao = revalidarRotaAposAtualizacao || revalidarRota;

  if (!state.usuario) {
    motivosAtualizacaoContextoAcesso.clear();
    revalidarRotaAposAtualizacao = false;
    return false;
  }

  if (atualizacaoContextoAcessoEmAndamento) {
    atualizacaoContextoAcessoPendente = true;
    return atualizacaoContextoAcessoEmAndamento;
  }

  atualizacaoContextoAcessoEmAndamento = (async () => {
    let atualizado = false;

    do {
      atualizacaoContextoAcessoPendente = false;
      const assinaturaAnterior = obterAssinaturaAcessoAtual();
      const motivos = Array.from(motivosAtualizacaoContextoAcesso);
      motivosAtualizacaoContextoAcesso.clear();
      const deveRevalidarRota = revalidarRotaAposAtualizacao;
      revalidarRotaAposAtualizacao = false;
      const usuarioEsperadoId = state.usuario?.id || '';
      invalidarContextoAcessoHub(motivos.join(','));

      const resultado = await carregarDadosIniciaisSilencioso({ usuarioEsperadoId });
      if (!resultado.ok) {
        const falhaDeAcesso = /sess[aã]o inv[aá]lida|n[aã]o est[aá] cadastrado|usu[aá]rio est[aá] inativo/i
          .test(resultado.message || '');

        if (falhaDeAcesso) {
          limparDadosSessao();
          renderErro(resultado.message);
          return atualizado;
        }

        sincronizarContextoInicialHub();
        return atualizado;
      }

      atualizado = true;
      if (deveRevalidarRota && assinaturaAnterior !== obterAssinaturaAcessoAtual()) {
        await renderizarRotaAtual();
      }
    } while (atualizacaoContextoAcessoPendente && state.usuario);

    return atualizado;
  })();

  try {
    return await atualizacaoContextoAcessoEmAndamento;
  } finally {
    atualizacaoContextoAcessoEmAndamento = null;
  }
}

function agendarAtualizacaoContextoAcessoHub(motivo = '') {
  if (motivo) {
    motivosAtualizacaoContextoAcesso.add(motivo);
  }
  revalidarRotaAposAtualizacao = true;

  if (timerAtualizacaoContextoAcesso) return;

  timerAtualizacaoContextoAcesso = window.setTimeout(() => {
    timerAtualizacaoContextoAcesso = null;
    atualizarContextoAcessoHub();
  }, 0);
}

document.addEventListener('DOMContentLoaded', iniciarApp);
document.addEventListener('DOMContentLoaded', iniciarIconesLucideHub);
document.addEventListener('DOMContentLoaded', iniciarTooltipsGlobais);
document.addEventListener('click', fecharFiltrosListaAoClicarForaAr);
document.addEventListener('click', fecharFiltrosSenhasAoClicarFora);
document.addEventListener('pointerdown', iniciarRedimensionamentoColunaProdutosAr);
document.addEventListener('keydown', ajustarColunaProdutosComTecladoAr);
document.addEventListener('click', fecharDropdownCrmAr);
document.addEventListener('click', fecharDropdownLogsAdmin);
window.addEventListener('resize', reposicionarDropdownsCrmAr);
window.addEventListener('scroll', reposicionarDropdownsCrmAr, true);
window.addEventListener('resize', reposicionarDropdownsLogsAdmin);
window.addEventListener('scroll', reposicionarDropdownsLogsAdmin, true);
window.addEventListener('hubAccessContextRefreshRequested', event => {
  agendarAtualizacaoContextoAcessoHub(event?.detail?.motivo || 'alteracao-acesso');
});
window.addEventListener('hubAdminUsuariosAtualizados', () => {
  agendarAtualizacaoContextoAcessoHub('usuario-atualizado');
});
window.addEventListener('popstate', () => {
  limparMenusAcoesGlobais();
  hubLimparDropdowns({ remover: true });
  if (window.simsaudeCatalogoTratarPopstate?.() === false) return;
  if (state.usuario) {
    renderizarRotaAtual();
  }
});
async function iniciarApp(exibirLoadingInicial = true) {
  try {
    if (exibirLoadingInicial) {
      renderLoading();
    }

    const sessao = await obterSessaoAtual();

    if (!sessao?.user?.email) {
      limparDadosSessao();
      state.auth.loading = false;
      renderLogin();
      return false;
    }

    const response = await chamarApi('getInitialData');

    if (!response.ok) {
      state.auth.loading = false;
      renderErro(obterMensagemApi(response, 'Não foi possível carregar os dados do Hub.'));
      return false;
    }

    if (response.data.usuario?.trocar_senha_proximo_acesso) {
      state.usuario = response.data.usuario;
      state.auth.loading = false;
      renderTrocaSenhaObrigatoria();
      return true;
    }

    state.usuario = response.data.usuario;
    state.config = response.data.config;
    state.cards = response.data.cards || [];
    state.homeModulos = response.data.homeModulos || [];
    state.homePreferencias = response.data.homePreferencias ?? null;
    state.homeModuleSettings = response.data.homeModuleSettings || { modules: [], submodules: [] };
    state.avisos = response.data.avisos || [];
    state.aniversariantes = response.data.aniversariantes || [];
    state.favoritos = response.data.favoritos || [];
    state.meta = response.data.meta || null;
    state.permissions = normalizarPermissoes(response.data.permissions || []);
    sincronizarContextoInicialHub();
    inicializarNotificacoesHub();

    aplicarConfigVisual();
    definirTemaInicial();
    state.auth.loading = false;
    state.auth.message = '';
    await renderizarRotaAtual();
    return true;

  } catch (erro) {
    state.auth.loading = false;
    renderErro(erro.message || 'Não foi possível carregar o Hub.');
    return false;
  }
}

function limparDadosSessao() {
  state.usuario = null;
  state.config = null;
  state.cards = [];
  state.homeModulos = [];
  state.homePreferencias = null;
  state.homeModuleSettings = { modules: [], submodules: [] };
  state.avisos = [];
  state.aniversariantes = [];
  state.favoritos = [];
  state.meta = null;
  state.permissions = normalizarPermissoes([]);
  state.ar.edicaoMatriz = null;
  limparContextoAcessoHub();
}

function renderAcessoVidro(conteudo) {
  document.getElementById('app').innerHTML = `
    <main class="hub-acesso">
      <div class="hub-acesso-vidro">
        <section class="login-card">
          <div class="login-logo">
            <img src="${obterCaminhoAssetHub('assets/logo-transmares.png')}" alt="Transmares Corretora de Seguros">
          </div>
          <h1>HUB Transmares</h1>
          ${conteudo}
        </section>
      </div>
    </main>
  `;
}

function renderLogin() {
  renderAcessoVidro(`
    <p>Entre com seu usuário e senha.</p>
    <form onsubmit="entrarNoHub(event)">
      <label for="login_username">Nome de usuário</label>
      <div class="hub-acesso-campo">
        <i data-lucide="user-round" aria-hidden="true"></i>
        <input id="login_username" type="text" placeholder="Digite seu usuário" value="${escapeAttr(state.auth.identificador)}" autocomplete="username" autocapitalize="none" spellcheck="false" required>
      </div>
      <label for="login_password">Senha</label>
      <div class="hub-acesso-campo">
        <i data-lucide="lock-keyhole" aria-hidden="true"></i>
        <input id="login_password" type="password" placeholder="Digite sua senha" autocomplete="current-password" required>
      </div>
      ${state.auth.message ? `<p role="alert">${escapeHtml(state.auth.message)}</p>` : ''}
      <button type="submit" ${state.auth.loading ? 'disabled' : ''}>
        ${state.auth.loading ? 'Entrando...' : 'Entrar'}
        <i data-lucide="arrow-right" aria-hidden="true"></i>
      </button>
    </form>
  `);
}

function renderLoginLoading() {
  renderLoading('Carregando acesso...');
}

function renderTrocaSenhaObrigatoria() {
  const salvando = state.auth.loading;
  renderAcessoVidro(`
    <h2 class="hub-acesso-subtitulo">Crie sua senha</h2>
    <p>Este é seu primeiro acesso. Defina uma senha pessoal com pelo menos 8 caracteres.</p>
    <form onsubmit="concluirTrocaSenhaObrigatoria(event)">
      <label for="primeiro_acesso_senha">Nova senha</label>
      <div class="hub-acesso-campo">
        <i data-lucide="lock-keyhole" aria-hidden="true"></i>
        <input id="primeiro_acesso_senha" type="password" placeholder="Digite a nova senha" autocomplete="new-password" minlength="8" required>
      </div>
      <label for="primeiro_acesso_confirmar">Confirmar nova senha</label>
      <div class="hub-acesso-campo">
        <i data-lucide="lock-keyhole" aria-hidden="true"></i>
        <input id="primeiro_acesso_confirmar" type="password" placeholder="Repita a nova senha" autocomplete="new-password" minlength="8" required>
      </div>
      ${state.auth.message ? `<p role="alert">${escapeHtml(state.auth.message)}</p>` : ''}
      <button type="submit" ${salvando ? 'disabled aria-busy="true"' : ''}>
        ${salvando ? 'Salvando...' : 'Salvar senha e continuar'}
        <i data-lucide="arrow-right" aria-hidden="true"></i>
      </button>
      <button class="hub-acesso-secundario" type="button" onclick="sair()">Sair</button>
    </form>
  `);
}

async function concluirTrocaSenhaObrigatoria(event) {
  event.preventDefault();
  const senha = document.getElementById('primeiro_acesso_senha')?.value || '';
  const confirmar = document.getElementById('primeiro_acesso_confirmar')?.value || '';

  if (senha.length < 8) {
    state.auth.message = 'A senha deve ter pelo menos 8 caracteres.';
    renderTrocaSenhaObrigatoria();
    return;
  }
  if (senha !== confirmar) {
    state.auth.message = 'A confirmação da senha não confere.';
    renderTrocaSenhaObrigatoria();
    return;
  }

  state.auth.loading = true;
  state.auth.message = '';
  renderTrocaSenhaObrigatoria();
  let trocaConcluida = false;
  try {
    await trocarSenhaProvisoria(senha);
    trocaConcluida = true;
    const email = state.usuario?.email || state.auth.email;
    const sessao = await entrarComSenha(email, senha);
    if (!sessao?.user?.email) {
      throw new Error('Entre novamente usando a nova senha.');
    }
    state.auth.loading = false;
    state.auth.message = '';
    await iniciarApp(false);
  } catch (erro) {
    state.auth.loading = false;
    if (trocaConcluida) {
      state.auth.email = state.usuario?.email || state.auth.email;
      state.auth.message = `A senha foi alterada. Entre com sua nova senha para continuar. ${erro.message || ''}`.trim();
      renderLogin();
    } else {
      state.auth.message = erro.message || 'Não foi possível alterar a senha.';
      renderTrocaSenhaObrigatoria();
    }
  }
}
async function entrarNoHub(event) {
  event.preventDefault();

  const identificador = document.getElementById('login_username')?.value || '';
  const password = document.getElementById('login_password')?.value || '';

  try {
    state.auth.identificador = identificador;
    state.auth.loading = true;
    state.auth.message = '';
    renderLoginLoading();

    const sessao = await entrarComSenha(identificador, password);

    if (!sessao?.user?.email) {
      throw new Error('Não foi possível iniciar a sessão. Tente novamente.');
    }

    state.auth.email = sessao.user.email;

    renderLoading();
    const carregou = await iniciarApp(false);

    if (!carregou) {
      state.auth.loading = false;
    }
  } catch (erro) {
    state.auth.loading = false;
    state.auth.message = erro.message || 'Não foi possível entrar. Confira nome de usuário e senha.';
    renderLogin();
  }
}

async function sair() {
  if (edicaoMatrizAlteradaAr() && !window.confirm('Há alterações não salvas na lista de produtos. Deseja sair e descartá-las?')) return;

  try {
    await sairDoHub();
  } catch (erro) {
    console.warn('Não foi possível encerrar a sessão:', erro);
  }

  limparDadosSessao();
  state.auth.loading = false;
  renderLogin();
}

function renderLoading(mensagem = 'Carregando sistema...') {
  renderAcessoVidro(`<p class="hub-acesso-espera" role="status">${escapeHtml(mensagem)}</p>`);
}

function renderHubLoading(mensagem = 'Carregando...') {
  return `
    <div class="hub-loading" role="status" aria-live="polite" aria-busy="true">
      <span class="hub-loading-spinner" aria-hidden="true"></span>
      <span class="hub-loading-text">${escapeHtml(mensagem)}</span>
    </div>
  `;
}

function renderErro(mensagem) {
  document.getElementById('app').innerHTML = `
    <section class="error-card">
      <h1>Não foi possível carregar o Hub</h1>
      <p>${escapeHtml(mensagem)}</p>
      <div class="error-actions">
        <button class="save-btn" type="button" onclick="iniciarApp()">Tentar novamente</button>
        <button class="secondary-btn" type="button" onclick="sair()">Sair</button>
      </div>
    </section>
  `;
}

function aplicarConfigVisual() {
  if (!state.config) return;


  atualizarTituloPagina(state.config.nome_sistema || 'PAINEL TRANSMARES');
}

function definirTemaInicial() {
  const temaApi = state.meta?.modo_visual_efetivo;
  const preferenciaUsuario = state.usuario?.preferencia_modo_visual;
  const padraoSistema = state.config?.modo_visual_padrao || 'claro';

  state.temaAtual = temaApi || preferenciaUsuario || padraoSistema || 'claro';

  aplicarTema();
}

function aplicarTema() {
  if (state.temaAtual === 'escuro') {
    document.body.classList.add('dark');
  } else {
    document.body.classList.remove('dark');
  }
}

function alternarTema() {
  state.temaAtual = state.temaAtual === 'escuro' ? 'claro' : 'escuro';
  aplicarTema();

  chamarApi('saveUserTheme', {
    modo: state.temaAtual
  }).catch(() => {
    console.warn('Não foi possível salvar a preferência de tema.');
  });

  renderizarRotaAtual();
}

function renderDashboard() {
  renderHomeVidro();
}

// Tudo o que o usuário pode colocar na Home, com o padrão do administrador.
function obterItensHome() {
  const padraoModulos = new Set(state.cards.map(card => card.id));
  const modulos = (state.homeModulos || []).map(card => ({
    chave: card.id, titulo: card.titulo, padrao: padraoModulos.has(card.id), submodulo: null
  }));
  // Sem preferências disponíveis, a Home fica só com os módulos.
  if (!state.homePreferencias) return modulos;

  const nomes = new Map([
    ...(state.homeModuleSettings?.modules || []).map(item => [item.slug, item.nome]),
    ...(state.homeModulos || []).map(item => [item.id, item.titulo]),
    ['painel-ar', 'Painel AR'], ['central-senhas', 'Central de Senhas'], ['rh-dp', 'RH/DP'],
    ['financeiro', 'Financeiro'], ['administracao', 'Administração'],
    ...Object.entries(HOME_SUBMODULE_PARENT_LABELS)
  ]);
  const padraoSubmodulos = new Set((state.homeModuleSettings?.submodules || [])
    .filter(item => item.exibir_home === true).map(item => item.key));

  return modulos.concat(HOME_SUBMODULES
    .filter(item => submoduloHomeEstaAtivo(item) && moduloEstaAtivo(item.parent) && podeVisualizarSubmoduloHome(item))
    .map(item => ({
      chave: item.key, titulo: item.label, padrao: padraoSubmodulos.has(item.key),
      submodulo: item, pai: nomes.get(item.parent) || item.parent
    })));
}

function itemHomeMarcado(item) {
  return state.homePreferencias?.[item.chave] ?? item.padrao;
}

function obterCartoesHome() {
  const marcados = obterItensHome().filter(itemHomeMarcado);
  // O Painel AR não tem tela própria: se o destino dele já é um cartão, não repete.
  const destinoAr = obterSubmoduloArPorAba(obterPrimeiraAbaDisponivelAr())?.key;
  const temDestinoAr = marcados.some(item => item.chave === destinoAr);
  return marcados.filter(item => !(temDestinoAr && item.chave === 'painel-ar'));
}

function abrirPersonalizacaoHome() {
  const itens = obterItensHome();
  const dialog = document.createElement('dialog');
  dialog.className = 'tm-personalizar';
  dialog.setAttribute('aria-labelledby', 'tm-personalizar-titulo');
  // Um bloco por módulo: o próprio módulo primeiro, depois os submódulos dele.
  const grupos = new Map();
  itens.forEach(item => {
    const id = item.submodulo?.parent || item.chave;
    const grupo = grupos.get(id) || { nome: item.pai || item.titulo, itens: [] };
    grupo.itens.push(item);
    grupos.set(id, grupo);
  });
  const opcao = item => `<label><input type="checkbox" value="${escapeAttr(item.chave)}" ${itemHomeMarcado(item) ? 'checked' : ''}><span>${escapeHtml(item.titulo)}${item.submodulo ? '' : '<small>Módulo</small>'}</span></label>`;
  dialog.innerHTML = `
    <header>
      <div>
        <h2 id="tm-personalizar-titulo">Personalizar minha Home</h2>
        <p>Marque os atalhos que você quer ver.</p>
      </div>
      <button class="tm-personalizar-fechar" type="button" data-acao="cancelar" aria-label="Fechar"><i data-lucide="x" aria-hidden="true"></i></button>
    </header>
    <div class="tm-personalizar-campo">
      <i data-lucide="search" aria-hidden="true"></i>
      <input class="tm-personalizar-busca" type="search" placeholder="Buscar atalho..." aria-label="Buscar atalho">
    </div>
    <div class="tm-personalizar-lista">
      ${[...grupos.values()].map(grupo => `<section><h3>${escapeHtml(grupo.nome)}</h3><div>${grupo.itens.map(opcao).join('')}</div></section>`).join('')}
      <p data-vazio hidden>Nenhum atalho encontrado.</p>
    </div>
    <p role="alert"></p>
    <footer>
      <button class="hub-ds-button" type="button" data-acao="restaurar">Restaurar padrão</button>
      <span data-contagem role="status"></span>
      <button class="hub-ds-button hub-ds-button--primary" type="button" data-acao="salvar">Salvar</button>
    </footer>
  `;

  const contar = () => {
    const total = dialog.querySelectorAll('.tm-personalizar-lista input:checked').length;
    dialog.querySelector('[data-contagem]').textContent = `${total} ${total === 1 ? 'selecionado' : 'selecionados'}`;
  };
  contar();
  dialog.addEventListener('change', contar);
  dialog.querySelector('.tm-personalizar-busca').addEventListener('input', event => {
    const normalizar = texto => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const busca = normalizar(event.target.value.trim());
    const rotulos = [...dialog.querySelectorAll('.tm-personalizar-lista label')];
    // Buscar pelo nome do módulo mostra o bloco inteiro.
    rotulos.forEach(rotulo => {
      const modulo = rotulo.closest('section').querySelector('h3').textContent;
      rotulo.hidden = !normalizar(`${modulo} ${rotulo.textContent}`).includes(busca);
    });
    dialog.querySelectorAll('.tm-personalizar-lista section').forEach(secao => {
      secao.hidden = !secao.querySelector('label:not([hidden])');
    });
    dialog.querySelector('[data-vazio]').hidden = rotulos.some(rotulo => !rotulo.hidden);
  });

  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', async event => {
    const acao = event.target.closest('[data-acao]')?.dataset.acao;
    if (!acao) return;
    if (acao === 'cancelar') return dialog.close();

    // Guarda só o que difere do padrão, para que padrões novos cheguem ao restante.
    const escolhas = acao === 'restaurar' ? {} : { ...state.homePreferencias };
    if (acao === 'salvar') {
      const marcados = new Set([...dialog.querySelectorAll('input:checked')].map(input => input.value));
      itens.forEach(item => {
        if (marcados.has(item.chave) === item.padrao) delete escolhas[item.chave];
        else escolhas[item.chave] = marcados.has(item.chave);
      });
    }

    const botoes = dialog.querySelectorAll('button');
    botoes.forEach(botao => { botao.disabled = true; });
    const response = await chamarApi('saveHomePreferences', { escolhas });
    if (!response.ok) {
      botoes.forEach(botao => { botao.disabled = false; });
      dialog.querySelector('[role="alert"]').textContent = obterMensagemApi(response, 'Não foi possível salvar sua Home.');
      return;
    }
    state.homePreferencias = escolhas;
    dialog.close();
    renderHomeVidro();
  });

  document.querySelector('.tm-home').append(dialog);
  dialog.showModal();
  dialog.querySelector('.tm-personalizar-busca').focus();
}

// Um cartão por módulo, com os atalhos escolhidos dentro dele.
function renderCartoesModulosHome(itens) {
  const grupos = new Map();
  itens.forEach(item => {
    const id = item.submodulo?.parent || item.chave;
    const grupo = grupos.get(id) || { id, nome: item.pai || item.titulo, modulo: null, atalhos: [] };
    if (item.submodulo) grupo.atalhos.push(item);
    else grupo.modulo = item;
    grupos.set(id, grupo);
  });
  const icones = { 'painel-ar': 'badge-check', 'operacoes-corretora': 'workflow' };

  const ordem = state.homePreferencias?._ordem || {};
  const arrastavel = state.homePreferencias ? 'draggable="true"' : '';

  return ordenarPorChaves([...grupos.values()], ordem.modulos, grupo => grupo.id).map(({ id, nome, modulo, atalhos }) => {
    const titulo = `<i data-lucide="${icones[id] || obterIconeMenuHub({ id })}" aria-hidden="true"></i><span>${escapeHtml(modulo?.titulo || nome)}</span>`;
    return `
      <section class="tm-modulo" data-grupo="${escapeAttr(id)}" ${arrastavel}>
        <h2>${modulo
          ? `<a href="${escapeAttr(montarCaminhoHub(modulo.chave))}" data-modulo="${escapeAttr(modulo.chave)}" draggable="false">${titulo}</a>`
          : `<span class="tm-modulo-titulo">${titulo}</span>`}</h2>
        ${atalhos.length ? `<ul>${ordenarPorChaves(atalhos, ordem.atalhos).map(item => `
          <li ${arrastavel}><a draggable="false" href="${escapeAttr(`${obterBaseHub(window.location.pathname)}${item.submodulo.route}`)}" data-submodulo="${escapeAttr(item.chave)}">${escapeHtml(item.titulo)}<i data-lucide="chevron-right" aria-hidden="true"></i></a></li>`).join('')}</ul>` : ''}
      </section>
    `;
  }).join('');
}

async function salvarOrdemHome({ modulos, atalhos }) {
  const anterior = state.homePreferencias;
  const escolhas = {
    ...anterior,
    _ordem: {
      modulos: juntarOrdem(modulos, anterior._ordem?.modulos),
      atalhos: juntarOrdem(atalhos, anterior._ordem?.atalhos)
    }
  };
  state.homePreferencias = escolhas;
  const response = await chamarApi('saveHomePreferences', { escolhas });
  if (response.ok || state.homePreferencias !== escolhas) return;
  state.homePreferencias = anterior;
  const grade = document.querySelector('.tm-home .tm-grid');
  if (!grade) return;
  renderHomeVidro();
  document.querySelector('.tm-home .tm-grid').insertAdjacentHTML('afterend',
    `<p class="tm-vazio" role="alert">${escapeHtml(obterMensagemApi(response, 'Não foi possível salvar a ordem.'))}</p>`);
}

function renderHomeVidro() {
  const nome = state.usuario?.nome?.trim();
  const primeiroNome = nome && !nome.includes('@') ? nome.split(/\s+/)[0] : '';
  const inicio = HUB_MENU_TREE.find(item => item.id === 'inicio');
  const cartoes = renderCartoesModulosHome(obterCartoesHome());

  const muralRecolhido = sessionStorage.getItem('tm-mural-recolhido') === '1';
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="tm-home tm-hub-home hub-ds hub-vidro-operacional hub-vidro-layout">
      ${renderHubTopbar([...obterBreadcrumbHub(), inicio], state.homePreferencias ? `
        <button type="button" data-personalizar-home title="Personalizar minha Home" aria-label="Personalizar minha Home">
          <i data-lucide="sliders-horizontal" aria-hidden="true"></i>
        </button>` : '')}
      <main>
        <div class="tm-conteudo">
          <h1 class="hub-ds-title">${primeiroNome ? `Olá, ${escapeHtml(primeiroNome)}.` : 'Olá!'}</h1>
          <nav class="tm-links quick-links-list" aria-label="Links rápidos">${renderFavoritos()}</nav>
          <div class="tm-grid hub-ds-entry-grid" id="modulos">${cartoes}</div>
          ${cartoes ? '' : '<p class="tm-vazio" role="status">Nenhum módulo na sua Home.</p>'}
        </div>
        <aside class="tm-mural${muralRecolhido ? ' is-recolhido' : ''}" aria-labelledby="tm-mural-titulo">
          <div class="tm-mural-topo">
            <h2 id="tm-mural-titulo">Mural</h2>
            <button type="button" class="tm-mural-alternar" data-mural-alternar aria-controls="tm-mural-corpo" aria-expanded="${!muralRecolhido}">${muralRecolhido ? 'Mostrar' : 'Ocultar'}</button>
          </div>
          <div id="tm-mural-corpo">
            <section><h3>Avisos internos</h3>${renderAvisos()}</section>
            <section><h3>Aniversariantes</h3>${renderAniversariantes()}</section>
          </div>
        </aside>
      </main>
      ${renderModalConfigurarModulosHome()}
    </div>
  `;

  const home = app.querySelector('.tm-home');
  home.querySelector('[data-personalizar-home]')?.addEventListener('click', abrirPersonalizacaoHome);
  home.querySelector('[data-mural-alternar]').addEventListener('click', event => {
    const recolhido = home.querySelector('.tm-mural').classList.toggle('is-recolhido');
    event.currentTarget.setAttribute('aria-expanded', String(!recolhido));
    event.currentTarget.textContent = recolhido ? 'Mostrar' : 'Ocultar';
    sessionStorage.setItem('tm-mural-recolhido', recolhido ? '1' : '0');
  });
  if (state.homePreferencias) {
    ativarArrasteHome(home.querySelector('.tm-grid'), { aoSoltar: salvarOrdemHome, aoCancelar: renderHomeVidro });
  }
  const abrirCartao = ({ modulo, submodulo }) => (submodulo ? navegarParaSubmoduloHome(submodulo) : abrirModulo(modulo));
  home.querySelector('.tm-grid').addEventListener('keydown', event => {
    if (event.key === ' ' && (event.target.dataset.modulo || event.target.dataset.submodulo)) {
      event.preventDefault();
      abrirCartao(event.target.dataset);
    }
  });
  home.addEventListener('click', event => {
    const link = event.target.closest('.tm-grid a, .hub-vidro-menu-global > [data-hub-nav-id="inicio"]');
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (link.dataset.modulo || link.dataset.submodulo) {
      abrirCartao(link.dataset);
      return;
    }
    window.scrollTo(0, 0);
  });
}

function montarItensMenuLateral(items, rota, modulo, nivel = 0) {
  return items.map(item => {
    const filhos = item.children || [];
    // Grupo com um único filho de mesmo nome vira link direto, como no menu em cascata.
    if (filhos.length === 1 && filhos[0].label === item.label) item = { ...filhos[0], id: item.id };
    const base = { id: item.id, label: item.label, icone: nivel === 0 ? obterIconeMenuHub(item) : '' };
    if (item.type === 'group') {
      return {
        ...base,
        ativo: itemMenuAbrangeRotaVidro(item, rota, modulo),
        filhos: montarItensMenuLateral(item.children || [], rota, modulo, nivel + 1)
      };
    }
    const disponivel = ['active', 'alias-required'].includes(item.status || 'active');
    return {
      ...base,
      href: disponivel ? obterCaminhoMenuHub(item) : '',
      ativo: nivel === 0 ? itemMenuAbrangeRotaVidro(item, rota, modulo) : itemMenuEstaAtivoHub(item)
    };
  });
}

function sincronizarMenuLateral() {
  const { modulo } = obterContextoRotaHub();
  const itens = montarItensMenuLateral(filtrarMenuHub(), obterRotaRelativaAtualHub(), modulo);
  atualizarMenuLateral(itens, navegarParaRota);
}

function renderCabecalhoVidro(breadcrumb, classes = 'hub-ds-header', acoes = '') {
  sincronizarMenuLateral();
  return `
    <header class="topbar tm-bar ${classes}">
      <button type="button" class="hub-menu-alternar" data-menu-alternar aria-controls="hub-menu" aria-label="Expandir ou recolher menu" title="Expandir ou recolher menu">
        <i data-lucide="menu" aria-hidden="true"></i>
      </button>
      ${renderHeaderLogo()}
      ${renderHubBreadcrumb(breadcrumb, '/')}
      <div class="tm-actions">
        ${acoes}
        ${podeConfigurarModulosHome() ? `
        <button type="button" data-config-modulos title="Configurar módulos" aria-label="Configurar módulos">
          <i data-lucide="layout-grid" aria-hidden="true"></i>
        </button>` : ''}
        ${renderHubNotificationBell({ usarIconeLucide: true })}
        <button type="button" onclick="alternarTema()" title="${state.temaAtual === 'escuro' ? 'Ativar modo claro' : 'Ativar modo escuro'}" aria-label="${state.temaAtual === 'escuro' ? 'Ativar modo claro' : 'Ativar modo escuro'}">
          <i data-lucide="${state.temaAtual === 'escuro' ? 'sun' : 'moon'}" aria-hidden="true"></i>
        </button>
      </div>
      ${renderHubUserBox()}
    </header>
  `;
}

function renderItensCascataHub(id) {
  const grupo = encontrarItemMenuHub(id);
  return grupo?.children.map(item => {
    const filhos = item.children.filter(filho => ['active', 'alias-required'].includes(filho.status));
    if (filhos.length === 1 && filhos[0].label === item.label) item = filhos[0];
    if (item.type === 'group') {
      return `<button type="button" role="menuitem" data-hub-nav-grupo="${escapeAttr(item.id)}" aria-haspopup="menu" aria-expanded="false">${escapeHtml(item.label)}</button>`;
    }
    if (!['active', 'alias-required'].includes(item.status || 'active')) {
      return `<button type="button" role="menuitem" disabled>${escapeHtml(item.label)} · Em breve</button>`;
    }
    return `<a role="menuitem" data-hub-nav-rota href="${escapeAttr(obterCaminhoMenuHub(item))}" ${itemMenuEstaAtivoHub(item) ? 'aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`;
  }).join('');
}

document.getElementById('app').addEventListener('click', event => {
  if (event.defaultPrevented) return;
  const botao = event.target.closest('[data-config-modulos], a[data-hub-nav-rota]');
  const tela = botao?.closest('.tm-home, .hub-vidro-operacional');
  if (!tela) return;

  if (botao.matches('[data-config-modulos]')) {
    navegarParaConfiguracaoModulosHome();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  navegarParaRota(botao.getAttribute('href'));
});

instalarCascataHub(renderItensCascataHub);

function montarTelaOperacionalVidro({ breadcrumb, menu = '', menuPrincipal = false, conteudo, classe }) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="hub-layout hub-ds hub-vidro-operacional ${classe}">
      ${menuPrincipal ? renderHubTopbar(breadcrumb) : renderCabecalhoVidro(breadcrumb, 'hub-ds-header hub-ds-shell')}
      <main class="hub-ds-shell">
        ${menu}
        ${conteudo}
      </main>
    </div>
  `;
}

function podeVisualizarSubmoduloHome(item) {
  // A visão geral só leva à Consultoria 360°: sem esse acesso, não há o que abrir.
  if (item?.key === 'operacoes.corretora.visao_geral') return pode('consultoria_360', 'view');
  if (!item?.permission) return true;
  // Além do acesso à tela, o perfil precisa ter a permissão do próprio atalho.
  // Exceção: as chaves "operacoes.*" não são concedidas a nenhum perfil; vale a da ferramenta.
  if (!item.key.startsWith('operacoes.') && !pode(item.key, 'view')
    && !state.permissions?.atalhos?.includes(item.key)) return false;
  if (item.key === 'central_senhas.links') {
    return pode(item.permission, 'view') || podeAcessarGerenciamentoLinks();
  }
  return pode(item.permission, 'view');
}

function navegarParaSubmoduloHome(key) {
  const item = HOME_SUBMODULES.find(submodule => submodule.key === key);
  if (!item || !submoduloHomeEstaAtivo(item) || !moduloEstaAtivo(item.parent)
    || !podeVisualizarSubmoduloHome(item)) {
    return renderModuloIndisponivel(item?.parent || '');
  }

  const [pathname = '/', hash = ''] = item.route.split('#');
  const base = obterBaseHub(window.location.pathname);
  const url = new URL(window.location.href);
  url.pathname = `${base}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
  url.hash = hash ? `#${hash}` : '';
  window.history.pushState({}, '', url);
  return renderizarRotaAtual();
}

function podeConfigurarModulosHome() {
  return pode('admin.modulos', 'update') || pode('admin', 'update') || pode('admin', 'view');
}

function renderBotaoConfigurarModulosHome() {
  if (!podeConfigurarModulosHome()) {
    return '';
  }

  return `
    <button
      class="secondary-btn module-config-edit-btn"
      type="button"
      onclick="navegarParaConfiguracaoModulosHome()"
      title="Configurar módulos"
      aria-label="Configurar módulos"
    >Configurar módulos</button>
  `;
}

function renderModalConfigurarModulosHome() {
  const modal = state.modulosHome;

  if (!modal.aberto) {
    return '';
  }

  const alterado = verificarAlteracoesModulosHome();

  return `
    <div class="modal-backdrop admin-user-modal-backdrop" data-home-modules-modal-root role="dialog" aria-modal="true" aria-label="Configurar módulos da Home">
      <section class="small-modal admin-user-modal is-permissions-stage home-modules-modal">
        <div class="small-modal-header">
          <div class="home-modules-modal-title">
            <span class="home-modules-modal-title-icon"><i data-lucide="layout-grid" aria-hidden="true"></i></span>
            <div>
            <h3>Configurar módulos</h3>
              <p>Defina o status e a exibição globais e ajuste o acesso por perfil.</p>
            </div>
          </div>
          <button class="icon-btn" type="button" onclick="fecharModalConfigurarModulosHome()" title="Fechar" aria-label="Fechar" ${modal.saving ? 'disabled' : ''}>×</button>
        </div>

        <div class="permission-modal-layout">
          <div class="permission-modal-content">
            ${modal.message ? `<p class="admin-message">${escapeHtml(modal.message)}</p>` : ''}
            ${modal.loading ? renderHubLoading('Carregando módulos...') : renderConteudoModalConfigurarModulosHome()}
          </div>
        </div>

        <div class="small-modal-actions admin-user-permissions-actions">
          <div class="home-modules-footer-actions">
            <button class="secondary-btn" type="button" data-home-modules-cancel ${!alterado ? 'hidden' : ''} onclick="fecharModalConfigurarModulosHome()" ${modal.saving ? 'disabled' : ''}>Cancelar</button>
            <button class="save-btn" type="button" onclick="salvarConfigModulosHome()" ${modal.saving || !alterado ? 'disabled' : ''}>
              ${modal.saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </section>
    </div>
  `;
}

function contarAlteracoesModulosHome() {
  return obterAlteracoesModulosHome().length
    + obterAlteracoesPermissoesPerfilModulos().reduce((total, item) => total + item.alteracoes.length, 0);
}

function textoAlteracoesModulosHome(total) {
  return total === 1 ? '1 alteração não salva' : `${total} alterações não salvas`;
}

function moduloHomeFoiAlterado(id) {
  const antes = state.modulosHome.original?.[id];
  const depois = state.modulosHome.draft?.[id];
  return Boolean(antes && depois) && (antes.status !== depois.status || antes.exibir_home !== depois.exibir_home);
}

function descartarAlteracoesModulosHome() {
  if (state.modulosHome.saving) return;
  state.modulosHome.draft = { ...state.modulosHome.original };
  state.modulosHome.profilePermissionDrafts = Object.fromEntries(
    Object.entries(state.modulosHome.profilePermissionOriginals || {}).map(([perfilId, permissoes]) => [perfilId, { ...permissoes }])
  );
  atualizarModalConfigurarModulosHome();
}

function renderConteudoPaginaConfiguracaoModulosHome() {
  const alteracoes = contarAlteracoesModulosHome();
  const erro = state.modulosHome.message.includes('Erro') || state.modulosHome.message.includes('Não foi');

  return `
    <section class="home-modules-page" data-home-modules-page-root>
      <header class="home-modules-page-header">
        <div>
          <h1 class="hub-ds-title">Configurar módulos</h1>
          <p class="hub-ds-muted">Habilite os módulos. <strong>Na Home (padrão)</strong> vale até o usuário personalizar a própria Home.</p>
        </div>
        <div class="home-modules-page-summary">
          <button class="hub-ds-button hub-ds-button--sm" type="button" onclick="voltarDaPaginaConfiguracaoModulosHome()" ${state.modulosHome.saving ? 'disabled' : ''}><i data-lucide="chevron-left" aria-hidden="true"></i> Voltar</button>
        </div>
      </header>
      ${state.modulosHome.message ? `<p class="hub-ds-message ${erro ? 'hub-ds-error' : ''}" role="status">${escapeHtml(state.modulosHome.message)}</p>` : ''}
      <div class="home-modules-page-body">
        ${state.modulosHome.loading ? renderHubLoading('Carregando módulos...') : renderConteudoModalConfigurarModulosHome()}
      </div>
      <footer class="home-modules-page-actions home-modules-footer-actions" data-home-modules-savebar ${alteracoes ? '' : 'hidden'}>
        <strong data-home-modules-count role="status">${textoAlteracoesModulosHome(alteracoes)}</strong>
        <button class="hub-ds-button" type="button" onclick="descartarAlteracoesModulosHome()" ${state.modulosHome.saving ? 'disabled' : ''}>Descartar</button>
        <button class="hub-ds-button hub-ds-button--primary" type="button" data-home-modules-save onclick="salvarConfigModulosHome()" ${state.modulosHome.saving || !alteracoes ? 'disabled' : ''}>${state.modulosHome.saving ? 'Salvando...' : 'Salvar alterações'}</button>
      </footer>
    </section>
  `;
}

function renderPaginaConfiguracaoModulosHome() {
  return renderHubShell({
    tituloPagina: 'Configuração de módulos',
    descricaoPagina: 'Defina status, presença na Home e acesso por perfil em um único lugar.',
    classeConteudo: 'home-modules-page-host',
    conteudo: renderConteudoPaginaConfiguracaoModulosHome()
  });
}

function obterVistaModulosHome() {
  return pode('admin.permissoes', 'view') && state.modulosHome.vista === 'acesso' ? 'acesso' : 'situacao';
}

function renderAbaModulosHome(grupo, valor, label, ativo, acao) {
  return `<button class="hm-tab" type="button" data-home-module-focus="${grupo}-${valor}" onclick="${acao}('${valor}')" aria-pressed="${ativo}">${escapeHtml(label)}</button>`;
}

function renderConteudoModalConfigurarModulosHome() {
  const vista = obterVistaModulosHome();
  return `
    <div class="home-modules-modal-content">
      <div class="home-modules-toolbar">
        ${pode('admin.permissoes', 'view') ? `
          <div class="hm-tabs" role="group" aria-label="O que configurar">
            ${renderAbaModulosHome('vista', 'situacao', 'Situação', vista === 'situacao', 'alterarVistaModulosHome')}
            ${renderAbaModulosHome('vista', 'acesso', 'Acesso por perfil', vista === 'acesso', 'alterarVistaModulosHome')}
          </div>` : ''}
        ${vista === 'acesso' ? renderSeletorPerfilModulosHome() : ''}
        <label class="home-modules-search">
          <i data-lucide="search" aria-hidden="true"></i>
          <input type="search" data-home-modules-search data-home-module-focus="search" value="${escapeAttr(state.modulosHome.busca || '')}" placeholder="Buscar módulo..." aria-label="Buscar módulo ou submódulo" oninput="alterarBuscaModuloHome(this.value)">
        </label>
        ${vista === 'situacao' ? renderAcoesLoteModulosHome() : ''}
      </div>
      <div class="home-modules-modal-table-wrap">
        ${renderListaModulosHomeModal()}
      </div>
    </div>
  `;
}

function renderSeletorPerfilModulosHome() {
  const modal = state.modulosHome;
  const perfis = modal.profiles || [];

  return `
    <label class="home-modules-profile-select-label">
      <span>Perfil</span>
      <select class="home-modules-area-select" data-home-module-focus="profile-select" aria-label="Escolher perfil para configurar os módulos" title="Acesso por permissões de visualização; atalhos ligados ao mesmo recurso compartilham o acesso." onchange="selecionarPerfilModulosHome(this.value)" ${modal.saving || !perfis.length ? 'disabled' : ''}>
        <option value="">Selecione um perfil</option>
        ${perfis.map(perfil => `<option value="${escapeAttr(perfil.id)}" ${perfil.id === modal.selectedProfileId ? 'selected' : ''}>${escapeHtml(perfil.nome || perfil.slug || 'Perfil')}</option>`).join('')}
      </select>
    </label>
  `;
}

const AREAS_MODULOS_HOME = [
  { id: 'corretora', label: 'Corretora', slugs: ['links-corretora'] },
  { id: 'ar', label: 'AR', slugs: ['links-ar', 'painel-ar'] },
  { id: 'gestao', label: 'Gestão', slugs: ['links-gestao', 'central-senhas', 'rh-dp', 'administracao'] },
  { id: 'operacoes', label: 'Operações', slugs: [], virtualParents: ['operacoes'] },
  { id: 'operacoes-corretora', label: 'Operações > Corretora', slugs: [], virtualParents: ['operacoes-corretora'] },
  { id: 'financeiro', label: 'Financeiro', slugs: ['financeiro'] }
];

const HOME_SUBMODULE_PARENT_LABELS = {
  operacoes: 'Operações',
  'operacoes-corretora': 'Operações > Corretora'
};

function obterModuloHomeDraft(id) {
  const draft = state.modulosHome.draft || {};

  if (draft[id] && typeof draft[id] === 'object') {
    return draft[id];
  }

  return {
    exibir_home: true,
    status: 'ativo'
  };
}

function obterStatusModuloHomeDraft(id) {
  return obterModuloHomeDraft(id).status === 'inativo' ? 'inativo' : 'ativo';
}

function aplicarSnapshotConfiguracaoModulosHome(data = {}) {
  const modules = data.modules || [];
  const submodules = data.submodules || [];
  const profiles = data.profiles || [];
  const profilePermissions = data.profilePermissions || [];
  const original = [...modules, ...submodules.map(item => ({
    id: item.key,
    status: item.status,
    exibir_home: item.exibir_home
  }))].reduce((acc, modulo) => {
    acc[modulo.id] = {
      exibir_home: modulo.status !== 'inativo' && modulo.exibir_home !== false,
      status: modulo.status === 'inativo' ? 'inativo' : 'ativo'
    };
    return acc;
  }, {});

  state.modulosHome.modules = modules;
  state.modulosHome.submodules = submodules;
  state.modulosHome.profiles = profiles;
  state.modulosHome.profilePermissions = profilePermissions;
  state.modulosHome.profilePermissionOriginals = profiles.reduce((acc, perfil) => {
    acc[perfil.id] = mapearPermissoesVisibilidadePerfilModulo(profilePermissions, perfil.id);
    return acc;
  }, {});
  state.modulosHome.profilePermissionDrafts = Object.fromEntries(
    Object.entries(state.modulosHome.profilePermissionOriginals).map(([perfilId, permissoes]) => [perfilId, { ...permissoes }])
  );
  if (!profiles.some(perfil => perfil.id === state.modulosHome.selectedProfileId)) {
    state.modulosHome.selectedProfileId = profiles[0]?.id || '';
  }
  state.modulosHome.original = original;
  state.modulosHome.draft = { ...original };
  state.homeModuleSettings = { modules, submodules };
}

function mapearPermissoesVisibilidadePerfilModulo(permissoes = [], perfilId = '') {
  return (permissoes || []).reduce((acc, permissao) => {
    if (permissao.perfil_id === perfilId && permissao.acao === 'view' && permissao.permitido !== false) {
      acc[permissao.recurso_chave] = true;
    }
    return acc;
  }, {});
}

function renderListaModulosHomeModal() {
  const query = normalizarTextoBuscaModuloHome(state.modulosHome.busca || '');
  const submodulosDe = (parent, correspondePai) => (state.modulosHome.submodules || [])
    .filter(item => item.parent === parent)
    .filter(item => correspondePai || correspondeBuscaModuloHome(item.label, query));

  // As áreas definem só a ordem; a tela é uma lista única.
  const linhas = AREAS_MODULOS_HOME.flatMap(area => (state.modulosHome.modules || [])
    .filter(modulo => area.slugs.includes(modulo.slug))
    .map(modulo => {
      const nome = modulo.nome || modulo.slug;
      const corresponde = correspondeBuscaModuloHome(nome, query);
      const submodulos = submodulosDe(modulo.slug, corresponde);
      if (!corresponde && !submodulos.length) return '';
      return renderLinhaModuloHomeModal({ ...modulo, contexto: !corresponde }) + renderSubmodulosModal(modulo, submodulos);
    })
    .concat((area.virtualParents || []).map(parent => {
      const nome = HOME_SUBMODULE_PARENT_LABELS[parent] || parent;
      return renderSubmodulosModal({ id: null, slug: parent, nome }, submodulosDe(parent, correspondeBuscaModuloHome(nome, query)));
    }))
  ).join('');

  return `
    <div class="home-modules-list">
      ${linhas ? `<div class="hm-lista">${linhas}</div>` : '<p class="home-modules-empty">Nenhum item encontrado.</p>'}
    </div>
  `;
}

function renderAcoesLoteModulosHome() {
  return `
    <details class="hm-menu" onfocusout="if (!this.contains(event.relatedTarget)) this.open = false">
      <summary data-home-module-focus="bulk">Ações em lote</summary>
      <div onmousedown="event.preventDefault()">
        <button type="button" onclick="aplicarAcaoLoteModulosHome(true)" ${state.modulosHome.saving ? 'disabled' : ''}>Habilitar tudo</button>
        <button type="button" onclick="aplicarAcaoLoteModulosHome(false)" ${state.modulosHome.saving ? 'disabled' : ''}>Desabilitar tudo</button>
        <small>Vale para todos os itens, inclusive fora da busca. Módulos protegidos continuam habilitados.</small>
      </div>
    </details>
  `;
}

function atualizarModalConfigurarModulosHome({ preservarBusca = false } = {}) {
  const raizAtual = document.querySelector('[data-home-modules-modal-root]');
  const raizPaginaAtual = document.querySelector('[data-home-modules-page-root]');
  const raizComponente = raizPaginaAtual || raizAtual;
  if (!raizComponente) {
    renderDashboard();
    return;
  }

  const ativo = document.activeElement;
  const foco = ativo?.closest('[data-home-module-focus]')?.dataset.homeModuleFocus;
  const cursor = ativo?.matches('[data-home-modules-search]') ? ativo.selectionStart : null;
  const scrollTop = raizAtual?.querySelector('.permission-modal-content')?.scrollTop || 0;
  const pageScrollTop = window.scrollY || 0;

  if (preservarBusca) {
    const listaAtual = raizComponente.querySelector('.home-modules-modal-table-wrap');
    if (listaAtual) {
      listaAtual.innerHTML = renderListaModulosHomeModal();
      aplicarIconesLucideHub(listaAtual);
      normalizarTooltipsGlobais(listaAtual);
    }
    return;
  }

  if (raizPaginaAtual) {
    raizPaginaAtual.outerHTML = renderConteudoPaginaConfiguracaoModulosHome();
    const novaRaizPagina = document.querySelector('[data-home-modules-page-root]');
    if (novaRaizPagina) {
      aplicarIconesLucideHub(novaRaizPagina);
      normalizarTooltipsGlobais(novaRaizPagina);
    }
    if (foco && novaRaizPagina) {
      const novoAtivo = [...novaRaizPagina.querySelectorAll('[data-home-module-focus]')]
        .find(elemento => elemento.dataset.homeModuleFocus === foco);
      novoAtivo?.focus({ preventScroll: true });
      if (cursor !== null) novoAtivo?.setSelectionRange?.(cursor, cursor);
    }
    window.scrollTo(0, pageScrollTop);
    return;
  }

  raizAtual.outerHTML = renderModalConfigurarModulosHome();
  const novaRaiz = document.querySelector('[data-home-modules-modal-root]');
  if (novaRaiz) {
    aplicarIconesLucideHub(novaRaiz);
    normalizarTooltipsGlobais(novaRaiz);
  }
  const conteudo = novaRaiz?.querySelector('.permission-modal-content');
  if (conteudo) conteudo.scrollTop = scrollTop;

  if (foco && novaRaiz) {
    const novoAtivo = [...novaRaiz.querySelectorAll('[data-home-module-focus]')]
      .find(elemento => elemento.dataset.homeModuleFocus === foco);
    novoAtivo?.focus({ preventScroll: true });
    if (cursor !== null) novoAtivo?.setSelectionRange?.(cursor, cursor);
  }
}

function aplicarStatusAoDraft(draft, id, habilitar) {
  const atual = obterModuloHomeDraft(id);
  draft[id] = {
    ...atual,
    status: habilitar ? 'ativo' : 'inativo',
    exibir_home: habilitar && atual.exibir_home !== false
  };
}

function aplicarAcaoLoteModulosHome(habilitar) {
  if (state.modulosHome.saving) return;
  const slugs = new Set(AREAS_MODULOS_HOME.flatMap(area => area.slugs));
  const pais = new Set(AREAS_MODULOS_HOME.flatMap(area => [...area.slugs, ...(area.virtualParents || [])]));
  const draft = { ...(state.modulosHome.draft || {}) };

  for (const modulo of state.modulosHome.modules || []) {
    if (!slugs.has(modulo.slug)) continue;
    if (!habilitar && modulo.bloqueavel === false) continue;
    aplicarStatusAoDraft(draft, modulo.id, habilitar);
  }

  for (const submodulo of state.modulosHome.submodules || []) {
    if (pais.has(submodulo.parent)) aplicarStatusAoDraft(draft, submodulo.key, habilitar);
  }

  state.modulosHome.draft = draft;
  atualizarModalConfigurarModulosHome();
}

function normalizarTextoBuscaModuloHome(valor = '') {
  return String(valor || '').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function correspondeBuscaModuloHome(valor, query) {
  return !query || normalizarTextoBuscaModuloHome(valor).includes(query);
}

const HOME_SUBMODULE_ICONS = {
  'painel_ar.gerar_links': 'link-2',
  'painel_ar.crm_2': 'contact',
  'painel_ar.crm2.cadastro_pf': 'user-round',
  'painel_ar.crm2.cadastro_pj': 'building-2',
  'painel_ar.crm2.vinculos': 'network',
  'painel_ar.crm2.pedidos': 'shopping-bag',
  'painel_ar.crm2.oportunidades': 'target',
  'painel_ar.crm2.comunicacao': 'messages-square',
  'painel_ar.crm2.automacoes': 'workflow',
  'painel_ar.produtos': 'package',
  'painel_ar.validacoes': 'badge-check',
  'painel_ar.crm': 'users-round',
  'central_senhas.acessos': 'key-round',
  'central_senhas.links': 'link-2',
  'central_senhas.links_corretora': 'briefcase-business',
  'central_senhas.links_ar': 'calculator',
  'central_senhas.links_gestao': 'settings-2',
  'operacoes.corretora.visao_geral': 'compass',
  'operacoes.corretora.consultoria_360': 'briefcase-business',
  'operacoes.corretora.simulador_saude': 'heart-pulse',
  'simulador_saude.catalogo': 'tags',
  'financeiro.dashboard': 'layout-dashboard',
  'financeiro.lancamentos': 'receipt-text',
  'home.financeiro.lancamentos.titulos': 'file-text',
  'home.financeiro.lancamentos.receber': 'hand-coins',
  'home.financeiro.lancamentos.pagar': 'receipt',
  'home.financeiro.lancamentos.parcelas': 'calendar-range',
  'home.financeiro.lancamentos.recorrentes': 'repeat',
  'home.financeiro.lancamentos.rateios': 'split',
  'home.financeiro.lancamentos.baixas': 'circle-dollar-sign',
  'financeiro.conciliacao': 'scale',
  'financeiro.cartoes': 'credit-card',
  'financeiro.relatorios': 'chart-no-axes-column-increasing',
  'financeiro.cadastros': 'contact',
  'home.financeiro.cadastros.pessoas': 'users-round',
  'home.financeiro.cadastros.contas': 'wallet',
  'home.financeiro.cadastros.categorias': 'tags',
  'home.financeiro.cadastros.centros_custo': 'landmark',
  'home.financeiro.cadastros.linhas_negocio': 'chart-pie',
  'home.financeiro.cadastros.contratos': 'file-signature',
  'financeiro.configuracoes': 'settings',
  'home.financeiro.configuracoes.parametros': 'sliders-horizontal',
  'home.financeiro.configuracoes.alertas': 'bell-ring',
  'home.financeiro.configuracoes.backups': 'database',
  'home.financeiro.configuracoes.auditoria': 'shield-check',
  'home.financeiro.configuracoes.homologacao': 'test-tube-diagonal',
  'rh_dp.dashboard': 'layout-dashboard',
  'rh_dp.colaboradores': 'users-round',
  'rh_dp.demandas_contabilidade': 'clipboard-list',
  'rh_dp.fechamentos': 'calendar-check',
  'admin.sistema.corretora': 'building-2',
  'admin.logs_integracoes': 'scroll-text',
  'admin.limites': 'sliders-horizontal',
  'admin.categorias': 'tags',
  'admin.grupos': 'users-round',
  'admin.usuarios': 'user-round',
  'admin.perfis': 'id-card',
  'admin.parceiros_indicacao': 'hand-coins'
};

function renderSubmodulosModal(modulo, submodules = []) {
  const paiNome = modulo.nome || modulo.slug;
  return submodules.map(item => {
    const grupo = item.group
      ? (HOME_SUBMODULES.find(outro => outro.key === item.group) || HOME_SUBMODULE_GROUPS[item.group])
      : null;
    return renderLinhaModuloHomeModal({
      id: item.key,
      nome: item.label,
      origem: grupo ? `${paiNome} · ${grupo.label}` : paiNome,
      status: item.status,
      exibir_home: item.exibir_home,
      isSubmodule: true,
      permissionKey: item.permissionKey,
      parentInactive: obterStatusModuloHomeDraft(modulo.id) === 'inativo',
      groupInactive: Boolean(item.group && (state.modulosHome.submodules || []).some(outro => outro.key === item.group && obterStatusModuloHomeDraft(outro.key) === 'inativo'))
    });
  }).join('');
}

function renderLinhaModuloHomeModal(modulo) {
  const id = escapeAttr(modulo.id || '');
  const nome = modulo.nome || modulo.label || modulo.slug || 'Módulo';
  const icone = modulo.isSubmodule ? (HOME_SUBMODULE_ICONS[id] || 'file') : 'layout-grid';
  const vista = obterVistaModulosHome();
  const { controle, aviso } = vista === 'acesso'
    ? renderAcessoLinhaModuloHome(modulo, nome)
    : renderSituacaoLinhaModuloHome(modulo, nome);
  const alterado = vista === 'situacao' && moduloHomeFoiAlterado(modulo.id);

  return `
    <article class="hm-row${modulo.isSubmodule ? ' is-submodule' : ''}${modulo.contexto ? ' is-context' : ''}${alterado ? ' is-alterado' : ''}" data-home-module-row="${id}">
      <div class="hm-name">
        <i data-lucide="${icone}" aria-hidden="true"></i>
        <span>${escapeHtml(nome)}</span>
        ${modulo.origem ? `<small>${escapeHtml(modulo.origem)}</small>` : ''}
        ${aviso ? `<small>${escapeHtml(aviso)}</small>` : ''}
      </div>
      ${controle}
    </article>
  `;
}

function renderSituacaoLinhaModuloHome(modulo, nome) {
  const id = escapeAttr(modulo.id || '');
  const rascunho = obterModuloHomeDraft(modulo.id);
  const paiDesligado = Boolean(modulo.parentInactive || modulo.groupInactive);
  const habilitado = rascunho.status !== 'inativo' && !paiDesligado;
  const protegido = !modulo.isSubmodule && !modulo.bloqueavel && habilitado;
  const semCartao = ['links-corretora', 'links-ar', 'links-gestao'].includes(modulo.slug);
  const aviso = modulo.parentInactive ? 'módulo pai desabilitado'
    : modulo.groupInactive ? 'grupo desabilitado'
    : protegido ? 'protegido'
    : semCartao ? 'não vira cartão'
    : '';
  const bloqueado = state.modulosHome.saving || paiDesligado;

  return {
    aviso,
    controle: `<div class="hm-controles">
      <label class="hm-switch">
        <input type="checkbox" role="switch" data-home-module-focus="status-${id}" ${habilitado ? 'checked' : ''} ${bloqueado || protegido ? 'disabled' : ''} onchange="alterarStatusModuloHome('${id}', this.checked)" aria-label="Habilitar ${escapeAttr(nome)}">
        <span aria-hidden="true"></span>
        <em>${habilitado ? 'Habilitado' : 'Desabilitado'}</em>
      </label>
      <label class="hm-access">
        <input type="checkbox" data-home-module-focus="home-${id}" ${habilitado && !semCartao && rascunho.exibir_home !== false ? 'checked' : ''} ${bloqueado || !habilitado || semCartao ? 'disabled' : ''} onchange="alterarExibicaoModuloHome('${id}', this.checked)" aria-label="${escapeAttr(nome)} na Home por padrão">
        <span>Na Home</span>
      </label>
    </div>`
  };
}

function renderAcessoLinhaModuloHome(modulo, nome) {
  const permissionKey = modulo.permissionKey || '';
  if (!permissionKey || !state.modulosHome.selectedProfileId) {
    return { aviso: permissionKey ? '' : 'sem permissão cadastrada', controle: '<span class="hm-na">—</span>' };
  }

  const bloqueado = state.modulosHome.saving || !pode('admin.permissoes', 'update');
  return {
    aviso: '',
    controle: `<label class="hm-access" title="Atalhos ligados ao mesmo recurso compartilham o acesso.">
      <input type="checkbox" data-home-module-focus="profile-permission-${escapeAttr(modulo.id || permissionKey)}" ${obterPermissaoPerfilModuloDraft(permissionKey) ? 'checked' : ''} ${bloqueado ? 'disabled' : ''} onchange="alterarPermissaoPerfilModulo('${escapeAttr(permissionKey)}', this.checked)" aria-label="Acesso a ${escapeAttr(nome)}">
      <span>Liberado</span>
    </label>`
  };
}

function navegarParaConfiguracaoModulosHome() {
  const rotaAtual = obterRotaRelativaAtualHub().split('#')[0].replace(/^\/+|\/+$/g, '');
  const rotaConfiguracao = 'admin/modulos';
  if (rotaAtual !== rotaConfiguracao) {
    state.modulosHome.returnPath = window.location.pathname || montarCaminhoHub();
  }
  return navegarParaRota(`${montarCaminhoHub('admin')}/modulos`);
}

function voltarDaPaginaConfiguracaoModulosHome() {
  const caminho = state.modulosHome.returnPath || montarCaminhoHub('admin');
  state.modulosHome.returnPath = '';
  return navegarParaRota(caminho);
}

async function abrirModalConfigurarModulosHome() {
  return navegarParaConfiguracaoModulosHome();
}

async function abrirPaginaConfiguracaoModulosHome() {
  if (!podeConfigurarModulosHome()) {
    renderModuloIndisponivel('admin');
    return;
  }

  const returnPath = state.modulosHome.returnPath || montarCaminhoHub('admin');
  state.modulosHome = {
    aberto: false,
    filtro: 'todos',
    busca: '',
    modules: [],
    submodules: [],
    profiles: [],
    profilePermissions: [],
    selectedProfileId: '',
    profilePermissionOriginals: {},
    profilePermissionDrafts: {},
    original: {},
    draft: {},
    returnPath,
    loading: true,
    saving: false,
    message: ''
  };
  document.getElementById('app').innerHTML = renderPaginaConfiguracaoModulosHome();
  aplicarIconesLucideHub(document.getElementById('app'));
  normalizarTooltipsGlobais(document.getElementById('app'));
  window.scrollTo(0, 0);

  try {
    const response = await chamarApi('listHomeModuleSettings');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar módulos.'));
    }

    aplicarSnapshotConfiguracaoModulosHome(response.data);
    state.modulosHome.loading = false;
    atualizarModalConfigurarModulosHome();
  } catch (erro) {
    state.modulosHome.loading = false;
    state.modulosHome.message = erro.message || 'Erro ao carregar módulos.';
    atualizarModalConfigurarModulosHome();
  }
}

function fecharModalConfigurarModulosHome() {
  state.modulosHome = {
    aberto: false,
    filtro: 'todos',
    busca: '',
    modules: [],
    submodules: [],
    profiles: [],
    profilePermissions: [],
    selectedProfileId: '',
    profilePermissionOriginals: {},
    profilePermissionDrafts: {},
    original: {},
    draft: {},
    loading: false,
    saving: false,
    message: ''
  };
  renderDashboard();
}

function alterarVistaModulosHome(vista) {
  state.modulosHome.vista = vista;
  atualizarModalConfigurarModulosHome();
}

function selecionarPerfilModulosHome(perfilId = '') {
  if (!pode('admin.permissoes', 'view')) return;
  if (perfilId && !(state.modulosHome.profiles || []).some(perfil => perfil.id === perfilId)) return;
  state.modulosHome.selectedProfileId = perfilId;
  atualizarModalConfigurarModulosHome();
}

function obterPermissaoPerfilModuloDraft(permissionKey = '') {
  if (!permissionKey || !state.modulosHome.selectedProfileId) return false;
  return Boolean(state.modulosHome.profilePermissionDrafts?.[state.modulosHome.selectedProfileId]?.[permissionKey]);
}

function alterarPermissaoPerfilModulo(permissionKey = '', permitido) {
  if (!pode('admin.permissoes', 'update') || !permissionKey || state.modulosHome.saving) return;
  const perfilId = state.modulosHome.selectedProfileId;
  if (!perfilId) return;

  const drafts = { ...(state.modulosHome.profilePermissionDrafts || {}) };
  const profileDraft = { ...(drafts[perfilId] || {}) };
  if (permitido) profileDraft[permissionKey] = true;
  else delete profileDraft[permissionKey];
  drafts[perfilId] = profileDraft;
  state.modulosHome.profilePermissionDrafts = drafts;
  atualizarModalConfigurarModulosHome();
}

function alterarBuscaModuloHome(valor = '') {
  state.modulosHome.busca = valor;
  atualizarModalConfigurarModulosHome({ preservarBusca: true });
}

function alterarStatusModuloHome(id, habilitar) {
  if (state.modulosHome.saving) return;
  const draft = { ...(state.modulosHome.draft || {}) };
  aplicarStatusAoDraft(draft, id, habilitar);
  state.modulosHome.draft = draft;
  atualizarModalConfigurarModulosHome();
}

function alterarExibicaoModuloHome(id, exibir) {
  if (state.modulosHome.saving) return;
  state.modulosHome.draft = {
    ...(state.modulosHome.draft || {}),
    [id]: { ...obterModuloHomeDraft(id), exibir_home: Boolean(exibir) }
  };
  atualizarModalConfigurarModulosHome();
}

function verificarAlteracoesModulosHome() {
  const original = state.modulosHome.original || {};
  const draft = state.modulosHome.draft || {};
  const chaves = new Set([
    ...Object.keys(original),
    ...Object.keys(draft)
  ]);

  const alteracaoGlobal = Array.from(chaves).some(chave => {
    const originalModulo = original[chave] || {};
    const draftModulo = draft[chave] || {};

    return Boolean(originalModulo.exibir_home) !== Boolean(draftModulo.exibir_home)
      || String(originalModulo.status || 'ativo') !== String(draftModulo.status || 'ativo');
  });

  return alteracaoGlobal || obterAlteracoesPermissoesPerfilModulos().length > 0;
}

function obterAlteracoesPermissoesPerfilModulos() {
  if (!pode('admin.permissoes', 'update')) return [];
  const permissionKeys = new Set([
    ...(state.modulosHome.modules || []).map(item => item.permissionKey),
    ...(state.modulosHome.submodules || []).map(item => item.permissionKey)
  ].filter(Boolean));

  return (state.modulosHome.profiles || []).map(perfil => {
    const original = state.modulosHome.profilePermissionOriginals?.[perfil.id] || {};
    const draft = state.modulosHome.profilePermissionDrafts?.[perfil.id] || {};
    const alteracoes = [...permissionKeys]
      .filter(recurso_chave => Boolean(original[recurso_chave]) !== Boolean(draft[recurso_chave]))
      .map(recurso_chave => ({ recurso_chave, acao: 'view', permitido: Boolean(draft[recurso_chave]) }));
    return { perfil_id: perfil.id, perfil_nome: perfil.nome || perfil.slug || 'Perfil', alteracoes };
  }).filter(item => item.alteracoes.length);
}

function obterAlteracoesModulosHome() {
  const original = state.modulosHome.original || {};
  const draft = state.modulosHome.draft || {};

  return Object.keys(draft)
    .filter(id => {
      const originalModulo = original[id] || {};
      const draftModulo = draft[id] || {};

      return Boolean(originalModulo.exibir_home) !== Boolean(draftModulo.exibir_home)
        || String(originalModulo.status || 'ativo') !== String(draftModulo.status || 'ativo');
    })
    .map(id => ({
      id,
      exibir_home: Boolean(draft[id]?.exibir_home),
      status: draft[id]?.status === 'inativo' ? 'inativo' : 'ativo'
    }));
}

async function salvarConfigModulosHome() {
  if (!podeConfigurarModulosHome()) {
    state.modulosHome.message = 'Seu usuário não possui permissão para configurar módulos.';
    atualizarModalConfigurarModulosHome();
    return;
  }

  const alteracoes = obterAlteracoesModulosHome();
  const alteracoesPermissoesPerfil = obterAlteracoesPermissoesPerfilModulos();

  if (!alteracoes.length && !alteracoesPermissoesPerfil.length) {
    return;
  }

  const atualizacoesAplicadas = [];
  try {
    state.modulosHome.saving = true;
    state.modulosHome.message = '';
    atualizarModalConfigurarModulosHome();

    const alteracoesStatus = alteracoes.filter(item => {
      const original = state.modulosHome.original?.[item.id] || {};
      return !state.modulosHome.submodules.some(submodule => submodule.key === item.id)
        && String(original.status || 'ativo') !== item.status;
    });
    const alteracoesVisibilidade = alteracoes.filter(item => {
      const original = state.modulosHome.original?.[item.id] || {};
      return !state.modulosHome.submodules.some(submodule => submodule.key === item.id)
        && Boolean(original.exibir_home) !== Boolean(item.exibir_home);
    });
    const alteracoesSubmodulos = alteracoes
      .filter(item => state.modulosHome.submodules.some(submodule => submodule.key === item.id))
      .map(item => ({ key: item.id, status: item.status, exibir_home: item.exibir_home }));

    for (const alteracao of alteracoesStatus) {
      const responseStatus = await chamarApi('updateAdminModuleStatus', {
        id: alteracao.id,
        status: alteracao.status
      });

      if (!responseStatus.ok) {
        throw new Error(obterMensagemApi(responseStatus, 'Não foi possível salvar o status dos módulos.'));
      }
      atualizacoesAplicadas.push(`status de ${alteracao.id}`);
    }

    if (alteracoesVisibilidade.length) {
      const response = await chamarApi('saveAdminModuleHomeVisibilityBatch', {
        modulos: alteracoesVisibilidade
      });

      if (!response.ok) {
        throw new Error(obterMensagemApi(response, 'Não foi possível salvar a visibilidade dos módulos.'));
      }
      atualizacoesAplicadas.push(...alteracoesVisibilidade.map(item => `visibilidade de ${item.id}`));
    }

    if (alteracoesSubmodulos.length) {
      const response = await chamarApi('saveHomeSubmodulesBatch', { submodulos: alteracoesSubmodulos });

      if (!response.ok) {
        throw new Error(obterMensagemApi(response, 'Não foi possível salvar os submódulos.'));
      }
      atualizacoesAplicadas.push(...alteracoesSubmodulos.map(item => `submódulo ${item.key}`));
    }

    for (const perfil of alteracoesPermissoesPerfil) {
      const response = await chamarApi('saveHomeModuleProfilePermissionsBatch', {
        perfil_id: perfil.perfil_id,
        alteracoes: perfil.alteracoes
      });

      if (!response.ok) {
        throw new Error(obterMensagemApi(response, `Não foi possível salvar o acesso aos módulos do perfil ${perfil.perfil_nome}.`));
      }
      atualizacoesAplicadas.push(`permissões do perfil ${perfil.perfil_nome}`);
    }

    const recarga = await carregarDadosIniciaisSilencioso();
    if (!recarga.ok) {
      throw new Error(recarga.message || 'As alterações foram salvas, mas não foi possível atualizar os dados da Home.');
    }
    const snapshotAtualizado = await chamarApi('listHomeModuleSettings');
    if (!snapshotAtualizado.ok) {
      throw new Error(obterMensagemApi(snapshotAtualizado, 'As alterações foram salvas, mas não foi possível recarregar a configuração.'));
    }
    aplicarSnapshotConfiguracaoModulosHome(snapshotAtualizado.data);
    state.modulosHome.saving = false;
    state.modulosHome.message = 'Alterações salvas.';
    atualizarModalConfigurarModulosHome();
  } catch (erro) {
    state.modulosHome.saving = false;
    if (atualizacoesAplicadas.length) {
      let mensagem = `Salvamento parcial: ${atualizacoesAplicadas.length} atualização(ões) aplicada(s) (${atualizacoesAplicadas.join(', ')}).`;
      try {
        const respostaAtual = await chamarApi('listHomeModuleSettings');
        if (respostaAtual.ok) aplicarSnapshotConfiguracaoModulosHome(respostaAtual.data);
      } catch {
        // Mantém o rascunho local quando não for possível atualizar o estado confirmado.
      }
      state.modulosHome.message = `${mensagem} ${erro.message || 'Uma das alterações não foi salva.'}`;
    } else {
      state.modulosHome.message = erro.message || 'Erro ao salvar módulos.';
    }
    atualizarModalConfigurarModulosHome();
  }
}

function renderHeaderLogo() {
  const home = montarCaminhoHub();

  return `
    <a class="brand-logo-slot" href="${escapeAttr(home)}" aria-label="Ir para a página inicial" onclick="event.preventDefault(); navegarLogoParaHomeHub()">
      <img src="${obterCaminhoAssetHub('assets/logo-transmares.png')}" alt="Transmares Corretora de Seguros">
    </a>
  `;
}

function navegarLogoParaHomeHub() {
  navegarHome();
}

function acionarCardModulo(event, id) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    abrirModulo(id);
  }
}

function obterCaminhoAssetHub(caminhoAsset) {
  const base = obterBaseHub(window.location.pathname);
  const caminhoLimpo = String(caminhoAsset || '').replace(/^\/+/, '');

  return base ? `${base}/${caminhoLimpo}` : `/${caminhoLimpo}`;
}

function obterModuloDaRotaAtual() {
  const base = obterBaseHub(window.location.pathname);
  const pathname = window.location.pathname || '/';
  const rota = base ? pathname.slice(base.length) : pathname;
  const partes = rota
    .replace(/^\/+|\/+$/g, '')
    .replace(/^index\.html$/i, '')
    .split('/')
    .filter(Boolean);
  const caminho = partes.join('/').toLowerCase();

  if (caminho === 'configuracoes/corretora') {
    return 'configuracoes-corretora';
  }

  return (partes[0] || '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/^index\.html$/i, '');
}

function obterPartesDaRotaAtual() {
  const base = obterBaseHub(window.location.pathname);
  const pathname = window.location.pathname || '/';
  const rota = base ? pathname.slice(base.length) : pathname;

  return rota
    .replace(/^\/+|\/+$/g, '')
    .replace(/^index\.html$/i, '')
    .split('/')
    .filter(Boolean);
}

function montarCaminhoHub(idModulo = '') {
  const base = obterBaseHub(window.location.pathname);
  const slug = obterRotaModulo(idModulo);

  if (!base) {
    return slug ? `/${slug}` : '/';
  }

  return slug ? `${base}/${slug}` : `${base}/`;
}

function navegarParaRota(caminho) {
  if (window.location.pathname !== caminho && window.simsaudeCatalogoConfirmarSaida?.(caminho) === false) return false;
  if (window.location.pathname !== caminho && window.crm2PfHasUnsavedChanges?.()) {
    if (!protegerNavegacaoFormularioPfHub(() => navegarParaRota(caminho))) return;
  }
  if (window.location.pathname !== caminho) {
    window.history.pushState({}, '', caminho);
  }

  return renderizarRotaAtual();
}

function protegerNavegacaoFormularioPfHub(onConfirm) {
  if (!window.crm2PfHasUnsavedChanges?.()) return true;
  return window.crm2PfRequestLeave?.(onConfirm) === true;
}

function navegarHome() {
  return navegarParaRota(montarCaminhoHub());
}

function normalizarIdModuloRota(idModulo = '') {
  const slug = normalizarSlugModulo(idModulo);
  return slug === 'admin' ? 'administracao' : slug;
}

function obterRotaModulo(idModulo = '') {
  const slug = normalizarSlugModulo(idModulo);
  return slug === 'administracao' ? 'admin' : slug;
}

function normalizarSlugModulo(valor = '') {
  return String(valor || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function moduloEstaAtivo(idModulo) {
  const idNormalizado = normalizarIdModuloRota(idModulo);
  if (['operacoes', 'operacoes-corretora'].includes(idNormalizado)) return true;
  const configuracao = (state.homeModuleSettings?.modules || []).find(item => item.slug === idNormalizado);
  if (configuracao && configuracao.status === 'inativo') return false;

  if (idNormalizado === 'central-senhas') {
    return canAccessModule(state.permissions, idNormalizado) || podeAcessarGerenciamentoLinks();
  }

  const cadastrado = Boolean(configuracao)
    || (state.cards || []).some(card => card.id === idNormalizado);
  return cadastrado && canAccessModule(state.permissions, idNormalizado);
}

function pode(recurso, acao = 'view') {
  return hasPermission(state.permissions, recurso, acao);
}

function podeAcessarGerenciamentoLinks() {
  return LINK_RESOURCES.some(recurso => pode(recurso, 'view'));
}

function podeAcessarAbaAdmin(aba) {
  const submoduloPorAba = {
    limites: 'admin.limites',
    categorias: 'admin.categorias',
    grupos: 'admin.grupos',
    usuarios: 'admin.usuarios',
    perfis: 'admin.perfis',
    'parceiros-indicacao': 'admin.parceiros_indicacao',
    'logs-integracoes': 'admin.logs_integracoes'
  };
  const submodulo = HOME_SUBMODULES.find(item => item.key === submoduloPorAba[aba]);
  if (submodulo && !submoduloHomeEstaAtivo(submodulo)) return false;

  const permissoesPorAba = {
    usuarios: ['admin.usuarios', 'view'],
    perfis: ['admin.perfis', 'view'],
    permissoes: ['admin.permissoes', 'view'],
    'parceiros-indicacao': ['admin.parceiros_indicacao', 'view'],
    'logs-integracoes': ['admin.logs_integracoes', 'view']
  };
  const regra = permissoesPorAba[aba];

  return regra ? pode(regra[0], regra[1]) : pode('admin', 'view');
}

function podeAcessarAbaAr(aba) {
  const permissoesPorAba = {
    gerar: ['painel_ar.gerar_links', 'view'],
    produtos: ['painel_ar.gerar_links', 'view'],
    validacoes: ['painel_ar.validacoes', 'view'],
    crm: ['painel_ar', 'view'],
    crm2: ['painel_ar', 'view'],
    'crm2-cadastro': ['painel_ar', 'view'],
    'crm2-pf': ['painel_ar', 'view'],
    'crm2-pj': ['painel_ar', 'view'],
    'crm2-vinculos': ['painel_ar', 'view'],
    'crm2-pedidos': ['painel_ar', 'view'],
    'crm2-oportunidades': ['painel_ar', 'view'],
    'crm2-comunicacao': ['painel_ar', 'view'],
    'crm2-automacoes': ['painel_ar', 'view']
  };
  const regra = permissoesPorAba[aba];

  return regra ? pode(regra[0], regra[1]) : pode('painel_ar', 'view');
}

function renderModuloIndisponivel(idModulo) {
  const nomeSistema = state.config?.nome_sistema || 'PAINEL TRANSMARES';
  const subtitulo = state.config?.subtitulo_sistema || 'Central operacional da Transmares Corretora de Seguros';

  document.getElementById('app').innerHTML = `
    <main class="dashboard">
      <header class="topbar">
        ${renderHeaderLogo()}
        <div class="brand">
          <h1>${escapeHtml(nomeSistema)}</h1>
          <p>${escapeHtml(subtitulo)}</p>
        </div>

        <div class="user-box">
          <strong>${escapeHtml(state.usuario.nome || '')}</strong><br>
          ${escapeHtml(state.usuario.email || '')}<br>
          <button class="secondary-btn" type="button" onclick="navegarHome()">Voltar</button>
        </div>
      </header>

      <section class="admin-panel">
        <div class="admin-panel-header">
          <div>
            <h2>Módulo indisponível</h2>
            <p>Este módulo está inativo, indisponível ou seu usuário não possui acesso.</p>
          </div>
        </div>

        <p class="quick-link-empty">Rota solicitada: ${escapeHtml(idModulo || '-')}</p>
        <button class="save-btn" type="button" onclick="navegarHome()">Voltar para a Home</button>
      </section>
    </main>
  `;
}

let rhDpController = null;
let financeiroController = null;
let cobrancaController = null;

async function obterCobrancaController() {
  if (!cobrancaController) {
    const { criarCobrancaController } = await import('./cobrancaPage.js');
    cobrancaController = criarCobrancaController({
      renderShell: renderHubShell,
      pode,
      renderUnavailable: renderModuloIndisponivel,
      escapeHtml,
      escapeAttr,
      navegarParaRota,
      usuario: () => state.usuario
    });
  }

  return cobrancaController;
}

async function obterRhDpController() {
  if (!rhDpController) {
    const { criarRhDpController } = await import('./rhDpPage.js');
    rhDpController = criarRhDpController({
      renderShell: renderHubShell,
      pode,
      submoduleEnabled: chave => submoduloHomeEstaAtivoPorChave(chave),
      renderUnavailable: renderModuloIndisponivel,
      escapeHtml,
      escapeAttr,
      obterPartesRota: obterPartesDaRotaAtual,
      montarCaminhoModulo: montarCaminhoHub,
      navegarParaRota
    });
  }

  return rhDpController;
}

async function obterFinanceiroController() {
  if (!financeiroController) {
    const { criarFinanceiroController } = await import('./financeiroController.js');
    financeiroController = criarFinanceiroController({
      renderShell: renderHubShell,
      pode,
      submoduleEnabled: chave => submoduloHomeEstaAtivoPorChave(chave),
      renderUnavailable: renderModuloIndisponivel,
      escapeHtml,
      escapeAttr,
      obterPartesRota: obterPartesDaRotaAtual,
      montarCaminhoModulo: montarCaminhoHub,
      navegarParaRota
    });
  }

  return financeiroController;
}

function renderAvisos() {
  if (!state.avisos.length) {
    return '<p>Nenhum aviso ativo no momento.</p>';
  }

  return state.avisos.map(aviso => `
    <p><strong>${escapeHtml(aviso.titulo || 'Aviso')}</strong><br>${escapeHtml(aviso.mensagem || '')}</p>
  `).join('');
}

function formatarDataAniversario(valor = '') {
  if (!valor) return '';
  const data = new Date(`${valor}T12:00:00`);
  return Number.isNaN(data.getTime())
    ? String(valor)
    : data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function renderAniversariantes() {
  if (!state.aniversariantes.length) {
    return '<p>Nenhum aniversariante nos próximos dias.</p>';
  }

  const vinculos = { rh_dependentes: 'dependente', corretora_socios: 'sócio' };
  const linhas = state.aniversariantes.map(item => {
    const diasAte = Number.isFinite(Number(item.dias_ate)) ? Number(item.dias_ate) : null;
    const quando = diasAte === null ? '' : diasAte === 0 ? 'Hoje' : diasAte === 1 ? 'Amanhã' : `em ${diasAte} dias`;
    // Destaque: no dia e nos próximos 7 dias.
    const destaque = diasAte === 0 ? ' is-hoje' : diasAte !== null && diasAte <= 7 ? ' is-proximo' : '';
    const nome = item.nome || '';
    const vinculo = vinculos[item.origem] ? ` <small>(${vinculos[item.origem]})</small>` : '';

    return `<li class="tm-aniv${destaque}"><span class="tm-aniv-data">${escapeHtml(formatarDataAniversario(item.data))}</span><span class="tm-aniv-nome" title="${escapeHtml(nome)}">${escapeHtml(nome)}${vinculo}</span><span class="tm-aniv-quando">${quando}</span></li>`;
  }).join('');

  return `<ul class="tm-aniv-lista">${linhas}</ul>`;
}

function renderFavoritos() {
  if (!state.favoritos.length) {
    return '<span class="quick-link-empty">Nenhum favorito cadastrado.</span>';
  }

  return state.favoritos.map(link => `
    <button class="quick-link-pill" type="button" onclick="abrirLink('${escapeAttr(link.url || '')}')">
      ${escapeHtml(link.titulo || 'Link')}
    </button>
  `).join('');
}

function abrirModulo(id) {
  navegarParaModulo(id);
}

async function abrirModuloDireto(id) {
  const idModulo = normalizarIdModuloRota(id);

  if (['links-corretora', 'links-ar', 'links-gestao'].includes(idModulo)) {
    const meta = obterMetaLinks(idModulo);
    state.passwords.aba = 'links';
    state.links.escopo = meta.escopo;
    state.links.titulo = meta.titulo;
    return navegarParaRota(`${montarCaminhoHub('central-senhas')}/links/${meta.escopo}`);
  }

  if (!moduloEstaAtivo(idModulo)) {
    renderModuloIndisponivel(idModulo);
    return;
  }

  if (idModulo === 'administracao') {
    await abrirAdministracao();
    return;
  }

  if (idModulo === 'central-senhas') {
    await abrirCentralSenhas();
    return;
  }

  if (idModulo === 'painel-ar') {
    await abrirPainelAr();
    return;
  }

  if (idModulo === 'financeiro') {
    const controller = await obterFinanceiroController();
    await controller.abrir();
    return;
  }

  if (idModulo === 'rh-dp') {
    const controller = await obterRhDpController();
    await controller.abrir();
    return;
  }

  window.hubToast?.info(`Módulo ainda não implementado: ${idModulo}`);
}

function sincronizarPaginaUsuarioAdminPelaRota() {
  const partes = obterRotaRelativaAtualHub().split('#')[0].replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (partes[0] !== 'admin' || partes[1] !== 'cadastros' || partes[2] !== 'usuarios') return false;

  resetarFluxoModalUsuarioAdmin(false);
  state.admin.aba = 'usuarios';
  const sufixo = partes.slice(3);
  if (!sufixo.length) {
    state.admin.modalNovo = '';
    state.admin.editando.usuarios = '';
    state.admin.usuarioModalEtapa = 'dados';
    return false;
  }

  if (sufixo[0] === 'novo') {
    state.admin.modalNovo = 'usuarios';
    state.admin.editando.usuarios = '';
    state.admin.usuarioModalEtapa = 'dados';
    return true;
  }

  if (sufixo.length < 2) return false;
  let id = sufixo[0];
  try { id = decodeURIComponent(id); } catch {}
  if (!id) return false;

  state.admin.modalNovo = 'usuarios';
  state.admin.editando.usuarios = id;
  state.admin.usuarioModalEtapa = sufixo[1] === 'permissoes' ? 'permissoes' : 'dados';
  return true;
}

function sincronizarPaginaPerfilAdminPelaRota() {
  const partes = obterRotaRelativaAtualHub().split('#')[0].replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (partes[0] !== 'admin' || partes[1] !== 'cadastros' || partes[2] !== 'perfis') return false;

  state.admin.aba = 'perfis';
  const sufixo = partes.slice(3);
  resetarFluxoModalUsuarioAdmin(false);
  if (!sufixo.length) {
    state.admin.modalNovo = '';
    state.admin.editando.perfis = '';
    state.admin.perfilModalEtapa = 'dados';
    return false;
  }

  if (sufixo[0] === 'novo') {
    state.admin.modalNovo = 'perfis';
    state.admin.editando.perfis = '';
    state.admin.perfilModalEtapa = sufixo[1] === 'permissoes' ? 'permissoes' : 'dados';
    return state.admin.perfilModalEtapa === 'permissoes';
  }

  if (sufixo.length < 2) return false;
  let id = sufixo[0];
  try { id = decodeURIComponent(id); } catch {}
  if (!id) return false;

  state.admin.modalNovo = 'perfis';
  state.admin.editando.perfis = id;
  state.admin.perfilModalEtapa = sufixo[1] === 'permissoes' ? 'permissoes' : 'dados';
  return state.admin.perfilModalEtapa === 'permissoes';
}

async function abrirAdministracao(preservarMensagem = false) {
  if (!hasPermission(state.permissions, 'admin', 'view')) {
    renderModuloIndisponivel('administracao');
    return;
  }

  const paginaUsuarioSolicitada = sincronizarPaginaUsuarioAdminPelaRota();
  const paginaPerfilSolicitada = sincronizarPaginaPerfilAdminPelaRota();
  state.admin.loading = true;
  if (!preservarMensagem) {
    state.admin.message = '';
  }
  renderAdministracao();

  try {
    const response = await chamarApi('getAdminData');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar a administração.'));
    }

    state.admin.config = response.data.config || [];
    state.admin.loading = false;
    renderAdministracao();
    if (state.admin.aba === 'usuarios') {
      const usuariosCarregados = await carregarUsuariosAdmin();
      if (usuariosCarregados && paginaUsuarioSolicitada && state.admin.usuarioModalEtapa === 'permissoes') {
        await abrirPermissoesUsuarioAdmin(state.admin.editando.usuarios, { skipRouteUpdate: true });
      }
    }
    if (state.admin.aba === 'perfis') {
      await carregarPerfisAdmin();
      if (paginaPerfilSolicitada && state.admin.perfilModalEtapa === 'permissoes') {
        const perfilId = state.admin.editando.perfis || '';
        if (perfilId) await abrirPermissoesPerfilAdmin(perfilId, { skipRouteUpdate: true });
        else await prepararPermissoesNovoPerfilAdmin({ skipRouteUpdate: true });
      }
    }
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar a administração.';
    renderAdministracao();
  }
}

function renderAdministracao() {
  limparMenusAcoesGlobais();
  const nomeSistema = state.config?.nome_sistema || 'PAINEL TRANSMARES';
  const subtitulo = state.config?.subtitulo_sistema || 'Central operacional da Transmares Corretora de Seguros';

  document.getElementById('app').innerHTML = `
    <main class="dashboard">
      <header class="topbar">
        ${renderHeaderLogo()}
        <div class="brand">
          <h1>${escapeHtml(nomeSistema)}</h1>
          <p>${escapeHtml(subtitulo)}</p>
        </div>

        <div class="user-box">
          <strong>${escapeHtml(state.usuario.nome || '')}</strong><br>
          ${escapeHtml(state.usuario.email || '')}<br>
          <button class="secondary-btn" type="button" onclick="navegarHome()">Voltar</button>
        </div>
      </header>

      <section class="admin-shell">
        <div class="admin-tabs">
          <span class="admin-nav-label">Configurações</span>
          ${renderAdminTab('identidade', 'Identidade do Painel')}
          ${renderAdminTab('aparencia', 'Aparência')}
          ${renderAdminTab('logo', 'Logo e Marca')}
          ${renderAdminTab('limites', 'Limites do Painel')}
          ${podeConfigurarModulosHome() ? `
            <button class="admin-tab" type="button" onclick="navegarParaConfiguracaoModulosHome()">Configurar módulos</button>
          ` : ''}

          <span class="admin-nav-label">Sistema</span>
          ${pode('admin.logs_integracoes', 'view') ? renderAdminTab('logs-integracoes', 'Logs') : ''}

          <span class="admin-nav-label">Cadastros</span>
          ${renderAdminTab('categorias', 'Categorias')}
          ${renderAdminTab('grupos', 'Grupos')}
          ${pode('admin.parceiros_indicacao', 'view') ? renderAdminTab('parceiros-indicacao', 'Parceiros de Indicação') : ''}

          <span class="admin-nav-label">Estrutura futura</span>
          ${renderAdminTab('home-exibicao', 'Home e Exibição')}
          ${pode('admin.usuarios', 'view') ? renderAdminTab('usuarios', 'Usuários') : ''}
          ${pode('admin.perfis', 'view') ? renderAdminTab('perfis', 'Perfis de Acesso') : ''}
                 </div>

        ${renderAdminPanel()}
      </section>
    </main>
  `;
}

function renderAdminTab(aba, label) {
  const submoduloPorAba = {
    limites: 'admin.limites',
    categorias: 'admin.categorias',
    grupos: 'admin.grupos',
    usuarios: 'admin.usuarios',
    perfis: 'admin.perfis',
    'parceiros-indicacao': 'admin.parceiros_indicacao',
    'logs-integracoes': 'admin.logs_integracoes'
  };
  const submodulo = HOME_SUBMODULES.find(item => item.key === submoduloPorAba[aba]);
  if (submodulo && !submoduloHomeEstaAtivo(submodulo)) return '';

  return `
    <button class="admin-tab ${state.admin.aba === aba ? 'active' : ''}" type="button" onclick="selecionarAbaAdmin('${escapeAttr(aba)}')">
      ${escapeHtml(label)}
    </button>
  `;
}

function renderAdminPanel() {
  if (!podeAcessarAbaAdmin(state.admin.aba)) {
    state.admin.aba = 'identidade';
  }

  if (state.admin.aba === 'categorias') {
    return renderCrudAdmin('categorias', 'Categorias', 'Organize os futuros itens do HUB por categorias.');
  }

  if (state.admin.aba === 'grupos') {
    return renderCrudAdmin('grupos', 'Grupos', 'Organize permissões e agrupamentos para fases futuras.');
  }

  if (state.admin.aba === 'parceiros-indicacao') {
    return renderParceirosIndicacaoAdmin();
  }

  if (state.admin.aba === 'home-exibicao') {
    return renderHomeExibicaoAdmin();
  }

  if (state.admin.aba === 'usuarios') {
    return renderUsuariosAdmin();
  }

  if (state.admin.aba === 'perfis') {
    return renderPerfisAdmin();
  }

  if (state.admin.aba === 'logs-integracoes') {
    return renderLogsIntegracoesAdmin();
  }

  if (state.admin.aba === 'auditoria') {
    return renderAuditoriaAdminFutura();
  }

  const gruposPorAba = {
    configuracoes: 'identidade',
    identidade: 'identidade',
    aparencia: 'visual',
    logo: 'logo',
    limites: 'limites'
  };
  const grupoId = gruposPorAba[state.admin.aba] || 'identidade';
  const titulos = {
    identidade: {
      titulo: 'Identidade do Painel',
      subtitulo: 'Nome e subtítulo exibidos no cabeçalho global do sistema.'
    },
    visual: {
      titulo: 'Aparência',
      subtitulo: 'Cores operacionais e preferência visual padrão.'
    },
    logo: {
      titulo: 'Logo e Marca',
      subtitulo: 'Campos existentes para preparar a identidade visual do painel.'
    },
    limites: {
      titulo: 'Limites do Painel',
      subtitulo: 'Parâmetros que controlam quantidades exibidas na Home e no histórico.'
    }
  };

  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>${escapeHtml(titulos[grupoId].titulo)}</h2>
          <p>${escapeHtml(titulos[grupoId].subtitulo)} Edite uma configuração por vez.</p>
        </div>

        ${grupoId === 'visual' ? '<button class="secondary-btn" type="button" onclick="restaurarCoresPadrao()">Restaurar cores padrão</button>' : ''}
      </div>

      ${state.admin.message ? `<p class="admin-message">${escapeHtml(state.admin.message)}</p>` : ''}
      ${state.admin.loading ? renderHubLoading('Carregando configurações...') : renderConfigAdmin(grupoId)}
    </section>
  `;
}

async function selecionarAbaAdmin(aba) {
  if (!podeAcessarAbaAdmin(aba)) {
    state.admin.message = 'Seu usuário não possui acesso a esta área.';
    renderAdministracao();
    return;
  }

  resetarFluxoModalUsuarioAdmin(false);
  state.admin.aba = aba;
  state.admin.message = '';

  if (aba === 'categorias' || aba === 'grupos') {
    await carregarRegistrosAdmin(aba);
    return;
  }

  if (aba === 'parceiros-indicacao') {
    await carregarParceirosIndicacaoAdmin();
    return;
  }

  if (aba === 'usuarios') {
    await carregarUsuariosAdmin();
    return;
  }

  if (aba === 'perfis') {
    await carregarPerfisAdmin();
    return;
  }

  renderAdministracao();
}

async function carregarLogsIntegracoesAdmin() {
  state.admin.logsIntegracoesLoading = true;
  state.admin.message = '';
  renderAdministracao();

  try {
    const response = await chamarApi('listAdminIntegrationLogs', {
      pagina: state.admin.logsIntegracoesPagina,
      limite: state.admin.logsIntegracoesLimite,
      filtros: state.admin.logsIntegracoesFiltros
    });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar os logs.'));
    state.admin.logsIntegracoes = response.data?.records || [];
    state.admin.logsIntegracoesTotal = Number(response.data?.total || 0);
  } catch (erro) {
    state.admin.logsIntegracoes = [];
    state.admin.message = erro.message || 'Erro ao carregar os logs de integrações.';
  } finally {
    state.admin.logsIntegracoesLoading = false;
    renderAdministracao();
  }
}

function alterarFiltroLogsIntegracoesAdmin(campo, valor) {
  state.admin.logsIntegracoesFiltros[campo] = valor;
  state.admin.logsIntegracoesPagina = 1;
  carregarLogsIntegracoesAdmin();
}

function limparFiltrosLogsIntegracoesAdmin() {
  state.admin.logsIntegracoesFiltros = { sistema: '', nivel: '', status: '' };
  state.admin.logsIntegracoesPagina = 1;
  carregarLogsIntegracoesAdmin();
}

function selecionarPaginaLogsIntegracoesAdmin(delta) {
  const totalPaginas = Math.max(Math.ceil(state.admin.logsIntegracoesTotal / state.admin.logsIntegracoesLimite), 1);
  const proxima = Math.min(Math.max(state.admin.logsIntegracoesPagina + Number(delta || 0), 1), totalPaginas);
  if (proxima === state.admin.logsIntegracoesPagina) return;
  state.admin.logsIntegracoesPagina = proxima;
  carregarLogsIntegracoesAdmin();
}

function abrirDetalheLogIntegracaoAdmin(id) {
  state.admin.logsIntegracoesDetalhe = state.admin.logsIntegracoes.find(log => log.id === id) || null;
  renderAdministracao();
}

function fecharDetalheLogIntegracaoAdmin() {
  state.admin.logsIntegracoesDetalhe = null;
  renderAdministracao();
}

function renderLogsAdminSubmoduleTabs(abaAtual) {
  return `
    <div class="module-tabs admin-logs-submodule-tabs" role="tablist" aria-label="Logs e auditoria">
      <button class="${abaAtual === 'logs-integracoes' ? 'active' : ''}" type="button" role="tab" aria-selected="${abaAtual === 'logs-integracoes'}" onclick="selecionarAbaAdmin('logs-integracoes')">Logs</button>
      <button class="${abaAtual === 'auditoria' ? 'active' : ''}" type="button" role="tab" aria-selected="${abaAtual === 'auditoria'}" onclick="selecionarAbaAdmin('auditoria')">Auditoria</button>
    </div>
  `;
}

function renderDropdownFiltroLogsAdmin(campo, rotulo, opcoes, valorAtual) {
  const id = `admin-log-filter-${campo}`;
  const opcaoAtual = opcoes.find(opcao => opcao.value === valorAtual) || opcoes[0];
  return `
    <div class="admin-logs-filter-field">
      <span>${escapeHtml(rotulo)}</span>
      <div class="hub-filter-combobox">
        <button id="${id}" class="config-input hub-filter-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-menu" data-filter-field="${escapeAttr(campo)}" onclick="abrirDropdownLogsAdmin(this, event)" onkeydown="navegarDropdownLogsAdmin(this, event)">
          <span>${escapeHtml(opcaoAtual.label)}</span><span class="hub-filter-chevron" aria-hidden="true">⌄</span>
        </button>
        <div id="${id}-menu" class="hub-filter-dropdown-menu" role="listbox" aria-label="${escapeAttr(rotulo)}" data-trigger-id="${id}" hidden>
          ${opcoes.map(opcao => `<button class="hub-filter-dropdown-option ${opcao.value === valorAtual ? 'is-selected' : ''}" type="button" role="option" aria-selected="${opcao.value === valorAtual ? 'true' : 'false'}" data-value="${escapeAttr(opcao.value)}" data-label="${escapeAttr(opcao.label)}" onclick="selecionarDropdownLogsAdmin(this)" onkeydown="navegarDropdownLogsAdmin(this, event)">${escapeHtml(opcao.label)}</button>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function posicionarDropdownLogsAdmin(trigger, menu) {
  const rect = trigger.getBoundingClientRect();
  const margem = 8;
  const alturaMaxima = Math.min(280, window.innerHeight - (margem * 2));
  const largura = Math.min(rect.width, window.innerWidth - (margem * 2));
  const esquerda = Math.min(Math.max(margem, rect.left), Math.max(margem, window.innerWidth - largura - margem));
  menu.hidden = false;
  menu.style.left = `${esquerda}px`;
  menu.style.width = `${largura}px`;
  menu.style.maxHeight = `${alturaMaxima}px`;
  const altura = Math.min(menu.scrollHeight, alturaMaxima);
  const abaixo = window.innerHeight - rect.bottom - margem;
  menu.style.top = `${abaixo >= altura ? rect.bottom + 4 : Math.max(margem, rect.top - altura - 4)}px`;
}

function abrirDropdownLogsAdmin(trigger, event) {
  event?.stopPropagation();
  fecharDropdownLogsAdmin();
  const menu = document.getElementById(trigger?.getAttribute('aria-controls') || '');
  if (!menu) return;
  if (menu.parentElement !== document.body) document.body.appendChild(menu);
  trigger.setAttribute('aria-expanded', 'true');
  posicionarDropdownLogsAdmin(trigger, menu);
  menu.querySelector('.hub-filter-dropdown-option.is-selected')?.focus();
}

function navegarDropdownLogsAdmin(elemento, event) {
  const tecla = event?.key;
  const menuId = elemento?.getAttribute('aria-controls') || elemento?.closest('.hub-filter-dropdown-menu')?.id;
  const menu = document.getElementById(menuId || '');
  if (!menu) return;

  if (tecla === 'Escape') {
    event.preventDefault();
    const trigger = document.getElementById(menu.dataset.triggerId || menuId.replace(/-menu$/, ''));
    fecharDropdownLogsAdmin();
    trigger?.focus();
    return;
  }

  const opcoes = Array.from(menu.querySelectorAll('.hub-filter-dropdown-option:not([hidden])'));
  if (!opcoes.length) return;

  if (elemento.classList.contains('hub-filter-trigger') && (tecla === 'ArrowDown' || tecla === 'ArrowUp')) {
    event.preventDefault();
    abrirDropdownLogsAdmin(elemento, event);
    opcoes[tecla === 'ArrowDown' ? 0 : opcoes.length - 1]?.focus();
    return;
  }

  if (!elemento.classList.contains('hub-filter-dropdown-option')) return;
  if (tecla === 'ArrowDown' || tecla === 'ArrowUp' || tecla === 'Home' || tecla === 'End') {
    event.preventDefault();
    const atual = opcoes.indexOf(elemento);
    const proximo = tecla === 'Home'
      ? 0
      : tecla === 'End'
        ? opcoes.length - 1
        : (atual + (tecla === 'ArrowDown' ? 1 : -1) + opcoes.length) % opcoes.length;
    opcoes[proximo]?.focus();
  }
}

function reposicionarDropdownsLogsAdmin() {
  document.querySelectorAll('.hub-filter-dropdown-menu:not([hidden])').forEach(menu => {
    const trigger = document.getElementById(menu.dataset.triggerId || '');
    if (trigger) posicionarDropdownLogsAdmin(trigger, menu);
  });
}

function selecionarDropdownLogsAdmin(opcao) {
  const menu = opcao?.closest('.hub-filter-dropdown-menu');
  const trigger = document.getElementById(menu?.dataset.triggerId || '');
  if (!menu || !trigger) return;
  const campo = trigger.dataset.filterField;
  const valor = opcao.dataset.value || '';
  trigger.querySelector('span').textContent = opcao.dataset.label || '';
  menu.querySelectorAll('.hub-filter-dropdown-option').forEach(item => {
    const selecionado = item === opcao;
    item.classList.toggle('is-selected', selecionado);
    item.setAttribute('aria-selected', selecionado ? 'true' : 'false');
  });
  fecharDropdownLogsAdmin();
  alterarFiltroLogsIntegracoesAdmin(campo, valor);
}

function fecharDropdownLogsAdmin(event) {
  if (event?.target?.closest?.('.hub-filter-combobox, .hub-filter-dropdown-menu')) return;
  document.querySelectorAll('.hub-filter-dropdown-menu[data-trigger-id^="admin-log-filter-"]').forEach(menu => {
    menu.hidden = true;
    const trigger = document.getElementById(menu.dataset.triggerId || '');
    trigger?.setAttribute('aria-expanded', 'false');
    const combo = trigger?.closest('.hub-filter-combobox');
    if (combo && menu.parentElement === document.body) combo.appendChild(menu);
  });
}

function renderLogsIntegracoesAdmin() {
  const logs = state.admin.logsIntegracoes || [];
  const filtros = state.admin.logsIntegracoesFiltros;
  const possuiFiltros = Boolean(filtros.sistema || filtros.nivel || filtros.status);
  const totalPaginas = Math.max(Math.ceil(state.admin.logsIntegracoesTotal / state.admin.logsIntegracoesLimite), 1);
  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>Logs de Integrações</h2>
          <p>Execuções, webhooks, sincronizações e falhas operacionais das integrações do Hub.</p>
          ${renderLogsAdminSubmoduleTabs('logs-integracoes')}
        </div>
        <button class="secondary-btn" type="button" onclick="carregarLogsIntegracoesAdmin()" ${state.admin.logsIntegracoesLoading ? 'disabled' : ''}>Atualizar</button>
      </div>
      <div class="action-toolbar admin-logs-toolbar" role="group" aria-label="Filtros dos logs">
        ${renderDropdownFiltroLogsAdmin('sistema', 'Sistema', [
          { value: '', label: 'Todos os sistemas' },
          { value: 'clickup', label: 'ClickUp' },
          { value: 'hub', label: 'Hub' },
          { value: 'google_drive', label: 'Google Drive' }
        ], filtros.sistema)}
        ${renderDropdownFiltroLogsAdmin('nivel', 'Nível', [
          { value: '', label: 'Todos os níveis' },
          { value: 'info', label: 'Info' },
          { value: 'warning', label: 'Atenção' },
          { value: 'error', label: 'Erro' }
        ], filtros.nivel)}
        ${renderDropdownFiltroLogsAdmin('status', 'Status', [
          { value: '', label: 'Todos os status' },
          { value: 'started', label: 'Iniciado' },
          { value: 'success', label: 'Sucesso' },
          { value: 'retrying', label: 'Reprocessando' },
          { value: 'failed', label: 'Falha' }
        ], filtros.status)}
        ${possuiFiltros ? '<button class="secondary-btn admin-logs-clear-btn" type="button" onclick="limparFiltrosLogsIntegracoesAdmin()">Limpar filtros</button>' : ''}
      </div>
      ${state.admin.message ? `<p class="admin-message">${escapeHtml(state.admin.message)}</p>` : ''}
      ${state.admin.logsIntegracoesLoading ? renderHubLoading('Carregando logs...') : logs.length ? `
        <div class="admin-table-wrap">
          <table class="admin-table admin-logs-table">
            <thead><tr><th>Data / contexto</th><th>Evento</th><th>Resultado</th><th>Mensagem</th><th>Ações</th></tr></thead>
            <tbody>${logs.map(log => `
              <tr class="admin-log-row ${['failed', 'error'].includes(String(log.status || log.nivel || '').toLowerCase()) ? 'is-error' : ''}">
                <td class="admin-log-context-cell">
                  <strong>${escapeHtml(formatarDataHoraCrmAr(log.created_at) || '—')}</strong>
                  <small>${escapeHtml(log.sistema || '—')} · ${Number.isFinite(Number(log.duracao_ms)) ? `${escapeHtml(String(log.duracao_ms))} ms` : 'duração —'} · tentativa ${escapeHtml(String(log.tentativa || 1))}</small>
                </td>
                <td class="admin-log-event-cell">
                  <strong>${escapeHtml(log.evento || log.tipo || '—')}</strong>
                  ${log.tipo && log.tipo !== log.evento ? `<small>${escapeHtml(log.tipo)}</small>` : ''}
                </td>
                <td class="admin-log-result-cell">
                  <span class="badge integration-log-badge integration-log-status-${escapeAttr(log.status || 'unknown')}">${escapeHtml(log.status || '—')}</span>
                  <small class="admin-log-level-text">${escapeHtml(log.nivel || 'info')}</small>
                </td>
                <td class="admin-log-message-cell" title="${escapeAttr(log.mensagem || '—')}">${escapeHtml(log.mensagem || '—')}</td>
                <td><button class="secondary-btn admin-log-detail-btn" type="button" onclick="abrirDetalheLogIntegracaoAdmin('${escapeAttr(log.id)}')">Detalhes</button></td>
              </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="admin-logs-pagination">
          <span>${state.admin.logsIntegracoesTotal} registro(s) · página ${state.admin.logsIntegracoesPagina} de ${totalPaginas}</span>
          <div class="action-toolbar">
            <button class="secondary-btn" type="button" onclick="selecionarPaginaLogsIntegracoesAdmin(-1)" ${state.admin.logsIntegracoesPagina <= 1 ? 'disabled' : ''}>Anterior</button>
            <button class="secondary-btn" type="button" onclick="selecionarPaginaLogsIntegracoesAdmin(1)" ${state.admin.logsIntegracoesPagina >= totalPaginas ? 'disabled' : ''}>Próxima</button>
          </div>
        </div>` : '<p class="quick-link-empty">Nenhum log de integração registrado.</p>'}
      ${renderDetalheLogIntegracaoAdmin()}
    </section>
  `;
}

function renderDetalheLogIntegracaoAdmin() {
  const log = state.admin.logsIntegracoesDetalhe;
  if (!log) return '';
  return `
    <div class="modal-backdrop" role="presentation" onclick="fecharDetalheLogIntegracaoAdmin()">
      <section class="small-modal admin-log-detail-modal" role="dialog" aria-modal="true" aria-labelledby="admin-log-detail-title" onclick="event.stopPropagation()">
        <div class="small-modal-header">
          <div><h3 id="admin-log-detail-title">Detalhes do log</h3><p>${escapeHtml(log.evento || log.tipo || 'Evento')}</p></div>
          <button class="icon-btn" type="button" onclick="fecharDetalheLogIntegracaoAdmin()" aria-label="Fechar" title="Fechar">×</button>
        </div>
        <dl class="admin-log-detail-grid">
          <div><dt>Sistema</dt><dd>${escapeHtml(log.sistema || '—')}</dd></div>
          <div><dt>Status</dt><dd>${escapeHtml(log.status || '—')}</dd></div>
          <div><dt>Correlation ID</dt><dd>${escapeHtml(log.correlation_id || '—')}</dd></div>
          <div><dt>External ID</dt><dd>${escapeHtml(log.external_id || '—')}</dd></div>
          <div><dt>Tentativa</dt><dd>${escapeHtml(String(log.tentativa || 1))}</dd></div>
          <div><dt>Duração</dt><dd>${Number.isFinite(Number(log.duracao_ms)) ? `${escapeHtml(String(log.duracao_ms))} ms` : '—'}</dd></div>
        </dl>
        <div class="admin-log-detail-message"><strong>Mensagem</strong><p>${escapeHtml(log.mensagem || '—')}</p></div>
        <pre class="admin-log-json">${escapeHtml(JSON.stringify(log.detalhes || {}, null, 2))}</pre>
      </section>
    </div>
  `;
}

function renderAuditoriaAdminFutura() {
  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>Auditoria</h2>
          <p>Registro de ações administrativas e alterações sensíveis realizadas por usuários.</p>
          ${renderLogsAdminSubmoduleTabs('auditoria')}
        </div>
      </div>
      <div class="admin-future-state">
        <span class="badge">Em breve</span>
        <h3>Auditoria administrativa</h3>
        <p>Esta tela será construída separadamente dos logs operacionais de integrações.</p>
      </div>
    </section>
  `;
}

function renderConfigAdmin(grupoAtivo) {
  if (!state.admin.config.length) {
    return '<p class="quick-link-empty">Nenhuma configuração encontrada.</p>';
  }

  const grupos = agruparConfiguracoes(state.admin.config).filter(grupo => !grupoAtivo || grupo.id === grupoAtivo);

  return `
    <div class="config-groups">
      ${grupos.map(grupo => `
        <section class="config-group">
          <div class="config-group-header">
            <h3>${escapeHtml(grupo.titulo)}</h3>
          </div>
          <div class="config-list">
            ${grupo.itens.map(item => renderConfigItem(item)).join('')}
          </div>
        </section>
      `).join('')}
    </div>
  `;
}

function renderConfigItem(item) {
  const inputId = `config_${escapeAttr(item.chave)}`;
  const disabled = item.editavel === false ? 'disabled' : '';
  const input = renderConfigInput(item, inputId, disabled);

  return `
    <article class="config-row">
      <div class="config-info">
        <strong>${escapeHtml(obterRotuloConfig(item.chave))}</strong>
        <span>${escapeHtml(item.descricao || '')}</span>
      </div>

      <div class="config-control">
        ${input}
        <button class="save-btn" type="button" onclick="salvarConfigAdmin('${escapeAttr(item.chave)}')" ${disabled}>Salvar</button>
      </div>
    </article>
  `;
}

function agruparConfiguracoes(configs) {
  const definicoes = [
    {
      id: 'identidade',
      titulo: 'Identidade',
      chaves: ['nome_sistema', 'subtitulo_sistema']
    },
    {
      id: 'visual',
      titulo: 'Aparência',
      chaves: ['cor_principal', 'cor_secundaria', 'cor_destaque', 'modo_visual_padrao']
    },
    {
      id: 'logo',
      titulo: 'Logo e Marca',
      chaves: ['exibir_logo', 'logo_file_id', 'logo_url', 'drive_folder_name', 'drive_folder_id']
    },
    {
      id: 'limites',
      titulo: 'Limites do Painel',
      chaves: ['limite_favoritos', 'limite_avisos', 'janela_aniversarios_dias', 'limite_aniversariantes', 'retencao_historico_meses']
    },
    {
      id: 'painel_ar',
      titulo: 'Painel AR',
      chaves: ['ar_produtos_spreadsheet_id', 'ar_produtos_sheet_name', 'ar_url_base_padrao', 'ar_link_com_desconto_template', 'ar_link_sem_desconto_template', 'ar_link_templates_json']
    }
  ];
  const porChave = configs.reduce((acc, item) => {
    acc[item.chave] = item;
    return acc;
  }, {});

  return definicoes.map(grupo => ({
    ...grupo,
    itens: grupo.chaves.map(chave => porChave[chave]).filter(Boolean)
  })).filter(grupo => grupo.itens.length);
}

function renderHomeExibicaoAdmin() {
  const cards = state.cards || [];

  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>Home e Exibição</h2>
          <p>Visão preparada para futuras regras de organização da Home. Os controles atuais continuam em Limites do Painel.</p>
        </div>
      </div>

      ${state.admin.message ? `<p class="admin-message">${escapeHtml(state.admin.message)}</p>` : ''}

      <div class="admin-preview-grid">
        ${renderAdminPreviewCard('Módulos visíveis hoje', `${cards.length} cards`, 'A lista atual vem do backend conforme o perfil do usuário.')}
        ${renderAdminPreviewCard('Links rápidos', `${state.config?.limite_favoritos || 5} favoritos`, 'Limite funcional configurável em Limites do Painel.')}
        ${renderAdminPreviewCard('Avisos internos', `${state.config?.limite_avisos || 3} avisos`, 'Limite funcional configurável em Limites do Painel.')}
        ${renderAdminPreviewCard('Aniversariantes', `${state.config?.limite_aniversariantes || 25} registros`, 'Limite funcional configurável em Limites do Painel.')}
      </div>

      <div class="admin-prepared-box">
        <strong>Preparado para evolução</strong>
        <p>Esta área pode receber, em fase futura, ordenação de cards, visibilidade por perfil e preferências de exibição. Ainda não há backend para salvar essas regras.</p>
      </div>
    </section>
  `;
}

function renderModulosAdmin() {
  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>Configurações por Módulo</h2>
          <p>Organização visual para módulos reais. Apenas as configurações já existentes são editáveis.</p>
        </div>
      </div>

      ${state.admin.message ? `<p class="admin-message">${escapeHtml(state.admin.message)}</p>` : ''}

      <div class="admin-module-summary">
        ${renderAdminModuleCard('Links Úteis', 'Disponível na Home conforme perfil.', 'Atual')}
        ${renderAdminModuleCard('Central de Senhas', 'Fluxo preservado; sem novas configurações nesta fase.', 'Atual')}
        ${renderAdminModuleCard('Painel AR', 'Configurações técnicas existentes abaixo.', 'Atual')}
        ${renderAdminModuleCard('Administração', 'Disponível apenas para gestor.', 'Atual')}
      </div>

      ${state.admin.loading ? renderHubLoading('Carregando configurações...') : renderConfigAdmin('painel_ar')}
    </section>
  `;
}

function renderAdminPreviewCard(titulo, valor, descricao) {
  return `
    <article class="admin-preview-card">
      <span>${escapeHtml(titulo)}</span>
      <strong>${escapeHtml(valor)}</strong>
      <p>${escapeHtml(descricao)}</p>
    </article>
  `;
}

function renderAdminModuleCard(titulo, descricao, status) {
  return `
    <article class="admin-module-card">
      <div>
        <strong>${escapeHtml(titulo)}</strong>
        <p>${escapeHtml(descricao)}</p>
      </div>
      <span>${escapeHtml(obterRotuloStatusHub(status))}</span>
    </article>
  `;
}

function renderModulosAdminReal() {
  const modules = state.admin.modulos || [];
  const resumo = obterResumoRegistros(modules);

  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>Configurações por Módulo</h2>
          <p>Ative ou inative os módulos exibidos na Home. O ID funcional vem do slug salvo no Supabase.</p>
        </div>
      </div>

      ${state.admin.message ? `<p class="admin-message">${escapeHtml(state.admin.message)}</p>` : ''}
      <p class="quick-link-empty">${resumo.total} módulos · ${resumo.ativos} ativos · ${resumo.inativos} inativos</p>

      <div class="crud-filters" role="group" aria-label="Filtro de status dos módulos">
        ${renderFiltroModuloAdmin('todos', 'Todos')}
        ${renderFiltroModuloAdmin('ativo', 'Ativos')}
        ${renderFiltroModuloAdmin('inativo', 'Inativos')}
      </div>

      ${state.admin.loading ? renderHubLoading('Carregando módulos...') : renderListaModulosAdmin(modules)}
    </section>
  `;
}

function renderFiltroModuloAdmin(filtro, label) {
  const ativo = state.admin.filtros.modulos === filtro;

  return `
    <button class="filter-btn ${ativo ? 'active' : ''}" type="button" onclick="filtrarAdmin('modulos', '${filtro}')">
      ${escapeHtml(label)}
    </button>
  `;
}

function renderListaModulosAdmin(modules) {
  const filtrados = filtrarRegistrosAdmin('modulos', modules);

  if (!filtrados.length) {
    return '<p class="quick-link-empty">Nenhum módulo encontrado.</p>';
  }

  return `
    <div class="crud-list admin-modules-list">
      <div class="crud-header">
        <span>Módulo</span>
        <span>Descrição</span>
        <span>Status</span>
        <span>Ação</span>
      </div>
      ${filtrados.map(item => renderModuloAdmin(item)).join('')}
    </div>
  `;
}

function renderModuloAdmin(item) {
  const atualizando = state.admin.moduloAtualizando === item.id;
  const status = item.status === 'inativo' ? 'inativo' : 'ativo';
  const acao = status === 'ativo' ? 'Inativar' : 'Reativar';
  const proximoStatus = status === 'ativo' ? 'inativo' : 'ativo';
  const descricao = item.descricao || `Slug: ${item.slug}`;
  const botaoDesabilitado = atualizando || !item.bloqueavel;
  const rotuloBotao = !item.bloqueavel ? 'Protegido' : (atualizando ? 'Salvando...' : acao);

  return `
    <article class="crud-row">
      <input class="config-input" type="text" value="${escapeAttr(item.nome || item.slug || '')}" disabled>
      <input class="config-input" type="text" value="${escapeAttr(descricao)}" disabled>
      <select class="config-input status-${escapeAttr(status)}" disabled>
        <option value="ativo" ${status === 'ativo' ? 'selected' : ''}>ativo</option>
        <option value="inativo" ${status === 'inativo' ? 'selected' : ''}>inativo</option>
      </select>
      <div class="crud-actions">
        <button class="${status === 'ativo' ? 'secondary-btn' : 'save-btn'}" type="button" onclick="alternarStatusModuloAdmin('${escapeAttr(item.id)}', '${proximoStatus}')" ${botaoDesabilitado ? 'disabled' : ''}>${escapeHtml(rotuloBotao)}</button>
      </div>
    </article>
  `;
}

function renderAdminPreparado(titulo, descricao, itens) {
  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>${escapeHtml(titulo)}</h2>
          <p>${escapeHtml(descricao)}</p>
        </div>
      </div>

      <div class="admin-prepared-box">
        <strong>Área visual preparada</strong>
        <p>Esta seção foi incluída para validar a navegação futura sem criar botões ou salvamentos que ainda não existem no backend.</p>
      </div>

      <div class="admin-prepared-list">
        ${itens.map(item => `<article>${escapeHtml(item)}</article>`).join('')}
      </div>
    </section>
  `;
}

function renderParceirosIndicacaoAdmin() {
  if (state.admin.parceiroModal?.aberto) {
    return renderModalParceiroIndicacaoAdmin();
  }

  const records = state.admin.parceirosIndicacao || [];
  garantirColunasParceirosIndicacaoAdmin();
  const podeCriar = pode('admin.parceiros_indicacao', 'create');
  const filtrados = obterParceirosIndicacaoFiltradosAdmin(records);
  const resumo = records.reduce((acc, parceiro) => {
    const status = parceiro.status === 'inativo' || parceiro.status === 'arquivado' ? parceiro.status : 'ativo';
    acc.total += 1;
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, { total: 0, ativo: 0, inativo: 0, arquivado: 0 });

  return `
    <section class="crm2-parceiros-directory-page hub-vidro-parceiros">
      <div class="admin-panel-header admin-partners-panel-header crm2-pessoas-list-header">
        <h1 class="hub-ds-title">Parceiros de indicação</h1>
      </div>

      <div class="crm2-parceiros-list-content hub-ds-panel">
      <div class="crm2-cadastro-directory-toolbar crm2-parceiros-directory-toolbar">
        <div class="admin-partners-controls-row">
          <div class="action-toolbar admin-users-toolbar admin-partners-main-actions crm2-cadastro-directory-toolbar-actions">
            <label class="action-toolbar-field admin-users-search crm2-cadastro-directory-search-control" for="admin_parceiro_indicacao_busca">
              <i data-lucide="search" aria-hidden="true"></i>
              <input
                id="admin_parceiro_indicacao_busca"
                class="config-input action-toolbar-input admin-users-search-input"
                type="search"
                aria-label="Filtrar parceiros"
                value="${escapeAttr(state.admin.buscaParceirosIndicacaoDigitada || '')}"
                placeholder="Filtrar parceiros"
                oninput="alterarBuscaParceirosIndicacaoAdmin(this.value)"
                onkeydown="if (event.key === 'Enter') aplicarBuscaParceirosIndicacaoAdmin()"
                onblur="aplicarBuscaParceirosIndicacaoAdmin()"
              >
            </label>
            <details class="hub-row-actions-menu crm2-pf-list-more crm2-parceiros-filter-menu" data-hub-action-menu data-hub-action-min-width="190" data-hub-action-max-width="240" data-hub-action-gap="6" data-hub-action-flip-vertical="true" data-hub-action-keyboard="true" data-hub-action-focus="selected">
              <summary class="icon-btn hub-ds-button ${state.admin.filtros.parceirosIndicacao !== 'todos' ? 'is-active' : ''}" aria-haspopup="menu" aria-label="Filtros${state.admin.filtros.parceirosIndicacao !== 'todos' ? ': ' + (state.admin.filtros.parceirosIndicacao === 'ativo' ? 'Ativos' : 'Inativos/Arquivados') : ''}"><i data-lucide="filter" aria-hidden="true"></i>Filtros</summary>
              <div class="hub-row-actions-popover" data-hub-action-popover role="menu" aria-label="Filtrar parceiros por status">
                ${[['todos', 'Todos'], ['ativo', 'Ativos'], ['inativos_arquivados', 'Inativos/Arquivados']].map(([filtro, label]) => `<button type="button" role="menuitem" aria-pressed="${state.admin.filtros.parceirosIndicacao === filtro ? 'true' : 'false'}" onclick="selecionarFiltroParceirosIndicacaoAdmin('${filtro}')">${escapeHtml(label)}${state.admin.filtros.parceirosIndicacao === filtro ? '<i data-lucide="check" aria-hidden="true"></i>' : ''}</button>`).join('')}
              </div>
            </details>
            ${renderMenuAcoesParceirosIndicacaoAdmin()}
            ${podeCriar ? '<button id="hub-incluir-parceiro" class="hub-ds-button hub-ds-button--primary admin-users-add-btn" type="button" onclick="abrirModalParceiroIndicacaoAdmin()">+ Incluir</button>' : ''}
          </div>
        </div>
      </div>

      ${state.admin.seletorColunasParceirosAberto ? renderSeletorColunasParceirosIndicacaoAdmin() : ''}
      ${state.admin.message ? `<p class="admin-message" role="status">${escapeHtml(state.admin.message)}</p>` : ''}
      ${renderBarraLoteParceirosIndicacaoAdmin()}
      ${state.admin.loading ? renderHubLoading('Carregando parceiros...') : renderListaParceirosIndicacaoAdmin(filtrados)}
      <p class="hub-ds-muted hub-vidro-parceiros-resumo">${resumo.total} registros · ${resumo.ativo || 0} ativos · ${(resumo.inativo || 0) + (resumo.arquivado || 0)} inativos/arquivados</p>
      </div>
    </section>
  `;
}

function garantirColunasParceirosIndicacaoAdmin() {
  const validas = new Set(ADMIN_PARTNER_COLUMNS.map(coluna => coluna.id));
  const atuais = Array.isArray(state.admin.colunasParceirosIndicacao)
    ? state.admin.colunasParceirosIndicacao.filter(id => validas.has(id))
    : [];

  if (atuais.length) {
    state.admin.colunasParceirosIndicacao = garantirColunasObrigatoriasParceirosIndicacao(atuais);
    return;
  }

  try {
    const salvo = window.localStorage?.getItem(ADMIN_PARTNER_COLUMNS_STORAGE_KEY);
    const parseado = salvo ? JSON.parse(salvo) : null;
    const colunasSalvas = Array.isArray(parseado)
      ? parseado
        .map(id => id === 'atualizado' ? 'email_cadastro_certificado' : id)
        .filter(id => validas.has(id))
      : [];
    state.admin.colunasParceirosIndicacao = garantirColunasObrigatoriasParceirosIndicacao(
      colunasSalvas.length ? colunasSalvas : ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS
    );
  } catch (_erro) {
    state.admin.colunasParceirosIndicacao = [...ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS];
  }
}

function garantirColunasObrigatoriasParceirosIndicacao(colunas = []) {
  const validas = new Set(ADMIN_PARTNER_COLUMNS.map(coluna => coluna.id));
  const obrigatorias = ADMIN_PARTNER_COLUMNS.filter(coluna => coluna.locked).map(coluna => coluna.id);
  const ordenadas = [];

  [...obrigatorias, ...colunas].forEach(colunaId => {
    if (validas.has(colunaId) && !ordenadas.includes(colunaId)) {
      ordenadas.push(colunaId);
    }
  });

  return ordenadas;
}

function obterColunasVisiveisParceirosIndicacaoAdmin() {
  garantirColunasParceirosIndicacaoAdmin();
  const porId = new Map(ADMIN_PARTNER_COLUMNS.map(coluna => [coluna.id, coluna]));
  return (state.admin.colunasParceirosIndicacao || [])
    .map(colunaId => porId.get(colunaId))
    .filter(Boolean);
}

function salvarColunasParceirosIndicacaoAdmin() {
  try {
    window.localStorage?.setItem(
      ADMIN_PARTNER_COLUMNS_STORAGE_KEY,
      JSON.stringify(state.admin.colunasParceirosIndicacao || ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS)
    );
  } catch (_erro) {
    // Preferência visual não deve bloquear a tela.
  }
}

function renderSeletorColunasParceirosIndicacaoAdmin() {
  const rascunho = garantirColunasObrigatoriasParceirosIndicacao(
    state.admin.colunasParceirosIndicacaoRascunho?.length
      ? state.admin.colunasParceirosIndicacaoRascunho
      : state.admin.colunasParceirosIndicacao
  );
  const visiveis = new Set(rascunho);
  const ordenadas = [
    ...rascunho.map(colunaId => ADMIN_PARTNER_COLUMNS.find(coluna => coluna.id === colunaId)).filter(Boolean),
    ...ADMIN_PARTNER_COLUMNS.filter(coluna => !visiveis.has(coluna.id))
  ];

  return `
    <section class="admin-partners-column-picker" aria-label="Selecionar colunas da tabela de parceiros">
      <div>
        <strong>Editar colunas</strong>
        <p>Escolha os campos visíveis e ajuste a ordem. Salve para aplicar ou cancele para descartar.</p>
      </div>
      <div class="admin-partners-column-options">
        ${ordenadas.map((coluna, index) => `
          <div class="admin-partners-column-option ${coluna.locked ? 'is-locked' : ''}">
            <label>
              <input
                type="checkbox"
                ${visiveis.has(coluna.id) ? 'checked' : ''}
                ${coluna.locked ? 'disabled' : ''}
                onchange="alternarColunaParceirosIndicacaoAdmin('${escapeAttr(coluna.id)}', this.checked)"
              >
              <span>${escapeHtml(coluna.label)}</span>
            </label>
            <div class="admin-partners-column-order">
              <button class="secondary-btn" type="button" onclick="moverColunaParceirosIndicacaoAdmin('${escapeAttr(coluna.id)}', -1)" ${index === 0 ? 'disabled' : ''} aria-label="Mover ${escapeAttr(coluna.label)} para cima">↑</button>
              <button class="secondary-btn" type="button" onclick="moverColunaParceirosIndicacaoAdmin('${escapeAttr(coluna.id)}', 1)" ${index === ordenadas.length - 1 ? 'disabled' : ''} aria-label="Mover ${escapeAttr(coluna.label)} para baixo">↓</button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="admin-partners-column-actions">
        <button class="secondary-btn" type="button" onclick="restaurarColunasParceirosIndicacaoAdmin()">Restaurar padrão</button>
        <button class="secondary-btn" type="button" onclick="cancelarColunasParceirosIndicacaoAdmin()">Cancelar</button>
        <button class="save-btn" type="button" onclick="salvarRascunhoColunasParceirosIndicacaoAdmin()">Salvar colunas</button>
      </div>
    </section>
  `;
}

function renderListaParceirosIndicacaoAdmin(records) {
  if (!records.length) {
    return '<p class="hub-ds-message" role="status">Nenhum parceiro encontrado.</p>';
  }

  const colunas = obterColunasVisiveisParceirosIndicacaoAdmin();
  const modoLote = Boolean(state.admin.loteParceirosModo);
  const idsVisiveis = records.map(parceiro => parceiro.id).filter(Boolean);
  const selecionados = new Set(state.admin.loteParceirosSelecionados || []);
  const todosVisiveisSelecionados = idsVisiveis.length > 0 && idsVisiveis.every(id => selecionados.has(id));
  const pesoColunas = colunas.reduce((total, coluna) => total + (parseFloat(coluna.size) || 1), 0);
  const larguraSelecaoPercentual = modoLote ? 5 : 0;
  const larguraColunasPercentual = 100 - larguraSelecaoPercentual;

  return renderHubDataTable({
    wrapperClass: 'admin-table-wrap admin-partners-table-wrap hub-ds-table-scroll',
    itemLabel: 'parceiros',
    ariaLabel: 'Paginação de parceiros de indicação',
    scrollLabel: 'Tabela de parceiros com rolagem horizontal',
    tableHtml: `
      <table class="hub-data-table admin-partners-data-table hub-ds-table" aria-label="Parceiros de indicação" data-hub-pagination-key="admin-parceiros-indicacao">
        <colgroup>
          ${modoLote ? `<col style="width:${larguraSelecaoPercentual}%">` : ''}
          ${colunas.map(coluna => `<col style="width:${(larguraColunasPercentual * (parseFloat(coluna.size) || 1) / pesoColunas).toFixed(3)}%">`).join('')}
        </colgroup>
        <thead>
          <tr>
            ${modoLote ? `<th class="admin-partner-select-cell" aria-label="Selecionar todos os parceiros visíveis"><input type="checkbox" ${todosVisiveisSelecionados ? 'checked' : ''} onchange="alternarTodosParceirosIndicacaoAdmin(this.checked)" aria-label="Selecionar todos os parceiros visíveis"></th>` : ''}
            ${colunas.map(coluna => `<th scope="col" data-column="${escapeAttr(coluna.id)}">${escapeHtml(coluna.label)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${records.map(parceiro => renderParceiroIndicacaoAdmin(parceiro, colunas, { selecao: modoLote })).join('')}
        </tbody>
      </table>
    `
  });
}

function renderParceiroIndicacaoAdmin(parceiro, colunas = obterColunasVisiveisParceirosIndicacaoAdmin(), { selecao = false } = {}) {
  const nome = parceiro.nome_completo || parceiro.nome || 'Sem nome';
  const empresa = parceiro.nome_empresa || parceiro.vinculo_empresa || '';
  const contato = parceiro.whatsapp_comercial || parceiro.telefone || parceiro.whatsapp_pessoal || parceiro.email_comercial || parceiro.email || '-';
  const status = parceiro.status || 'ativo';
  const remunerado = parceiro.remunerado === true ? ' · Remunerado' : '';
  const selecionado = (state.admin.loteParceirosSelecionados || []).includes(parceiro.id);

  return `
    <tr class="admin-partner-row">
      ${selecao ? `<td class="admin-partner-select-cell"><input type="checkbox" ${selecionado ? 'checked' : ''} onchange="alternarParceiroIndicacaoSelecionadoAdmin('${escapeAttr(parceiro.id || '')}', this.checked)" aria-label="Selecionar ${escapeAttr(nome)}"></td>` : ''}
      ${colunas.map(coluna => renderCelulaParceiroIndicacaoAdmin(coluna.id, parceiro, { nome, empresa, contato, status, remunerado })).join('')}
    </tr>
  `;
}

function renderCelulaParceiroIndicacaoAdmin(colunaId, parceiro, contexto) {
  const { nome, empresa, contato, status, remunerado } = contexto;

  if (colunaId === 'parceiro') {
    return `
      <td class="admin-partner-cell">
        <div class="admin-user-identity">
          <button class="admin-user-name-link" type="button" data-parceiro-abrir="${escapeAttr(parceiro.id || '')}" onclick="visualizarParceiroIndicacaoAdmin('${escapeAttr(parceiro.id || '')}')" aria-label="Abrir cadastro de ${escapeAttr(nome)}">${escapeHtml(nome)}</button>
          ${empresa ? `<small>${escapeHtml(empresa)}</small>` : ''}
        </div>
      </td>
    `;
  }

  const celulas = {
    codigo_revendedor: parceiro.codigo_revendedor || '-',
    ac: parceiro.ac || '-',
    contato,
    email_cadastro_certificado: parceiro.email_cadastro_certificado || '-',
    empresa: empresa || '-',
    remunerado: parceiro.remunerado === true ? 'Sim' : 'Não',
  };

  if (colunaId === 'status') {
    return `<td class="admin-partner-cell"><span class="hub-ds-status${status === 'ativo' ? ' hub-ds-status--success' : ''}">${escapeHtml(obterRotuloStatusHub(status))}${escapeHtml(remunerado)}</span></td>`;
  }

  return `<td class="admin-partner-cell" data-column="${escapeAttr(colunaId)}">${escapeHtml(celulas[colunaId] || '-')}</td>`;
}
function obterParceirosIndicacaoFiltradosAdmin(records) {
  const filtro = state.admin.filtros.parceirosIndicacao || 'todos';
  const busca = normalizarBuscaAr(state.admin.buscaParceirosIndicacaoAplicada || '');
  const termos = busca.split(' ').filter(Boolean);
  let filtrados = records || [];

  if (filtro === 'ativo') {
    filtrados = filtrados.filter(parceiro => (parceiro.status || 'ativo') === 'ativo');
  }

  if (filtro === 'inativos_arquivados') {
    filtrados = filtrados.filter(parceiro => parceiro.status === 'inativo' || parceiro.status === 'arquivado');
  }

  if (!termos.length) {
    return filtrados;
  }

  return filtrados.filter(parceiro => {
    const baseBusca = normalizarBuscaAr([
      parceiro.nome,
      parceiro.nome_completo,
      parceiro.codigo_revendedor,
      parceiro.ac,
      parceiro.nome_empresa,
      parceiro.whatsapp_comercial,
      parceiro.whatsapp_pessoal,
      parceiro.email,
      parceiro.email_comercial,
      parceiro.email_cadastro_certificado,
      parceiro.status
    ].filter(Boolean).join(' '));

    return termos.every(termo => baseBusca.includes(termo));
  });
}

function selecionarFiltroParceirosIndicacaoAdmin(filtro) {
  state.admin.filtros.parceirosIndicacao = filtro;
  state.admin.paginaParceirosIndicacao = 1;
  state.admin.loteParceirosSelecionados = [];
  renderAdministracao();
}

function obterIdsParceirosIndicacaoVisiveisAdmin() {
  const records = obterParceirosIndicacaoFiltradosAdmin(state.admin.parceirosIndicacao || []);
  const limite = Math.max(1, Number(state.admin.limiteParceirosIndicacao) || 15);
  const totalPaginas = Math.max(1, Math.ceil(records.length / limite));
  const paginaAtual = Math.min(Math.max(1, Number(state.admin.paginaParceirosIndicacao) || 1), totalPaginas);
  const inicio = (paginaAtual - 1) * limite;

  return records.slice(inicio, inicio + limite).map(parceiro => parceiro.id).filter(Boolean);
}

function renderBarraLoteParceirosIndicacaoAdmin() {
  const modo = state.admin.loteParceirosModo;
  if (!modo) return '';

  const totalSelecionados = (state.admin.loteParceirosSelecionados || []).length;
  const processando = Boolean(state.admin.loteParceirosProcessando);
  const desabilitado = totalSelecionados <= 0 || processando ? 'disabled' : '';
  const titulo = modo === 'archive' ? 'Arquivamento em lote' : 'Ativar/Inativar em lote';

  return `
    <section class="admin-partners-bulk-bar" aria-live="polite">
      <div>
        <strong>${escapeHtml(titulo)}</strong>
        <span>${processando ? 'Processando...' : `${escapeHtml(String(totalSelecionados))} parceiro${totalSelecionados === 1 ? '' : 's'} selecionado${totalSelecionados === 1 ? '' : 's'}`}</span>
      </div>
      <div class="admin-partners-bulk-actions">
        ${modo === 'status' ? `
          <button class="save-btn" type="button" onclick="executarLoteStatusParceirosIndicacaoAdmin('ativo')" ${desabilitado}>Ativar</button>
          <button class="secondary-btn" type="button" onclick="executarLoteStatusParceirosIndicacaoAdmin('inativo')" ${desabilitado}>Inativar</button>
        ` : `
          <button class="secondary-btn danger" type="button" onclick="executarLoteArquivarParceirosIndicacaoAdmin()" ${desabilitado}>Arquivar</button>
        `}
        <button class="secondary-btn" type="button" onclick="cancelarLoteParceirosIndicacaoAdmin()">Cancelar</button>
      </div>
    </section>
  `;
}

function iniciarLoteParceirosIndicacaoAdmin(modo) {
  if (!['status', 'archive'].includes(modo)) return;

  state.admin.loteParceirosModo = modo;
  state.admin.loteParceirosSelecionados = [];
  state.admin.loteParceirosProcessando = false;
  state.admin.seletorColunasParceirosAberto = false;
  state.admin.message = '';
  renderAdministracao();
}

function cancelarLoteParceirosIndicacaoAdmin() {
  if (state.admin.loteParceirosProcessando) return;

  state.admin.loteParceirosModo = null;
  state.admin.loteParceirosSelecionados = [];
  state.admin.loteParceirosProcessando = false;
  renderAdministracao();
}

function alternarParceiroIndicacaoSelecionadoAdmin(id, selecionado) {
  if (!id || !state.admin.loteParceirosModo || state.admin.loteParceirosProcessando) return;

  const atuais = new Set(state.admin.loteParceirosSelecionados || []);
  if (selecionado) {
    atuais.add(id);
  } else {
    atuais.delete(id);
  }

  state.admin.loteParceirosSelecionados = Array.from(atuais);
  renderAdministracao();
}

function alternarTodosParceirosIndicacaoAdmin(selecionado) {
  if (!state.admin.loteParceirosModo || state.admin.loteParceirosProcessando) return;

  const visiveis = obterIdsParceirosIndicacaoVisiveisAdmin();
  const atuais = new Set(state.admin.loteParceirosSelecionados || []);

  visiveis.forEach(id => {
    if (selecionado) {
      atuais.add(id);
    } else {
      atuais.delete(id);
    }
  });

  state.admin.loteParceirosSelecionados = Array.from(atuais);
  renderAdministracao();
}

async function executarLoteStatusParceirosIndicacaoAdmin(status) {
  const statusNormalizado = String(status || '').trim().toLowerCase();
  const selecionados = [...new Set(state.admin.loteParceirosSelecionados || [])].filter(Boolean);

  if (!pode('admin.parceiros_indicacao', 'update')) {
    state.admin.message = 'Seu usuário não possui permissão para ativar/inativar parceiros.';
    renderAdministracao();
    return;
  }

  if (!['ativo', 'inativo'].includes(statusNormalizado)) {
    state.admin.message = 'Status inválido para atualização em lote.';
    renderAdministracao();
    return;
  }

  if (!selecionados.length) {
    state.admin.message = 'Selecione pelo menos um parceiro.';
    renderAdministracao();
    return;
  }

  const acao = statusNormalizado === 'ativo' ? 'ativar' : 'inativar';
  if (!window.confirm(`Deseja ${acao} os parceiros selecionados?`)) {
    return;
  }

  try {
    state.admin.loteParceirosProcessando = true;
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('updateAdminPartnersStatusBatch', {
      ids: selecionados,
      status: statusNormalizado
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível atualizar os parceiros.'));
    }

    state.admin.loteParceirosModo = null;
    state.admin.loteParceirosSelecionados = [];
    state.admin.loteParceirosProcessando = false;
    state.admin.message = 'Parceiro(s) atualizado(s) com sucesso.';
    await carregarParceirosIndicacaoAdmin(true);
  } catch (erro) {
    state.admin.loteParceirosProcessando = false;
    state.admin.message = erro.message || 'Erro ao atualizar parceiros.';
    renderAdministracao();
  }
}

async function executarLoteArquivarParceirosIndicacaoAdmin() {
  const selecionados = [...new Set(state.admin.loteParceirosSelecionados || [])].filter(Boolean);

  if (!pode('admin.parceiros_indicacao', 'archive')) {
    state.admin.message = 'Seu usuário não possui permissão para arquivar parceiros.';
    renderAdministracao();
    return;
  }

  if (!selecionados.length) {
    state.admin.message = 'Selecione pelo menos um parceiro.';
    renderAdministracao();
    return;
  }

  const confirmado = window.confirm(
    'Deseja arquivar os parceiros selecionados?\n\nOs registros deixarão de aparecer entre os parceiros ativos, mas permanecerão disponíveis no filtro de arquivados.'
  );

  if (!confirmado) {
    return;
  }

  try {
    state.admin.loteParceirosProcessando = true;
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('archiveAdminPartnersBatch', {
      ids: selecionados
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível arquivar os parceiros.'));
    }

    state.admin.loteParceirosModo = null;
    state.admin.loteParceirosSelecionados = [];
    state.admin.loteParceirosProcessando = false;
    state.admin.message = 'Parceiro(s) arquivado(s) com sucesso.';
    await carregarParceirosIndicacaoAdmin(true);
  } catch (erro) {
    state.admin.loteParceirosProcessando = false;
    state.admin.message = erro.message || 'Erro ao arquivar parceiros.';
    renderAdministracao();
  }
}

function obterValorExportacaoParceiroIndicacaoAdmin(colunaId, parceiro) {
  const nome = parceiro.nome_completo || parceiro.nome || '';
  const empresa = parceiro.nome_empresa || parceiro.vinculo_empresa || '';
  const contato = parceiro.whatsapp_comercial || parceiro.telefone || parceiro.email_cadastro_certificado || parceiro.email || '';

  const valores = {
    parceiro: nome,
    codigo_revendedor: parceiro.codigo_revendedor || '',
    ac: parceiro.ac || '',
    contato,
    empresa,
    status: parceiro.status || 'ativo',
    remunerado: parceiro.remunerado === true ? 'Sim' : 'Não',
    atualizado: formatarDataCurtaAr(parceiro.updated_at || parceiro.created_at)
  };

  return valores[colunaId] ?? '';
}

function obterNomeArquivoParceirosIndicacaoAdmin() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');

  return `parceiros-indicacao-${ano}-${mes}-${dia}.xlsx`;
}

async function exportarParceirosIndicacaoAdmin() {
  try {
    state.admin.message = '';
    renderAdministracao();

    const xlsx = await carregarXlsxAr();
    const colunas = obterColunasVisiveisParceirosIndicacaoAdmin()
      .filter(coluna => coluna.id !== 'acoes');
    const registros = obterParceirosIndicacaoFiltradosAdmin(state.admin.parceirosIndicacao || []);

    if (!colunas.length) {
      state.admin.message = 'Selecione pelo menos uma coluna para exportar.';
      renderAdministracao();
      return;
    }

    if (!registros.length) {
      state.admin.message = 'Nenhum parceiro encontrado para exportar.';
      renderAdministracao();
      return;
    }

    const linhas = registros.map(parceiro => colunas.reduce((acc, coluna) => {
      acc[coluna.label] = obterValorExportacaoParceiroIndicacaoAdmin(coluna.id, parceiro);
      return acc;
    }, {}));

    const worksheet = xlsx.utils.json_to_sheet(linhas);
    worksheet['!cols'] = colunas.map(coluna => ({
      wch: Math.max(14, Math.min(36, Number.parseInt(coluna.min, 10) / 8 || 16))
    }));

    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Parceiros');
    xlsx.writeFile(workbook, obterNomeArquivoParceirosIndicacaoAdmin());

    state.admin.message = 'Exportação gerada com sucesso.';
    renderAdministracao();
  } catch (erro) {
    state.admin.message = erro.message || 'Erro ao exportar parceiros.';
    renderAdministracao();
  }
}

function renderMenuAcoesParceirosIndicacaoAdmin() {
  const podeAtualizar = pode('admin.parceiros_indicacao', 'update');
  const podeArquivar = pode('admin.parceiros_indicacao', 'archive');

  return `
    <details class="hub-row-actions-menu crm2-pf-list-more crm2-parceiros-action-menu" data-hub-action-menu data-hub-action-min-width="220" data-hub-action-max-width="320" data-hub-action-gap="10" data-hub-action-flip-vertical="true" data-hub-action-keyboard="true" data-hub-action-focus="first">
      <summary class="icon-btn admin-partners-actions-btn hub-ds-button" aria-haspopup="menu" aria-label="Mais ações"><i data-lucide="more-vertical" aria-hidden="true"></i>Ações</summary>
      <div class="hub-row-actions-popover" data-hub-action-popover role="menu" aria-label="Ações de parceiros">
        <button type="button" role="menuitem" onclick="executarAcaoParceirosIndicacaoAdmin('colunas')">Editar colunas</button>
        ${podeAtualizar ? '<button type="button" role="menuitem" onclick="executarAcaoParceirosIndicacaoAdmin(\'status\')">Ativar/Inativar em lote</button>' : ''}
        ${podeArquivar ? '<button type="button" role="menuitem" onclick="executarAcaoParceirosIndicacaoAdmin(\'arquivar\')">Arquivar em lote</button>' : ''}
        <button type="button" role="menuitem" onclick="executarAcaoParceirosIndicacaoAdmin('exportar')">Exportar para Excel</button>
      </div>
    </details>
  `;
}

function executarAcaoParceirosIndicacaoAdmin(acao) {
  if (acao === 'colunas') {
    abrirSeletorColunasParceirosIndicacaoAdmin();
    renderAdministracao();
    return;
  }

  if (acao === 'status') {
    iniciarLoteParceirosIndicacaoAdmin('status');
    return;
  }

  if (acao === 'arquivar') {
    iniciarLoteParceirosIndicacaoAdmin('archive');
    return;
  }

  if (acao === 'exportar') {
    exportarParceirosIndicacaoAdmin();
    return;
  }

  state.admin.message = '';
  renderAdministracao();
}

function abrirSeletorColunasParceirosIndicacaoAdmin() {
  garantirColunasParceirosIndicacaoAdmin();
  state.admin.colunasParceirosIndicacaoRascunho = [...(state.admin.colunasParceirosIndicacao || ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS)];
  state.admin.seletorColunasParceirosAberto = true;
}

function alternarSeletorColunasParceirosIndicacaoAdmin() {
  if (state.admin.seletorColunasParceirosAberto) {
    cancelarColunasParceirosIndicacaoAdmin();
    return;
  }

  abrirSeletorColunasParceirosIndicacaoAdmin();
  renderAdministracao();
}

function alternarColunaParceirosIndicacaoAdmin(colunaId, visivel) {
  const coluna = ADMIN_PARTNER_COLUMNS.find(item => item.id === colunaId);
  if (!coluna || coluna.locked) return;

  const atuais = new Set(
    state.admin.colunasParceirosIndicacaoRascunho?.length
      ? state.admin.colunasParceirosIndicacaoRascunho
      : state.admin.colunasParceirosIndicacao || ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS
  );

  if (visivel) {
    atuais.add(colunaId);
  } else {
    atuais.delete(colunaId);
  }

  state.admin.colunasParceirosIndicacaoRascunho = garantirColunasObrigatoriasParceirosIndicacao(Array.from(atuais));
  renderAdministracao();
}

function moverColunaParceirosIndicacaoAdmin(colunaId, direcao) {
  const rascunho = garantirColunasObrigatoriasParceirosIndicacao(
    state.admin.colunasParceirosIndicacaoRascunho?.length
      ? state.admin.colunasParceirosIndicacaoRascunho
      : state.admin.colunasParceirosIndicacao || ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS
  );
  const indice = rascunho.indexOf(colunaId);
  const proximoIndice = indice + Number(direcao || 0);

  if (indice < 0 || proximoIndice < 0 || proximoIndice >= rascunho.length) return;

  const [item] = rascunho.splice(indice, 1);
  rascunho.splice(proximoIndice, 0, item);
  state.admin.colunasParceirosIndicacaoRascunho = rascunho;
  renderAdministracao();
}

function restaurarColunasParceirosIndicacaoAdmin() {
  state.admin.colunasParceirosIndicacaoRascunho = [...ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS];
  renderAdministracao();
}

function salvarRascunhoColunasParceirosIndicacaoAdmin() {
  state.admin.colunasParceirosIndicacao = garantirColunasObrigatoriasParceirosIndicacao(
    state.admin.colunasParceirosIndicacaoRascunho?.length
      ? state.admin.colunasParceirosIndicacaoRascunho
      : ADMIN_PARTNER_DEFAULT_VISIBLE_COLUMNS
  );
  state.admin.colunasParceirosIndicacaoRascunho = [];
  state.admin.seletorColunasParceirosAberto = false;
  salvarColunasParceirosIndicacaoAdmin();
  renderAdministracao();
}

function cancelarColunasParceirosIndicacaoAdmin() {
  state.admin.colunasParceirosIndicacaoRascunho = [];
  state.admin.seletorColunasParceirosAberto = false;
  renderAdministracao();
}

function alterarBuscaParceirosIndicacaoAdmin(valor) {
  state.admin.buscaParceirosIndicacaoDigitada = valor;
  window.clearTimeout(state.admin.buscaParceirosIndicacaoTimer);
  state.admin.buscaParceirosIndicacaoTimer = window.setTimeout(() => {
    aplicarBuscaParceirosIndicacaoAdmin();
  }, ADMIN_PARTNER_SEARCH_DEBOUNCE_MS);
}

function aplicarBuscaParceirosIndicacaoAdmin() {
  window.clearTimeout(state.admin.buscaParceirosIndicacaoTimer);

  if ((state.admin.buscaParceirosIndicacaoAplicada || '') === (state.admin.buscaParceirosIndicacaoDigitada || '')) {
    return;
  }

  state.admin.buscaParceirosIndicacaoAplicada = state.admin.buscaParceirosIndicacaoDigitada;
  state.admin.paginaParceirosIndicacao = 1;
  renderAdministracao();
}

function renderModalParceiroIndicacaoAdmin() {
  if (!state.admin.parceiroModal?.aberto) {
    return '';
  }

  const erros = state.admin.parceiroModal.erros || {};
  const registro = state.admin.parceiroModal.dados || {};
  const item = { ...registro, ...state.admin.parceiroModal.rascunho };
  const modo = state.admin.parceiroModal.modo || 'create';
  const abaAtiva = state.admin.parceiroModal.aba || 'dados';
  const somenteLeitura = modo === 'view';
  const podeVerSensiveis = pode('admin.parceiros_indicacao', 'view_sensitive');
  const podeArquivar = pode('admin.parceiros_indicacao', 'archive');
  const podeEditar = pode('admin.parceiros_indicacao', 'update')
    && ((item.status || 'ativo') !== 'arquivado' || podeArquivar);
  const titulo = modo === 'view' ? 'Visualizar parceiro' : (modo === 'edit' ? 'Editar parceiro' : 'Adicionar parceiro');
  const botaoTexto = state.admin.parceiroModal.salvo
    ? 'Salvo'
    : (state.admin.parceiroModal.salvando ? 'Salvando...' : 'Salvar parceiro');
  const acaoCadastroPrincipal = podeEditar && item.id && item.codigo_revendedor
    ? registro.principal_codigo_revendedor
      ? '<span class="hub-page-kicker">Cadastro principal deste código</span>'
      : `<button class="secondary-btn partner-modal-edit-btn" type="button" onclick="definirParceiroIndicacaoPrincipalAdmin('${escapeAttr(item.id)}')" ${state.admin.parceiroModal.definindoPrincipal ? 'disabled' : ''}><i data-lucide="star" aria-hidden="true"></i>${state.admin.parceiroModal.definindoPrincipal ? 'Definindo...' : 'Definir como principal'}</button>`
    : '';

  return `
    <section id="parceiro_modal_dialog" class="hub-form-screen partner-form-screen hub-ds-panel hub-ds-form" role="region" aria-labelledby="parceiro_modal_title" tabindex="-1" data-partner-modal>
        <div class="hub-form-screen-header">
          <h1 class="hub-ds-title" id="parceiro_modal_title">${escapeHtml(titulo)}</h1>
          <div class="partner-modal-header-actions">
            ${acaoCadastroPrincipal}
            ${somenteLeitura && podeEditar ? `<button class="secondary-btn partner-modal-edit-btn" type="button" onclick="editarParceiroIndicacaoAdmin('${escapeAttr(state.admin.parceiroModal.id || item.id || '')}')"><i data-lucide="pencil" aria-hidden="true"></i>Editar</button>` : ''}
            <button class="secondary-btn" type="button" onclick="fecharModalParceiroIndicacaoAdmin()">Fechar</button>
          </div>
        </div>

        <div class="hub-form-screen-steps partner-modal-tabs hub-ds-nav" role="tablist" aria-label="Seções do parceiro">
          <button id="parceiro_tab_dados" class="partner-modal-tab ${abaAtiva === 'dados' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${abaAtiva === 'dados'}" aria-controls="parceiro_panel_dados" tabindex="${abaAtiva === 'dados' ? 0 : -1}" data-partner-tab="dados">Dados gerais</button>
          <button id="parceiro_tab_empresa" class="partner-modal-tab ${abaAtiva === 'empresa' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${abaAtiva === 'empresa'}" aria-controls="parceiro_panel_empresa" tabindex="${abaAtiva === 'empresa' ? 0 : -1}" data-partner-tab="empresa">Empresa e remuneração</button>
        </div>

        ${state.admin.message ? `<p class="hub-ds-message" role="alert">${escapeHtml(state.admin.message)}</p>` : ''}
        <div class="hub-form-screen-content partner-modal-body">
          <div id="parceiro_panel_dados" class="hub-form-section" role="tabpanel" aria-labelledby="parceiro_tab_dados" tabindex="0" data-partner-tab-panel="dados" ${abaAtiva === 'dados' ? '' : 'hidden'}>
          <div class="hub-form-section-title"><strong>Dados gerais</strong><span>Identificação e contatos do parceiro.</span></div>
          <div class="hub-form-grid partner-modal-grid">
            ${renderCampoParceiroIndicacao('nome_completo', 'Nome completo', 'text', erros.nome_completo, true, item.nome_completo || item.nome || '', somenteLeitura)}
            ${renderCampoParceiroIndicacao('codigo_revendedor', 'Código revendedor', 'text', '', false, item.codigo_revendedor || '', somenteLeitura)}
            ${renderCampoParceiroIndicacao('ac', 'AC', 'text', '', false, item.ac || '', somenteLeitura)}
            ${podeVerSensiveis ? renderCampoParceiroIndicacao('cpf', 'CPF', 'text', '', false, item.cpf || '', somenteLeitura) : ''}
            ${renderCampoParceiroIndicacao('data_aniversario', 'Data de aniversário', 'date', '', false, item.data_aniversario || '', somenteLeitura)}
            <label>
              <span>Status</span>
              <select id="parceiro_status" class="config-input" ${somenteLeitura ? 'disabled' : ''}>
                <option value="ativo" ${(item.status || 'ativo') === 'ativo' ? 'selected' : ''}>ativo</option>
                <option value="inativo" ${item.status === 'inativo' ? 'selected' : ''}>inativo</option>
                ${podeArquivar ? `<option value="arquivado" ${item.status === 'arquivado' ? 'selected' : ''}>arquivado</option>` : ''}
              </select>
            </label>
          </div>
          <div class="hub-form-grid partner-modal-grid">
            ${renderCampoParceiroIndicacao('whatsapp_comercial', 'WhatsApp comercial', 'text', '', false, item.whatsapp_comercial || '', somenteLeitura)}
            ${renderCampoParceiroIndicacao('whatsapp_pessoal', 'WhatsApp pessoal', 'text', '', false, item.whatsapp_pessoal || '', somenteLeitura)}
            ${renderCampoParceiroIndicacao('email_cadastro_certificado', 'E-mail para cadastro', 'email', '', false, item.email_cadastro_certificado || '', somenteLeitura)}
            ${renderCampoParceiroIndicacao('email_comercial', 'E-mail comercial', 'email', '', false, item.email_comercial || '', somenteLeitura)}
            ${renderCampoParceiroIndicacao('email_pessoal', 'E-mail pessoal', 'email', '', false, item.email_pessoal || '', somenteLeitura)}
          </div>
          </div>

          <div id="parceiro_panel_empresa" class="hub-form-section" role="tabpanel" aria-labelledby="parceiro_tab_empresa" tabindex="0" data-partner-tab-panel="empresa" ${abaAtiva === 'empresa' ? '' : 'hidden'}>
          <div class="hub-form-section-title"><strong>Empresa e remuneração</strong><span>Vínculo profissional e dados de pagamento.</span></div>
          <div class="hub-form-grid partner-modal-grid">
            ${renderCampoParceiroIndicacao('vinculo_empresa', 'Vínculo/Tipo', 'text', '', false, item.vinculo_empresa || '', somenteLeitura)}
            ${renderCampoParceiroIndicacao('nome_empresa', 'Nome da empresa', 'text', '', false, item.nome_empresa || '', somenteLeitura)}
            ${podeVerSensiveis ? renderCampoParceiroIndicacao('cnpj_empresa', 'CNPJ da empresa', 'text', '', false, item.cnpj_empresa || '', somenteLeitura) : ''}
            ${renderCampoParceiroIndicacao('telefone_empresa', 'Telefone da empresa', 'text', '', false, item.telefone_empresa || '', somenteLeitura)}
            <label>
              <span>Remunerado</span>
              <select id="parceiro_remunerado" class="config-input" ${somenteLeitura ? 'disabled' : ''}>
                <option value="nao" ${item.remunerado === true ? '' : 'selected'}>não</option>
                <option value="sim" ${item.remunerado === true ? 'selected' : ''}>sim</option>
              </select>
            </label>
            ${podeVerSensiveis ? renderCampoParceiroIndicacao('chave_pix', 'Chave PIX', 'text', '', false, item.chave_pix || '', somenteLeitura) : ''}
            ${podeVerSensiveis ? renderCampoParceiroIndicacao('nome_chave_pix', 'Nome da chave PIX', 'text', '', false, item.nome_chave_pix || '', somenteLeitura) : ''}
          </div>
          </div>

        </div>

        <div class="hub-form-screen-notice partner-modal-fixed-field">
          <label>
            <span>Observações</span>
            <textarea id="parceiro_observacoes" class="config-input config-textarea" rows="3" ${somenteLeitura ? 'disabled' : ''}>${escapeHtml(item.observacoes || '')}</textarea>
          </label>
        </div>

        <div class="hub-form-screen-actions small-modal-actions hub-ds-form-actions">
          <button class="secondary-btn" type="button" onclick="fecharModalParceiroIndicacaoAdmin()">${somenteLeitura ? 'Fechar' : 'Cancelar'}</button>
          ${somenteLeitura ? '' : `<button class="save-btn saving-btn ${state.admin.parceiroModal.salvando ? 'is-saving' : ''} ${state.admin.parceiroModal.salvo ? 'is-saved' : ''}" type="button" onclick="salvarParceiroIndicacaoAdmin()" ${state.admin.parceiroModal.salvando ? 'disabled' : ''}>${escapeHtml(botaoTexto)}</button>`}
        </div>
    </section>
  `;
}

function renderCampoParceiroIndicacao(campo, label, tipo = 'text', erro = '', obrigatorio = false, valor = '', disabled = false) {
  const mascara = {
    cpf: 'cpf',
    cnpj_empresa: 'cnpj',
    whatsapp_comercial: 'telefone',
    whatsapp_pessoal: 'telefone',
    telefone_empresa: 'telefone'
  }[campo] || '';
  const valorFormatado = mascara ? formatarMascaraParceiro(valor, mascara) : valor;

  return `
    <label>
      <span>${escapeHtml(label)}${obrigatorio ? ' *' : ''}</span>
      <input id="parceiro_${escapeAttr(campo)}" class="config-input" type="${escapeAttr(tipo)}" value="${escapeAttr(valorFormatado || '')}" data-partner-mask="${mascara}" oninput="aplicarMascaraParceiroIndicacao(this)" ${obrigatorio ? 'aria-required="true"' : ''} ${erro ? `aria-invalid="true" aria-describedby="parceiro_${escapeAttr(campo)}_erro"` : ''} ${disabled ? 'disabled' : ''}>
      ${erro ? `<small class="hub-ds-error" id="parceiro_${escapeAttr(campo)}_erro">${escapeHtml(erro)}</small>` : ''}
    </label>
  `;
}

function formatarMascaraParceiro(valor = '', mascara = '') {
  let digitos = String(valor || '').replace(/\D/g, '');

  if (mascara === 'cpf') {
    digitos = digitos.slice(0, 11);
    return digitos
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }

  if (mascara === 'cnpj') {
    digitos = digitos.slice(0, 14);
    return digitos
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
  }

  if (mascara === 'telefone') {
    return formatarTelefoneHub(valor);
  }

  return valor;
}

function aplicarMascaraParceiroIndicacao(input) {
  if (!input?.dataset?.partnerMask) return;
  const posicao = input.selectionStart || 0;
  const anterior = input.value;
  input.value = formatarMascaraParceiro(input.value, input.dataset.partnerMask);
  const diferenca = input.value.length - anterior.length;
  input.setSelectionRange(Math.max(0, posicao + diferenca), Math.max(0, posicao + diferenca));
}

function abrirModalParceiroIndicacaoAdmin({ manterRota = false } = {}) {
  if (!podeAcessarAbaAdmin('parceiros-indicacao') || !pode('admin.parceiros_indicacao', 'create')) return;
  if (!manterRota) atualizarRotaCadastroAdmin('parceiros-indicacao');
  state.admin.parceiroModal = {
    aberto: true,
    modo: 'create',
    aba: 'dados',
    id: '',
    dados: null,
    erros: {},
    salvando: false,
    salvo: false,
    focoAnterior: document.activeElement
  };
  state.admin.message = '';
  renderAdministracao();
  focarModalParceiroIndicacaoAdmin();
}

function fecharModalParceiroIndicacaoAdmin() {
  if (state.admin.parceiroModal?.salvando) return;
  restaurarRotaCadastroAdmin('parceiros-indicacao');
  const id = state.admin.parceiroModal?.id;
  state.admin.parceiroModal = {
    aberto: false,
    modo: 'create',
    aba: 'dados',
    id: '',
    dados: null,
    erros: {},
    salvando: false,
    salvo: false,
    focoAnterior: null
  };
  state.admin.message = '';
  renderAdministracao();
  window.requestAnimationFrame(() => {
    const acionador = id
      ? document.querySelector(`[data-parceiro-abrir="${CSS.escape(id)}"]`)
      : document.getElementById('hub-incluir-parceiro');
    (acionador || document.getElementById('admin_parceiro_indicacao_busca'))?.focus();
  });
}

async function abrirModalParceiroIndicacaoExistenteAdmin(id, modo = 'view', { manterRota = false } = {}) {
  if (!podeAcessarAbaAdmin('parceiros-indicacao')) return;
  if (!id) {
    state.admin.message = 'Parceiro não identificado.';
    renderAdministracao();
    return;
  }

  if (modo === 'edit' && !pode('admin.parceiros_indicacao', 'update')) {
    state.admin.message = 'Seu usuário não possui permissão para editar parceiros.';
    renderAdministracao();
    return;
  }

  if (!manterRota) atualizarRotaCadastroAdmin('parceiros-indicacao', id, modo);
  const rotaSolicitada = window.location.pathname;

  try {
    state.admin.loading = true;
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('getAdminPartner', {
      id,
      incluir_sensiveis: pode('admin.parceiros_indicacao', 'view_sensitive')
    });
    if (window.location.pathname !== rotaSolicitada) return;

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar o parceiro.'));
    }

    state.admin.loading = false;
    state.admin.parceiroModal = {
      aberto: true,
      modo,
      aba: 'dados',
      id,
      dados: response.data.record || {},
      erros: {},
      salvando: false,
      salvo: false,
      focoAnterior: state.admin.parceiroModal?.focoAnterior || document.activeElement
    };
    renderAdministracao();
    focarModalParceiroIndicacaoAdmin();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar parceiro.';
    renderAdministracao();
  }
}

function visualizarParceiroIndicacaoAdmin(id) {
  return abrirModalParceiroIndicacaoExistenteAdmin(id, 'view');
}

function editarParceiroIndicacaoAdmin(id) {
  return abrirModalParceiroIndicacaoExistenteAdmin(id, 'edit');
}

async function definirParceiroIndicacaoPrincipalAdmin(id) {
  const modal = state.admin.parceiroModal;
  const parceiro = modal?.dados;
  const codigo = String(parceiro?.codigo_revendedor || '').trim();

  if (!id || !codigo) {
    window.hubToast?.error('Informe o código do revendedor antes de definir o cadastro principal.');
    return;
  }
  if (!pode('admin.parceiros_indicacao', 'update')) {
    window.hubToast?.error('Seu usuário não possui permissão para definir o cadastro principal.');
    return;
  }
  if (modal.definindoPrincipal) return;

  modal.definindoPrincipal = true;
  renderAdministracao();

  try {
    const response = await chamarApi('setAdminPartnerCodePrincipal', { id });
    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível definir o cadastro principal.'));
    }

    const codigoNormalizado = codigo.toLocaleUpperCase('pt-BR');
    state.admin.parceirosIndicacao = (state.admin.parceirosIndicacao || []).map(item => {
      const mesmoCodigo = String(item.codigo_revendedor || '').trim().toLocaleUpperCase('pt-BR') === codigoNormalizado;
      return mesmoCodigo
        ? { ...item, principal_codigo_revendedor: item.id === id }
        : item;
    });
    modal.dados = { ...parceiro, principal_codigo_revendedor: true };
    window.hubToast?.success('Cadastro principal definido para este código de revendedor.');
  } catch (erro) {
    window.hubToast?.error(erro.message || 'Não foi possível definir o cadastro principal.');
  } finally {
    modal.definindoPrincipal = false;
    renderAdministracao();
  }
}

async function arquivarParceiroIndicacaoAdmin(id) {
  const parceiro = (state.admin.parceirosIndicacao || []).find(item => item.id === id) || {};
  const nome = parceiro.nome_completo || parceiro.nome || 'este parceiro';

  if (!id) {
    state.admin.message = 'Parceiro não identificado.';
    renderAdministracao();
    return;
  }

  if (!pode('admin.parceiros_indicacao', 'archive')) {
    state.admin.message = 'Seu usuário não possui permissão para arquivar parceiros.';
    renderAdministracao();
    return;
  }

  if (!window.confirm(`Arquivar ${nome}? O registro não será excluído, apenas deixará de ficar ativo.`)) {
    return;
  }

  try {
    state.admin.loading = true;
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('archiveAdminPartner', { id });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível arquivar o parceiro.'));
    }

    state.admin.message = 'Parceiro arquivado.';
    await carregarParceirosIndicacaoAdmin();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao arquivar parceiro.';
    renderAdministracao();
  }
}

function obterValorCampoParceiroIndicacao(campo) {
  return document.getElementById(`parceiro_${campo}`)?.value?.trim() || '';
}

function obterDadosParceiroIndicacaoModalAdmin() {
  return {
    id: state.admin.parceiroModal?.id || '',
    permite_dados_sensiveis: pode('admin.parceiros_indicacao', 'view_sensitive') ? 'sim' : 'nao',
    nome_completo: obterValorCampoParceiroIndicacao('nome_completo'),
    codigo_revendedor: obterValorCampoParceiroIndicacao('codigo_revendedor'),
    codigo_revendedor_original: state.admin.parceiroModal?.dados?.codigo_revendedor || '',
    principal_codigo_revendedor: Boolean(state.admin.parceiroModal?.dados?.principal_codigo_revendedor),
    ac: obterValorCampoParceiroIndicacao('ac'),
    cpf: obterValorCampoParceiroIndicacao('cpf'),
    data_aniversario: obterValorCampoParceiroIndicacao('data_aniversario'),
    status: obterValorCampoParceiroIndicacao('status') || 'ativo',
    whatsapp_comercial: obterValorCampoParceiroIndicacao('whatsapp_comercial'),
    whatsapp_pessoal: obterValorCampoParceiroIndicacao('whatsapp_pessoal'),
    email_cadastro_certificado: obterValorCampoParceiroIndicacao('email_cadastro_certificado'),
    email_comercial: obterValorCampoParceiroIndicacao('email_comercial'),
    email_pessoal: obterValorCampoParceiroIndicacao('email_pessoal'),
    vinculo_empresa: obterValorCampoParceiroIndicacao('vinculo_empresa'),
    nome_empresa: obterValorCampoParceiroIndicacao('nome_empresa'),
    cnpj_empresa: obterValorCampoParceiroIndicacao('cnpj_empresa'),
    telefone_empresa: obterValorCampoParceiroIndicacao('telefone_empresa'),
    remunerado: obterValorCampoParceiroIndicacao('remunerado'),
    chave_pix: obterValorCampoParceiroIndicacao('chave_pix'),
    nome_chave_pix: obterValorCampoParceiroIndicacao('nome_chave_pix'),
    observacoes: obterValorCampoParceiroIndicacao('observacoes')
  };
}

function validarParceiroIndicacaoAdmin(payload) {
  const erros = {};

  if (!payload.nome_completo) {
    erros.nome_completo = 'Informe o nome completo.';
  }

  return erros;
}

async function salvarParceiroIndicacaoAdmin() {
  const modal = state.admin.parceiroModal;
  if (!modal?.aberto || modal.salvando) return;
  const payload = obterDadosParceiroIndicacaoModalAdmin();
  modal.rascunho = { ...payload, remunerado: payload.remunerado === 'sim' };
  const erros = validarParceiroIndicacaoAdmin(payload);
  const editando = Boolean(payload.id);

  if (payload.status === 'arquivado' && !pode('admin.parceiros_indicacao', 'archive')) {
    state.admin.message = 'Seu usuário não possui permissão para arquivar parceiros.';
    renderAdministracao();
    return;
  }

  if (!pode('admin.parceiros_indicacao', editando ? 'update' : 'create')) {
    state.admin.message = editando
      ? 'Seu usuário não possui permissão para editar parceiros.'
      : 'Seu usuário não possui permissão para cadastrar parceiros.';
    renderAdministracao();
    return;
  }

  if (Object.keys(erros).length) {
    modal.erros = erros;
    modal.aba = 'dados';
    renderAdministracao();
    window.requestAnimationFrame(() => document.getElementById('parceiro_nome_completo')?.focus());
    return;
  }

  try {
    state.admin.parceiroModal.salvando = true;
    state.admin.parceiroModal.erros = {};
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('saveAdminPartner', payload);
    if (state.admin.parceiroModal !== modal || !obterRotaRelativaAtualHub().includes('/parceiros-indicacao')) return;

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar o parceiro.'));
    }

    state.admin.parceiroModal = {
      aberto: false,
      modo: 'create',
      id: '',
      dados: null,
      erros: {},
      salvando: false,
      salvo: true
    };
    restaurarRotaCadastroAdmin('parceiros-indicacao', { replace: true });
    state.admin.message = payload.id ? 'Parceiro atualizado com sucesso.' : 'Parceiro cadastrado com sucesso.';
    await carregarParceirosIndicacaoAdmin(true);
  } catch (erro) {
    state.admin.parceiroModal.salvando = false;
    state.admin.parceiroModal.salvo = false;
    state.admin.message = erro.message || 'Erro ao salvar parceiro.';
    renderAdministracao();
  }
}

function renderUsuariosAdmin() {
  if (!podeAcessarAbaAdmin('usuarios')) return '<p>Seu usuário não possui acesso a esta área.</p>';
  if (state.admin.modalNovo === 'usuarios') return renderEditorUsuarioAdmin();
  return renderDiretorioAcessosAdmin('usuarios');
}

function renderPerfisAdmin() {
  if (!podeAcessarAbaAdmin('perfis')) return '<p>Seu usuário não possui acesso aos perfis.</p>';
  if (state.admin.modalNovo === 'perfis') return renderEditorPerfilAdmin();
  return renderDiretorioAcessosAdmin('perfis');
}

function renderDiretorioAcessosAdmin(entidade) {
  const usuarios = entidade === 'usuarios';
  const nome = usuarios ? 'usuário' : 'perfil';
  const plural = usuarios ? 'usuários' : 'perfis';
  const chave = usuarios ? 'Usuarios' : 'Perfis';
  const records = state.admin[entidade] || [];
  const filtrados = usuarios ? obterUsuariosFiltradosAdmin(records) : obterPerfisFiltradosAdmin(records);
  const limite = Math.max(1, Number(state.admin[`limite${chave}`]) || 15);
  const paginas = Math.max(1, Math.ceil(filtrados.length / limite));
  const pagina = Math.min(Math.max(1, Number(state.admin[`pagina${chave}`]) || 1), paginas);
  state.admin[`pagina${chave}`] = pagina;
  const itens = filtrados.slice((pagina - 1) * limite, pagina * limite);
  const filtros = usuarios
    ? [['todos', 'Todos'], ['ativo', 'Ativos'], ['pendente', 'Pendentes'], ['bloqueados_inativos', 'Bloqueados/Inativos']]
    : [['todos', 'Todos'], ['ativo', 'Ativos'], ['inativo', 'Inativos']];
  const totais = { todos: records.length, ativo: 0, pendente: 0, inativo: 0, bloqueado: 0 };
  for (const item of records) {
    const status = item.status || (usuarios ? 'pendente' : 'inativo');
    if (Object.hasOwn(totais, status)) totais[status]++;
  }
  totais.bloqueados_inativos = totais.bloqueado + totais.inativo;
  const colunas = usuarios
    ? ['Usuário', 'Status', 'Perfil', 'Permissões adicionais', 'Ações']
    : ['Perfil', 'Status', 'Permissões-base', 'Ações'];
  return `
    <section class="profiles hub-ds-flow ${usuarios ? 'access-users' : ''}">
      <header class="profile-heading">
        <h1 class="hub-ds-title">${usuarios ? 'Usuários' : 'Perfis de Acesso'}</h1>
        ${pode(`admin.${entidade}`, 'create') ? `<button class="hub-ds-button hub-ds-button--primary" aria-label="Adicionar ${nome}" onclick="abrirModalNovoRegistro('${entidade}')"><i data-lucide="plus" aria-hidden="true"></i><span>Adicionar ${nome}</span></button>` : ''}
      </header>
      <div class="hub-ds-panel">
        <div class="profile-tools">
          <label class="profile-search">
            <i data-lucide="search" aria-hidden="true"></i>
            <input id="admin_${usuarios ? 'usuario' : 'perfil'}_busca" class="hub-ds-input" type="search" aria-label="Buscar ${plural}" placeholder="Buscar ${plural}" value="${escapeAttr(state.admin[`busca${chave}Digitada`] || '')}" oninput="alterarBusca${chave}Admin(this.value)">
          </label>
          <div class="profile-filters" role="group" aria-label="Filtrar por status">
            ${filtros.map(([filtro, label]) => `<button class="hub-ds-button" type="button" onclick="selecionarFiltro${chave}Admin('${filtro}')" aria-pressed="${state.admin.filtros[entidade] === filtro}">${label} <span>${totais[filtro]}</span></button>`).join('')}
          </div>
        </div>
        ${state.admin.message ? `<p class="admin-message" role="status">${escapeHtml(state.admin.message)}</p>` : ''}
        ${state.admin.loading ? renderHubLoading(`Carregando ${plural}...`) : itens.length ? `
          <div class="profile-row profile-columns">${colunas.map(coluna => `<span>${coluna}</span>`).join('')}</div>
          ${itens.map(usuarios ? renderUsuarioAdmin : renderPerfilAdmin).join('')}
          ${paginas > 1 ? `<nav class="profile-pagination" aria-label="Paginação de ${plural}">
            ${Array.from({ length: paginas }, (_, i) => `<button class="hub-ds-button" type="button" onclick="selecionarPagina${chave}Admin(${i + 1})" aria-current="${pagina === i + 1 ? 'page' : 'false'}">${i + 1}</button>`).join('')}
          </nav>` : ''}` : `<p class="quick-link-empty">Nenhum ${nome} ${records.length ? 'corresponde aos filtros' : 'cadastrado'}.</p>`}
      </div>
    </section>`;
}

function renderStatusUsuarioAdmin(usuario) {
  const status = usuario.status || 'pendente';
  const estilo = { ativo: 'success', pendente: 'warning', bloqueado: 'danger' }[status];
  return `<span class="hub-ds-status ${estilo ? `hub-ds-status--${estilo}` : ''}">${escapeHtml(obterRotuloStatusUsuario(status))}</span>`;
}

function nomePerfilUsuarioAdmin(usuario) {
  const perfil = state.admin.perfis.find(item => item.id === usuario.perfil_id);
  return perfil?.nome || perfil?.slug || usuario.perfil_nome || usuario.perfil || 'Sem perfil';
}

function renderUsuarioAdmin(usuario) {
  const id = escapeAttr(usuario.id);
  const editar = pode('admin.usuarios', 'update');
  const permissoes = pode('admin.usuarios', 'manage_permissions');
  return `
    <article class="profile-row">
      <div class="profile-identity">
        <span class="profile-symbol"><i data-lucide="user-round" aria-hidden="true"></i></span>
        <div>
          <div class="access-identity-line">
            <button type="button" class="access-user-name" onclick="editarUsuarioAdmin('${id}')">${escapeHtml(usuario.nome || 'Sem nome')}</button>
            ${usuario.nome_usuario ? `<small>@${escapeHtml(usuario.nome_usuario)}</small>` : ''}
          </div>
          ${usuario.email ? `<small>${escapeHtml(usuario.email)}</small>` : ''}
        </div>
      </div>
      ${renderStatusUsuarioAdmin(usuario)}
      <span class="access-role">${escapeHtml(nomePerfilUsuarioAdmin(usuario))}</span>
      <span class="profile-count">${escapeHtml(obterResumoPermissoesEspecificasUsuario(usuario))}</span>
      <div class="profile-actions">
        <button class="hub-ds-button" onclick="editarUsuarioAdmin('${id}')"><i data-lucide="${editar ? 'pencil' : 'search'}" aria-hidden="true"></i>${editar ? 'Editar usuário' : 'Ver usuário'}</button>
        ${permissoes ? `<button class="hub-ds-button profile-permissions-link" onclick="abrirPermissoesUsuarioAdmin('${id}')" aria-label="Permissões adicionais de ${escapeAttr(usuario.nome)}"><i data-lucide="shield-check" aria-hidden="true"></i>Permissões</button>` : ''}
      </div>
    </article>`;
}

function renderPermissoesPerfilAdmin() {
  const perfilId = state.admin.editando.perfis || '';
  const criando = state.admin.modalNovo === 'perfis' && !perfilId;
  const perfil = perfilId
    ? (state.admin.perfis || []).find(item => item.id === perfilId) || {}
    : state.admin.perfilModalDraft || {};
  const nomePerfil = perfil.nome || perfil.slug || 'novo perfil';
  const modal = state.admin.permissionModal || {};
  const permissoesOriginaisPorChave = perfilId
    ? mapearPermissoesPerfilPorChaveSimples(state.admin.perfilPermissoes || [], perfilId)
    : {};
  const permissoesPorChave = criando || state.admin.perfilPermissoesId === perfilId
    ? modal.draftProfilePermissions || {}
    : permissoesOriginaisPorChave;
  const somenteLeitura = !criando && (!pode('admin.permissoes', 'update') || state.admin.perfilPermissoesId !== perfilId);
  return renderMatrizPermissoesAdmin({
    id: perfilId, nome: nomePerfil, modal, somenteLeitura, permissoesPorChave
  });
}

function verificarQuantidadeAlteracoesPermissoesPerfil(originalPermissions = {}, draftPermissions = {}) {
  const chaves = new Set([...Object.keys(originalPermissions || {}), ...Object.keys(draftPermissions || {})]);
  return Array.from(chaves).filter(chave => Boolean(originalPermissions?.[chave]) !== Boolean(draftPermissions?.[chave])).length;
}

function descartarAlteracoesPermissoesPerfilAdmin() {
  const modal = state.admin.permissionModal || {};
  if (modal.applying || !modal.dirty) return;
  state.admin.permissionModal.draftProfilePermissions = { ...(modal.originalProfilePermissions || {}) };
  state.admin.permissionModal.dirty = false;
  renderAdministracao();
}

function mapearPermissoesPerfilPorChaveSimples(permissoes, perfilId) {
  return (permissoes || []).reduce((acc, item) => {
    if (item.perfil_id === perfilId && item.permitido !== false) {
      acc[`${item.recurso_chave}:${item.acao}`] = true;
    }
    return acc;
  }, {});
}

function verificarAlteracoesPermissoesPerfil(originalPermissions = {}, draftPermissions = {}) {
  const chaves = new Set([
    ...Object.keys(originalPermissions || {}),
    ...Object.keys(draftPermissions || {})
  ]);

  return Array.from(chaves).some(chave => Boolean(originalPermissions?.[chave]) !== Boolean(draftPermissions?.[chave]));
}

function renderOptionsPerfisAdmin(valorAtual) {
  const opcoes = state.admin.perfis.map(perfil => {
    const ativo = String(perfil.status || '').trim().toLowerCase() === 'ativo';
    if (!ativo && perfil.id !== valorAtual) return '';
    const nome = escapeHtml(perfil.nome || perfil.slug || '');
    return `<option value="${ativo ? escapeAttr(perfil.id) : ''}" ${perfil.id === valorAtual ? 'selected' : ''} ${ativo ? '' : 'disabled'}>${nome}${ativo ? '' : ' (inativo)'}</option>`;
  });
  return `<option value="">Selecione um perfil ativo</option>${opcoes.join('')}`;
}

function obterRotuloStatusUsuario(status) {
  const rotulos = {
    ativo: 'Ativo',
    pendente: 'Pendente',
    bloqueado: 'Bloqueado',
    inativo: 'Inativo'
  };

  return rotulos[status] || status || 'Pendente';
}

function obterUsuariosFiltradosAdmin(records) {
  const filtro = state.admin.filtros.usuarios || 'todos';
  const busca = normalizarBuscaAr(state.admin.buscaUsuariosAplicada || '');
  const termos = busca.split(' ').filter(Boolean);
  let filtrados = records;

  if (filtro === 'ativo' || filtro === 'pendente') {
    filtrados = filtrados.filter(usuario => (usuario.status || 'pendente') === filtro);
  }

  if (filtro === 'bloqueados_inativos') {
    filtrados = filtrados.filter(usuario => usuario.status === 'bloqueado' || usuario.status === 'inativo');
  }

  if (!termos.length) {
    return filtrados;
  }

  return filtrados.filter(usuario => {
    const baseBusca = normalizarBuscaAr([
      usuario.nome,
      usuario.nome_usuario,
      usuario.email,
      nomePerfilUsuarioAdmin(usuario)
    ].filter(Boolean).join(' '));

    return termos.every(termo => baseBusca.includes(termo));
  });
}

function selecionarFiltroUsuariosAdmin(filtro) {
  state.admin.filtros.usuarios = filtro;
  state.admin.paginaUsuarios = 1;
  renderAdministracao();
}

function atualizarBuscaDiretorioAdmin(entidade, valor) {
  const admin = state.admin;
  const usuarios = entidade === 'usuarios';
  const chave = usuarios ? 'Usuarios' : 'Perfis';
  const busca = `busca${chave}`;
  admin[`${busca}Digitada`] = valor;
  window.clearTimeout(admin[`${busca}Timer`]);
  admin[`${busca}Timer`] = window.setTimeout(() => {
    if ((admin[`${busca}Aplicada`] || '') === valor) return;
    admin[`${busca}Aplicada`] = valor;
    admin[`pagina${chave}`] = 1;
    if (admin.aba !== entidade || admin.modalNovo) return;
    const campo = document.getElementById(usuarios ? 'admin_usuario_busca' : 'admin_perfil_busca');
    const foco = campo && document.activeElement === campo;
    const cursor = campo?.selectionStart;
    renderAdministracao();
    if (foco) {
      const novo = document.getElementById(campo.id);
      novo?.focus();
      novo?.setSelectionRange(cursor, cursor);
    }
  }, 320);
}

function alterarBuscaUsuariosAdmin(valor) {
  atualizarBuscaDiretorioAdmin('usuarios', valor);
}

function selecionarPaginaUsuariosAdmin(pagina) {
  const totalPaginas = Math.max(
    1,
    Math.ceil(obterUsuariosFiltradosAdmin(state.admin.usuarios || []).length / (Math.max(1, Number(state.admin.limiteUsuarios) || 15)))
  );

  state.admin.paginaUsuarios = Math.min(Math.max(1, Number(pagina) || 1), totalPaginas);
  renderAdministracao();
}

function resetarFluxoModalUsuarioAdmin(render = true) {
  state.admin.modalNovo = '';
  state.admin.editando.usuarios = '';
  state.admin.editando.perfis = '';
  state.admin.usuarioDraft = null;
  state.admin.usuarioModalEtapa = 'dados';
  state.admin.perfilModalEtapa = 'dados';
  state.admin.perfilModalDraft = {
    slug: '',
    nome: '',
    descricao: '',
    status: 'ativo'
  };
  state.admin.parceiroModal = {
    aberto: false,
    modo: 'create',
    aba: 'dados',
    id: '',
    dados: null,
    erros: {},
    salvando: false,
    salvo: false
  };
  state.admin.usuarioPermissoesId = '';
  state.admin.perfilPermissoesId = '';
  state.admin.usuarioPermissoes = [];
  state.admin.permissionModal = {
    expandedModules: state.admin.permissionModal?.expandedModules || {},
    applying: false,
    moduleUpdating: '',
    originalEffects: {},
    draftEffects: {},
    originalProfilePermissions: {},
    draftProfilePermissions: {},
    dirty: false,
    submitMode: ''
  };
  state.admin.credencialModal = {
    senhaTemporaria: '',
    senhaCopiada: false
  };

  if (render) {
    renderAdministracao();
  }
}

function obterResumoPermissoesEspecificasUsuario(usuario) {
  if (!usuario) {
    return 'Nenhuma exceção';
  }

  if (typeof usuario.permissoes_especificas_resumo === 'string' && usuario.permissoes_especificas_resumo.trim()) {
    return usuario.permissoes_especificas_resumo.trim();
  }

  const contagemPermitidas =
    Number(usuario.permissoes_permitidas ?? usuario.permissoes_especificas_permitidas ?? usuario.total_permissoes_permitidas ?? 0) || 0;
  const contagemBloqueadas =
    Number(usuario.permissoes_bloqueadas ?? usuario.permissoes_especificas_bloqueadas ?? usuario.total_permissoes_bloqueadas ?? 0) || 0;

  if (!contagemPermitidas && !contagemBloqueadas && Array.isArray(usuario.permissoes_especificas)) {
    const resumo = obterResumoPermissoesUsuario(usuario.permissoes_especificas);
    return formatarResumoPermissoesEspecificasUsuario(resumo.permitidas, resumo.bloqueadas);
  }

  return formatarResumoPermissoesEspecificasUsuario(contagemPermitidas, contagemBloqueadas);
}

function formatarResumoPermissoesEspecificasUsuario(permitidas, bloqueadas) {
  if (!permitidas && !bloqueadas) {
    return 'Nenhuma exceção';
  }

  if (permitidas && bloqueadas) {
    return `${permitidas} permitida${permitidas > 1 ? 's' : ''} / ${bloqueadas} bloqueada${bloqueadas > 1 ? 's' : ''}`;
  }

  if (permitidas) {
    return `${permitidas} permitida${permitidas > 1 ? 's' : ''}`;
  }

  return `${bloqueadas} bloqueada${bloqueadas > 1 ? 's' : ''}`;
}

const OPCOES_PERMISSAO_PERFIL = Object.freeze([
  { id: 'view', label: 'Visualizar' },
  { id: 'edit', label: 'Editar' },
  { id: 'delete', label: 'Excluir' }
]);

const ACOES_TECNICAS_PERMISSAO_PERFIL = Object.freeze({
  links_corretora: { view: ['view'] },
  links_ar: { view: ['view'] },
  links_gestao: { view: ['view'] },
  painel_ar: { view: ['view'], edit: ['update'], delete: ['delete'] },
  'painel_ar.produtos': { view: ['view'], edit: ['update'] },
  'painel_ar.gerar_links': { view: ['view'], edit: ['execute'] },
  'painel_ar.validacoes': { view: ['view'], edit: ['importar', 'emitir_recibo'], delete: ['excluir_importacao', 'cancelar_recibo'] },
  'painel_ar.validacoes.importacao': { view: ['view'], edit: ['importar'], delete: ['excluir_importacao'] },
  'painel_ar.validacoes.recibos': { view: ['view'], edit: ['emitir_recibo'], delete: ['cancelar_recibo'] },
  central_senhas: { view: ['view', 'view_secret'], edit: ['create', 'update'], delete: ['delete'] },
  simulador_saude: { view: ['view'], edit: ['create', 'update'], delete: ['delete'] },
  'operacoes.cartas': { view: ['view'], edit: ['create', 'update', 'manage_certificate', 'sign'], delete: ['delete'] },
  'simulador_saude.catalogo': { view: ['view'], edit: ['create', 'update'], delete: ['delete'] },
  admin: { view: ['view'] },
  'admin.usuarios': { view: ['view'], edit: ['create', 'update', 'manage_permissions'], delete: ['delete'] },
  'admin.perfis': { view: ['view'], edit: ['create', 'update'], delete: ['delete'] },
  'admin.modulos': { view: ['view'], edit: ['create', 'update', 'manage_permissions'], delete: ['delete'] },
  'admin.logs_integracoes': { view: ['view'], edit: ['create', 'update'], delete: ['delete'] },
  'admin.permissoes': { view: ['view'], edit: ['update'] },
  'admin.parceiros_indicacao': { view: ['view', 'view_sensitive'], edit: ['create', 'update'], delete: ['archive'] },
  consultoria_360: { view: ['view'], edit: ['create', 'update'], delete: ['delete'] },
  financeiro: { view: ['view'] },
  'financeiro.dashboard': { view: ['view'] },
  'financeiro.lancamentos': { view: ['view', 'export'], edit: ['create', 'update', 'edit', 'settle'], delete: ['cancel'] },
  'financeiro.conciliacao': { view: ['view'], edit: ['edit', 'importar', 'reconcile', 'unreconcile'] },
  'financeiro.cartoes': { view: ['view'], edit: ['create', 'update'], delete: ['cancel'] },
  'financeiro.relatorios': { view: ['view', 'export'] },
  'financeiro.cadastros': { view: ['view'], edit: ['create', 'update', 'edit'], delete: ['archive'] },
  'financeiro.fechamento': { view: ['view'], edit: ['close', 'reopen'] },
  'financeiro.auditoria': { view: ['view'] },
  'financeiro.configuracoes': { view: ['view'], edit: ['update', 'edit'] },
  'financeiro.complementares': { view: ['view'], edit: ['edit'] },
  'financeiro.homologacao': { view: ['view'], edit: ['edit'] },
  'financeiro.dados_sensiveis': { view: ['view_sensitive'] },
  rh_dp: { view: ['view'] },
  'rh_dp.dashboard': { view: ['view'] },
  'rh_dp.colaboradores': { view: ['view', 'view_sensitive'], edit: ['create', 'update'], delete: ['archive'] },
  'rh_dp.documentos': { view: ['view', 'download'], edit: ['create', 'update'], delete: ['delete'] },
  'rh_dp.historicos': { view: ['view'] },
  'rh_dp.ferias': { view: ['view'], edit: ['create', 'update'], delete: ['cancel'] },
  'rh_dp.ocorrencias': { view: ['view'], edit: ['create', 'update'] },
  'rh_dp.fechamentos': { view: ['view'], edit: ['create', 'update', 'close', 'reopen'] },
  'rh_dp.desligamentos': { view: ['view'], edit: ['create', 'update'] },
  'rh_dp.auditoria': { view: ['view'] },
  'rh_dp.configuracoes': { view: ['view'], edit: ['update'] }
});

function obterAcoesTecnicasPermissaoPerfil(recursoChave, grupo) {
  const acoesPorGrupo = ACOES_TECNICAS_PERMISSAO_PERFIL[recursoChave]
    || { view: ['view'], edit: [], delete: [] };

  return acoesPorGrupo[grupo] || [];
}

function obterAcoesTecnicasPermissaoUsuarioAgrupadas(recurso, grupo) {
  const acoesDisponiveis = obterAcoesDisponiveisRecurso(recurso);
  const acoesMapeadas = new Set(OPCOES_PERMISSAO_PERFIL.flatMap(opcao =>
    obterAcoesTecnicasPermissaoPerfil(recurso.chave, opcao.id)
  ));
  const acoesDeLeituraGenericas = new Set(['view_secret', 'view_sensitive', 'export', 'download']);
  const acoesDoGrupo = obterAcoesTecnicasPermissaoPerfil(recurso.chave, grupo.id)
    .filter(acao => acoesDisponiveis.includes(acao));

  if (grupo.id === 'view') {
    const acoesDeLeituraAdicionais = acoesDisponiveis.filter(acao =>
      acoesDeLeituraGenericas.has(acao) && !acoesMapeadas.has(acao)
    );
    return Array.from(new Set([...acoesDoGrupo, ...acoesDeLeituraAdicionais]));
  }

  if (grupo.id !== 'edit') return acoesDoGrupo;

  // Keep user-specific technical actions visible when no profile category maps them.
  const acoesSemGrupo = acoesDisponiveis.filter(acao =>
    !acoesMapeadas.has(acao) && !acoesDeLeituraGenericas.has(acao)
  );
  return Array.from(new Set([...acoesDoGrupo, ...acoesSemGrupo]));
}

function obterTodasAcoesTecnicasPermissaoPerfil(recursoChave) {
  return Array.from(new Set(OPCOES_PERMISSAO_PERFIL.flatMap(opcao =>
    obterAcoesTecnicasPermissaoPerfil(recursoChave, opcao.id)
  )));
}

function obterRotuloAcaoPermissao(acao) {
  const rotulos = {
    view: 'Visualizar',
    create: 'Criar',
    update: 'Editar',
    delete: 'Excluir',
    execute: 'Executar',
    view_secret: 'Ver senha',
    importar: 'Importar repasse',
    excluir_importacao: 'Excluir importação',
    emitir_recibo: 'Emitir recibo',
    cancelar_recibo: 'Cancelar recibo',
    manage_permissions: 'Gerenciar permissões',
    block: 'Bloquear',
    archive: 'Arquivar',
    view_sensitive: 'Ver dados sensíveis',
    export: 'Exportar',
    settle: 'Baixar lançamento',
    reconcile: 'Conciliar',
    unreconcile: 'Desconciliar',
    cancel: 'Cancelar',
    close: 'Fechar',
    reopen: 'Reabrir'
  };

  return rotulos[acao] || acao;
}

function obterAcoesDisponiveisRecurso(recurso) {
  const chave = recurso?.chave || '';
  const porRecurso = {
    links_corretora: ['view'],
    links_ar: ['view'],
    links_gestao: ['view'],
    painel_ar: ['view', 'update', 'delete'],
    'painel_ar.gerar_links': ['view', 'execute'],
    'painel_ar.validacoes': ['view', 'importar', 'excluir_importacao', 'emitir_recibo', 'cancelar_recibo'],
    'painel_ar.validacoes.importacao': ['view', 'importar', 'excluir_importacao'],
    'painel_ar.validacoes.recibos': ['view', 'emitir_recibo', 'cancelar_recibo'],
    central_senhas: ['view', 'view_secret', 'create', 'update', 'delete'],
    admin: ['view'],
    'admin.usuarios': ['view', 'create', 'update', 'delete', 'manage_permissions'],
    'admin.perfis': ['view', 'create', 'update'],
    'admin.permissoes': ['view', 'update'],
    'admin.parceiros_indicacao': ['view', 'create', 'update', 'archive', 'view_sensitive'],
    consultoria_360: ['view', 'create', 'update', 'delete'],
    financeiro: ['view'],
    'financeiro.dashboard': ['view'],
    'financeiro.lancamentos': ['view', 'create', 'update', 'settle', 'cancel', 'export'],
    'financeiro.conciliacao': ['view', 'importar', 'reconcile', 'unreconcile'],
    'financeiro.cartoes': ['view', 'create', 'update', 'cancel'],
    'financeiro.relatorios': ['view', 'export'],
    'financeiro.cadastros': ['view', 'create', 'update', 'archive'],
    'financeiro.fechamento': ['view', 'close', 'reopen'],
    'financeiro.auditoria': ['view'],
    'financeiro.configuracoes': ['view', 'update'],
    'financeiro.dados_sensiveis': ['view_sensitive']
  };

  return porRecurso[chave] || ['view'];
}

function obterGrupoRecursoPermissao(recurso) {
  const chave = recurso?.chave || '';

  if (chave.startsWith('admin')) return 'Administração';
  if (chave === 'central_senhas') return 'Central de Senhas';
  if (chave.startsWith('painel_ar')) return 'Painel AR';
  if (chave === 'consultoria_360') return 'Operações';
  if (chave.startsWith('links_')) return 'Links';
  if (chave.startsWith('financeiro')) return 'Financeiro';

  return 'Outros';
}

function agruparRecursosPermissao(recursos) {
  return recursos.reduce((acc, recurso) => {
    const grupo = obterGrupoRecursoPermissao(recurso);
    acc[grupo] ||= [];
    acc[grupo].push(recurso);
    return acc;
  }, {});
}

function obterOrdemAcaoPermissao(acao) {
  const ordem = {
    view: 1,
    view_secret: 2,
    create: 3,
    update: 4,
    delete: 5,
    execute: 6,
    importar: 7,
    excluir_importacao: 8,
    emitir_recibo: 9,
    cancelar_recibo: 10,
    manage_permissions: 11,
    block: 12,
    archive: 13,
    view_sensitive: 14,
    settle: 15,
    cancel: 16,
    close: 17,
    reopen: 18,
    reconcile: 19,
    unreconcile: 20,
    export: 21
  };

  return ordem[acao] || 999;
}

function obterSimboloModuloPermissao(moduloChave) {
  const simbolos = {
    admin: '[]',
    central_senhas: '##',
    painel_ar: '<>',
    links_corretora: 'o-',
    links_ar: 'o-',
    links_gestao: 'o-'
  };

  return simbolos[moduloChave] || '[]';
}

function construirEstruturaPermissoesUsuario(recursos) {
  const porChave = new Map((recursos || []).map(recurso => [recurso.chave, recurso]));
  const modulos = (recursos || [])
    .filter(recurso => recurso.tipo === 'modulo')
    .sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0));

  function obterModuloRaiz(recurso) {
    let atual = recurso;

    while (atual?.recurso_pai) {
      const pai = porChave.get(atual.recurso_pai);

      if (!pai) break;
      if (pai.tipo === 'modulo') return pai;
      atual = pai;
    }

    return recurso?.tipo === 'modulo' ? recurso : null;
  }

  return modulos.map(modulo => {
    const itensRelacionados = (recursos || [])
      .filter(recurso => {
        if (!recurso?.chave) return false;
        if (recurso.chave === modulo.chave) return true;
        return obterModuloRaiz(recurso)?.chave === modulo.chave;
      });
    const relacionadosPorChave = new Map(itensRelacionados.map(recurso => [recurso.chave, recurso]));
    const filhosPorPai = new Map();

    itensRelacionados.forEach(recurso => {
      if (!recurso.recurso_pai || !relacionadosPorChave.has(recurso.recurso_pai)) return;
      const filhos = filhosPorPai.get(recurso.recurso_pai) || [];
      filhos.push(recurso);
      filhosPorPai.set(recurso.recurso_pai, filhos);
    });

    filhosPorPai.forEach(filhos => filhos.sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0)));

    const linhasBase = [];
    const visitados = new Set();
    const visitar = (recurso, nivel) => {
      if (!recurso?.chave || visitados.has(recurso.chave)) return;
      visitados.add(recurso.chave);
      const filhos = filhosPorPai.get(recurso.chave) || [];
      linhasBase.push({ recurso, nivel, temFilhos: filhos.length > 0 });
      filhos.forEach(filho => visitar(filho, nivel + 1));
    };

    visitar(modulo, 0);
    itensRelacionados
      .filter(recurso => !visitados.has(recurso.chave))
      .sort((a, b) => Number(a.ordem || 0) - Number(b.ordem || 0))
      .forEach(recurso => visitar(recurso, 1));

    const linhas = linhasBase.map(({ recurso, nivel, temFilhos }) => ({
      ...recurso,
      modulo_chave: modulo.chave,
      modulo_nome: modulo.nome || modulo.chave,
      nivel_hierarquia: nivel,
      tem_filhos: temFilhos,
      rotulo_recurso: recurso.nome || recurso.chave
    }));

    const acoes = Array.from(new Set(
      linhas.flatMap(recurso => obterAcoesDisponiveisRecurso(recurso))
    )).sort((a, b) => obterOrdemAcaoPermissao(a) - obterOrdemAcaoPermissao(b));

    return {
      chave: modulo.chave,
      nome: modulo.nome || modulo.chave,
      linhas,
      acoes
    };
  });
}

function obterResumoPermissoesUsuario(permissoes) {
  return (permissoes || []).reduce((acc, permissao) => {
    acc.total += 1;
    if (permissao.efeito === 'permitir') acc.permitidas += 1;
    if (permissao.efeito === 'negar') acc.bloqueadas += 1;
    return acc;
  }, { total: 0, permitidas: 0, bloqueadas: 0 });
}

function obterPermissoesPerfilPorChave(perfilPermissoes) {
  return (perfilPermissoes || []).reduce((acc, item) => {
    if (item.permitido === false) {
      return acc;
    }

    acc[`${item.perfil_id}:${item.recurso_chave}:${item.acao}`] = true;
    return acc;
  }, {});
}

function obterResultadoFinalPermissaoUsuario(usuario, perfilPermissoesPorChave, permissoesUsuarioPorChave, recursoChave, acao) {
  const efeito = permissoesUsuarioPorChave[`${recursoChave}:${acao}`] || '';

  if (efeito === 'permitir') return true;
  if (efeito === 'negar') return false;

  return Boolean(perfilPermissoesPorChave[`${usuario?.perfil_id}:${recursoChave}:${acao}`]);
}

function obterEfeitoAoAlternarPermissaoUsuario(usuario, perfilPermissoesPorChave, permissoesUsuarioPorChave, recursoChave, acao, marcado) {
  const herdado = Boolean(perfilPermissoesPorChave[`${usuario?.perfil_id}:${recursoChave}:${acao}`]);
  const atual = obterResultadoFinalPermissaoUsuario(usuario, perfilPermissoesPorChave, permissoesUsuarioPorChave, recursoChave, acao);

  if (atual === marcado) {
    return permissoesUsuarioPorChave[`${recursoChave}:${acao}`] || '';
  }

  if (marcado === herdado) {
    return '';
  }

  return marcado ? 'permitir' : 'negar';
}

function renderOptionsStatusUsuario(valorAtual = 'pendente') {
  return ['pendente', 'ativo', 'bloqueado', 'inativo'].map(status => `
    <option value="${status}" ${status === valorAtual ? 'selected' : ''}>${obterRotuloStatusUsuario(status)}</option>
  `).join('');
}

function mapearPermissoesUsuarioPorChave(permissoes) {
  return (permissoes || []).reduce((acc, item) => {
    acc[`${item.recurso_chave}:${item.acao}`] = item.efeito;
    return acc;
  }, {});
}

function verificarAlteracoesPermissoesUsuario(originalEffects = {}, draftEffects = {}) {
  const chaves = new Set([
    ...Object.keys(originalEffects || {}),
    ...Object.keys(draftEffects || {})
  ]);

  return Array.from(chaves).some(chave => (originalEffects?.[chave] || '') !== (draftEffects?.[chave] || ''));
}

function obterQuantidadeAlteracoesPermissoesUsuario(originalEffects = {}, draftEffects = {}) {
  const chaves = new Set([
    ...Object.keys(originalEffects || {}),
    ...Object.keys(draftEffects || {})
  ]);

  return Array.from(chaves).filter(chave => (originalEffects?.[chave] || '') !== (draftEffects?.[chave] || '')).length;
}

function descartarAlteracoesPermissoesUsuarioAdmin() {
  const modal = state.admin.permissionModal || {};
  if (modal.applying || !modal.dirty) return;

  state.admin.permissionModal.draftEffects = { ...(modal.originalEffects || {}) };
  state.admin.permissionModal.dirty = false;
  renderAdministracao();
}

function obterUsuarioAdminEmEdicao() {
  const usuarioId = state.admin.editando.usuarios || '';
  const editando = Boolean(usuarioId);
  const usuario = editando
    ? (state.admin.usuarios || []).find(item => item.id === usuarioId) || {}
    : {};

  return {
    usuarioId,
    editando,
    usuario,
    prefixo: editando ? `usuario_${usuarioId}` : 'usuario_novo'
  };
}

function guardarDadosUsuarioAdmin(form) {
  const prefixo = form.id.replace(/_form$/, '');
  const ler = campo => form.elements.namedItem(`${prefixo}_${campo}`)?.value || '';
  state.admin.usuarioDraft = {
    id: state.admin.editando.usuarios || '',
    nome: ler('nome'),
    nome_usuario: ler('nome_usuario'),
    email: ler('email'),
    cpf: ler('cpf'),
    telefone: ler('telefone'),
    perfil_id: ler('perfil'),
    status: ler('status')
  };
}

function renderEditorUsuarioAdmin() {
  const admin = state.admin;
  const { usuarioId, editando, usuario, prefixo } = obterUsuarioAdminEmEdicao();
  if (admin.loading) return renderHubLoading('Carregando usuário...');
  if (editando ? !usuario.id : !pode('admin.usuarios', 'create')) {
    return `<section class="hub-ds-panel"><p>${escapeHtml(admin.message || 'Cadastro indisponível.')}</p>
      <button class="hub-ds-button" onclick="fecharModalNovoRegistro()">Voltar para usuários</button></section>`;
  }
  const gerenciar = editando && pode('admin.usuarios', 'manage_permissions');
  const permissoes = gerenciar && admin.usuarioModalEtapa === 'permissoes';
  const dados = admin.usuarioDraft?.id === usuarioId ? admin.usuarioDraft : usuario;
  return renderEditorAcessosAdmin({
    entidade: 'usuarios',
    titulo: editando ? usuario.nome || usuario.email : 'Adicionar usuário',
    status: editando ? renderStatusUsuarioAdmin(usuario) : '',
    permissoes,
    abrirPermissoes: gerenciar ? `abrirPermissoesUsuarioAdmin('${escapeAttr(usuarioId)}')` : '',
    conteudo: permissoes ? renderPermissoesUsuarioAdmin(usuario) : renderFormularioUsuarioAdmin(dados, escapeAttr(prefixo), escapeAttr(usuarioId))
  });
}

function renderEditorAcessosAdmin({ entidade, titulo, status, permissoes, abrirPermissoes, conteudo, descricao = '', etapas = false, ocultarMensagem = false }) {
  const usuarios = entidade === 'usuarios';
  const nome = usuarios ? 'usuário' : 'perfil';
  const voltar = usuarios ? 'Voltar para usuários' : 'Voltar para perfis';
  const dados = usuarios ? 'voltarEtapaModalUsuarioAdmin()' : 'voltarEtapaModalPerfilAdmin()';
  const { permissionModal, credencialModal, message } = state.admin;
  const ocupado = permissionModal.applying || (usuarios && credencialModal?.sincronizando);
  const pendente = !permissoes && permissionModal.dirty;
  const atual = etapas ? 'step' : 'true';
  return `
    <section class="profiles hub-ds-flow ${usuarios ? 'access-users' : 'profile-editor'}">
      <header class="profile-heading">
        <div class="profile-heading-text">
          <div class="profile-title">
            <h1 class="hub-ds-title">${escapeHtml(titulo)}</h1>
            ${status}
          </div>
          ${descricao ? `<p class="profile-lead">${escapeHtml(descricao)}</p>` : ''}
        </div>
        <button class="hub-ds-button" aria-label="${voltar}" onclick="fecharModalNovoRegistro()" ${ocupado ? 'disabled' : ''}><i data-lucide="chevron-left" aria-hidden="true"></i><span>${voltar}</span></button>
      </header>
      <div class="hub-ds-panel">
        <nav class="profile-tabs${etapas ? ' is-steps' : ''}" aria-label="${etapas ? 'Etapas' : 'Seções'} do ${nome}">
          <button type="button" aria-current="${permissoes ? 'false' : atual}" onclick="${dados}" ${!permissoes || ocupado ? 'disabled' : ''}>${etapas ? '<span class="profile-step" aria-hidden="true">1</span>' : '<i data-lucide="user-round" aria-hidden="true"></i>'}<span>Dados do ${nome}</span></button>
          ${abrirPermissoes ? `<button type="button" aria-current="${permissoes ? atual : 'false'}" onclick="${abrirPermissoes}" ${permissoes || ocupado ? 'disabled' : ''}>
            ${etapas ? '<span class="profile-step" aria-hidden="true">2</span>' : '<i data-lucide="shield-check" aria-hidden="true"></i>'}
            <span>${usuarios ? 'Permissões adicionais' : 'Permissões'}</span>
            ${pendente ? '<span class="profile-pending" title="Alterações pendentes"><span class="profile-sr">, com alterações pendentes</span></span>' : ''}
          </button>` : ''}
        </nav>
        ${message && !ocultarMensagem ? `<p class="admin-message hub-ds-message" role="status">${escapeHtml(message)}</p>` : ''}
        ${conteudo}
      </div>
    </section>`;
}

function renderFormularioUsuarioAdmin(dados, prefixo, id) {
  const leitura = id && !pode('admin.usuarios', 'update');
  const { senhaTemporaria, sincronizando, senhaCopiada } = state.admin.credencialModal || {};
  const excluir = id && pode('admin.usuarios', 'delete') && id !== state.usuario?.id;
  return `
    <form id="${prefixo}_form" class="profile-form hub-ds-flow" oninput="guardarDadosUsuarioAdmin(this)" onchange="guardarDadosUsuarioAdmin(this)" onsubmit="${leitura ? 'event.preventDefault()' : `salvarUsuarioAdmin(event, '${id}')`}">
      <fieldset class="access-fields" ${leitura || sincronizando ? 'disabled' : ''}>
        <legend>Dados cadastrais</legend>
        <label class="hub-ds-field">Nome *
          <input id="${prefixo}_nome" class="hub-ds-input" autocomplete="name" required value="${escapeAttr(dados.nome || '')}" placeholder="Nome completo">
        </label>
        <label class="hub-ds-field">E-mail *
          <input id="${prefixo}_email" class="hub-ds-input" type="email" autocomplete="email" required value="${escapeAttr(dados.email || '')}" placeholder="nome@empresa.com.br">
        </label>
        <label class="hub-ds-field">CPF
          <input id="${prefixo}_cpf" class="hub-ds-input" inputmode="numeric" maxlength="14" data-partner-mask="cpf" value="${escapeAttr(formatarMascaraParceiro(dados.cpf || '', 'cpf'))}" oninput="aplicarMascaraParceiroIndicacao(this)" placeholder="000.000.000-00">
        </label>
        <label class="hub-ds-field">Telefone
          <input id="${prefixo}_telefone" class="hub-ds-input" type="tel" inputmode="tel" maxlength="24" data-partner-mask="telefone" value="${escapeAttr(formatarMascaraParceiro(dados.telefone || '', 'telefone'))}" oninput="aplicarMascaraParceiroIndicacao(this)" placeholder="(00) 00000-0000">
        </label>
      </fieldset>
      <fieldset class="access-fields access-login" ${leitura || sincronizando ? 'disabled' : ''}>
        <legend>Acesso ao sistema</legend>
        <label class="hub-ds-field">Nome de usuário *
          <input id="${prefixo}_nome_usuario" class="hub-ds-input" minlength="3" maxlength="32" pattern="[A-Za-z0-9._\\-]{3,32}" autocomplete="username" autocapitalize="none" spellcheck="false" required value="${escapeAttr(dados.nome_usuario || '')}" placeholder="Ex.: joao.silva">
        </label>
        <label class="hub-ds-field">Perfil *
          <select class="hub-ds-input" data-hub-native-select="skip" id="${prefixo}_perfil" required>${renderOptionsPerfisAdmin(dados.perfil_id || '')}</select>
        </label>
        <label class="hub-ds-field">Status
          <select class="hub-ds-input" data-hub-native-select="skip" id="${prefixo}_status">${renderOptionsStatusUsuario(dados.status || 'pendente')}</select>
        </label>
      </fieldset>
      ${id && !leitura ? `<div class="access-password">
        <button class="hub-ds-button" type="button" onclick="gerarSenhaTemporariaUsuarioAdmin()" ${sincronizando ? 'disabled' : ''}><i data-lucide="lock-keyhole" aria-hidden="true"></i>${sincronizando ? 'Gerando senha...' : 'Gerar nova senha'}</button>
        ${senhaTemporaria && !sincronizando ? `<code class="access-password-value" aria-live="polite">${escapeHtml(senhaTemporaria)}</code>
          <button class="hub-ds-button" type="button" onclick="copiarSenhaTemporariaUsuarioAdmin()">${senhaCopiada ? 'Copiada' : 'Copiar senha'}</button>` : '<small>A nova senha substitui a atual imediatamente.</small>'}
      </div>` : ''}
      <p class="admin-message error" data-admin-user-form-error role="alert" hidden></p>
      <footer class="profile-actions">
        ${excluir ? `<button class="hub-ds-button hub-ds-button--danger" type="button" data-admin-user-delete onclick="excluirUsuarioAdmin('${id}')" ${sincronizando ? 'disabled' : ''}><i data-lucide="trash-2" aria-hidden="true"></i>Excluir usuário</button>` : ''}
        <button class="hub-ds-button" type="button" data-admin-user-cancel onclick="fecharModalNovoRegistro()" ${sincronizando ? 'disabled' : ''}>${leitura ? 'Fechar' : 'Cancelar'}</button>
        ${leitura ? '' : `<button class="hub-ds-button hub-ds-button--primary" type="submit" data-admin-user-submit ${sincronizando ? 'disabled' : ''}><i data-lucide="save" aria-hidden="true"></i>Salvar usuário</button>`}
      </footer>
    </form>`;
}

function renderPermissoesUsuarioAdmin(usuario) {
  if (state.admin.usuarioPermissoesId !== usuario.id) {
    return `<div class="profile-tools"><button class="hub-ds-button" onclick="abrirPermissoesUsuarioAdmin('${escapeAttr(usuario.id)}', { skipRouteUpdate: true })">Recarregar permissões</button></div>`;
  }
  const perfil = escapeHtml(nomePerfilUsuarioAdmin(usuario));
  const link = usuario.perfil_id && podeAcessarAbaAdmin('perfis') && pode('admin.permissoes', 'view');
  const destino = `${montarCaminhoHub('administracao')}/cadastros/perfis/${encodeURIComponent(usuario.perfil_id)}/permissoes`;
  const mudouPerfil = state.admin.usuarioDraft && state.admin.usuarioDraft.perfil_id !== usuario.perfil_id;
  return `
    <div class="access-inheritance">
      <span>Perfil de origem · ${link ? `<a href="${escapeAttr(destino)}" target="_blank" rel="noopener" aria-label="Abrir permissões do perfil ${escapeAttr(nomePerfilUsuarioAdmin(usuario))} em nova aba">${perfil}<i data-lucide="external-link" aria-hidden="true"></i></a>` : `<strong>${perfil}</strong>`}</span>
      <span class="access-key">Ajuste individual</span>
      ${mudouPerfil ? '<small>As permissões exibidas usam o perfil salvo. Salve os dados do usuário para mudar a herança.</small>' : ''}
    </div>
    ${renderMatrizPermissoesAdmin({
      id: usuario.id, usuario, nome: usuario.nome || usuario.email,
      herdadas: obterPermissoesPerfilPorChave(state.admin.perfilPermissoes),
      modal: state.admin.permissionModal, somenteLeitura: false
    })}`;
}

function obterPerfisFiltradosAdmin(records) {
  const filtro = state.admin.filtros.perfis || 'todos';
  const busca = normalizarBuscaAr(state.admin.buscaPerfisAplicada || '');
  const termos = busca.split(' ').filter(Boolean);
  let filtrados = records;

  if (filtro === 'ativo') {
    filtrados = filtrados.filter(perfil => perfil.status === 'ativo');
  }

  if (filtro === 'inativo') {
    filtrados = filtrados.filter(perfil => perfil.status === 'inativo');
  }

  if (!termos.length) {
    return filtrados;
  }

  return filtrados.filter(perfil => {
    const baseBusca = normalizarBuscaAr([
      perfil.nome,
      perfil.slug,
      perfil.descricao
    ].filter(Boolean).join(' '));

    return termos.every(termo => baseBusca.includes(termo));
  });
}

function selecionarFiltroPerfisAdmin(filtro) {
  state.admin.filtros.perfis = filtro;
  state.admin.paginaPerfis = 1;
  renderAdministracao();
}

function alterarBuscaPerfisAdmin(valor) {
  atualizarBuscaDiretorioAdmin('perfis', valor);
}

function selecionarPaginaPerfisAdmin(pagina) {
  const totalPaginas = Math.max(
    1,
    Math.ceil(obterPerfisFiltradosAdmin(state.admin.perfis || []).length / (Math.max(1, Number(state.admin.limitePerfis) || 15)))
  );

  state.admin.paginaPerfis = Math.min(Math.max(1, Number(pagina) || 1), totalPaginas);
  renderAdministracao();
}

function renderStatusPerfilAdmin(perfil) {
  const ativo = perfil.status === 'ativo';
  return `<span class="hub-ds-status ${ativo ? 'hub-ds-status--success' : ''}">${ativo ? 'Ativo' : 'Inativo'}</span>`;
}

function renderPerfilAdmin(perfil) {
  const id = escapeAttr(perfil.id);
  const editar = pode('admin.perfis', 'update');
  const visualizar = pode('admin.permissoes', 'view');
  return `
    <article class="profile-row">
      <div class="profile-identity">
        <span class="profile-symbol"><i data-lucide="users-round" aria-hidden="true"></i></span>
        <div><strong>${escapeHtml(perfil.nome || perfil.slug || 'Sem nome')}</strong>
          ${perfil.descricao ? `<small>${escapeHtml(perfil.descricao)}</small>` : ''}
        </div>
      </div>
      ${renderStatusPerfilAdmin(perfil)}
      <span class="profile-count">${escapeHtml(obterResumoPermissoesPerfilAdmin(perfil))}</span>
      <div class="profile-actions">
        ${editar || visualizar ? `<button class="hub-ds-button" onclick="editarPerfilAdmin('${id}')"><i data-lucide="${editar ? 'pencil' : 'search'}" aria-hidden="true"></i>${editar ? 'Editar perfil' : 'Ver perfil'}</button>` : ''}
        ${visualizar ? `<button class="hub-ds-button profile-permissions-link" onclick="abrirPermissoesPerfilAdmin('${id}')"><i data-lucide="shield-check" aria-hidden="true"></i>Permissões</button>` : ''}
      </div>
    </article>
  `;
}

function obterResumoPermissoesPerfilAdmin(perfil) {
  if (!perfil) {
    return 'Nenhuma permissão-base';
  }

  const totalInformado = Number(perfil.permissoes_ativas ?? perfil.total_permissoes ?? perfil.permissoes_base ?? 0) || 0;
  const totalLocal = (state.admin.perfilPermissoes || [])
    .filter(item => item.perfil_id === perfil.id && item.permitido !== false)
    .length;
  const total = totalInformado || totalLocal;

  if (!total) {
    return 'Nenhuma permissão-base';
  }

  return `${total} ${total > 1 ? 'permissões' : 'permissão'}-base`;
}

function renderEditorPerfilAdmin() {
  const admin = state.admin;
  const id = admin.editando.perfis;
  const perfil = id && admin.perfis.find(item => item.id === id);
  const permissoes = admin.perfilModalEtapa === 'permissoes';
  if (admin.loading) return renderHubLoading('Carregando perfil...');
  if ((id && !perfil) || (!id && !pode('admin.perfis', 'create')) || (permissoes && !pode('admin.permissoes', 'view'))) {
    return `<section class="hub-ds-panel"><p>${escapeHtml(admin.message || 'Perfil indisponível.')}</p>
      <button class="hub-ds-button" onclick="fecharModalNovoRegistro()">Voltar para perfis</button></section>`;
  }
  const dados = id && admin.perfilModalDraft?.id !== id ? perfil : admin.perfilModalDraft;
  const prefixo = id ? `perfil_${escapeAttr(id)}` : 'perfil_novo';
  const leitura = id && !pode('admin.perfis', 'update');
  const bloqueado = leitura ? 'disabled' : '';
  const abrir = id ? `abrirPermissoesPerfilAdmin('${escapeAttr(id)}')` : 'avancarPermissoesNovoPerfilAdmin()';
  // Erros de validação aparecem junto ao campo; os demais avisos ficam no topo do painel.
  const erroCampo = permissoes ? '' : obterCampoErroPerfilAdmin(admin.message);
  const erro = campo => erroCampo === campo
    ? { atributos: `aria-invalid="true" aria-describedby="${prefixo}_${campo}_erro"`, mensagem: `<span class="hub-ds-error" id="${prefixo}_${campo}_erro">${escapeHtml(admin.message)}</span>` }
    : { atributos: '', mensagem: '' };
  const erroNome = erro('nome');
  const erroSlug = erro('slug');
  const descricao = permissoes
    ? 'Marque o que este perfil pode visualizar, editar e excluir em cada módulo.'
    : id ? 'Revise a identificação e a situação do perfil.' : 'Informe os dados do perfil. Na próxima etapa você define as permissões.';
  return renderEditorAcessosAdmin({
    entidade: 'perfis',
    titulo: id ? perfil.nome || perfil.slug : 'Adicionar perfil',
    status: id ? renderStatusPerfilAdmin(perfil) : '',
    descricao,
    etapas: !id,
    ocultarMensagem: Boolean(erroCampo),
    permissoes,
    abrirPermissoes: pode('admin.permissoes', 'view') ? abrir : '',
    conteudo: permissoes ? renderPermissoesPerfilAdmin() : `
      <form class="profile-form hub-ds-form" novalidate onsubmit="event.preventDefault(); ${leitura ? '' : id ? `salvarPerfilAdmin('${escapeAttr(id)}')` : abrir}">
        ${leitura ? '<p class="profile-readonly"><i data-lucide="lock-keyhole" aria-hidden="true"></i>Somente leitura. Seu usuário pode consultar este perfil, mas não alterá-lo.</p>' : ''}
        <section class="profile-section" aria-labelledby="${prefixo}_sec_identificacao">
          <header class="profile-section-head">
            <h2 id="${prefixo}_sec_identificacao">Identificação</h2>
            <p>Nome exibido nas listas e identificador usado nas regras de acesso.</p>
          </header>
          <div class="hub-ds-fields profile-fields">
            <label class="hub-ds-field">Nome (obrigatório)
              <input required class="hub-ds-input" id="${prefixo}_nome" autocomplete="off" value="${escapeAttr(dados.nome || '')}" placeholder="Ex.: Financeiro" ${erroNome.atributos} ${bloqueado}>
              ${erroNome.mensagem}
            </label>
            <label class="hub-ds-field">
              <span>Identificador${id ? ' <i data-lucide="lock-keyhole" aria-hidden="true"></i>' : ' (obrigatório)'}</span>
              <input required class="hub-ds-input" id="${prefixo}_slug" autocomplete="off" spellcheck="false" value="${escapeAttr(dados.slug || '')}" aria-describedby="${prefixo}_slug_ajuda${erroSlug.mensagem ? ` ${prefixo}_slug_erro` : ''}" ${erroSlug.mensagem ? 'aria-invalid="true"' : ''} ${id ? 'readonly' : 'placeholder="Ex.: financeiro"'}>
              <small class="profile-hint" id="${prefixo}_slug_ajuda">${id ? 'O identificador não pode ser alterado.' : 'Código curto, sem espaços. Não poderá ser alterado depois.'}</small>
              ${erroSlug.mensagem}
            </label>
          </div>
        </section>
        <section class="profile-section" aria-labelledby="${prefixo}_sec_situacao">
          <header class="profile-section-head">
            <h2 id="${prefixo}_sec_situacao">Situação e descrição</h2>
            <p>Indique se o perfil está em uso e descreva sua finalidade.</p>
          </header>
          <div class="hub-ds-fields profile-fields">
            <label class="hub-ds-field">Status<select class="hub-ds-input" data-hub-native-select="skip" id="${prefixo}_status" ${bloqueado}><option value="ativo">Ativo</option><option value="inativo" ${dados.status === 'inativo' ? 'selected' : ''}>Inativo</option></select></label>
            <label class="hub-ds-field profile-field-wide">Descrição<textarea rows="3" class="hub-ds-input" id="${prefixo}_descricao" placeholder="Para que serve este perfil?" ${bloqueado}>${escapeHtml(dados.descricao || '')}</textarea></label>
          </div>
        </section>
        <footer class="hub-ds-form-actions profile-actions">
          ${id && !leitura && pode('admin.perfis', 'delete') ? `<button class="hub-ds-button hub-ds-button--danger" type="button" onclick="excluirPerfilAdmin('${escapeAttr(id)}')" ${perfil.sistema ? 'disabled title="Perfis do sistema não podem ser excluídos"' : ''}><i data-lucide="trash-2" aria-hidden="true"></i>Excluir perfil</button>` : ''}
          <button class="hub-ds-button" type="button" onclick="fecharModalNovoRegistro()">${leitura ? 'Fechar' : 'Cancelar'}</button>
          ${leitura ? '' : `<button class="hub-ds-button hub-ds-button--primary"><i data-lucide="${id ? 'save' : 'arrow-right'}" aria-hidden="true"></i>${id ? 'Salvar perfil' : 'Avançar para permissões'}</button>`}
        </footer>
      </form>`
  });
}

function obterCampoErroPerfilAdmin(mensagem) {
  if (mensagem === 'Informe o nome do perfil.') return 'nome';
  if (mensagem === 'Informe o identificador do perfil.') return 'slug';
  return '';
}

function obterResumoEdicaoPermissoes(criando, modal, individual) {
  const total = individual ? obterQuantidadeAlteracoesPermissoesUsuario(modal.originalEffects, modal.draftEffects) : criando
    ? Object.values(modal.draftProfilePermissions || {}).filter(Boolean).length
    : verificarQuantidadeAlteracoesPermissoesPerfil(modal.originalProfilePermissions, modal.draftProfilePermissions);
  if (criando && !total) return { total, resumo: 'Selecione ao menos uma permissão.' };
  const resumo = criando
    ? total === 1 ? '1 permissão selecionada' : `${total} permissões selecionadas`
    : total === 1 ? '1 alteração pendente' : `${total} alterações pendentes`;
  return { total, resumo };
}

function renderRodapePermissoesAdmin({ id, usuario, modal, somenteLeitura }) {
  if (somenteLeitura) {
    return `<footer class="profile-save"><span><i data-lucide="lock-keyhole" aria-hidden="true"></i>Somente leitura</span></footer>`;
  }
  const criando = !id;
  const { total, resumo } = obterResumoEdicaoPermissoes(criando, modal, usuario);
  const salvar = criando ? 'salvarNovoPerfilComPermissoesAdmin()'
    : usuario ? `salvarPermissoesUsuarioAdmin('${escapeAttr(id)}')` : `salvarPermissoesPerfilAdmin('${escapeAttr(id)}')`;
  const descartar = usuario ? 'descartarAlteracoesPermissoesUsuarioAdmin()' : 'descartarAlteracoesPermissoesPerfilAdmin()';
  const bloqueado = modal.applying || !total ? 'disabled' : '';
  return `
    <footer class="profile-save hub-ds-form-actions">
      <span role="status" class="${total ? 'has-changes' : ''}">${resumo}</span>
      <div class="profile-actions">
        <button class="hub-ds-button" type="button" onclick="${descartar}" ${bloqueado}>Descartar</button>
        <button class="hub-ds-button hub-ds-button--primary" type="button" onclick="${salvar}" ${bloqueado} ${modal.applying ? 'aria-busy="true"' : ''}>
          ${modal.applying ? '' : '<i data-lucide="save" aria-hidden="true"></i>'}${modal.applying ? 'Salvando...' : criando ? 'Salvar perfil' : 'Salvar alterações'}
        </button>
      </div>
    </footer>`;
}

function renderMatrizPermissoesAdmin(contexto) {
  const modulos = construirEstruturaPermissoesUsuario(state.admin.recursos || []);
  if (!modulos.length) {
    return `
      <section class="profile-permissions" aria-label="Permissões de ${escapeAttr(contexto.nome)}">
        <div class="profile-state">
          <i data-lucide="shield-off" aria-hidden="true"></i>
          <strong>Nenhum recurso de permissão cadastrado</strong>
          <p>Os módulos aparecem aqui assim que forem configurados no HUB.</p>
        </div>
      </section>`;
  }
  return `
    <section class="profile-permissions" aria-label="Permissões de ${escapeAttr(contexto.nome)}" ${contexto.modal.applying ? 'aria-busy="true"' : ''}>
      ${renderBarraPermissoesAdmin(contexto)}
      <div class="profile-modules">
        <div class="profile-no-resources profile-state">
          <i data-lucide="search-x" aria-hidden="true"></i>
          <strong>Nenhum recurso encontrado</strong>
          <p>Nenhum módulo ou recurso corresponde a “<span data-profile-search-term></span>”.</p>
          <button class="hub-ds-button" type="button" onclick="limparBuscaMatrizPermissoesAdmin()">Limpar busca</button>
        </div>
        ${modulos.map(modulo => renderModuloPermissoesAdmin(contexto, modulo)).join('')}
      </div>
      ${renderRodapePermissoesAdmin(contexto)}
    </section>`;
}

function renderAcoesGrupoPermissoesAdmin({ id, usuario }, modulo) {
  const tipo = usuario ? 'Usuario' : 'Perfil';
  const nome = escapeAttr(modulo.nome);
  const executar = valor => `aplicarLoteModuloPermissoes${tipo}('${escapeAttr(id)}', '${escapeAttr(modulo.chave)}', ${valor})`;
  return `
    <div class="profile-group-actions" role="group" aria-label="Ações em massa de ${nome}">
      <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm" type="button" onclick="${executar(usuario ? "'permitir'" : true)}" aria-label="Conceder todas as permissões de ${nome}"><i data-lucide="check-check" aria-hidden="true"></i>Conceder tudo</button>
      <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm" type="button" onclick="${executar(usuario ? "'negar'" : false)}" aria-label="${usuario ? 'Bloquear' : 'Remover'} todas as permissões de ${nome}"><i data-lucide="${usuario ? 'ban' : 'x'}" aria-hidden="true"></i>${usuario ? 'Bloquear' : 'Remover'} tudo</button>
      ${usuario ? `<button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm" type="button" onclick="${executar("''")}" aria-label="Restaurar o padrão do perfil em ${nome}"><i data-lucide="rotate-ccw" aria-hidden="true"></i>Restaurar padrão</button>` : ''}
    </div>`;
}

function limparBuscaMatrizPermissoesAdmin() {
  const campo = document.querySelector('.profile-permissions .profile-search input');
  if (campo) campo.value = '';
  filtrarMatrizPermissoesAdmin('');
  campo?.focus();
}

function renderMenuPermissoesAdmin({ id, usuario }, modulo) {
  const titulo = modulo ? `Ações de ${escapeAttr(modulo.nome)}` : 'Ações de todos os módulos';
  const alvo = modulo ? 'no módulo' : usuario ? 'para o usuário' : 'no perfil';
  const tipo = usuario ? 'Usuario' : 'Perfil';
  const executar = valor => modulo
    ? `aplicarLoteModuloPermissoes${tipo}('${escapeAttr(id)}', '${escapeAttr(modulo.chave)}', ${valor})`
    : `aplicarLoteGlobalPermissoes${tipo}('${escapeAttr(id)}', ${valor})`;
  return `
    <details class="hub-row-actions-menu profile-menu" data-hub-action-menu data-hub-action-min-width="220" data-hub-action-max-width="280" data-hub-action-flip-vertical="true" data-hub-action-keyboard="true" data-hub-action-focus="first">
      <summary class="hub-ds-button" aria-label="${titulo}" title="${titulo}" aria-haspopup="menu"><i data-lucide="more-horizontal" aria-hidden="true"></i></summary>
      <div class="hub-row-actions-popover profile-batch-menu" data-hub-action-popover role="menu" aria-label="${titulo}">
        <button type="button" role="menuitem" onclick="${executar(usuario ? "'permitir'" : true)}">Conceder tudo ${alvo}</button>
        <button type="button" role="menuitem" onclick="${executar(usuario ? "'negar'" : false)}">${usuario ? 'Bloquear' : 'Remover'} tudo ${alvo}</button>
        ${usuario ? `<button type="button" role="menuitem" onclick="${executar("''")}">Restaurar padrão ${modulo ? 'do módulo' : 'do perfil'}</button>` : ''}
      </div>
    </details>`;
}

function obterEstadoCelulaPermissao(contexto, recurso, opcao) {
  const { usuario, herdadas, modal, permissoesPorChave } = contexto;
  const acoes = usuario
    ? obterAcoesTecnicasPermissaoUsuarioAgrupadas(recurso, opcao)
    : obterAcoesTecnicasPermissaoPerfil(recurso.chave, opcao.id);
  if (!acoes.length) return null;
  const resultados = acoes.map(acao => usuario
    ? obterResultadoFinalPermissaoUsuario(usuario, herdadas, modal.draftEffects, recurso.chave, acao)
    : permissoesPorChave[`${recurso.chave}:${acao}`]);
  const marcado = resultados.every(Boolean);
  const parcial = !marcado && resultados.some(Boolean);
  const ajustes = usuario ? acoes.filter(acao => modal.draftEffects[`${recurso.chave}:${acao}`]).length : 0;
  const origem = !usuario ? '' : !ajustes ? 'Herdada do perfil' : ajustes === acoes.length ? 'Ajuste individual' : 'Ajuste individual e herança do perfil';
  const rotulo = `${opcao.label}: ${recurso.rotulo_recurso || recurso.nome || recurso.chave}`;
  return { marcado, parcial, individual: ajustes > 0, rotulo: [rotulo, origem, parcial && 'Parcial'].filter(Boolean).join(' · ') };
}

function renderCelulaPermissaoAdmin(contexto, recurso, opcao) {
  const celula = obterEstadoCelulaPermissao(contexto, recurso, opcao);
  if (!celula) return `<td class="profile-unavailable"><small class="permission-label" aria-hidden="true">${escapeHtml(opcao.label)}</small><span aria-hidden="true">—</span><span class="profile-sr">${escapeHtml(opcao.label)}: não se aplica</span></td>`;
  const { marcado, parcial, individual, rotulo } = celula;
  return `
    <td>
      <label class="permission-checkbox${individual ? ' is-individual' : ''}" title="${escapeAttr(rotulo)}">
        <small class="permission-label" aria-hidden="true">${escapeHtml(opcao.label)}</small>
        <input type="checkbox" data-permission-group="${escapeAttr(opcao.id)}" ${marcado ? 'checked' : ''}
          ${parcial ? 'class="is-mixed" aria-checked="mixed"' : ''}
          ${contexto.somenteLeitura || contexto.modal.applying ? 'disabled' : ''}
          aria-label="${escapeAttr(rotulo)}" onchange="${contexto.usuario ? 'alternarCheckboxPermissaoUsuarioGrupo' : 'alternarCheckboxPermissaoPerfil'}(this)">
        <span aria-hidden="true"></span>
      </label>
    </td>`;
}

function atualizarRodapeMatrizAdmin(campo, criando, individual) {
  const modal = state.admin.permissionModal;
  const { total, resumo } = obterResumoEdicaoPermissoes(criando, modal, individual);
  modal.dirty = total > 0;
  atualizarResumoModuloMatrizAdmin(campo.closest('.profile-module'));
  const rodape = campo.closest('.profile-permissions').querySelector('.profile-save');
  const status = rodape.querySelector('[role="status"]');
  status.textContent = resumo;
  status.classList.toggle('has-changes', modal.dirty);
  rodape.querySelectorAll('button').forEach(botao => { botao.disabled = !modal.dirty; });
}

function alternarCheckboxPermissaoUsuarioGrupo(campo) {
  const { usuario, usuarioId } = obterUsuarioAdminEmEdicao();
  if (!podeGerenciarPermissoesUsuarioAdmin(usuarioId) || campo.disabled) return;
  const grupo = OPCOES_PERMISSAO_PERFIL.find(opcao => opcao.id === campo.dataset.permissionGroup);
  const chave = campo.closest('tr').dataset.resourceKey;
  const recurso = state.admin.recursos.find(item => item.chave === chave);
  if (!grupo || !recurso) return;

  const herdadas = obterPermissoesPerfilPorChave(state.admin.perfilPermissoes);
  const modal = state.admin.permissionModal;
  for (const acao of obterAcoesTecnicasPermissaoUsuarioAgrupadas(recurso, grupo)) {
    modal.draftEffects[`${chave}:${acao}`] = obterEfeitoAoAlternarPermissaoUsuario(
      usuario, herdadas, modal.draftEffects, chave, acao, campo.checked
    );
  }
  const celula = obterEstadoCelulaPermissao({ usuario, herdadas, modal }, recurso, grupo);
  campo.classList.remove('is-mixed');
  campo.removeAttribute('aria-checked');
  campo.setAttribute('aria-label', celula.rotulo);
  campo.parentElement.title = celula.rotulo;
  campo.parentElement.classList.toggle('is-individual', celula.individual);
  atualizarRodapeMatrizAdmin(campo, false, true);
}

function podeGerenciarPermissoesUsuarioAdmin(id) {
  return Boolean(id && state.admin.aba === 'usuarios' && state.admin.usuarioModalEtapa === 'permissoes'
    && state.admin.editando.usuarios === id && state.admin.usuarioPermissoesId === id
    && !state.admin.permissionModal.applying && pode('admin.usuarios', 'manage_permissions'));
}

function renderBarraPermissoesAdmin(contexto) {
  const { modal, somenteLeitura } = contexto;
  return `
    <div class="profile-tools">
      <label class="profile-search">
        <i data-lucide="search" aria-hidden="true"></i>
        <input class="hub-ds-input" type="search" value="${escapeAttr(modal.searchTerm || '')}" aria-label="Buscar módulo ou recurso" placeholder="Buscar módulo ou recurso" autocomplete="off" oninput="filtrarMatrizPermissoesAdmin(this.value)">
      </label>
      <span class="profile-results" role="status" aria-live="polite"></span>
      <button class="hub-ds-button profile-expand" type="button" onclick="alternarTodosModulosMatrizAdmin(this.dataset.expandir === 'true')">
        <i data-lucide="maximize-2" aria-hidden="true"></i><i data-lucide="minimize-2" aria-hidden="true"></i><span></span>
      </button>
      ${somenteLeitura || modal.applying ? '' : renderMenuPermissoesAdmin(contexto)}
    </div>`;
}

function atualizarResumoModuloMatrizAdmin(modulo) {
  const recursos = modulo.querySelectorAll('tbody tr').length;
  const concedidas = modulo.querySelectorAll('input:checked').length;
  modulo.querySelector('.profile-toggle small').textContent = `${recursos} ${recursos === 1 ? 'recurso' : 'recursos'} · ${concedidas} ${concedidas === 1 ? 'concedida' : 'concedidas'}`;
}

function renderModuloPermissoesAdmin(contexto, modulo) {
  const { modal, somenteLeitura } = contexto;
  const tabela = `profile-module-${escapeAttr(modulo.chave)}`;
  return `
    <article class="profile-module" data-module-key="${escapeAttr(modulo.chave)}">
      <header>
        <button class="profile-toggle" type="button" aria-controls="${tabela}" onclick="alternarModuloMatrizAdmin(this)">
          <i data-lucide="chevron-down" aria-hidden="true"></i>
          <strong>${escapeHtml(modulo.nome)}</strong>
          <small></small>
        </button>
        ${somenteLeitura || modal.applying ? '' : renderAcoesGrupoPermissoesAdmin(contexto, modulo)}
      </header>
      ${renderTabelaModuloPermissoesAdmin(contexto, modulo)}
    </article>`;
}

function atualizarExpansaoMatrizAdmin() {
  const botao = document.querySelector('.profile-expand');
  if (!botao) return;
  const modulos = [...document.querySelectorAll('.profile-module:not([hidden])')];
  const expandir = modulos.some(modulo => modulo.querySelector('table').hidden);
  botao.disabled = !modulos.length;
  botao.dataset.expandir = String(expandir);
  botao.title = expandir ? 'Expandir todos' : 'Recolher todos';
  botao.querySelector('span').textContent = botao.title;
}

function exibirTabelaMatrizAdmin(modulo, expandir) {
  modulo.querySelector('.profile-toggle').setAttribute('aria-expanded', String(expandir));
  modulo.querySelector('table').hidden = !expandir;
}

function filtrarMatrizPermissoesAdmin(valor, restaurar = false) {
  const modal = state.admin.permissionModal;
  const termo = normalizarBuscaAr(valor);
  if (!restaurar) {
    modal.searchTerm = valor;
    modal.expansaoBusca = {};
  }
  document.querySelectorAll('.profile-module').forEach(modulo => {
    if (restaurar) atualizarResumoModuloMatrizAdmin(modulo);
    const todos = !termo || normalizarBuscaAr(modulo.querySelector('strong').textContent).includes(termo);
    let encontrado = false;
    modulo.querySelectorAll('tbody tr').forEach(linha => {
      linha.hidden = !todos && !normalizarBuscaAr(linha.cells[0].textContent).includes(termo);
      if (!linha.hidden) encontrado = true;
    });
    modulo.hidden = !todos && !encontrado;
    const expansao = termo ? modal.expansaoBusca : modal.expandedModules;
    exibirTabelaMatrizAdmin(modulo, expansao?.[modulo.dataset.moduleKey] !== false);
  });
  atualizarResultadosMatrizAdmin(valor, termo);
  atualizarExpansaoMatrizAdmin();
}

function atualizarResultadosMatrizAdmin(valor, termo) {
  const matriz = document.querySelector('.profile-permissions');
  if (!matriz) return;
  const total = matriz.querySelectorAll('.profile-module tbody tr').length;
  const visiveis = matriz.querySelectorAll('.profile-module:not([hidden]) tbody tr:not([hidden])').length;
  const resultados = matriz.querySelector('.profile-results');
  if (resultados) {
    resultados.textContent = termo
      ? `${visiveis} de ${total} ${total === 1 ? 'recurso' : 'recursos'}`
      : `${total} ${total === 1 ? 'recurso' : 'recursos'}`;
  }
  const busca = matriz.querySelector('[data-profile-search-term]');
  if (busca) busca.textContent = String(valor || '').trim();
}

function definirExpansaoModuloMatrizAdmin(botao, expandir) {
  const modulo = botao.closest('.profile-module');
  const modal = state.admin.permissionModal;
  const expansao = normalizarBuscaAr(modal.searchTerm) ? (modal.expansaoBusca ||= {}) : modal.expandedModules;
  expansao[modulo.dataset.moduleKey] = expandir;
  exibirTabelaMatrizAdmin(modulo, expandir);
}

function alternarModuloMatrizAdmin(botao) {
  definirExpansaoModuloMatrizAdmin(botao, botao.getAttribute('aria-expanded') !== 'true');
  atualizarExpansaoMatrizAdmin();
}

function renderTabelaModuloPermissoesAdmin(contexto, modulo) {
  return `
    <table class="profile-matrix" id="profile-module-${escapeAttr(modulo.chave)}" aria-label="${escapeAttr(modulo.nome)}">
      <thead>
        <tr>
          <th scope="col">Recurso</th>
          ${OPCOES_PERMISSAO_PERFIL.map(opcao => `<th scope="col">${escapeHtml(opcao.label)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${modulo.linhas.map(recurso => `
          <tr data-resource-key="${escapeAttr(recurso.chave)}" data-tree-level="${Number(recurso.nivel_hierarquia) || 0}" class="${recurso.tem_filhos ? 'is-tree-parent' : 'is-tree-leaf'}">
            <td>
              <div class="permission-tree-resource" style="--permission-tree-indent: ${Math.max(0, (Number(recurso.nivel_hierarquia) || 0) - 1) * 16}px">
                ${recurso.nivel_hierarquia ? '<span class="permission-tree-branch" aria-hidden="true"></span>' : ''}
                <strong>${escapeHtml(recurso.nivel_hierarquia ? (recurso.rotulo_recurso || recurso.nome || recurso.chave) : 'Acesso ao módulo')}</strong>
              </div>
            </td>
            ${OPCOES_PERMISSAO_PERFIL.map(opcao => renderCelulaPermissaoAdmin(contexto, recurso, opcao)).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function obterDadosPerfilModalAdmin(id = '') {
  const prefixo = id ? `perfil_${id}` : 'perfil_novo';
  const perfilAtual = id
    ? (state.admin.perfis || []).find(item => item.id === id) || {}
    : {};
  const draft = state.admin.perfilModalDraft || {};

  return {
    id,
    slug: id ? (perfilAtual.slug || '') : document.getElementById(`${prefixo}_slug`)?.value ?? draft.slug ?? '',
    nome: document.getElementById(`${prefixo}_nome`)?.value ?? (id ? perfilAtual.nome || '' : draft.nome || ''),
    descricao: document.getElementById(`${prefixo}_descricao`)?.value ?? (id ? perfilAtual.descricao || '' : draft.descricao || ''),
    nivel: String(id ? perfilAtual.nivel ?? 20 : 20),
    status: document.getElementById(`${prefixo}_status`)?.value || (id ? perfilAtual.status || 'ativo' : draft.status || 'ativo')
  };
}

function validarDadosBasicosPerfilAdmin(payload) {
  if (!String(payload.slug || '').trim()) {
    return 'Informe o identificador do perfil.';
  }

  if (!String(payload.nome || '').trim()) {
    return 'Informe o nome do perfil.';
  }

  return '';
}

async function avancarPermissoesNovoPerfilAdmin() {
  const payload = obterDadosPerfilModalAdmin('');
  const mensagemValidacao = validarDadosBasicosPerfilAdmin(payload);

  state.admin.perfilModalDraft = {
    slug: payload.slug,
    nome: payload.nome,
    descricao: payload.descricao,
    status: payload.status
  };

  if (mensagemValidacao) {
    state.admin.message = mensagemValidacao;
    renderAdministracao();
    return;
  }

  if (!pode('admin.permissoes', 'view')) {
    state.admin.message = 'Seu usuário não possui permissão para visualizar permissões de perfil.';
    renderAdministracao();
    return;
  }

  await prepararPermissoesNovoPerfilAdmin();
}

async function prepararPermissoesNovoPerfilAdmin({ skipRouteUpdate = false } = {}) {
  if (!pode('admin.permissoes', 'view')) {
    state.admin.message = 'Seu usuário não possui permissão para visualizar permissões de perfil.';
    renderAdministracao();
    return;
  }

  try {
    state.admin.loading = true;
    state.admin.message = '';
    renderAdministracao();

    if (!state.admin.recursos.length) {
      const response = await chamarApi('listAdminPermissions');

      if (!response.ok) {
        throw new Error(obterMensagemApi(response, 'Não foi possível carregar permissões do perfil.'));
      }

      state.admin.recursos = response.data.recursos || [];
      state.admin.perfis = response.data.perfis || [];
      state.admin.perfilPermissoes = response.data.permissoes || [];
    }

    const modulos = construirEstruturaPermissoesUsuario(state.admin.recursos || []);
    const expandedModules = modulos.reduce((acc, modulo) => {
      acc[modulo.chave] = state.admin.permissionModal?.expandedModules?.[modulo.chave] ?? true;
      return acc;
    }, {});
    const draftProfilePermissions = { ...(state.admin.permissionModal?.draftProfilePermissions || {}) };

    state.admin.permissionModal = {
      expandedModules,
      applying: false,
      moduleUpdating: '',
      originalEffects: state.admin.permissionModal?.originalEffects || {},
      draftEffects: state.admin.permissionModal?.draftEffects || {},
      originalProfilePermissions: {},
      draftProfilePermissions,
      dirty: Object.keys(draftProfilePermissions).length > 0,
      submitMode: ''
    };
    state.admin.perfilModalEtapa = 'permissoes';
    if (!skipRouteUpdate) atualizarRotaCadastroAdmin('perfis', '', 'permissions');
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar permissões do perfil.';
    renderAdministracao();
  }
}

async function abrirPermissoesPerfilAdmin(id, options = {}) {
  if (!pode('admin.permissoes', 'view')) {
    state.admin.message = 'Seu usuário não possui permissão para visualizar permissões de perfil.';
    renderAdministracao();
    return;
  }

  if (state.admin.perfilModalEtapa === 'dados' && state.admin.editando.perfis === id) {
    state.admin.perfilModalDraft = obterDadosPerfilModalAdmin(id);
    if (state.admin.perfilPermissoesId === id) {
      state.admin.perfilModalEtapa = 'permissoes';
      state.admin.message = '';
      atualizarRotaCadastroAdmin('perfis', id, 'permissions');
      renderAdministracao();
      return;
    }
  }
  try {
    state.admin.loading = true;
    if (!options.manterMensagem) {
      state.admin.message = '';
    }
    state.admin.perfilPermissoesId = '';
    state.admin.modalNovo = 'perfis';
    state.admin.editando.perfis = id;
    state.admin.perfilModalEtapa = 'permissoes';
    if (!options.skipRouteUpdate) atualizarRotaCadastroAdmin('perfis', id, 'permissions');
    renderAdministracao();

    if (!state.admin.recursos.length || !state.admin.perfilPermissoes.length) {
      const response = await chamarApi('listAdminPermissions');

      if (!response.ok) {
        throw new Error(obterMensagemApi(response, 'Não foi possível carregar permissões do perfil.'));
      }

      state.admin.recursos = response.data.recursos || [];
      state.admin.perfis = response.data.perfis || [];
      state.admin.perfilPermissoes = response.data.permissoes || [];
    }

    const modulos = construirEstruturaPermissoesUsuario(state.admin.recursos || []);
    const expandedModules = modulos.reduce((acc, modulo) => {
      acc[modulo.chave] = state.admin.permissionModal?.expandedModules?.[modulo.chave] ?? true;
      return acc;
    }, {});
    state.admin.perfilPermissoesId = id;
    const originalProfilePermissions = mapearPermissoesPerfilPorChaveSimples(state.admin.perfilPermissoes || [], id);

    state.admin.permissionModal = {
      expandedModules,
      applying: false,
      moduleUpdating: '',
      originalEffects: state.admin.permissionModal?.originalEffects || {},
      draftEffects: state.admin.permissionModal?.draftEffects || {},
      originalProfilePermissions,
      draftProfilePermissions: { ...originalProfilePermissions },
      dirty: false,
      submitMode: ''
    };
    if (options.messageSuccess) {
      state.admin.message = options.messageSuccess;
    }
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar permissões do perfil.';
    renderAdministracao();
  }
}

function fecharPermissoesPerfilAdmin() {
  voltarEtapaModalPerfilAdmin();
}

function voltarEtapaModalPerfilAdmin() {
  const criandoPerfil = state.admin.modalNovo === 'perfis' && !state.admin.editando.perfis;

  state.admin.perfilModalEtapa = 'dados';
  const modo = pode('admin.perfis', 'update') ? 'edit' : 'view';
  atualizarRotaCadastroAdmin('perfis', criandoPerfil ? '' : state.admin.editando.perfis, criandoPerfil ? 'novo' : modo);

  state.admin.message = '';
  renderAdministracao();
}

function alternarCheckboxPermissaoPerfil(campo) {
  const modal = state.admin.permissionModal;
  if (campo.disabled || modal.applying) return;
  const recursoChave = campo.closest('tr').dataset.resourceKey;
  const acoesTecnicas = obterAcoesTecnicasPermissaoPerfil(recursoChave, campo.dataset.permissionGroup);

  acoesTecnicas.forEach(acaoTecnica => {
    const chave = `${recursoChave}:${acaoTecnica}`;
    if (campo.checked) modal.draftProfilePermissions[chave] = true;
    else delete modal.draftProfilePermissions[chave];
  });

  // Atualiza só o módulo e o rodapé, preservando foco e rolagem da matriz.
  campo.classList.remove('is-mixed');
  campo.removeAttribute('aria-checked');
  atualizarRodapeMatrizAdmin(campo, !state.admin.editando.perfis, false);
}

function aplicarLoteModuloPermissoesPerfil(perfilId, moduloChave, permitido) {
  const modulos = construirEstruturaPermissoesUsuario(state.admin.recursos || []);
  const modulo = modulos.find(item => item.chave === moduloChave);

  if (!modulo) return;

  const draftPermissions = { ...(state.admin.permissionModal.draftProfilePermissions || {}) };

  modulo.linhas.forEach(recurso => {
    obterTodasAcoesTecnicasPermissaoPerfil(recurso.chave).forEach(acao => {
      const chave = `${recurso.chave}:${acao}`;

      if (permitido) {
        draftPermissions[chave] = true;
      } else {
        delete draftPermissions[chave];
      }
    });
  });

  state.admin.permissionModal.draftProfilePermissions = draftPermissions;
  state.admin.permissionModal.dirty = verificarAlteracoesPermissoesPerfil(
    state.admin.permissionModal.originalProfilePermissions,
    draftPermissions
  );

  renderAdministracao();
}

function alternarTodosModulosMatrizAdmin(expandir) {
  document.querySelectorAll('.profile-module:not([hidden]) .profile-toggle').forEach(botao => {
    definirExpansaoModuloMatrizAdmin(botao, expandir);
  });
  atualizarExpansaoMatrizAdmin();
}

function aplicarLoteGlobalPermissoesPerfil(perfilId, permitido) {
  const modulos = construirEstruturaPermissoesUsuario(state.admin.recursos || []);
  const draftPermissions = { ...(state.admin.permissionModal.draftProfilePermissions || {}) };

  modulos.forEach(modulo => {
    modulo.linhas.forEach(recurso => {
      obterTodasAcoesTecnicasPermissaoPerfil(recurso.chave).forEach(acao => {
        const chave = `${recurso.chave}:${acao}`;

        if (permitido) {
          draftPermissions[chave] = true;
        } else {
          delete draftPermissions[chave];
        }
      });
    });
  });

  state.admin.permissionModal.draftProfilePermissions = draftPermissions;
  state.admin.permissionModal.dirty = verificarAlteracoesPermissoesPerfil(
    state.admin.permissionModal.originalProfilePermissions,
    draftPermissions
  );

  renderAdministracao();
}

async function salvarPermissoesPerfilAdmin(perfilId, fecharAoSalvar = false) {
  if (!pode('admin.permissoes', 'update') || state.admin.perfilPermissoesId !== perfilId || state.admin.permissionModal.applying) return;
  const originalPermissions = state.admin.permissionModal.originalProfilePermissions || {};
  const draftPermissions = state.admin.permissionModal.draftProfilePermissions || {};
  const chaves = new Set([
    ...Object.keys(originalPermissions),
    ...Object.keys(draftPermissions)
  ]);

  const alteracoes = Array.from(chaves)
    .map(chave => {
      const [recurso_chave, acao] = chave.split(':');
      return {
        recurso_chave,
        acao,
        anterior: Boolean(originalPermissions[chave]),
        proximo: Boolean(draftPermissions[chave])
      };
    })
    .filter(item => item.anterior !== item.proximo);

  if (!alteracoes.length) {
    state.admin.permissionModal.dirty = false;
    renderAdministracao();
    return;
  }

  try {
    state.admin.permissionModal.applying = true;
    state.admin.permissionModal.submitMode = fecharAoSalvar ? 'close' : 'save';
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('saveAdminProfilePermissionsBatch', {
      perfil_id: perfilId,
      alteracoes: alteracoes.map(item => ({
        recurso_chave: item.recurso_chave,
        acao: item.acao,
        permitido: item.proximo
      }))
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar permissões do perfil.'));
    }

    await carregarPermissoesAdmin();

    if (fecharAoSalvar) {
      state.admin.message = 'Permissões do perfil atualizadas.';
      state.admin.perfilModalEtapa = 'dados';
      state.admin.perfilPermissoesId = '';
      atualizarRotaCadastroAdmin('perfis', perfilId, 'edit');
      renderAdministracao();
      return;
    }

    await abrirPermissoesPerfilAdmin(perfilId, {
      skipRouteUpdate: true,
      manterMensagem: true,
      messageSuccess: 'Permissões do perfil atualizadas.'
    });
  } catch (erro) {
    state.admin.permissionModal.applying = false;
    state.admin.permissionModal.submitMode = '';
    state.admin.message = erro.message || 'Erro ao salvar permissões do perfil.';
    renderAdministracao();
  }
}

function obterRotuloConfig(chave) {
  const rotulos = {
    nome_sistema: 'Nome do sistema',
    subtitulo_sistema: 'Subtítulo',
    cor_principal: 'Cor principal',
    cor_secundaria: 'Cor secundária',
    cor_destaque: 'Cor de destaque',
    modo_visual_padrao: 'Modo visual padrão',
    exibir_logo: 'Exibir logo',
    logo_file_id: 'Arquivo da logo',
    logo_url: 'URL da logo',
    drive_folder_id: 'Pasta do Drive',
    drive_folder_name: 'Nome da pasta',
    limite_favoritos: 'Links rápidos',
    retencao_historico_meses: 'Retenção do histórico',
    janela_aniversarios_dias: 'Janela de aniversários',
    limite_aniversariantes: 'Máximo de aniversariantes',
    limite_avisos: 'Máximo de avisos',
    ar_produtos_spreadsheet_id: 'Planilha de produtos AR',
    ar_produtos_sheet_name: 'Aba de produtos AR',
    ar_url_base_padrao: 'URL base padrão',
    ar_link_com_desconto_template: 'Template com desconto',
    ar_link_sem_desconto_template: 'Template sem desconto',
    ar_link_templates_json: 'Templates em lote'
  };

  return rotulos[chave] || chave;
}

function renderCrudAdmin(entidade, titulo, subtitulo) {
  const records = state.admin[entidade] || [];
  const resumo = obterResumoRegistros(records);

  return `
    <section class="admin-panel">
      <div class="admin-panel-header">
        <div>
          <h2>${escapeHtml(titulo)}</h2>
          <p>${escapeHtml(subtitulo)} ${resumo.total} registros · ${resumo.ativos} ativos · ${resumo.inativos} inativos</p>
        </div>
      </div>

      ${state.admin.message ? `<p class="admin-message">${escapeHtml(state.admin.message)}</p>` : ''}

      <div class="crud-filters" role="group" aria-label="Filtro de status">
        ${renderFiltroAdmin(entidade, 'todos', 'Todos')}
        ${renderFiltroAdmin(entidade, 'ativo', 'Ativos')}
        ${renderFiltroAdmin(entidade, 'inativo', 'Inativos')}
      </div>

      <button class="add-small-btn" type="button" onclick="abrirModalNovoRegistro('${entidade}')">+ Adicionar</button>

      ${state.admin.loading ? renderHubLoading('Carregando registros...') : renderRegistrosAdmin(entidade, records)}
      ${renderModalNovoRegistro(entidade)}
    </section>
  `;
}

function atualizarRotaCadastroAdmin(entidade, id = '', modo = 'novo', { replace = false } = {}) {
  const rotas = {
    categorias: 'cadastros/categorias',
    grupos: 'cadastros/grupos',
    usuarios: 'cadastros/usuarios',
    perfis: 'cadastros/perfis',
    'parceiros-indicacao': 'cadastros/parceiros-indicacao'
  };
  if (!rotas[entidade]) return;

  const sufixo = id
    ? `${encodeURIComponent(id)}/${modo === 'permissions' ? 'permissoes' : modo === 'edit' ? 'editar' : 'visualizar'}`
    : modo === 'permissions' ? 'novo/permissoes' : 'novo';
  const url = new URL(window.location.href);
  url.pathname = `${montarCaminhoHub('administracao').replace(/\/+$/g, '')}/${rotas[entidade]}/${sufixo}`;
  url.hash = '';
  if (replace) window.history.replaceState({}, '', url);
  else window.history.pushState({}, '', url);
}

function restaurarRotaCadastroAdmin(entidade, { replace = false } = {}) {
  const rotas = {
    categorias: 'cadastros/categorias',
    grupos: 'cadastros/grupos',
    usuarios: 'cadastros/usuarios',
    perfis: 'cadastros/perfis',
    'parceiros-indicacao': 'cadastros/parceiros-indicacao'
  };
  if (!rotas[entidade]) return;

  const url = new URL(window.location.href);
  url.pathname = `${montarCaminhoHub('administracao').replace(/\/+$/g, '')}/${rotas[entidade]}`;
  url.hash = '';
  if (replace) window.history.replaceState({}, '', url);
  else window.history.pushState({}, '', url);
}

function renderRegistrosAdmin(entidade, records) {
  const filtrados = filtrarRegistrosAdmin(entidade, records);

  if (!filtrados.length) {
    return '<p class="quick-link-empty">Nenhum registro cadastrado.</p>';
  }

  return `
    <div class="crud-list">
      <div class="crud-header">
        <span>Nome</span>
        <span>Descrição</span>
        <span>Status</span>
        <span>Ação</span>
      </div>
      ${filtrados.map(record => renderRegistroAdmin(entidade, record)).join('')}
    </div>
  `;
}

function renderRegistroAdmin(entidade, record) {
  const id = escapeAttr(record.id || '');
  const prefixo = `${entidade}_${id}`;
  const editando = state.admin.editando[entidade] === record.id;
  const disabled = editando ? '' : 'disabled';

  return `
    <article class="crud-row ${editando ? 'editing' : ''}">
      <input id="${prefixo}_nome" class="config-input" type="text" value="${escapeAttr(record.nome || '')}" placeholder="Nome" aria-label="Nome" ${disabled}>
      <input id="${prefixo}_descricao" class="config-input" type="text" value="${escapeAttr(record.descricao || '')}" placeholder="Descrição" aria-label="Descrição" ${disabled}>
      <select id="${prefixo}_status" class="config-input status-${escapeAttr(record.status || 'inativo')}" aria-label="Status de ${escapeAttr(record.nome || 'registro')}" ${disabled}>
        <option value="ativo" ${record.status === 'ativo' ? 'selected' : ''}>Ativo</option>
        <option value="inativo" ${record.status === 'inativo' ? 'selected' : ''}>Inativo</option>
      </select>
      <div class="crud-actions">
        ${editando
          ? `<button class="save-btn" type="button" onclick="salvarRegistroAdmin('${entidade}', '${id}')">Salvar</button>`
          : `<button class="icon-btn" type="button" onclick="editarRegistroAdmin('${entidade}', '${id}')" title="Editar" aria-label="Editar ${escapeAttr(record.nome || 'registro')}">✎</button>`
        }
      </div>
    </article>
  `;
}

function renderFiltroAdmin(entidade, filtro, label) {
  const ativo = state.admin.filtros[entidade] === filtro;

  return `
    <button class="filter-btn ${ativo ? 'active' : ''}" type="button" onclick="filtrarAdmin('${entidade}', '${filtro}')">
      ${escapeHtml(label)}
    </button>
  `;
}

function renderModalNovoRegistro(entidade) {
  if (state.admin.modalNovo !== entidade) {
    return '';
  }

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Adicionar registro">
      <section class="small-modal">
        <div class="small-modal-header">
          <h3>Adicionar ${entidade === 'categorias' ? 'categoria' : 'grupo'}</h3>
          <button class="icon-btn" type="button" onclick="fecharModalNovoRegistro()" title="Fechar" aria-label="Fechar">×</button>
        </div>

        <label>
          <span>Nome</span>
          <input id="${entidade}_novo_nome" class="config-input" type="text">
        </label>

        <label>
          <span>Descrição</span>
          <input id="${entidade}_novo_descricao" class="config-input" type="text">
        </label>

        <label>
          <span>Status</span>
          <select id="${entidade}_novo_status" class="config-input">
            <option value="ativo">ativo</option>
            <option value="inativo">inativo</option>
          </select>
        </label>

        <div class="small-modal-actions">
          <button class="secondary-btn" type="button" onclick="fecharModalNovoRegistro()">Cancelar</button>
          <button class="save-btn" type="button" onclick="salvarRegistroAdmin('${entidade}', '')">Salvar</button>
        </div>
      </section>
    </div>
  `;
}

function abrirModalNovoRegistro(entidade) {
  if (entidade === 'usuarios') {
    abrirModalUsuarioAdmin('');
    return;
  }

  if (entidade === 'perfis') {
    state.admin.message = '';
    state.admin.editando.perfis = '';
    state.admin.perfilModalEtapa = 'dados';
    state.admin.perfilModalDraft = {
      slug: '',
      nome: '',
      descricao: '',
      status: 'ativo'
    };
    state.admin.permissionModal = {
      expandedModules: state.admin.permissionModal?.expandedModules || {},
      applying: false,
      moduleUpdating: '',
      originalEffects: state.admin.permissionModal?.originalEffects || {},
      draftEffects: state.admin.permissionModal?.draftEffects || {},
      originalProfilePermissions: {},
      draftProfilePermissions: {},
      dirty: false,
      submitMode: ''
    };
  }

  state.admin.modalNovo = entidade;
  atualizarRotaCadastroAdmin(entidade);
  renderAdministracao();
}

function fecharModalNovoRegistro() {
  const entidade = state.admin.modalNovo || (state.admin.editando.usuarios ? 'usuarios' : '');
  restaurarRotaCadastroAdmin(entidade);
  resetarFluxoModalUsuarioAdmin(true);
}

function abrirModalUsuarioAdmin(id = '') {
  const modo = id ? (pode('admin.usuarios', 'update') ? 'edit' : 'view') : 'novo';
  atualizarRotaCadastroAdmin('usuarios', id, modo);
  resetarFluxoModalUsuarioAdmin(false);
  state.admin.modalNovo = 'usuarios';
  state.admin.editando.usuarios = id;
  state.admin.message = '';
  renderAdministracao();
}

function voltarEtapaModalUsuarioAdmin() {
  state.admin.message = '';
  state.admin.usuarioModalEtapa = 'dados';
  const id = state.admin.editando.usuarios || '';
  if (id) {
    atualizarRotaCadastroAdmin('usuarios', id, pode('admin.usuarios', 'update') ? 'edit' : 'view');
  }
  renderAdministracao();
}

function gerarSenhaAleatoriaAdmin(tamanho = 14) {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?';
  const array = new Uint32Array(tamanho);
  crypto.getRandomValues(array);
  return Array.from(array, numero => caracteres[numero % caracteres.length]).join('');
}

async function gerarSenhaTemporariaUsuarioAdmin() {
  const usuarioId = state.admin.editando.usuarios || '';
  if (!usuarioId || !pode('admin.usuarios', 'update') || state.admin.credencialModal.sincronizando) return;

  const senhaTemporaria = gerarSenhaAleatoriaAdmin();
  state.admin.credencialModal = {
    senhaTemporaria,
    senhaCopiada: false,
    sincronizando: true
  };
  renderAdministracao();

  try {
    const response = await chamarApi('setAdminUserPassword', { id: usuarioId, password: senhaTemporaria });
    if (state.admin.editando.usuarios !== usuarioId) return;
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível sincronizar a senha com o Supabase.'));
    state.admin.credencialModal.sincronizando = false;
    state.admin.message = 'Senha provisória sincronizada. O usuário deverá alterá-la no próximo acesso.';
    renderAdministracao();
  } catch (erro) {
    if (state.admin.editando.usuarios !== usuarioId) return;
    state.admin.credencialModal = { senhaTemporaria: '', senhaCopiada: false, sincronizando: false };
    state.admin.message = erro.message || 'Não foi possível sincronizar a senha com o Supabase.';
    renderAdministracao();
  }
}

async function copiarSenhaTemporariaUsuarioAdmin() {
  const senha = state.admin.credencialModal?.senhaTemporaria || '';

  if (!senha) {
    return;
  }

  try {
    await navigator.clipboard.writeText(senha);
    state.admin.credencialModal.senhaCopiada = true;
    renderAdministracao();
  } catch (erro) {
    state.admin.message = 'Não foi possível copiar a senha provisória.';
    renderAdministracao();
  }
}

function obterResumoRegistros(records) {
  return records.reduce((acc, record) => {
    acc.total += 1;

    if (record.status === 'ativo') {
      acc.ativos += 1;
    } else {
      acc.inativos += 1;
    }

    return acc;
  }, {
    total: 0,
    ativos: 0,
    inativos: 0
  });
}

function filtrarRegistrosAdmin(entidade, records) {
  const filtro = state.admin.filtros[entidade] || 'todos';

  if (filtro === 'todos') {
    return records;
  }

  return records.filter(record => record.status === filtro);
}

function filtrarAdmin(entidade, filtro) {
  state.admin.filtros[entidade] = filtro;
  if (Object.prototype.hasOwnProperty.call(state.admin.editando, entidade)) {
    state.admin.editando[entidade] = '';
  }
  renderAdministracao();
}

function editarRegistroAdmin(entidade, id) {
  state.admin.editando[entidade] = id;
  atualizarRotaCadastroAdmin(entidade, id, 'edit');
  renderAdministracao();
}

async function carregarRegistrosAdmin(entidade) {
  state.admin.loading = true;
  renderAdministracao();

  try {
    const response = await chamarApi('listAdminRecords', {
      entidade
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar registros.'));
    }

    state.admin[entidade] = response.data.records || [];
    state.admin.editando[entidade] = '';
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar registros.';
    renderAdministracao();
  }
}

async function carregarParceirosIndicacaoAdmin(preservarMensagem = false) {
  state.admin.loading = true;
  if (!preservarMensagem) {
    state.admin.message = '';
  }
  renderAdministracao();

  try {
    const response = await chamarApi('listAdminPartners');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar parceiros.'));
    }

    state.admin.parceirosIndicacao = response.data.records || [];
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar parceiros.';
    renderAdministracao();
  }
}

function formatarTelefoneHub(valor = '') {
  const raw = String(valor || '').trim();
  const internacional = raw.startsWith('+');
  const digitos = raw.replace(/\D/g, '').slice(0, internacional ? 15 : 11);
  const nacional = (numero) => {
    if (numero.length <= 10) return numero.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2');
    return numero.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');
  };
  if (!internacional) return nacional(digitos);
  if (digitos.startsWith('55')) return `+55 ${nacional(digitos.slice(2))}`.trim();
  if (digitos.startsWith('1')) return `+1 ${digitos.length > 1 ? `(${digitos.slice(1, 4)}${digitos.length >= 4 ? ') ' : ''}${digitos.slice(4, 7)}${digitos.length >= 7 ? '-' : ''}${digitos.slice(7)}` : ''}`.trim();
  return `+${digitos}`;
}

window.formatarTelefoneHub = formatarTelefoneHub;

let parceirosIndicacaoCompartilhadoPromise = null;

async function carregarParceirosIndicacaoCompartilhado() {
  if (state.admin.parceirosIndicacao?.length) return state.admin.parceirosIndicacao;
  if (parceirosIndicacaoCompartilhadoPromise) return parceirosIndicacaoCompartilhadoPromise;

  parceirosIndicacaoCompartilhadoPromise = chamarApi('listAdminPartners')
    .then(response => {
      if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar parceiros.'));
      state.admin.parceirosIndicacao = response.data.records || [];
      window.dispatchEvent(new CustomEvent('hub-parceiros-indicacao-atualizados'));
      return state.admin.parceirosIndicacao;
    })
    .finally(() => {
      parceirosIndicacaoCompartilhadoPromise = null;
    });

  return parceirosIndicacaoCompartilhadoPromise;
}

async function carregarModulosAdmin(preservarMensagem = false) {
  state.admin.loading = true;
  state.admin.moduloAtualizando = '';

  if (!preservarMensagem) {
    state.admin.message = '';
  }

  renderAdministracao();

  try {
    const response = await chamarApi('listAdminModules');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar módulos.'));
    }

    state.admin.modulos = response.data.modules || [];
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar módulos.';
    renderAdministracao();
  }
}

async function carregarUsuariosAdmin() {
  state.admin.loading = true;
  state.admin.message = '';
  renderAdministracao();

  try {
    const [usuariosResponse, perfisResponse] = await Promise.all([
      chamarApi('listAdminUsers'),
      chamarApi('listAdminProfiles')
    ]);

    if (!usuariosResponse.ok) {
      throw new Error(obterMensagemApi(usuariosResponse, 'Não foi possível carregar usuários.'));
    }

    if (!perfisResponse.ok) {
      throw new Error(obterMensagemApi(perfisResponse, 'Não foi possível carregar perfis.'));
    }

    state.admin.usuarios = usuariosResponse.data.records || [];
    state.admin.perfis = perfisResponse.data.records || [];
    state.admin.perfilPermissoes = perfisResponse.data.permissoes || [];
    state.admin.loading = false;
    renderAdministracao();
    return true;
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar usuários.';
    renderAdministracao();
    return false;
  }
}

async function atualizarResumoUsuariosAdmin() {
  const response = await chamarApi('listAdminUsers');

  if (!response.ok) {
    throw new Error(obterMensagemApi(response, 'Não foi possível atualizar os usuários.'));
  }

  state.admin.usuarios = response.data.records || [];
}

function editarUsuarioAdmin(id) {
  abrirModalUsuarioAdmin(id);
}

function definirFormularioUsuarioSalvando(form, salvando) {
  if (!form) return;

  form.setAttribute('aria-busy', salvando ? 'true' : 'false');
  const controles = Array.from(form.querySelectorAll('input, select, button'));
  controles.push(...form.closest('.profiles').querySelectorAll('.profile-heading button, .profile-tabs button'));

  controles.forEach(controle => {
    if (salvando) {
      controle.dataset.adminUserDisabledBeforeSave = String(controle.disabled);
      controle.disabled = true;
    } else if (controle.dataset.adminUserDisabledBeforeSave !== undefined) {
      controle.disabled = controle.dataset.adminUserDisabledBeforeSave === 'true';
      delete controle.dataset.adminUserDisabledBeforeSave;
    }
  });

  const botaoSalvar = form.querySelector('[data-admin-user-submit]');
  if (botaoSalvar) botaoSalvar.textContent = salvando ? 'Salvando...' : 'Salvar usuário';
}

async function salvarUsuarioAdmin(event, id) {
  event?.preventDefault?.();
  if (!pode('admin.usuarios', id ? 'update' : 'create') || state.admin.loading || state.admin.credencialModal.sincronizando) return;
  const prefixo = id ? `usuario_${id}` : 'usuario_novo';
  const form = document.getElementById(`${prefixo}_form`);
  if (!form?.reportValidity()) return;

  const mensagemErro = form.querySelector('[data-admin-user-form-error]');
  if (mensagemErro) {
    mensagemErro.textContent = '';
    mensagemErro.hidden = true;
  }

  guardarDadosUsuarioAdmin(form);
  const payload = { ...state.admin.usuarioDraft, password: state.admin.credencialModal.senhaTemporaria || '' };

  try {
    state.admin.loading = true;
    state.admin.message = '';
    definirFormularioUsuarioSalvando(form, true);

    const response = await chamarApi('saveAdminUser', payload);

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar o usuário.'));
    }

    if (id && state.admin.permissionModal.dirty) {
      await atualizarResumoUsuariosAdmin();
      state.admin.usuarioDraft = null;
      state.admin.loading = false;
      state.admin.message = 'Cadastro salvo. As permissões adicionais ainda têm alterações pendentes.';
      renderAdministracao();
      return;
    }
    restaurarRotaCadastroAdmin('usuarios');
    resetarFluxoModalUsuarioAdmin(false);
    const senhaProvisoria = response.data?.temporary_password || '';
    const usuariosCarregados = await carregarUsuariosAdmin();
    if (!usuariosCarregados) return;

    state.admin.message = senhaProvisoria
      ? `Usuário salvo. Senha provisória: ${senhaProvisoria}`
      : 'Usuário salvo e sincronizado com o Supabase Auth.';
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    const mensagem = erro.message || 'Erro ao salvar usuário.';
    if (mensagemErro && form.isConnected) {
      mensagemErro.textContent = mensagem;
      mensagemErro.hidden = false;
      definirFormularioUsuarioSalvando(form, false);
    } else {
      state.admin.message = mensagem;
      renderAdministracao();
    }
  }
}

async function excluirUsuarioAdmin(id) {
  if (!pode('admin.usuarios', 'delete')) {
    state.admin.message = 'Seu usuário não possui permissão para excluir usuários.';
    renderAdministracao();
    return;
  }

  const usuario = (state.admin.usuarios || []).find(item => item.id === id);
  if (!usuario) {
    state.admin.message = 'Usuário não encontrado na lista atual.';
    renderAdministracao();
    return;
  }

  if (usuario.id === state.usuario?.id) {
    state.admin.message = 'Não é possível excluir o próprio usuário.';
    renderAdministracao();
    return;
  }

  const identificacao = [usuario.nome, usuario.email].filter(Boolean).join(' · ');
  if (!window.confirm(`Excluir definitivamente ${identificacao}? A conta do Supabase Auth e o cadastro do Hub serão removidos. Registros históricos vinculados podem impedir a exclusão.`)) {
    return;
  }

  const formularioUsuario = document.getElementById(`usuario_${id}_form`);
  const botaoExcluir = formularioUsuario?.querySelector('[data-admin-user-delete]');
  try {
    state.admin.loading = true;
    state.admin.message = '';
    if (formularioUsuario) {
      definirFormularioUsuarioSalvando(formularioUsuario, true);
      if (botaoExcluir) botaoExcluir.textContent = 'Excluindo...';
    } else {
      renderAdministracao();
    }

    const response = await chamarApi('deleteAdminUser', { id });
    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível excluir o usuário.'));
    }

    if (formularioUsuario?.isConnected) {
      fecharModalNovoRegistro();
    }

    const usuariosCarregados = await carregarUsuariosAdmin();
    if (!usuariosCarregados) return;

    state.admin.message = response.data?.auth_deleted === false
      ? 'Cadastro removido do Hub, mas não foi possível excluir a conta do Supabase Auth. Verifique a conta no Supabase.'
      : response.data?.auth_deleted === true
        ? `Usuário ${usuario.nome || usuario.email || ''} excluído do Hub e do Supabase Auth.`
        : `Usuário ${usuario.nome || usuario.email || ''} excluído do Hub.`;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    const mensagem = erro.message || 'Erro ao excluir usuário.';
    if (formularioUsuario?.isConnected) {
      const mensagemErro = formularioUsuario.querySelector('[data-admin-user-form-error]');
      if (mensagemErro) {
        mensagemErro.textContent = mensagem;
        mensagemErro.hidden = false;
      }
      definirFormularioUsuarioSalvando(formularioUsuario, false);
      if (botaoExcluir) botaoExcluir.textContent = 'Excluir usuário';
    } else {
      state.admin.message = mensagem;
      renderAdministracao();
    }
  }
}

async function abrirPermissoesUsuarioAdmin(id, options = {}) {
  if (!pode('admin.usuarios', 'manage_permissions')) {
    state.admin.message = 'Seu usuário não possui permissão para alterar permissões individuais.';
    renderAdministracao();
    return;
  }

  const admin = state.admin;
  if (!id || !admin.usuarios.some(item => item.id === id)) {
    admin.message = 'Usuário não encontrado.';
    renderAdministracao();
    return;
  }
  if (admin.editando.usuarios !== id) resetarFluxoModalUsuarioAdmin(false);
  const retomar = !options.skipRouteUpdate && admin.usuarioPermissoesId === id;
  state.admin.modalNovo = 'usuarios';
  state.admin.editando.usuarios = id;
  state.admin.usuarioModalEtapa = 'permissoes';
  if (!options.skipRouteUpdate) {
    atualizarRotaCadastroAdmin('usuarios', id, 'permissions');
  }

  if (retomar) {
    admin.message = '';
    renderAdministracao();
    return;
  }
  const telaAtual = () => admin.aba === 'usuarios' && admin.editando.usuarios === id && admin.usuarioModalEtapa === 'permissoes';
  try {
    state.admin.loading = true;
    if (!options.manterMensagem) {
      state.admin.message = '';
    }
    state.admin.usuarioPermissoesId = '';
    renderAdministracao();

    const chamadas = [
      chamarApi('listAdminUserPermissions', {
        usuario_id: id
      })
    ];

    const precisaCarregarPerfis = !state.admin.perfilPermissoes.length;

    if (precisaCarregarPerfis) {
      chamadas.push(chamarApi('listAdminPermissions'));
    }

    const [response, responsePerfis] = await Promise.all(chamadas);
    if (!telaAtual()) return;

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar permissões individuais.'));
    }

    if (responsePerfis && !responsePerfis.ok) {
      throw new Error(obterMensagemApi(responsePerfis, 'Não foi possível carregar permissões de perfil.'));
    }

    const recursos = response.data.recursos || [];
    const modulos = construirEstruturaPermissoesUsuario(recursos);
    const expandedModules = modulos.reduce((acc, modulo) => {
      acc[modulo.chave] = state.admin.permissionModal?.expandedModules?.[modulo.chave] ?? true;
      return acc;
    }, {});
    const originalEffects = mapearPermissoesUsuarioPorChave(response.data.permissoes || []);

    state.admin.usuarioPermissoesId = id;
    state.admin.recursos = recursos;
    state.admin.usuarioPermissoes = response.data.permissoes || [];
    if (responsePerfis) {
      state.admin.perfilPermissoes = responsePerfis.data.permissoes || [];
    }
    state.admin.permissionModal = {
      expandedModules,
      searchTerm: state.admin.permissionModal.searchTerm || '',
      applying: false,
      moduleUpdating: '',
      originalEffects,
      draftEffects: { ...originalEffects },
      originalProfilePermissions: state.admin.permissionModal?.originalProfilePermissions || {},
      draftProfilePermissions: state.admin.permissionModal?.draftProfilePermissions || {},
      dirty: false,
      submitMode: ''
    };
    state.admin.modalNovo = 'usuarios';
    state.admin.editando.usuarios = id;
    state.admin.usuarioModalEtapa = 'permissoes';
    if (options.messageSuccess) {
      state.admin.message = options.messageSuccess;
    }
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    if (!telaAtual()) return;
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar permissões individuais.';
    renderAdministracao();
  }
}

function fecharPermissoesUsuarioAdmin() {
  voltarEtapaModalUsuarioAdmin();
}

function aplicarLoteModuloPermissoesUsuario(usuarioId, moduloChave, efeito) {
  if (!podeGerenciarPermissoesUsuarioAdmin(usuarioId)) return;
  const modulos = construirEstruturaPermissoesUsuario(state.admin.recursos || []);
  const modulo = modulos.find(item => item.chave === moduloChave);

  if (!modulo) {
    return;
  }

  const draftEffects = { ...(state.admin.permissionModal.draftEffects || {}) };

  modulo.linhas.forEach(recurso => {
    obterAcoesDisponiveisRecurso(recurso).forEach(acao => {
      draftEffects[`${recurso.chave}:${acao}`] = efeito;
    });
  });

  state.admin.permissionModal.draftEffects = draftEffects;
  state.admin.permissionModal.dirty = verificarAlteracoesPermissoesUsuario(
    state.admin.permissionModal.originalEffects,
    draftEffects
  );
  renderAdministracao();
}

function aplicarLoteGlobalPermissoesUsuario(usuarioId, efeito) {
  if (!podeGerenciarPermissoesUsuarioAdmin(usuarioId)) return;
  const modulos = construirEstruturaPermissoesUsuario(state.admin.recursos || []);
  const draftEffects = { ...(state.admin.permissionModal.draftEffects || {}) };

  modulos.forEach(modulo => {
    modulo.linhas.forEach(recurso => {
      obterAcoesDisponiveisRecurso(recurso).forEach(acao => {
        draftEffects[`${recurso.chave}:${acao}`] = efeito;
      });
    });
  });

  state.admin.permissionModal.draftEffects = draftEffects;
  state.admin.permissionModal.dirty = verificarAlteracoesPermissoesUsuario(
    state.admin.permissionModal.originalEffects,
    draftEffects
  );
  renderAdministracao();
}

async function salvarPermissoesUsuarioAdmin(usuarioId, fecharAoSalvar = false) {
  if (!podeGerenciarPermissoesUsuarioAdmin(usuarioId)) return;
  const originalEffects = state.admin.permissionModal.originalEffects || {};
  const draftEffects = state.admin.permissionModal.draftEffects || {};
  const chaves = new Set([
    ...Object.keys(originalEffects),
    ...Object.keys(draftEffects)
  ]);
  const alteracoes = Array.from(chaves)
    .map(chave => {
      const [recurso_chave, acao] = chave.split(':');
      return {
        recurso_chave,
        acao,
        anterior: originalEffects[chave] || '',
        proximo: draftEffects[chave] || ''
      };
    })
    .filter(item => item.anterior !== item.proximo);

  if (!alteracoes.length) {
    return;
  }

  try {
    state.admin.permissionModal.applying = true;
    state.admin.message = '';
    state.admin.permissionModal.submitMode = fecharAoSalvar ? 'close' : 'stay';
    renderAdministracao();

    const response = await chamarApi('saveAdminUserPermissionsBatch', {
      usuario_id: usuarioId,
      alteracoes: alteracoes.map(item => ({
        recurso_chave: item.recurso_chave,
        acao: item.acao,
        efeito: item.proximo
      }))
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar as permissões adicionais.'));
    }

    await atualizarResumoUsuariosAdmin();
    if (fecharAoSalvar) {
      state.admin.message = 'Permissões adicionais atualizadas.';
      restaurarRotaCadastroAdmin('usuarios');
      resetarFluxoModalUsuarioAdmin(false);
      renderAdministracao();
      return;
    }

    await abrirPermissoesUsuarioAdmin(usuarioId, {
      manterMensagem: true,
      skipRouteUpdate: true,
      messageSuccess: 'Permissões adicionais atualizadas.'
    });
  } catch (erro) {
    state.admin.permissionModal.applying = false;
    state.admin.permissionModal.submitMode = '';
    state.admin.message = erro.message || 'Erro ao salvar permissões adicionais.';
    renderAdministracao();
  }
}

async function carregarPerfisAdmin(mensagem = '') {
  state.admin.loading = true;
  state.admin.message = mensagem;
  renderAdministracao();

  try {
    const response = await chamarApi('listAdminProfiles');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar perfis.'));
    }

    state.admin.perfis = response.data.records || [];
    if (Array.isArray(response.data.permissoes)) {
      state.admin.perfilPermissoes = response.data.permissoes;
    }
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar perfis.';
    renderAdministracao();
  }
}

function editarPerfilAdmin(id) {
  if (!pode('admin.perfis', 'update') && !pode('admin.permissoes', 'view')) {
    state.admin.message = 'Seu usuário não possui acesso para visualizar este perfil.';
    renderAdministracao();
    return;
  }
  const perfil = (state.admin.perfis || []).find(item => item.id === id) || {};

  state.admin.editando.perfis = id;
  state.admin.modalNovo = 'perfis';
  state.admin.perfilModalEtapa = 'dados';
  state.admin.perfilModalDraft = {
    id,
    slug: perfil.slug || '',
    nome: perfil.nome || '',
    descricao: perfil.descricao || '',
    status: perfil.status || 'ativo'
  };
  state.admin.message = '';
  atualizarRotaCadastroAdmin('perfis', id, pode('admin.perfis', 'update') ? 'edit' : 'view');
  renderAdministracao();
}

async function salvarPerfilAdmin(id) {
  if (!pode('admin.perfis', 'update') || state.admin.editando.perfis !== id || state.admin.loading) return;
  const payload = obterDadosPerfilModalAdmin(id);
  state.admin.perfilModalDraft = payload;
  const mensagemValidacao = validarDadosBasicosPerfilAdmin(payload);

  if (mensagemValidacao) {
    state.admin.message = mensagemValidacao;
    renderAdministracao();
    return;
  }

  try {
    state.admin.loading = true;
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('saveAdminProfile', payload);

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar o perfil.'));
    }

    if (state.admin.permissionModal.dirty) {
      Object.assign(state.admin.perfis.find(item => item.id === id), payload);
      state.admin.loading = false;
      state.admin.message = 'Perfil salvo. As permissões ainda têm alterações pendentes.';
      renderAdministracao();
      return;
    }
    restaurarRotaCadastroAdmin('perfis');
    state.admin.editando.perfis = '';
    state.admin.modalNovo = '';
    state.admin.perfilModalEtapa = 'dados';
    state.admin.perfilModalDraft = {
      slug: '',
      nome: '',
      descricao: '',
      status: 'ativo'
    };
    await carregarPerfisAdmin('Perfil salvo.');
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao salvar perfil.';
    renderAdministracao();
  }
}

async function excluirPerfilAdmin(id) {
  const perfil = (state.admin.perfis || []).find(item => item.id === id) || {};
  const nomePerfil = perfil.nome || perfil.slug || 'este perfil';

  if (!id) {
    state.admin.message = 'Perfil não identificado para exclusão.';
    renderAdministracao();
    return;
  }

  if (!pode('admin.perfis', 'delete')) {
    state.admin.message = 'Seu usuário não possui permissão para excluir perfis.';
    renderAdministracao();
    return;
  }

  if (perfil.sistema) {
    state.admin.message = 'Perfis do sistema não podem ser excluídos.';
    renderAdministracao();
    return;
  }

  const confirmado = window.confirm(
    `Excluir o perfil "${nomePerfil}"? Esta ação não pode ser desfeita.`
  );

  if (!confirmado) {
    return;
  }

  try {
    state.admin.loading = true;
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('deleteAdminProfile', { id });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível excluir o perfil.'));
    }

    state.admin.editando.perfis = '';
    state.admin.modalNovo = '';
    state.admin.perfilModalEtapa = 'dados';
    state.admin.perfilModalDraft = {
      slug: '',
      nome: '',
      descricao: '',
      status: 'ativo'
    };
    state.admin.perfilPermissoesId = '';
    state.admin.permissionModal = {
      expandedModules: {},
      applying: false,
      moduleUpdating: '',
      originalEffects: state.admin.permissionModal?.originalEffects || {},
      draftEffects: state.admin.permissionModal?.draftEffects || {},
      originalProfilePermissions: {},
      draftProfilePermissions: {},
      dirty: false,
      submitMode: ''
    };
    restaurarRotaCadastroAdmin('perfis');
    await carregarPerfisAdmin('Perfil excluído.');
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao excluir perfil.';
    renderAdministracao();
  }
}

async function salvarNovoPerfilComPermissoesAdmin() {
  const payload = {
    id: '',
    slug: state.admin.perfilModalDraft?.slug || '',
    nome: state.admin.perfilModalDraft?.nome || '',
    descricao: state.admin.perfilModalDraft?.descricao || '',
    nivel: '20',
    status: state.admin.perfilModalDraft?.status || 'ativo'
  };
  const mensagemValidacao = validarDadosBasicosPerfilAdmin(payload);
  const draftPermissions = state.admin.permissionModal?.draftProfilePermissions || {};
  const permissoesSelecionadas = Object.keys(draftPermissions).filter(chave => Boolean(draftPermissions[chave]));

  if (mensagemValidacao) {
    state.admin.message = mensagemValidacao;
    state.admin.perfilModalEtapa = 'dados';
    renderAdministracao();
    return;
  }

  if (!permissoesSelecionadas.length) {
    state.admin.message = 'Selecione ao menos uma permissão para criar o perfil.';
    renderAdministracao();
    return;
  }

  try {
    state.admin.permissionModal.applying = true;
    state.admin.permissionModal.submitMode = 'create';
    state.admin.message = '';
    renderAdministracao();

    const perfilResponse = await chamarApi('saveAdminProfile', payload);

    if (!perfilResponse.ok) {
      throw new Error(obterMensagemApi(perfilResponse, 'Não foi possível criar o perfil.'));
    }

    const perfilCriado = perfilResponse.data?.record || {};

    if (!perfilCriado.id) {
      throw new Error('Perfil criado, mas o identificador interno não foi retornado.');
    }

    const permissoesResponse = await chamarApi('saveAdminProfilePermissionsBatch', {
      perfil_id: perfilCriado.id,
      alteracoes: permissoesSelecionadas.map(chave => {
        const [recurso_chave, acao] = chave.split(':');
        return {
          recurso_chave,
          acao,
          permitido: true
        };
      })
    });

    if (!permissoesResponse.ok) {
      throw new Error(obterMensagemApi(permissoesResponse, 'Perfil criado, mas não foi possível salvar as permissões.'));
    }

    state.admin.editando.perfis = '';
    state.admin.modalNovo = '';
    state.admin.perfilModalEtapa = 'dados';
    state.admin.perfilModalDraft = {
      slug: '',
      nome: '',
      descricao: '',
      status: 'ativo'
    };
    state.admin.perfilPermissoesId = '';
    state.admin.permissionModal = {
      expandedModules: {},
      applying: false,
      moduleUpdating: '',
      originalEffects: state.admin.permissionModal?.originalEffects || {},
      draftEffects: state.admin.permissionModal?.draftEffects || {},
      originalProfilePermissions: {},
      draftProfilePermissions: {},
      dirty: false,
      submitMode: ''
    };
    restaurarRotaCadastroAdmin('perfis');
    await carregarPerfisAdmin('Perfil criado com permissões.');
  } catch (erro) {
    state.admin.permissionModal.applying = false;
    state.admin.permissionModal.submitMode = '';
    state.admin.message = erro.message || 'Erro ao criar perfil.';
    renderAdministracao();
  }
}

async function carregarPermissoesAdmin() {
  state.admin.loading = true;
  state.admin.message = '';
  renderAdministracao();

  try {
    const response = await chamarApi('listAdminPermissions');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar permissões.'));
    }

    state.admin.recursos = response.data.recursos || [];
    state.admin.perfis = response.data.perfis || [];
    state.admin.perfilPermissoes = response.data.permissoes || [];
    state.admin.loading = false;
    renderAdministracao();
  } catch (erro) {
    state.admin.loading = false;
    state.admin.message = erro.message || 'Erro ao carregar permissões.';
    renderAdministracao();
  }
}

async function alternarStatusModuloAdmin(id, status) {
  const modulo = (state.admin.modulos || []).find(item => item.id === id);

  if (!modulo) {
    state.admin.message = 'Módulo não encontrado.';
    renderAdministracao();
    return;
  }

  if (!modulo.bloqueavel && status === 'inativo') {
    state.admin.message = 'O módulo Administração não pode ser inativado.';
    renderAdministracao();
    return;
  }

  try {
    state.admin.moduloAtualizando = id;
    state.admin.message = '';
    renderAdministracao();

    const response = await chamarApi('updateAdminModuleStatus', {
      id,
      status
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível atualizar o módulo.'));
    }

    await carregarDadosIniciaisSilencioso();
    state.admin.message = `Módulo ${status === 'inativo' ? 'inativado' : 'reativado'}.`;
    await carregarModulosAdmin(true);
  } catch (erro) {
    state.admin.moduloAtualizando = '';
    state.admin.message = erro.message || 'Erro ao atualizar módulo.';
    renderAdministracao();
  }
}

async function salvarRegistroAdmin(entidade, id) {
  const prefixo = id ? `${entidade}_${id}` : `${entidade}_novo`;
  const nome = document.getElementById(`${prefixo}_nome`)?.value || '';
  const descricao = document.getElementById(`${prefixo}_descricao`)?.value || '';
  const status = document.getElementById(`${prefixo}_status`)?.value || 'ativo';

  try {
    const response = await chamarApi('saveAdminRecord', {
      entidade,
      id,
      nome,
      descricao,
      status
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar.'));
    }

    state.admin.message = 'Registro salvo.';
    state.admin.editando[entidade] = '';
    state.admin.modalNovo = '';
    await carregarRegistrosAdmin(entidade);
  } catch (erro) {
    state.admin.message = erro.message || 'Erro ao salvar registro.';
    renderAdministracao();
  }
}

function renderConfigInput(item, inputId, disabled) {
  const valor = escapeAttr(item.valor || '');
  const rotulo = escapeAttr(obterRotuloConfig(item.chave));

  if (['ar_link_com_desconto_template', 'ar_link_sem_desconto_template', 'ar_link_templates_json'].indexOf(item.chave) >= 0) {
    return `<textarea id="${inputId}" aria-label="${rotulo}" class="config-input config-textarea" rows="${item.chave === 'ar_link_templates_json' ? '7' : '3'}" ${disabled}>${valor}</textarea>`;
  }

  if (item.tipo === 'cor') {
    return `
      <input id="${inputId}" aria-label="${rotulo}" class="config-input color-input" type="color" value="${valor || '#000000'}" ${disabled}>
    `;
  }

  if (item.tipo === 'numero') {
    return `<input id="${inputId}" aria-label="${rotulo}" class="config-input" type="number" min="0" step="1" value="${valor}" ${disabled}>`;
  }

  if (item.tipo === 'booleano') {
    return `
      <select id="${inputId}" aria-label="${rotulo}" class="config-input" ${disabled}>
        <option value="sim" ${item.valor === 'sim' ? 'selected' : ''}>sim</option>
        <option value="nao" ${item.valor === 'nao' ? 'selected' : ''}>nao</option>
      </select>
    `;
  }

  if (item.chave === 'modo_visual_padrao') {
    return `
      <select id="${inputId}" aria-label="${rotulo}" class="config-input" ${disabled}>
        <option value="claro" ${item.valor === 'claro' ? 'selected' : ''}>claro</option>
        <option value="escuro" ${item.valor === 'escuro' ? 'selected' : ''}>escuro</option>
      </select>
    `;
  }

  return `<input id="${inputId}" aria-label="${rotulo}" class="config-input" type="text" value="${valor}" ${disabled}>`;
}

async function salvarConfigAdmin(chave) {
  const input = document.getElementById(`config_${chave}`);

  if (!input) return;

  try {
    const response = await chamarApi('saveConfig', {
      chave,
      valor: input.value
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar.'));
    }

    state.config = response.data.config || state.config;
    aplicarConfigVisual();
    state.admin.message = 'Configuração salva.';
    await abrirAdministracao(true);
  } catch (erro) {
    state.admin.message = erro.message || 'Erro ao salvar configuração.';
    renderAdministracao();
  }
}

async function restaurarCoresPadrao() {
  try {
    const response = await chamarApi('restoreDefaultColors');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível restaurar as cores.'));
    }

    state.config = response.data.config || state.config;
    aplicarConfigVisual();
    state.admin.message = 'Cores padrão restauradas.';
    await abrirAdministracao(true);
  } catch (erro) {
    state.admin.message = erro.message || 'Erro ao restaurar cores.';
    renderAdministracao();
  }
}

async function abrirLinksUteis(idModulo) {
  const meta = obterMetaLinks(idModulo);
  state.links.escopo = meta.escopo;
  state.links.titulo = meta.titulo;
  state.links.message = '';
  state.links.modalNovo = false;
  state.links.modalLinkId = '';
  await carregarLinksUteis();
}

function obterMetaLinks(idModulo) {
  const metas = {
    'links-ar': {
      escopo: 'ar',
      titulo: 'Links Úteis — AR / Certificação'
    },
    'links-gestao': {
      escopo: 'gestao',
      titulo: 'Links Úteis — Gestão'
    },
    'links-corretora': {
      escopo: 'corretora',
      titulo: 'Links Úteis — Corretora'
    }
  };

  return metas[idModulo] || metas['links-corretora'];
}

async function carregarLinksUteis() {
  state.links.loading = true;
  renderLinksUteis();

  try {
    const response = await chamarApi('getLinksData', {
      escopo: state.links.escopo,
      categoria: state.links.filtros.categoria,
      grupo: state.links.filtros.grupo,
      status: state.links.filtros.status
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar os links.'));
    }

    state.links.categorias = response.data.categorias || [];
    state.links.grupos = response.data.grupos || [];
    state.links.items = response.data.links || [];
    state.links.limiteFavoritos = response.data.limite_favoritos || 5;
    state.links.loading = false;
    renderLinksUteis();
  } catch (erro) {
    state.links.loading = false;
    state.links.message = erro.message || 'Erro ao carregar links.';
    renderLinksUteis();
  }
}

function renderLinksUteis() {
  renderCentralSenhas();
}

function renderListaLinksUteis(gestor, podeEditar = gestor) {
  const chavePorEscopo = {
    corretora: 'central_senhas.links_corretora',
    ar: 'central_senhas.links_ar',
    gestao: 'central_senhas.links_gestao'
  };
  const items = state.links.items.filter(item => {
    if (state.links.escopo !== 'todos' && item.escopo !== state.links.escopo) return false;
    const recurso = HOME_SUBMODULES.find(submodule => submodule.key === chavePorEscopo[item.escopo]);
    return !recurso || submoduloHomeEstaAtivo(recurso);
  });
  if (!items.length) {
    return '<p class="quick-link-empty">Nenhum link cadastrado.</p>';
  }

  return `
    <div class="links-list">
      ${items.map(item => renderLinkItem(item, podeEditar)).join('')}
    </div>
  `;
}

function renderLinkItem(item, gestor) {
  return `
    <article class="link-row status-line-${escapeAttr(item.status || 'inativo')}">
      <div class="link-main">
        <span class="card-taxonomy">${escapeHtml(obterRotuloEscopoLink(item.escopo))} · ${escapeHtml(item.categoria || 'Sem categoria')} | ${escapeHtml(item.grupo || 'Sem grupo')}</span>
        <h3>${escapeHtml(item.titulo || 'Link')}</h3>
        <p>${escapeHtml(item.descricao || '')}</p>
          <div class="link-buttons">
            <a class="link-sub-btn" href="${escapeAttr(item.url)}" target="_blank" rel="noopener">Abrir</a>
            <button id="copy_${escapeAttr(item.id)}" class="link-sub-btn" type="button" onclick="copiarLink('${escapeAttr(item.id)}', '${escapeAttr(item.url)}')">Copiar</button>
            <button id="fav_${escapeAttr(item.id)}" class="link-sub-btn favorite-btn ${item.favorito ? 'active' : ''}" type="button" onclick="alternarFavoritoLink('${escapeAttr(item.id)}', ${item.favorito ? 'false' : 'true'})">${item.favorito ? 'Favorito' : 'Favoritar'}</button>
          </div>
      </div>

      ${gestor || pode('central_senhas', 'delete') ? `
        <div class="crud-actions">
          ${gestor ? `<button class="icon-btn" type="button" onclick="editarLinkItem('${escapeAttr(item.id)}')" title="Editar" aria-label="Editar link">✎</button>` : ''}
          ${pode('central_senhas', 'delete') ? `<button class="icon-btn" type="button" onclick="excluirLinkItem('${escapeAttr(item.id)}')" title="Excluir" aria-label="Excluir link"><i data-lucide="trash-2" aria-hidden="true"></i></button>` : ''}
        </div>
      ` : ''}
    </article>
  `;
}

function renderModalNovoLink() {
  if (!state.links.modalNovo) {
    return '';
  }
  const erros = state.links.erros || {};
  const botaoTexto = state.links.salvo ? 'Salvo' : (state.links.salvando ? 'Salvando...' : 'Salvar');
  const item = obterLinkModalAtual();
  const editando = Boolean(item.id);

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Adicionar link">
      <section class="small-modal link-modal">
        <div class="small-modal-header">
          <h3>${editando ? 'Editar link' : 'Adicionar link'}</h3>
          <button class="icon-btn" type="button" onclick="fecharModalNovoLink()" title="Fechar" aria-label="Fechar">×</button>
        </div>

        <label><span>Título</span><input id="novo_link_titulo" class="config-input" type="text" value="${escapeAttr(item.titulo || '')}">${renderErroCampo(erros.titulo)}</label>
        <label><span>Descrição</span><input id="novo_link_descricao" class="config-input" type="text" value="${escapeAttr(item.descricao || '')}"></label>
        <label><span>URL</span><input id="novo_link_url" class="config-input" type="url" placeholder="https://" value="${escapeAttr(item.url || '')}">${renderErroCampo(erros.url)}</label>
        <label><span>Área</span><select id="novo_link_escopo" class="config-input">
          <option value="corretora" ${(item.escopo || state.links.escopo) === 'corretora' ? 'selected' : ''}>Corretora</option>
          <option value="ar" ${(item.escopo || state.links.escopo) === 'ar' ? 'selected' : ''}>AR / Certificação</option>
          <option value="gestao" ${(item.escopo || state.links.escopo) === 'gestao' ? 'selected' : ''}>Gestão</option>
        </select></label>
        <label><span>Categoria</span><select id="novo_link_categoria" class="config-input"><option value="">Sem categoria</option>${state.links.categorias.map(categoria => `<option value="${escapeAttr(categoria.nome)}" ${item.categoria === categoria.nome ? 'selected' : ''}>${escapeHtml(categoria.nome)}</option>`).join('')}</select></label>
        <label><span>Grupo</span><select id="novo_link_grupo" class="config-input"><option value="">Sem grupo</option>${state.links.grupos.map(grupo => `<option value="${escapeAttr(grupo.nome)}" ${item.grupo === grupo.nome ? 'selected' : ''}>${escapeHtml(grupo.nome)}</option>`).join('')}</select></label>
        <label><span>Status</span><select id="novo_link_status" class="config-input"><option value="ativo" ${item.status !== 'inativo' ? 'selected' : ''}>ativo</option><option value="inativo" ${item.status === 'inativo' ? 'selected' : ''}>inativo</option></select></label>

        <div class="small-modal-actions">
          <button class="secondary-btn" type="button" onclick="fecharModalNovoLink()">Cancelar</button>
          <button id="novo_link_salvar" class="save-btn saving-btn ${state.links.salvando ? 'is-saving' : ''} ${state.links.salvo ? 'is-saved' : ''}" type="button" onclick="salvarLinkItem('${escapeAttr(item.id || '')}')" ${state.links.salvando ? 'disabled' : ''}>${botaoTexto}</button>
        </div>
      </section>
    </div>
  `;
}

function obterLinkModalAtual() {
  if (!state.links.modalLinkId) {
    return {};
  }

  return state.links.items.find(item => item.id === state.links.modalLinkId) || {};
}

function renderErroCampo(mensagem) {
  return mensagem ? `<small class="field-error">${escapeHtml(mensagem)}</small>` : '';
}

function alterarFiltroLinks(chave, valor) {
  const chavePorEscopo = {
    corretora: 'central_senhas.links_corretora',
    ar: 'central_senhas.links_ar',
    gestao: 'central_senhas.links_gestao'
  };
  const item = HOME_SUBMODULES.find(submodule => submodule.key === chavePorEscopo[valor]);
  if (chave === 'escopo' && item && !submoduloHomeEstaAtivo(item)) {
    state.links.message = 'Este escopo de links está inativo.';
    renderCentralSenhas();
    return;
  }

  if (chave === 'escopo') state.links.escopo = valor;
  state.links.filtros[chave] = valor;
  carregarLinksUteis();
}

function obterRotuloEscopoLink(escopo) {
  return { corretora: 'Corretora', ar: 'AR', gestao: 'Gestão' }[escopo] || 'Link';
}

function editarLinkItem(id) {
  if (!pode('central_senhas', 'update')) {
    state.links.message = 'Seu perfil não tem permissão para editar links.';
    renderCentralSenhas();
    return;
  }
  state.links.modalNovo = true;
  state.links.modalLinkId = id;
  state.links.erros = {};
  state.links.salvando = false;
  state.links.salvo = false;
  renderLinksUteis();
}

function abrirModalNovoLink() {
  if (!pode('central_senhas', 'create')) {
    state.links.message = 'Seu perfil não tem permissão para cadastrar links. Solicite a permissão “Central de Senhas: criar” ao administrador.';
    renderCentralSenhas();
    return;
  }
  state.links.modalNovo = true;
  state.links.modalLinkId = '';
  state.links.erros = {};
  state.links.salvando = false;
  state.links.salvo = false;
  renderLinksUteis();
}

function fecharModalNovoLink() {
  state.links.modalNovo = false;
  state.links.modalLinkId = '';
  state.links.erros = {};
  state.links.salvando = false;
  state.links.salvo = false;
  renderLinksUteis();
}

async function excluirLinkItem(id) {
  if (!pode('central_senhas', 'delete')) return;
  const link = state.links.items.find(item => item.id === id);
  if (!window.confirm(`Excluir o link “${link?.titulo || 'sem título'}”? Essa ação não pode ser desfeita.`)) return;

  const response = await chamarApi('deleteLinkItem', { id });
  if (!response.ok) {
    state.links.message = obterMensagemApi(response, 'Não foi possível excluir o link.');
    renderLinksUteis();
    return;
  }

  state.favoritos = (state.favoritos || []).filter(item => item.id !== id);
  await carregarLinksUteis();
}

async function salvarLinkItem(id) {
  const acaoNecessaria = id ? 'update' : 'create';
  if (!pode('central_senhas', acaoNecessaria)) {
    state.links.message = `Seu perfil não tem permissão para ${id ? 'editar' : 'cadastrar'} links. Solicite a permissão “Central de Senhas: ${id ? 'editar' : 'criar'}” ao administrador.`;
    renderCentralSenhas();
    return;
  }
  const payload = {
    id,
    escopo: document.getElementById('novo_link_escopo')?.value || state.links.escopo,
    titulo: document.getElementById('novo_link_titulo')?.value || '',
    descricao: document.getElementById('novo_link_descricao')?.value || '',
    url: document.getElementById('novo_link_url')?.value || '',
    categoria: document.getElementById('novo_link_categoria')?.value || '',
    grupo: document.getElementById('novo_link_grupo')?.value || '',
    status: document.getElementById('novo_link_status')?.value || 'ativo'
  };
  const erros = validarLinkPayload(payload);

  if (Object.keys(erros).length) {
    state.links.erros = erros;
    state.links.salvando = false;
    state.links.salvo = false;
    renderLinksUteis();
    return;
  }

  try {
    state.links.erros = {};
    state.links.salvando = true;
    state.links.salvo = false;
    atualizarBotaoSalvarLink('Salvando...', true, 'is-saving');

    const response = await chamarApi('saveLinkItem', payload);

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar o link.'));
    }

    state.links.erros = {};
    state.links.salvando = false;
    state.links.salvo = true;
    atualizarBotaoSalvarLink('Salvo', true, 'is-saved');
    await esperar(650);
    state.links.modalNovo = false;
    state.links.modalLinkId = '';
    state.links.salvo = false;
    await carregarLinksUteis();
  } catch (erro) {
    state.links.salvando = false;
    state.links.salvo = false;
    atualizarBotaoSalvarLink('Salvar', false, '');
    const mensagem = erro.message || 'Erro ao salvar link.';
    state.links.message = /row-level security|permission denied|not authorized/i.test(mensagem)
      ? 'O banco recusou o cadastro por falta da permissão “Central de Senhas: criar”. Solicite essa permissão ao administrador.'
      : mensagem;
    renderLinksUteis();
  }
}

async function copiarLink(id, url) {
  const botao = document.getElementById(`copy_${id}`);

  try {
    await navigator.clipboard.writeText(url);

    if (botao) {
      botao.textContent = 'Copiado';
      botao.classList.add('copied');
      window.setTimeout(() => {
        botao.textContent = 'Copiar';
        botao.classList.remove('copied');
      }, 1400);
    }
  } catch (erro) {
    if (botao) {
      botao.textContent = 'Erro';
      window.setTimeout(() => {
        botao.textContent = 'Copiar';
      }, 1400);
    }
  }
}

async function alternarFavoritoLink(id, favorito) {
  const botao = document.getElementById(`fav_${id}`);

  if (botao) {
    botao.textContent = favorito ? 'Salvando' : 'Removendo';
    botao.disabled = true;
  }

  try {
    const response = await chamarApi('toggleFavoriteLink', {
      id,
      favorito
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível alterar o favorito.'));
    }

    await carregarDadosIniciaisSilencioso();
    await carregarLinksUteis();
  } catch (erro) {
    state.links.message = erro.message || 'Erro ao alterar favorito.';
    renderLinksUteis();
  }
}

function contarFavoritosLinks() {
  return state.links.items.filter(item => item.favorito).length;
}

async function carregarDadosIniciaisSilencioso({ usuarioEsperadoId = '' } = {}) {
  const response = await chamarApi('getInitialData');

  if (!response.ok) {
    return {
      ok: false,
      message: obterMensagemApi(response, 'Não foi possível atualizar seus acessos.')
    };
  }

  if (usuarioEsperadoId && state.usuario?.id !== usuarioEsperadoId) {
    return {
      ok: false,
      cancelado: true,
      message: ''
    };
  }

  state.usuario = response.data.usuario;
  state.config = response.data.config;
  state.cards = response.data.cards || [];
  state.homeModulos = response.data.homeModulos || [];
  state.homePreferencias = response.data.homePreferencias ?? null;
  state.homeModuleSettings = response.data.homeModuleSettings || { modules: [], submodules: [] };
  state.avisos = response.data.avisos || [];
  state.aniversariantes = response.data.aniversariantes || [];
  state.favoritos = response.data.favoritos || [];
  state.meta = response.data.meta || null;
  state.permissions = normalizarPermissoes(response.data.permissions || []);
  sincronizarContextoInicialHub();
  return { ok: true };
}

function atualizarBotaoSalvarLink(texto, disabled, classe) {
  const botao = document.getElementById('novo_link_salvar');

  if (!botao) {
    return;
  }

  botao.textContent = texto;
  botao.disabled = disabled;
  botao.classList.remove('is-saving', 'is-saved');

  if (classe) {
    botao.classList.add(classe);
  }
}

function validarLinkPayload(payload) {
  const erros = {};

  if (!String(payload.titulo || '').trim()) {
    erros.titulo = 'Informe o título do link.';
  }

  if (!/^https?:\/\//i.test(String(payload.url || '').trim())) {
    erros.url = 'Use uma URL começando com http:// ou https://.';
  }

  return erros;
}

function esperar(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function abrirCentralSenhas() {
  state.passwords.message = '';
  state.passwords.modalAberto = false;
  state.passwords.modalId = '';
  state.passwords.cadastroSeguradoraAberto = false;
  state.passwords.seguradoraCadastroId = '';
  state.passwords.senhasVisiveis = {};
  if (state.passwords.aba === 'links' && !pode('central_senhas', 'view')) {
    state.passwords.loading = false;
    renderCentralSenhas();
  } else {
    await carregarCentralSenhas();
  }
  if (state.passwords.aba === 'links') {
    const escopoAtual = ['corretora', 'ar', 'gestao'].includes(state.links.escopo)
      ? state.links.escopo
      : 'todos';
    state.links.escopo = escopoAtual;
    state.links.titulo = escopoAtual === 'todos'
      ? 'Gerenciamento de Links'
      : obterMetaLinks(`links-${escopoAtual}`).titulo;
    await carregarLinksUteis();
  }
}

async function carregarCentralSenhas() {
  state.passwords.loading = true;
  renderCentralSenhas();

  try {
    const response = await chamarApi('getPasswordsData', {
      seguradoraId: state.passwords.filtros.seguradoraId,
      grupo: state.passwords.filtros.grupo,
      status: state.passwords.filtros.status,
      statusSeguradora: state.passwords.filtros.statusSeguradora
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar a Central de Senhas.'));
    }

    state.passwords.categorias = response.data.categorias || [];
    state.passwords.grupos = response.data.grupos || [];
    state.passwords.items = response.data.acessos || [];
    state.passwords.seguradoras = response.data.seguradoras || [];
    state.passwords.resumo = response.data.resumo || { total: 0, ativos: 0, inativos: 0 };
    state.passwords.historico = response.data.historico || [];
    state.passwords.loading = false;
    renderCentralSenhas();
  } catch (erro) {
    state.passwords.loading = false;
    state.passwords.message = erro.message || 'Erro ao carregar a Central de Senhas.';
    renderCentralSenhas();
  }
}

function renderCentralSenhas() {
  const podeGerenciar = pode('central_senhas', 'create') || pode('central_senhas', 'update') || pode('central_senhas', 'delete');
  const podeCriarLink = pode('central_senhas', 'create');
  const podeEditarLink = pode('central_senhas', 'update');
  const podeVerSenha = pode('central_senhas', 'view_secret');
  const podeLinks = podeAcessarGerenciamentoLinks();
  const podeNavegarAbas = podeGerenciar || podeLinks;
  const nomeSistema = state.config?.nome_sistema || 'PAINEL TRANSMARES';
  const subtitulo = state.config?.subtitulo_sistema || 'Central operacional da Transmares Corretora de Seguros';

  document.getElementById('app').innerHTML = `
    <main class="dashboard">
      <header class="topbar">
        ${renderHeaderLogo()}
        <div class="brand">
          <h1>${escapeHtml(nomeSistema)}</h1>
          <p>${escapeHtml(subtitulo)}</p>
        </div>

        <div class="user-box">
          <strong>${escapeHtml(state.usuario.nome || '')}</strong><br>
          ${escapeHtml(state.usuario.email || '')}<br>
          <button class="secondary-btn" type="button" onclick="navegarHome()">Voltar</button>
        </div>
      </header>

      <section class="admin-panel password-manager">
        <div class="admin-panel-header">
          <div>
            <h2>Central de Senhas</h2>
            <p>${podeGerenciar ? 'Listagem e cadastro de acessos.' : 'Consulte os acessos disponíveis.'}</p>
          </div>
          ${pode('central_senhas', 'view') || podeGerenciar || podeLinks ? `
            <div class="module-tabs" role="group" aria-label="Visualização da Central de Senhas">
              <button class="${state.passwords.aba !== 'links' ? 'active' : ''}" type="button" onclick="selecionarAbaSenhas('acessos')">Senhas Salvas</button>
              <button class="${state.passwords.aba === 'links' ? 'active' : ''}" type="button" onclick="selecionarAbaSenhas('links')">Links Úteis</button>
            </div>
          ` : ''}
        </div>

        ${state.passwords.aba === 'links' ? renderToolbarLinks(podeGerenciar, podeCriarLink) : ''}
        ${state.passwords.aba === 'acessos' ? renderToolbarSenhas(podeGerenciar) : ''}

        ${state.passwords.message ? `<p class="admin-message">${escapeHtml(state.passwords.message)}</p>` : ''}
        ${state.passwords.aba === 'links'
          ? (state.links.loading ? renderHubLoading('Carregando links...') : renderListaLinksUteis(podeGerenciar, podeEditarLink))
          : (state.passwords.loading ? renderHubLoading('Carregando acessos...') : renderConteudoSenhas(podeGerenciar, podeVerSenha))}
        ${state.passwords.aba === 'links' ? renderModalNovoLink() : ''}
        ${state.passwords.aba === 'acessos' ? `${renderModalSenha()}${renderModalCadastroSeguradora()}` : ''}
      </section>
    </main>
  `;
}

function renderToolbarSenhas(gestor) {
  const filtros = state.passwords.filtros;
  const totalFiltrosAtivos = [
    filtros.seguradoraId,
    gestor && filtros.status !== 'ativo' ? 'status' : '',
    pode('central_senhas', 'update') && filtros.statusSeguradora !== 'ativo' ? filtros.statusSeguradora : ''
  ].filter(Boolean).length;
  return `
    <div class="links-toolbar password-manager-toolbar ${gestor ? 'is-manager' : ''}">
      <label class="password-manager-search">
        <i data-lucide="search" aria-hidden="true"></i>
        <input type="search" value="${escapeAttr(state.passwords.busca || '')}" placeholder="Buscar acessos" title="Buscar por seguradora, título, login ou descrição" aria-label="Buscar acessos" oninput="alterarBuscaSenha(this.value)">
      </label>
      ${state.passwords.grupos.length ? `
        <div class="password-manager-group-chips" role="group" aria-label="Filtrar por grupo">
          ${['', ...state.passwords.grupos.map(item => item.nome)].map(nome => `<button class="hub-ds-button" type="button" aria-pressed="${filtros.grupo === nome}" data-grupo="${escapeAttr(nome)}" onclick="filtrarGrupoSenhas(this.dataset.grupo)">${escapeHtml(nome || 'Todos')}</button>`).join('')}
        </div>
      ` : ''}
      <div class="password-manager-filter-menu">
        <button class="icon-btn password-manager-filter-button ${totalFiltrosAtivos ? 'is-active' : ''}" type="button" onclick="alternarFiltrosSenhas()" aria-haspopup="dialog" aria-expanded="${state.passwords.filtrosAbertos ? 'true' : 'false'}" aria-label="Filtros${totalFiltrosAtivos ? `: ${totalFiltrosAtivos} ativos` : ''}" title="Filtros${totalFiltrosAtivos ? ` (${totalFiltrosAtivos})` : ''}">
          <i data-lucide="filter" aria-hidden="true"></i>
        </button>
        ${state.passwords.filtrosAbertos ? `
          <div class="password-manager-filter-popover" role="dialog" aria-label="Filtros dos acessos">
            <label><span>Seguradora</span><select class="config-input" onchange="alterarFiltroSenha('seguradoraId', this.value)">
              <option value="">Todas as seguradoras</option>
              ${state.passwords.seguradoras.map(item => `<option value="${escapeAttr(item.id)}" ${filtros.seguradoraId === item.id ? 'selected' : ''}>${escapeHtml(item.nome)}</option>`).join('')}
            </select></label>
            ${gestor ? `<label><span>Status dos acessos</span><select class="config-input" data-clearable="false" onchange="alterarFiltroSenha('status', this.value)">
              <option value="ativo" ${filtros.status === 'ativo' ? 'selected' : ''}>Ativos</option>
              <option value="" ${filtros.status === '' ? 'selected' : ''}>Todos os status</option>
              <option value="inativo" ${filtros.status === 'inativo' ? 'selected' : ''}>Inativos</option>
            </select></label>` : ''}
            ${pode('central_senhas', 'update') ? `<label><span>Status das seguradoras</span><select class="config-input" data-clearable="false" onchange="alterarFiltroSenha('statusSeguradora', this.value)">
              <option value="ativo" ${filtros.statusSeguradora === 'ativo' ? 'selected' : ''}>Ativas</option>
              <option value="todos" ${filtros.statusSeguradora === 'todos' ? 'selected' : ''}>Todas</option>
              <option value="inativo" ${filtros.statusSeguradora === 'inativo' ? 'selected' : ''}>Inativas</option>
            </select></label>` : ''}
            <div class="password-manager-filter-actions">
              <button class="secondary-btn" type="button" onclick="limparFiltrosSenhas()" ${totalFiltrosAtivos ? '' : 'disabled'}>Limpar filtros</button>
              <button class="secondary-btn" type="button" onclick="alternarFiltrosSenhas(false)">Fechar</button>
            </div>
          </div>
        ` : ''}
      </div>

    </div>
  `;
}

function renderConteudoSenhas(gestor, podeVerSenha) {
  if (state.passwords.aba === 'historico' && gestor) {
    return renderHistoricoSenhas();
  }

  return renderListaSenhas(gestor, podeVerSenha);
}

function renderListaSenhas(gestor, podeVerSenha) {
  if (!state.passwords.items.length && !state.passwords.seguradoras.length) {
    return '<p class="quick-link-empty">Nenhum acesso cadastrado.</p>';
  }

  const busca = normalizarTextoBuscaSenha(state.passwords.busca || '');
  const statusSeguradora = state.passwords.filtros.statusSeguradora || 'ativo';
  const seguradorasVisiveis = (state.passwords.seguradoras || []).filter(seguradora =>
    statusSeguradora === 'todos' || seguradora.status === statusSeguradora
  );
  const grupos = new Map(seguradorasVisiveis.map(seguradora => [seguradora.id, { seguradora, acessos: [] }]));
  state.passwords.items.forEach(item => {
    if (item.seguradoraId && !grupos.has(item.seguradoraId)) return;
    const id = item.seguradoraId || `legacy:${item.categoria || ''}`;
    if (!grupos.has(id)) grupos.set(id, { seguradora: { id, nome: item.seguradoraNome || item.categoria || 'Sem seguradora' }, acessos: [] });
    grupos.get(id).acessos.push(item);
  });

  const cartoes = [...grupos.entries()]
    .filter(([, { seguradora, acessos }]) =>
      (!state.passwords.filtros.seguradoraId || seguradora.id === state.passwords.filtros.seguradoraId)
      && (!state.passwords.filtros.grupo || acessos.length))
    .map(([chave, grupo], indice) => renderCartaoSeguradora(chave, grupo, indice, busca, gestor, podeVerSenha))
    .join('');

  if (!cartoes) return '<p class="quick-link-empty">Nenhum acesso corresponde aos filtros.</p>';

  return `
    <div class="password-manager-cards">${cartoes}</div>
    <p class="quick-link-empty password-manager-cards-empty" ${busca && !cartoes.includes('data-match="true"') ? '' : 'hidden'}>Nenhum acesso corresponde à busca.</p>
  `;
}

function renderCartaoSeguradora(chave, { seguradora, acessos }, indice, busca, gestor, podeVerSenha) {
  const termoSeguradora = normalizarTextoBuscaSenha(seguradora.nome);
  const seguradoraCorresponde = Boolean(busca) && termoSeguradora.includes(busca);
  const algumAcesso = acessos.some(item => correspondeBuscaSenha(item, busca));
  const visivel = !busca || seguradoraCorresponde || algumAcesso;
  const aberto = busca ? visivel : Boolean(state.passwords.cartoesAbertos?.[chave]);
  const ativa = seguradora.status !== 'inativo';
  const nome = escapeHtml(seguradora.nome);
  const id = escapeAttr(seguradora.id);
  const corpoId = `senhas_cartao_${indice}`;
  const acoes = [
    pode('central_senhas', 'update') ? `<button type="button" onclick="renomearSeguradoraUI('${id}')">Renomear seguradora</button>` : '',
    pode('central_senhas', 'update') ? `<button type="button" class="${ativa ? 'danger-text' : ''}" onclick="alterarStatusSeguradoraUI('${id}')">${ativa ? 'Inativar seguradora' : 'Reativar seguradora'}</button>` : '',
    pode('central_senhas', 'delete') && !acessos.length ? `<button type="button" class="danger-text" onclick="excluirSeguradoraUI('${id}')">Excluir seguradora</button>` : ''
  ].join('');

  return `
    <article class="password-manager-card ${aberto ? 'is-open' : ''}" data-password-card data-category-key="${escapeAttr(chave)}" data-search-category="${escapeAttr(termoSeguradora)}" data-match="${visivel}" ${visivel ? '' : 'hidden'}>
      <header class="password-manager-card-header">
        <h3><button class="password-manager-card-toggle" type="button" onclick="alternarCartaoSenhas(this)" aria-expanded="${aberto}" aria-controls="${corpoId}">
          <strong>${nome}</strong>
          <span>${acessos.length} ${acessos.length === 1 ? 'acesso' : 'acessos'}</span>
        </button></h3>
        ${pode('central_senhas', 'create') && ativa ? `<button class="password-manager-icon-button" type="button" onclick="abrirCadastroSeguradora('${id}')" title="Adicionar acesso" aria-label="Adicionar acesso em ${escapeAttr(seguradora.nome)}"><i data-lucide="plus" aria-hidden="true"></i></button>` : ''}
        ${acoes ? `
          <details class="password-manager-card-menu" onfocusout="if (!this.contains(event.relatedTarget)) this.open = false" onkeydown="if (event.key === 'Escape') { this.open = false; this.querySelector('summary').focus(); }">
            <summary class="password-manager-icon-button" title="Mais ações" aria-label="Mais ações de ${escapeAttr(seguradora.nome)}"><i data-lucide="more-horizontal" aria-hidden="true"></i></summary>
            <div class="hub-row-actions-popover">${acoes}</div>
          </details>
        ` : ''}
        <button class="password-manager-icon-button password-manager-card-chevron" type="button" onclick="alternarCartaoSenhas(this)" tabindex="-1" aria-hidden="true"><i data-lucide="chevron-down" aria-hidden="true"></i></button>
      </header>
      <ul class="password-manager-card-body" id="${corpoId}" ${aberto ? '' : 'hidden'}>
        ${acessos.map(item => renderSenhaItem(item, seguradora.nome, gestor, podeVerSenha, Boolean(busca) && !seguradoraCorresponde && !correspondeBuscaSenha(item, busca))).join('')
          || '<li class="password-manager-card-vazio">Nenhum acesso cadastrado.</li>'}
      </ul>
    </article>
  `;
}

function renderSenhaItem(item, seguradoraNome, gestor, podeVerSenha, ocultoPorBusca = false) {
  const podeEditar = gestor && pode('central_senhas', 'update');
  const podeExcluir = gestor && pode('central_senhas', 'delete');
  const senhaVisivel = Boolean(state.passwords.senhasVisiveis?.[item.id]);
  const senhaTexto = item.senha || '';
  const termoBusca = normalizarTextoBuscaSenha([item.seguradoraNome || item.categoria || 'Sem seguradora', item.titulo, item.login, item.descricao].join(' '));
  const titulo = item.titulo || 'Acesso';
  const id = escapeAttr(item.id);
  const contexto = escapeAttr(`${titulo}, ${seguradoraNome}`);
  const rotuloVer = `${senhaVisivel ? 'Ocultar' : 'Visualizar'} senha`;
  const valorSenha = !podeVerSenha
    ? 'Oculta por permissão'
    : !senhaTexto ? '-'
      : senhaVisivel ? escapeHtml(senhaTexto)
        : '<span aria-hidden="true">••••••••••</span><span class="password-manager-sr-only">oculta</span>';

  return `
    <li class="password-manager-access" data-password-access data-search="${escapeAttr(termoBusca)}" ${ocultoPorBusca ? 'hidden' : ''}>
      <div class="password-manager-access-row-line">
        <div class="password-manager-access-heading">
          ${item.url ? `<a href="${escapeAttr(item.url)}" target="_blank" rel="noopener">${escapeHtml(titulo)}<i data-lucide="external-link" aria-hidden="true"></i></a>` : `<strong>${escapeHtml(titulo)}</strong>`}
          ${item.grupo ? `<small>${escapeHtml(item.grupo)}</small>` : ''}
        </div>
        <span class="password-manager-login" title="Login"><span class="password-manager-sr-only">Login: </span>${escapeHtml(item.login || '-')}</span>
        <div class="password-manager-secret">
          <span class="password-manager-secret-value"><span class="password-manager-sr-only">Senha: </span>${valorSenha}</span>
          ${podeVerSenha ? `
            <button class="password-manager-icon-button" type="button" data-senha-acao="ver" data-acesso="${id}" onclick="alternarVisibilidadeSenhaAcesso('${id}')" aria-label="${rotuloVer} de ${contexto}" title="${rotuloVer}"><i data-lucide="${senhaVisivel ? 'eye-off' : 'eye'}" aria-hidden="true"></i></button>
            <button class="password-manager-icon-button" type="button" data-senha-acao="copiar" data-acesso="${id}" onclick="copiarSenhaAcesso('${id}')" aria-label="Copiar senha de ${contexto}" title="Copiar senha"><i data-lucide="copy" aria-hidden="true"></i></button>
          ` : ''}
        </div>
        ${podeEditar || podeExcluir ? `
          <details class="password-manager-card-menu" onfocusout="if (!this.contains(event.relatedTarget)) this.open = false" onkeydown="if (event.key === 'Escape') { this.open = false; this.querySelector('summary').focus(); }">
            <summary class="password-manager-icon-button" title="Ações do acesso" aria-label="Ações de ${contexto}"><i data-lucide="more-horizontal" aria-hidden="true"></i></summary>
            <div class="hub-row-actions-popover">
              ${podeEditar ? `<button type="button" onclick="abrirModalSenha('${id}')">Editar acesso</button>` : ''}
              ${podeExcluir ? `<button type="button" class="danger-text" onclick="excluirSenhaItem('${id}')">Excluir acesso</button>` : ''}
            </div>
          </details>
        ` : ''}
      </div>
      ${item.descricao ? `<p class="password-manager-access-description">${escapeHtml(item.descricao)}</p>` : ''}
    </li>
  `;
}

function normalizarTextoBuscaSenha(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
}

function correspondeBuscaSenha(item, busca) {
  if (!busca) return true;
  return normalizarTextoBuscaSenha([item.seguradoraNome || item.categoria || 'Sem seguradora', item.titulo, item.login, item.descricao].join(' ')).includes(busca);
}

function alterarBuscaSenha(valor) {
  state.passwords.busca = valor || '';
  const busca = normalizarTextoBuscaSenha(valor);
  let encontrados = 0;

  document.querySelectorAll('[data-password-card]').forEach(cartao => {
    const seguradoraCorresponde = Boolean(busca) && cartao.dataset.searchCategory.includes(busca);
    let algumAcesso = false;
    cartao.querySelectorAll('[data-password-access]').forEach(acesso => {
      const corresponde = !busca || seguradoraCorresponde || acesso.dataset.search.includes(busca);
      if (corresponde) algumAcesso = true;
      acesso.hidden = !corresponde;
    });
    const visivel = !busca || seguradoraCorresponde || algumAcesso;
    cartao.hidden = !visivel;
    if (visivel) encontrados += 1;
    definirCartaoSenhasAberto(cartao, busca ? visivel : Boolean(state.passwords.cartoesAbertos?.[cartao.dataset.categoryKey]));
  });
  const vazio = document.querySelector('.password-manager-cards-empty');
  if (vazio) vazio.hidden = encontrados > 0;
}

function definirCartaoSenhasAberto(cartao, aberto) {
  cartao.classList.toggle('is-open', aberto);
  cartao.querySelector('.password-manager-card-toggle').setAttribute('aria-expanded', String(aberto));
  cartao.querySelector('.password-manager-card-body').hidden = !aberto;
}

// Só troca o cartão clicado, sem redesenhar a tela, para não perder o foco.
function alternarCartaoSenhas(botao) {
  const cartao = botao.closest('[data-password-card]');
  const aberto = !cartao.classList.contains('is-open');
  state.passwords.cartoesAbertos ||= {};
  state.passwords.cartoesAbertos[cartao.dataset.categoryKey] = aberto;
  definirCartaoSenhasAberto(cartao, aberto);
}

function filtrarGrupoSenhas(grupo) {
  state.passwords.filtros.grupo = grupo;
  carregarCentralSenhas().then(() => window.requestAnimationFrame(() => {
    document.querySelector('.password-manager-group-chips [aria-pressed="true"]')?.focus({ preventScroll: true });
  }));
}

function alternarVisibilidadeSenhaAcesso(id) {
  if (!pode('central_senhas', 'view_secret')) return;
  state.passwords.senhasVisiveis ||= {};
  state.passwords.senhasVisiveis[id] = !state.passwords.senhasVisiveis[id];
  renderCentralSenhas();
  focarBotaoSenha('ver', id);
}

function focarBotaoSenha(acao, id) {
  window.requestAnimationFrame(() => document.querySelector(`[data-senha-acao="${acao}"][data-acesso="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
}

async function copiarSenhaAcesso(id) {
  if (!pode('central_senhas', 'view_secret')) return;
  const item = state.passwords.items.find(acesso => acesso.id === id);
  if (!item?.senha) {
    state.passwords.message = 'Não há senha disponível para copiar.';
    renderCentralSenhas();
    focarBotaoSenha('copiar', id);
    return;
  }

  try {
    await navigator.clipboard.writeText(item.senha);
    state.passwords.message = 'Senha copiada.';
  } catch {
    state.passwords.message = 'Não foi possível copiar a senha.';
  }
  renderCentralSenhas();
  focarBotaoSenha('copiar', id);
}

function renderHistoricoSenhas() {
  if (!state.passwords.historico.length) {
    return '<p class="quick-link-empty">Nenhuma alteração registrada na Central de Senhas.</p>';
  }

  return `
    <div class="audit-list">
      ${state.passwords.historico.map(item => `
        <article class="audit-row">
          <span>${escapeHtml(item.data_evento || '-')}</span>
          <strong>${escapeHtml(item.titulo || 'Acesso')}</strong>
          <span>${escapeHtml(item.operacao === 'criacao' ? 'criação' : 'edição')}</span>
          <span>${escapeHtml(obterRotuloStatusHub(item.status, '—'))}</span>
          <small>${escapeHtml(item.usuario_email || '')}</small>
        </article>
      `).join('')}
    </div>
  `;
}

function renderModalSenha() {
  if (!state.passwords.modalAberto) {
    return '';
  }

  const item = obterSenhaModalAtual();
  const erros = state.passwords.erros || {};
  const editando = Boolean(item.id);
  const botaoTexto = state.passwords.salvo ? 'Salvo' : (state.passwords.salvando ? 'Salvando...' : 'Salvar alterações');
  const statusInativo = item.status === 'inativo';

  return `
    <div class="modal-backdrop password-manager-modal-backdrop" role="dialog" aria-modal="true" aria-label="${editando ? 'Editar acesso' : 'Cadastro de acesso'}">
      <section class="small-modal link-modal password-manager-batch-modal">
        <header class="password-manager-modal-header">
          <div class="password-manager-modal-heading">
            <span class="password-manager-modal-icon"><i data-lucide="pencil" aria-hidden="true"></i></span>
            <div><h3>${editando ? 'Editar acesso' : 'Adicionar acesso'}</h3></div>
          </div>
          <button class="password-manager-modal-close" type="button" onclick="fecharModalSenha()" title="Fechar" aria-label="Fechar"><i data-lucide="x" aria-hidden="true"></i></button>
        </header>

        <div class="password-manager-modal-body">
          <section class="password-manager-form-section" aria-labelledby="edicao_secao_seguradora">
            <div class="password-manager-form-section-heading"><span class="password-manager-step-number">1</span><div><h4 id="edicao_secao_seguradora">Seguradora</h4></div></div>
            <div class="password-manager-form-grid password-manager-form-grid-insurer">
              <label class="password-manager-form-field password-manager-form-full"><span>Seguradora <b>*</b></span><span class="password-manager-input-shell"><i data-lucide="landmark" aria-hidden="true"></i><select id="senha_seguradora" class="config-input"><option value="">Selecione uma seguradora</option>${state.passwords.seguradoras.map(seguradora => `<option value="${escapeAttr(seguradora.id)}" ${item.seguradoraId === seguradora.id ? 'selected' : ''}>${escapeHtml(seguradora.nome)}${seguradora.status === 'inativo' ? ' (Inativa)' : ''}</option>`).join('')}</select></span>${renderErroCampo(erros.seguradoraId)}</label>
            </div>
          </section>

          <section class="password-manager-form-section password-manager-access-fields" aria-labelledby="edicao_secao_acesso">
            <div class="password-manager-form-section-heading"><span class="password-manager-step-number">2</span><div><h4 id="edicao_secao_acesso">Dados do acesso</h4></div></div>
            <div class="password-manager-form-grid password-manager-form-grid-credentials">
              <label class="password-manager-form-field"><span>Título <b>*</b></span><span class="password-manager-input-shell"><i data-lucide="file-text" aria-hidden="true"></i><input id="senha_titulo" class="config-input" type="text" required placeholder="Ex.: Portal Principal" value="${escapeAttr(item.titulo || '')}"></span>${renderErroCampo(erros.titulo)}</label>
              <label class="password-manager-form-field"><span>Grupo</span><span class="password-manager-input-shell"><i data-lucide="layout-grid" aria-hidden="true"></i><select id="senha_grupo" class="config-input"><option value="">Sem grupo</option>${state.passwords.grupos.map(grupo => `<option value="${escapeAttr(grupo.nome)}" ${item.grupo === grupo.nome ? 'selected' : ''}>${escapeHtml(grupo.nome)}</option>`).join('')}</select></span></label>
              <label class="password-manager-form-field"><span>Status</span><span class="password-manager-status-select"><i class="password-manager-status-dot ${statusInativo ? 'is-inactive' : ''}" data-status-indicator aria-hidden="true"></i><select id="senha_status" class="config-input" onchange="atualizarIndicadorStatusAcesso(this)"><option value="ativo" ${!statusInativo ? 'selected' : ''}>Ativo</option><option value="inativo" ${statusInativo ? 'selected' : ''}>Inativo</option></select></span></label>
              <label class="password-manager-form-field password-manager-form-full"><span>Link de acesso <b>*</b></span><span class="password-manager-input-shell"><i data-lucide="external-link" aria-hidden="true"></i><input id="senha_url" class="config-input" type="url" placeholder="https://" value="${escapeAttr(item.url || '')}"></span>${renderErroCampo(erros.url)}</label>
            </div>
            <div class="password-manager-form-grid password-manager-form-grid-login">
              <label class="password-manager-form-field"><span>Login <b>*</b></span><span class="password-manager-input-shell"><i data-lucide="at-sign" aria-hidden="true"></i><input id="senha_login" class="config-input" type="text" required placeholder="Usuário ou e-mail" autocomplete="username" value="${escapeAttr(item.login || '')}"></span>${renderErroCampo(erros.login)}</label>
              <label class="password-manager-form-field"><span>Senha <b>*</b></span><span class="password-manager-input-shell password-manager-input-shell-action"><i data-lucide="key-round" aria-hidden="true"></i><input id="senha_senha" class="config-input" name="senha" type="password" required placeholder="Senha" autocomplete="new-password" value="${escapeAttr(item.senha || '')}"><button class="password-manager-input-action" type="button" onclick="alternarVisibilidadeSenhaCadastro(this)" aria-label="Visualizar senha" title="Visualizar senha"><i data-lucide="eye" aria-hidden="true"></i></button></span>${renderErroCampo(erros.senha)}</label>
            </div>
          </section>

          <section class="password-manager-form-section password-manager-access-notes" aria-labelledby="edicao_secao_observacoes">
            <div class="password-manager-form-section-heading"><span class="password-manager-step-number">3</span><div><h4 id="edicao_secao_observacoes">Observações</h4></div></div>
            <label class="password-manager-form-field"><span class="central-notes-label">Observações adicionais</span><span class="password-manager-input-shell password-manager-textarea-shell"><i data-lucide="file-text" aria-hidden="true"></i><textarea id="senha_descricao" class="config-input" placeholder="Descreva informações adicionais, observações, etc.">${escapeHtml(item.descricao || '')}</textarea></span></label>
          </section>
        </div>

        <footer class="password-manager-modal-footer">
          <button class="secondary-btn" type="button" onclick="fecharModalSenha()">Cancelar</button>
          <button id="senha_salvar" class="save-btn saving-btn ${state.passwords.salvando ? 'is-saving' : ''} ${state.passwords.salvo ? 'is-saved' : ''}" type="button" onclick="salvarSenhaItem('${escapeAttr(item.id || '')}')" ${state.passwords.salvando ? 'disabled' : ''}><i data-lucide="lock-keyhole" aria-hidden="true"></i>${botaoTexto}</button>
        </footer>
      </section>
    </div>
  `;
}

function renderModalCadastroSeguradora() {
  if (!state.passwords.cadastroSeguradoraAberto) return '';
  const seguradoraSelecionada = state.passwords.seguradoraCadastroId || '';
  return `
    <div class="modal-backdrop password-manager-modal-backdrop" role="dialog" aria-modal="true" aria-label="Cadastro de acesso">
      <section class="small-modal link-modal password-manager-batch-modal">
        <header class="password-manager-modal-header">
          <div class="password-manager-modal-heading">
            <span class="password-manager-modal-icon"><i data-lucide="plus" aria-hidden="true"></i></span>
            <div><h3>${seguradoraSelecionada ? 'Adicionar acesso' : 'Cadastrar acesso'}</h3></div>
          </div>
          <button class="password-manager-modal-close" type="button" onclick="fecharCadastroSeguradora()" title="Fechar" aria-label="Fechar"><i data-lucide="x" aria-hidden="true"></i></button>
        </header>

        <div class="password-manager-modal-body">
          <section class="password-manager-form-section" aria-labelledby="cadastro_secao_seguradora">
            <div class="password-manager-form-section-heading"><span class="password-manager-step-number">1</span><div><h4 id="cadastro_secao_seguradora">Seguradora</h4></div></div>
            <div class="password-manager-form-grid password-manager-form-grid-insurer">
              <label class="password-manager-form-field"><span>Seguradora</span><span class="password-manager-input-shell"><i data-lucide="landmark" aria-hidden="true"></i><select id="cadastro_seguradora_existente" class="config-input" onchange="alternarNovaSeguradora(this.value)"><option value="">Selecione uma seguradora</option>${state.passwords.seguradoras.filter(item => item.status !== 'inativo').map(item => `<option value="${escapeAttr(item.id)}" ${item.id === seguradoraSelecionada ? 'selected' : ''}>${escapeHtml(item.nome)}</option>`).join('')}</select></span></label>
              <label class="password-manager-form-field"><span>Nome da seguradora (opcional)</span><input id="cadastro_seguradora_nome" class="config-input" type="text" maxlength="120" placeholder="Ex.: Alfa Seguros" ${seguradoraSelecionada ? 'disabled' : ''} oninput="digitarNomeNovaSeguradora(this.value)"></label>
            </div>
          </section>

          <div class="password-manager-batch-heading"><strong>Acessos</strong><button class="secondary-btn" type="button" onclick="adicionarLinhaAcessoSeguradora()"><i data-lucide="plus" aria-hidden="true"></i> Adicionar acesso</button></div>
          <div id="cadastro_acessos_lista" class="password-manager-batch-list">${renderLinhaAcessoSeguradora()}</div>
          <template id="cadastro_acesso_template">${renderLinhaAcessoSeguradora()}</template>
          <p id="cadastro_seguradora_erro" class="password-manager-form-error" role="alert" aria-live="polite"></p>
        </div>

        <footer class="password-manager-modal-footer">
          <button class="secondary-btn" type="button" onclick="fecharCadastroSeguradora()">Cancelar</button>
          <button class="save-btn" type="button" onclick="salvarCadastroSeguradora()" ${state.passwords.salvando ? 'disabled' : ''}><i data-lucide="lock-keyhole" aria-hidden="true"></i>${state.passwords.salvando ? 'Salvando...' : 'Salvar acesso'}</button>
        </footer>
      </section>
    </div>
  `;
}

function renderLinhaAcessoSeguradora() {
  return `
    <div class="password-manager-batch-item">
      <section class="password-manager-form-section password-manager-access-fields">
        <div class="password-manager-form-section-heading"><span class="password-manager-step-number">2</span><div><h4>Dados do acesso</h4></div><button class="password-manager-icon-button is-danger" type="button" onclick="removerLinhaAcessoSeguradora(this)" title="Remover acesso" aria-label="Remover acesso"><i data-lucide="trash-2" aria-hidden="true"></i></button></div>
        <div class="password-manager-form-grid password-manager-form-grid-credentials">
          <label class="password-manager-form-field"><span>Título <b>*</b></span><span class="password-manager-input-shell"><i data-lucide="file-text" aria-hidden="true"></i><input class="config-input" name="titulo" type="text" required placeholder="Ex.: Portal Principal"></span></label>
          <label class="password-manager-form-field"><span>Grupo</span><span class="password-manager-input-shell"><i data-lucide="layout-grid" aria-hidden="true"></i><select class="config-input" name="grupo"><option value="">Sem grupo</option>${state.passwords.grupos.map(item => `<option value="${escapeAttr(item.nome)}">${escapeHtml(item.nome)}</option>`).join('')}</select></span></label>
          <label class="password-manager-form-field"><span>Status</span><span class="password-manager-status-select"><i class="password-manager-status-dot" data-status-indicator aria-hidden="true"></i><select class="config-input" name="status" onchange="atualizarIndicadorStatusAcesso(this)"><option value="ativo">Ativo</option><option value="inativo">Inativo</option></select></span></label>
          <label class="password-manager-form-field password-manager-form-full"><span>Link de acesso</span><span class="password-manager-input-shell"><i data-lucide="external-link" aria-hidden="true"></i><input class="config-input" name="url" type="url" placeholder="https://"></span></label>
        </div>
        <div class="password-manager-form-grid password-manager-form-grid-login">
          <label class="password-manager-form-field"><span>Login <b>*</b></span><span class="password-manager-input-shell"><i data-lucide="at-sign" aria-hidden="true"></i><input class="config-input" name="login" type="text" required placeholder="Usuário ou e-mail" autocomplete="username"></span></label>
          <label class="password-manager-form-field"><span>Senha <b>*</b></span><span class="password-manager-input-shell password-manager-input-shell-action"><i data-lucide="key-round" aria-hidden="true"></i><input class="config-input" name="senha" type="password" required placeholder="Senha" autocomplete="new-password"><button class="password-manager-input-action" type="button" onclick="alternarVisibilidadeSenhaCadastro(this)" aria-label="Visualizar senha" title="Visualizar senha"><i data-lucide="eye" aria-hidden="true"></i></button></span></label>
        </div>
      </section>
      <section class="password-manager-form-section password-manager-access-notes" aria-label="Observações do acesso">
        <div class="password-manager-form-section-heading"><span class="password-manager-step-number">3</span><div><h4>Observações</h4></div></div>
        <label class="password-manager-form-field"><span class="central-notes-label">Observações adicionais</span><span class="password-manager-input-shell password-manager-textarea-shell"><i data-lucide="file-text" aria-hidden="true"></i><textarea class="config-input" name="descricao" placeholder="Descreva informações adicionais, observações, etc."></textarea></span></label>
      </section>
    </div>
  `;
}

function abrirCadastroSeguradora(seguradoraId = '') {
  if (!pode('central_senhas', 'create')) {
    state.passwords.message = 'Seu usuário não possui permissão para criar acessos.';
    renderCentralSenhas();
    return;
  }
  state.passwords.cadastroSeguradoraAberto = true;
  state.passwords.seguradoraCadastroId = seguradoraId || '';
  state.passwords.salvando = false;
  renderCentralSenhas();
}

function fecharCadastroSeguradora() {
  state.passwords.cadastroSeguradoraAberto = false;
  state.passwords.seguradoraCadastroId = '';
  state.passwords.salvando = false;
  renderCentralSenhas();
}

function alternarNovaSeguradora(id) {
  state.passwords.seguradoraCadastroId = id || '';
  const campoNome = document.getElementById('cadastro_seguradora_nome');
  if (!campoNome) return;
  campoNome.disabled = Boolean(id);
  if (id) campoNome.value = '';
}

function digitarNomeNovaSeguradora(nome) {
  if (!nome) return;
  state.passwords.seguradoraCadastroId = '';
  const seletor = document.getElementById('cadastro_seguradora_existente');
  if (seletor) seletor.value = '';
}

function alternarVisibilidadeSenhaCadastro(botao) {
  const campo = botao.closest('.password-manager-input-shell')?.querySelector('input[name="senha"]');
  if (!campo) return;
  const revelar = campo.type === 'password';
  campo.type = revelar ? 'text' : 'password';
  botao.setAttribute('aria-label', revelar ? 'Ocultar senha' : 'Visualizar senha');
  botao.title = revelar ? 'Ocultar senha' : 'Visualizar senha';
  botao.innerHTML = `<i data-lucide="${revelar ? 'eye-off' : 'eye'}" aria-hidden="true"></i>`;
  aplicarIconesLucideHub(botao);
}

function atualizarIndicadorStatusAcesso(seletor) {
  const indicador = seletor.closest('.password-manager-status-select')?.querySelector('[data-status-indicator]');
  if (indicador) indicador.classList.toggle('is-inactive', seletor.value === 'inativo');
}

function adicionarLinhaAcessoSeguradora() {
  const template = document.getElementById('cadastro_acesso_template');
  const lista = document.getElementById('cadastro_acessos_lista');
  if (!template || !lista) return;
  lista.append(template.content.cloneNode(true));
  aplicarIconesLucideHub(document.getElementById('cadastro_acessos_lista'));
  atualizarContagemAcessosCadastro();
}

function removerLinhaAcessoSeguradora(botao) {
  const lista = document.getElementById('cadastro_acessos_lista');
  if (!lista || lista.querySelectorAll('.password-manager-batch-item').length <= 1) {
    const erro = document.getElementById('cadastro_seguradora_erro');
    if (erro) erro.textContent = 'Mantenha pelo menos um acesso no cadastro.';
    return;
  }
  botao.closest('.password-manager-batch-item')?.remove();
  atualizarContagemAcessosCadastro();
}

function atualizarContagemAcessosCadastro() {
  const total = document.querySelectorAll('#cadastro_acessos_lista .password-manager-batch-item').length;
  const botao = document.querySelector('.password-manager-modal-footer .save-btn');
  if (botao && !state.passwords.salvando) {
    botao.innerHTML = `<i data-lucide="lock-keyhole" aria-hidden="true"></i>Salvar ${total === 1 ? 'acesso' : `${total} acessos`}`;
    aplicarIconesLucideHub(botao);
  }
}

async function salvarCadastroSeguradora() {
  if (!pode('central_senhas', 'create')) return;
  const form = document.querySelector('.password-manager-batch-modal');
  const acessos = [...form.querySelectorAll('.password-manager-batch-item')].map(row => Object.fromEntries(
    [...row.querySelectorAll('[name]')].map(input => [input.name, input.value.trim()])
  ));
  const nome = document.getElementById('cadastro_seguradora_nome')?.value.trim() || '';
  const seguradoraId = document.getElementById('cadastro_seguradora_existente')?.value || '';
  const erroElemento = document.getElementById('cadastro_seguradora_erro');
  const botaoSalvar = form?.querySelector('.password-manager-modal-footer .save-btn');
  if (erroElemento) erroElemento.textContent = '';
  if (!seguradoraId && !nome) {
    if (erroElemento) erroElemento.textContent = 'Informe o nome da seguradora.';
    return;
  }
  if (acessos.some(item => !item.titulo || !item.login || !item.senha || (item.url && !/^https?:\/\//i.test(item.url)))) {
    if (erroElemento) erroElemento.textContent = 'Preencha título, login e senha de cada acesso. Links devem começar com http:// ou https://.';
    return;
  }
  try {
    state.passwords.salvando = true;
    if (botaoSalvar) {
      botaoSalvar.disabled = true;
      botaoSalvar.innerHTML = '<i data-lucide="lock-keyhole" aria-hidden="true"></i>Salvando...';
      aplicarIconesLucideHub(botaoSalvar);
    }
    const response = await chamarApi('createInsurerAccesses', { seguradoraId, nome, acessos });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível cadastrar acessos.'));
    state.passwords.cadastroSeguradoraAberto = false;
    state.passwords.seguradoraCadastroId = '';
    state.passwords.salvando = false;
    state.passwords.message = `${acessos.length} ${acessos.length === 1 ? 'acesso cadastrado' : 'acessos cadastrados'} com sucesso.`;
    await carregarCentralSenhas();
  } catch (erro) {
    state.passwords.salvando = false;
    if (botaoSalvar) botaoSalvar.disabled = false;
    atualizarContagemAcessosCadastro();
    if (erroElemento) erroElemento.textContent = erro.message || 'Não foi possível cadastrar acessos.';
  }
}

async function renomearSeguradoraUI(id) {
  if (!pode('central_senhas', 'update')) return;
  const seguradora = state.passwords.seguradoras.find(item => item.id === id);
  const nome = window.prompt('Novo nome da seguradora:', seguradora?.nome || '');
  if (nome === null || !nome.trim()) return;
  const response = await chamarApi('renameInsurer', { id, nome: nome.trim() });
  if (!response.ok) state.passwords.message = obterMensagemApi(response, 'Não foi possível renomear seguradora.');
  else state.passwords.message = 'Seguradora renomeada.';
  await carregarCentralSenhas();
}

async function excluirSeguradoraUI(id) {
  if (!pode('central_senhas', 'delete')) return;
  const seguradora = state.passwords.seguradoras.find(item => item.id === id);
  if (!window.confirm(`Excluir a seguradora ${seguradora?.nome || ''}?`)) return;
  const response = await chamarApi('deleteInsurer', { id });
  if (!response.ok) state.passwords.message = obterMensagemApi(response, 'Não foi possível excluir seguradora.');
  else state.passwords.message = 'Seguradora excluída.';
  await carregarCentralSenhas();
}

async function alterarStatusSeguradoraUI(id) {
  if (!pode('central_senhas', 'update')) return;
  const seguradora = state.passwords.seguradoras.find(item => item.id === id);
  if (!seguradora) return;
  const status = seguradora.status === 'inativo' ? 'ativo' : 'inativo';
  const response = await chamarApi('setInsurerStatus', { id, status });
  if (!response.ok) {
    state.passwords.message = obterMensagemApi(response, 'Não foi possível alterar o status da seguradora.');
  } else {
    state.passwords.message = `Seguradora ${status === 'ativo' ? 'reativada' : 'inativada'}.`;
  }
  await carregarCentralSenhas();
}

function obterSenhaModalAtual() {
  if (!state.passwords.modalId) {
    return {};
  }

  return state.passwords.items.find(item => item.id === state.passwords.modalId) || {};
}

function alterarFiltroSenha(chave, valor) {
  state.passwords.filtros[chave] = valor;
  const rotulos = { seguradoraId: 'Seguradora', grupo: 'Grupo', status: 'Status dos acessos', statusSeguradora: 'Status das seguradoras' };
  recarregarMantendoFocoNosFiltros(rotulos[chave]);
}

// Recarregar recria o popover; o foco volta para o mesmo controle.
async function recarregarMantendoFocoNosFiltros(rotulo = 'Seguradora') {
  await carregarCentralSenhas();
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    document.querySelector(`.password-manager-filter-popover [aria-label="${rotulo}"]`)?.focus({ preventScroll: true });
  }));
}

function alternarFiltrosSenhas(aberto) {
  state.passwords.filtrosAbertos = typeof aberto === 'boolean' ? aberto : !state.passwords.filtrosAbertos;
  renderCentralSenhas();
  const alvo = state.passwords.filtrosAbertos
    ? '.password-manager-filter-popover .hub-native-select-trigger, .password-manager-filter-popover select:not(.hub-native-select-native)'
    : '.password-manager-filter-button';
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => document.querySelector(alvo)?.focus({ preventScroll: true })));
}

// Em window para ver a lista suspensa ainda aberta: o primeiro Esc fecha só ela.
window.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !state.passwords.filtrosAbertos || !document.querySelector('.password-manager-filter-popover')) return;
  if (document.querySelector('[role="combobox"][aria-expanded="true"]')) return;
  event.preventDefault();
  alternarFiltrosSenhas(false);
}, true);

function fecharFiltrosSenhasAoClicarFora(event) {
  if (!state.passwords.filtrosAbertos || state.passwords.aba !== 'acessos') return;
  // As opções das listas suspensas ficam no body, fora do menu.
  if (event.target.closest('.password-manager-filter-menu, [data-hub-native-select-menu]')) return;
  state.passwords.filtrosAbertos = false;
  renderCentralSenhas();
}

// Fecha sem redesenhar a tela, para não perder o foco que acabou de sair.
document.addEventListener('focusin', event => {
  if (!state.passwords.filtrosAbertos) return;
  if (event.target.closest('.password-manager-filter-menu, [data-hub-native-select-menu]')) return;
  state.passwords.filtrosAbertos = false;
  document.querySelector('.password-manager-filter-popover')?.remove();
  document.querySelector('.password-manager-filter-button')?.setAttribute('aria-expanded', 'false');
});

function limparFiltrosSenhas() {
  // O grupo é escolhido nos botões fora do menu, então continua.
  state.passwords.filtros = { seguradoraId: '', grupo: state.passwords.filtros.grupo, status: 'ativo', statusSeguradora: 'ativo' };
  recarregarMantendoFocoNosFiltros();
}

function selecionarAbaSenhas(aba) {
  if (aba === 'historico') aba = 'acessos';

  state.passwords.senhasVisiveis = {};
  state.passwords.aba = aba;
  state.passwords.modalAberto = false;
  state.passwords.cadastroSeguradoraAberto = false;
  renderCentralSenhas();
}

function abrirModalSenha(id) {
  const acao = id ? 'update' : 'create';

  if (!pode('central_senhas', acao)) {
    state.passwords.message = 'Seu usuário não possui permissão para gerenciar acessos.';
    renderCentralSenhas();
    return;
  }

  state.passwords.modalAberto = true;
  state.passwords.modalId = id || '';
  state.passwords.erros = {};
  state.passwords.salvando = false;
  state.passwords.salvo = false;
  renderCentralSenhas();
}

function fecharModalSenha() {
  state.passwords.modalAberto = false;
  state.passwords.modalId = '';
  state.passwords.erros = {};
  state.passwords.salvando = false;
  state.passwords.salvo = false;
  renderCentralSenhas();
}

async function salvarSenhaItem(id) {
  const acao = id ? 'update' : 'create';

  if (!pode('central_senhas', acao)) {
    state.passwords.message = 'Seu usuário não possui permissão para salvar acessos.';
    renderCentralSenhas();
    return;
  }

  const payload = {
    id,
    titulo: document.getElementById('senha_titulo')?.value || '',
    descricao: document.getElementById('senha_descricao')?.value || '',
    url: document.getElementById('senha_url')?.value || '',
    login: document.getElementById('senha_login')?.value || '',
    senha: document.getElementById('senha_senha')?.value || '',
    seguradoraId: document.getElementById('senha_seguradora')?.value || '',
    categoria: '',
    grupo: document.getElementById('senha_grupo')?.value || '',
    status: document.getElementById('senha_status')?.value || 'ativo'
  };
  const erros = validarSenhaPayload(payload);

  if (Object.keys(erros).length) {
    state.passwords.erros = erros;
    renderCentralSenhas();
    return;
  }

  try {
    state.passwords.erros = {};
    state.passwords.salvando = true;
    atualizarBotaoSenha('Salvando...', true, 'is-saving');

    const response = await chamarApi('savePasswordItem', payload);

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar o acesso.'));
    }

    state.passwords.salvando = false;
    state.passwords.salvo = true;
    atualizarBotaoSenha('Salvo', true, 'is-saved');
    await esperar(650);
    state.passwords.modalAberto = false;
    state.passwords.modalId = '';
    state.passwords.salvo = false;
    await carregarCentralSenhas();
  } catch (erro) {
    state.passwords.salvando = false;
    state.passwords.salvo = false;
    atualizarBotaoSenha('Salvar', false, '');
    state.passwords.message = erro.message || 'Erro ao salvar acesso.';
    renderCentralSenhas();
  }
}

async function excluirSenhaItem(id) {
  if (!pode('central_senhas', 'delete')) {
    state.passwords.message = 'Seu usuário não possui permissão para excluir acessos.';
    renderCentralSenhas();
    return;
  }

  const item = state.passwords.items.find(acesso => acesso.id === id);
  const titulo = item?.titulo || 'este acesso';

  if (!window.confirm(`Tem certeza que deseja excluir ${titulo}? Esta ação não poderá ser desfeita.`)) {
    return;
  }

  try {
    const response = await chamarApi('deletePasswordItem', { id });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível excluir o acesso.'));
    }

    state.passwords.message = 'Acesso excluído.';
    await carregarCentralSenhas();
  } catch (erro) {
    state.passwords.message = erro.message || 'Erro ao excluir acesso.';
    renderCentralSenhas();
  }
}

function atualizarBotaoSenha(texto, disabled, classe) {
  const botao = document.getElementById('senha_salvar');

  if (!botao) return;

  botao.textContent = texto;
  botao.disabled = disabled;
  botao.classList.remove('is-saving', 'is-saved');

  if (classe) {
    botao.classList.add(classe);
  }
}

function validarSenhaPayload(payload) {
  const erros = {};

  if (!String(payload.titulo || '').trim()) {
    erros.titulo = 'Informe o título.';
  }

  if (!String(payload.login || '').trim()) {
    erros.login = 'Informe o login.';
  }

  if (!String(payload.senha || '').trim()) {
    erros.senha = 'Informe a senha.';
  }

  if (payload.url && !/^https?:\/\//i.test(String(payload.url).trim())) {
    erros.url = 'Use uma URL começando com http:// ou https://.';
  }

  return erros;
}

function invalidarGeracaoLinksAr() {
  state.ar.geracaoLinksToken += 1;
  state.ar.gerando = false;
}

function resetarEstadoGerarLinksAr() {
  invalidarGeracaoLinksAr();
  state.ar.produtoBusca = '';
  state.ar.filtros = {
    ac: '',
    produto: '',
    midia: '',
    modelo: '',
    validade: ''
  };
  state.ar.produtoId = '';
  state.ar.parceiroId = '';
  state.ar.parceiroBusca = '';
  state.ar.resultado = null;
  state.ar.alertas = [];
  state.ar.aba = obterPrimeiraAbaDisponivelAr();
  state.ar.campoProdutoAtivo = '';
  state.ar.message = '';
}

async function abrirPainelAr() {
  resetarEstadoGerarLinksAr();
  await carregarPainelAr();
}

async function carregarPainelAr() {
  state.ar.loading = true;
  renderPainelAr();

  try {
    const response = await chamarApi('getArData');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar o Painel AR.'));
    }

    state.ar.produtos = response.data.produtos || [];
    state.ar.parceiros = response.data.parceiros || [];
    state.ar.loading = false;
    renderPainelAr();
  } catch (erro) {
    state.ar.loading = false;
    state.ar.message = erro.message || 'Erro ao carregar o Painel AR.';
    renderPainelAr();
  }
}

async function carregarCrmAr(pagina = state.ar.crm.pagina) {
  const crm = state.ar.crm;
  crm.loading = true;
  crm.message = '';
  renderPainelAr();

  try {
    const response = await chamarApi('getArCrmData', {
      pagina,
      limite: crm.itensPorPagina,
      busca: crm.filtro,
      status: crm.statusFiltro,
      syncStatus: crm.syncFiltro
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar o CRM AR.'));
    }

    crm.items = response.data.items || [];
    crm.totalItens = Number(response.data.totalItens || 0);
    crm.pagina = Number(response.data.pagina || pagina);
    const totalPaginas = Math.max(1, Math.ceil(crm.totalItens / crm.itensPorPagina));
    crm.pagina = Math.min(crm.pagina, totalPaginas);
    crm.ultimaSincronizacao = response.data.ultimaSincronizacao || null;
    crm.configurado = Boolean(response.data.configurado);
    crm.tokenConfigurado = Boolean(response.data.configuracao?.token);
    crm.listasConfiguradas = Number(response.data.configuracao?.listas || 0);
    crm.carregado = true;
  } catch (erro) {
    crm.message = erro.message || 'Erro ao carregar o CRM AR.';
  } finally {
    crm.loading = false;
    renderPainelAr();
  }
}

async function sincronizarCrmAr() {
  if (!pode('painel_ar', 'update')) {
    state.ar.crm.message = 'Seu usuário não possui permissão para sincronizar o CRM AR.';
    renderPainelAr();
    return;
  }

  state.ar.crm.sincronizando = true;
  state.ar.crm.message = '';
  renderPainelAr();

  try {
    const response = await chamarApi('syncArCrm');

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível sincronizar o CRM AR.'));
    }

    await carregarCrmAr();
    state.ar.crm.message = `Sincronização concluída: ${response.data.totalProcessados || 0} registro(s) processado(s).`;
  } catch (erro) {
    state.ar.crm.message = erro.message || 'Erro ao sincronizar o CRM AR.';
  } finally {
    state.ar.crm.sincronizando = false;
    renderPainelAr();
  }
}

async function abrirPedidosRelacionadosCrmAr(cpf) {
  const relacionados = state.ar.crm.pedidosRelacionados;
  relacionados.aberto = true;
  relacionados.loading = true;
  relacionados.cpf = cpf;
  relacionados.items = [];
  relacionados.message = '';
  renderPainelAr();

  try {
    const response = await chamarApi('getArCrmRelated', { cpf });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar os pedidos relacionados.'));
    relacionados.items = response.data.items || [];
  } catch (erro) {
    relacionados.message = erro.message || 'Não foi possível carregar os pedidos relacionados.';
  } finally {
    relacionados.loading = false;
    renderPainelAr();
  }
}

function fecharPedidosRelacionadosCrmAr() {
  state.ar.crm.pedidosRelacionados = { aberto: false, loading: false, cpf: '', items: [], message: '' };
  renderPainelAr();
}

function capturarEstadoInteracaoAr() {
  const ativo = document.activeElement;
  const campo = ativo?.matches?.('input, textarea, select')
    ? ativo
    : ativo?.closest?.('.ar-autocomplete-field')?.querySelector('input');

  return {
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    campoId: campo?.id || '',
    selecaoInicio: typeof campo?.selectionStart === 'number' ? campo.selectionStart : null,
    selecaoFim: typeof campo?.selectionEnd === 'number' ? campo.selectionEnd : null
  };
}

function restaurarEstadoInteracaoAr(snapshot) {
  if (!snapshot) return;

  requestAnimationFrame(() => {
    window.scrollTo(snapshot.scrollX, snapshot.scrollY);

    if (!snapshot.campoId) return;

    const campo = document.getElementById(snapshot.campoId);
    if (!campo) return;

    campo.focus({ preventScroll: true });
    if (snapshot.selecaoInicio !== null && typeof campo.setSelectionRange === 'function') {
      campo.setSelectionRange(snapshot.selecaoInicio, snapshot.selecaoFim);
    }
  });
}

const ABAS_CRM2_AR = ['crm2', 'crm2-cadastro', 'crm2-pf', 'crm2-pj', 'crm2-vinculos', 'crm2-pedidos', 'crm2-oportunidades', 'crm2-comunicacao', 'crm2-automacoes'];

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && state.ar.validacoes.lancamentoManual.aberto) {
    fecharModalLancamentoManualValidacoesAr();
    return;
  }
  if (event.key === 'Escape' && state.ar.validacoes.filtrosModalAberto) {
    fecharFiltrosValidacoesAr();
    return;
  }
});

function renderConteudoAr() {
  if (!podeAcessarAbaAr(state.ar.aba)) {
    state.ar.aba = obterPrimeiraAbaDisponivelAr();
  }

  if (state.ar.aba === 'produtos') {
    return renderListaProdutosAr();
  }

  if (state.ar.aba === 'validacoes') {
    return renderValidacoesAr();
  }

  if (state.ar.aba === 'crm') {
    return renderCrmArPhase1();
  }

  if (state.ar.aba === 'crm2') {
    return typeof window.crm2OportunidadesRender === 'function'
      ? window.crm2OportunidadesRender()
      : '<section class="admin-panel crm2-pessoas-page crm2-oportunidades-page"><div class="hub-loading" role="status">Carregando Oportunidades...</div></section>';
  }

  if (['crm2-cadastro', 'crm2-pf', 'crm2-pj', 'crm2-vinculos'].includes(state.ar.aba)) {
    return renderCrm2CadastroUnificado();
  }

  if (state.ar.aba === 'crm2-pedidos') {
    return typeof window.crm2PedidosRender === 'function' ? window.crm2PedidosRender() : '<section class="admin-panel crm2-pessoas-page"><div class="hub-loading" role="status">Carregando Pedidos...</div></section>';
  }

  if (state.ar.aba === 'crm2-oportunidades') {
    return typeof window.crm2OportunidadesRender === 'function' ? window.crm2OportunidadesRender() : '<section class="admin-panel crm2-pessoas-page"><div class="hub-loading" role="status">Carregando Oportunidades...</div></section>';
  }

  if (state.ar.aba === 'crm2-comunicacao') {
    const configuracaoRoute = obterContextoRotaHub();
    if (configuracaoRoute.principal === '207' || configuracaoRoute.secundaria === 'automacoes') {
      return typeof window.crm2AutomacoesRender === 'function' ? window.crm2AutomacoesRender() : '<section class="admin-panel crm2-automacoes-page"><div class="hub-loading" role="status">Carregando Automações...</div></section>';
    }
    return typeof window.crm2ComunicacaoRender === 'function' ? window.crm2ComunicacaoRender() : '<section class="admin-panel crm2-comunicacao-page"><div class="hub-loading" role="status">Carregando Comunicação...</div></section>';
  }

  return renderGeradorLinksAr();
}

function renderCrm2CadastroUnificado() {
  const { principal } = obterContextoRotaHub();
  const tipo = resolveCrm2CadastroTab(principal);
  const tabs = [
    ['pf', 'Pessoas físicas'],
    ['pj', 'Pessoas jurídicas'],
    ['vinculos', 'Vínculos']
  ];
  const content = tipo === 'pj'
    ? (typeof window.crm2PjRender === 'function' ? window.crm2PjRender() : '<section class="admin-panel crm2-pessoas-page"><div class="hub-loading" role="status">Carregando Pessoas jurídicas...</div></section>')
    : tipo === 'vinculos'
      ? (typeof window.crm2VinculosRender === 'function' ? window.crm2VinculosRender() : '<section class="admin-panel crm2-pessoas-page"><div class="hub-loading" role="status">Carregando Vínculos...</div></section>')
      : renderCrm2PessoasFisicasPhase2();
  return `<div class="crm2-cadastro-module"><nav class="crm2-cadastro-tabs" role="tablist" aria-label="Tipos de cadastro CRM 2.0">${tabs.map(([key, label]) => `<button id="crm2-cadastro-tab-${key}" class="crm2-cadastro-tab${tipo === key ? ' is-active' : ''}" type="button" role="tab" aria-selected="${tipo === key}" aria-controls="crm2-cadastro-tabpanel" onclick="navegarParaCrm2Cadastro('${key}')" onkeydown="if(['ArrowRight','ArrowLeft'].includes(event.key)){event.preventDefault();const tabs=[...this.parentElement.querySelectorAll('[role=tab]')];const direction=event.key==='ArrowRight'?1:-1;const next=tabs[(tabs.indexOf(this)+direction+tabs.length)%tabs.length];next.focus();next.click();}">${label}</button>`).join('')}</nav><div id="crm2-cadastro-tabpanel" role="tabpanel" aria-labelledby="crm2-cadastro-tab-${tipo}">${content}</div></div>`;
}

function navegarParaCrm2Cadastro(tipo) {
  if (!['pf', 'pj', 'vinculos'].includes(tipo)) return;
  const route = obterContextoRotaHub().principal;
  const currentType = ['200', '205'].includes(route) ? 'oportunidades' : route === '202' ? 'pj' : route === '203' ? 'vinculos' : 'pf';
  if (tipo === currentType) return;
  const navigate = () => {
    if (tipo === 'pj') return window.navegarParaCrm2PjRota?.();
    if (tipo === 'vinculos') return window.navegarParaCrm2VinculosRota?.();
    return window.navegarParaCrm2Rota?.('201');
  };
  if (currentType === 'pf' && !protegerNavegacaoFormularioPfHub(navigate)) return;
  if (currentType === 'pj' && window.crm2PjRequestLeave && !window.crm2PjRequestLeave(navigate)) return;
  return navigate();
}

function renderCrm2PessoasFisicasPhase2() {
  if (typeof window !== 'undefined' && typeof window.crm2PfRender === 'function') {
    return window.crm2PfRender();
  }

  return `
    <section class="admin-panel crm2-pessoas-page" data-crm2-phase2-enhanced="true" aria-labelledby="crm2-pessoas-title">
      <div class="hub-loading" role="status">Carregando Pessoas físicas...</div>
    </section>
  `;
}

function renderToolbarLinks(gestor, podeCriar = gestor) {
  const areas = [
    ['corretora', 'Corretora', 'central_senhas.links_corretora'],
    ['ar', 'AR / Certificação', 'central_senhas.links_ar'],
    ['gestao', 'Gestão', 'central_senhas.links_gestao']
  ].filter(([, , key]) => submoduloHomeEstaAtivo(HOME_SUBMODULES.find(item => item.key === key)));
  return `
    <div class="links-toolbar">
      <select class="config-input" onchange="alterarFiltroLinks('escopo', this.value)" aria-label="Área dos links">
        <option value="todos" ${state.links.escopo === 'todos' ? 'selected' : ''}>Todas as áreas</option>
        ${areas.map(([id, label]) => `<option value="${id}" ${state.links.escopo === id ? 'selected' : ''}>${label}</option>`).join('')}
      </select>
      <select class="config-input" onchange="alterarFiltroLinks('categoria', this.value)" aria-label="Categoria">
        <option value="">Todas as categorias</option>
        ${state.links.categorias.map(item => `<option value="${escapeAttr(item.nome)}" ${state.links.filtros.categoria === item.nome ? 'selected' : ''}>${escapeHtml(item.nome)}</option>`).join('')}
      </select>
      <select class="config-input" onchange="alterarFiltroLinks('grupo', this.value)" aria-label="Grupo">
        <option value="">Todos os grupos</option>
        ${state.links.grupos.map(item => `<option value="${escapeAttr(item.nome)}" ${state.links.filtros.grupo === item.nome ? 'selected' : ''}>${escapeHtml(item.nome)}</option>`).join('')}
      </select>
      ${gestor ? `
        <select class="config-input" onchange="alterarFiltroLinks('status', this.value)" aria-label="Status">
          <option value="">Todos os status</option>
          <option value="ativo" ${state.links.filtros.status === 'ativo' ? 'selected' : ''}>ativos</option>
          <option value="inativo" ${state.links.filtros.status === 'inativo' ? 'selected' : ''}>inativos</option>
        </select>
      ` : ''}
      ${podeCriar ? '<button class="add-small-btn" type="button" onclick="abrirModalNovoLink()">+ Adicionar</button>' : ''}
    </div>
    <p class="quick-link-empty">Favoritos: ${contarFavoritosLinks()} de ${state.links.limiteFavoritos}</p>
    ${state.links.message ? `<p class="admin-message">${escapeHtml(state.links.message)}</p>` : ''}
  `;
}

function formatarDataHoraCrmAr(valor = '') {
  if (!valor) return '';

  const texto = String(valor).trim();
  const timestamp = /^\d{10,13}$/.test(texto) ? Number(texto) : null;
  const data = timestamp !== null
    ? new Date(texto.length === 10 ? timestamp * 1000 : timestamp)
    : new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(data);
}

function obterRotuloEstadoSincronizacaoCrmAr(valor = '') {
  const rotulos = {
    pending: 'Pendente',
    synced: 'Sincronizado',
    error: 'Erro',
    conflict: 'Conflito'
  };
  return rotulos[String(valor || '').trim().toLowerCase()] || 'Pendente';
}

function obterRotuloStatusCrmAr(valor = '') {
  const chave = normalizarNomeCampoCrm(valor);
  const rotulos = {
    'em prospeccao': 'Em prospecção',
    'cliente ativo': 'Cliente ativo',
    finalizado: 'Finalizado',
    'lead perdido': 'Lead perdido'
  };
  return rotulos[chave] || String(valor || 'Sem status');
}

function renderCrmArPhase1() {
  const crm = state.ar.crm;
  if (crm.cadastro?.aberto) return renderCadastroClienteCrmAr();
  if (crm.detalhe) return renderDetalheCrmAr(crm.detalhe);
  const podeSincronizar = pode('painel_ar', 'update');
  const items = crm.items || [];
  const totalItens = crm.totalItens || 0;
  const totalPaginas = Math.max(1, Math.ceil(totalItens / crm.itensPorPagina));
  const inicioPagina = (crm.pagina - 1) * crm.itensPorPagina;
  const itensPagina = items;
  const statusIntegracao = crm.configurado ? 'Integração configurada' : 'Integração não configurada';
  const faltasConfiguracao = [
    !crm.tokenConfigurado ? 'CLICKUP_API_TOKEN' : '',
    !crm.listasConfiguradas ? 'CLICKUP_LIST_IDS' : ''
  ].filter(Boolean);

  return `
    <section class="ar-crm-phase1" aria-labelledby="ar-crm-title">
      <div class="ar-crm-phase1-intro">
        <div>
          <span class="ar-crm-phase1-kicker">FASE 2 · IMPORTAÇÃO CLICKUP</span>
          <h3 id="ar-crm-title">CRM do setor AR</h3>
          <p>Registros do ClickUp serão importados para uma base local, sem expor credenciais no navegador.</p>
        </div>
        <div class="ar-crm-phase1-actions">
          <span class="ar-crm-phase1-status">${statusIntegracao}</span>
          <button class="save-btn" type="button" onclick="abrirCadastroClienteCrmAr()" ${!podeSincronizar || !crm.configurado || crm.sincronizando ? 'disabled' : ''}>
            Novo cliente
          </button>
          <button class="primary-btn" type="button" onclick="sincronizarCrmAr()" ${!podeSincronizar || crm.sincronizando ? 'disabled' : ''}>
            ${crm.sincronizando ? 'Sincronizando...' : 'Sincronizar agora'}
          </button>
        </div>
      </div>

      ${faltasConfiguracao.length ? `<p class="ar-crm-config-help">Secret(s) ausente(s): <code>${escapeHtml(faltasConfiguracao.join(', '))}</code></p>` : ''}

      ${crm.message ? `<p class="admin-message">${escapeHtml(crm.message)}</p>` : ''}

      <form class="ar-crm-list-filters" onsubmit="aplicarFiltrosCrmAr(event)">
        <label class="ar-crm-filter-search">
          <span>Buscar cadastro</span>
          <input class="config-input" type="search" value="${escapeAttr(crm.filtro || '')}" placeholder="Nome do cliente" oninput="atualizarFiltroCrmAr('busca', this.value)">
        </label>
        <label>
          <span>Status</span>
          <select class="config-input" onchange="atualizarFiltroCrmAr('status', this.value)">
            <option value="">Todos os status</option>
            ${CRM_STATUS_OPTIONS.map((status) => `<option value="${escapeAttr(status)}" ${crm.statusFiltro === status ? 'selected' : ''}>${escapeHtml(obterRotuloStatusCrmAr(status))}</option>`).join('')}
          </select>
        </label>
        <label>
          <span>Sincronização</span>
          <select class="config-input" onchange="atualizarFiltroCrmAr('syncStatus', this.value)">
            <option value="">Todos os estados</option>
            ${['pending', 'synced', 'error', 'conflict'].map((status) => `<option value="${status}" ${crm.syncFiltro === status ? 'selected' : ''}>${escapeHtml(obterRotuloEstadoSincronizacaoCrmAr(status))}</option>`).join('')}
          </select>
        </label>
        <button class="primary-btn" type="submit">Aplicar filtros</button>
        ${(crm.filtro || crm.statusFiltro || crm.syncFiltro) ? '<button class="secondary-btn" type="button" onclick="limparFiltrosCrmAr()">Limpar</button>' : ''}
      </form>

      <div class="ar-crm-phase1-grid">
        <article class="ar-crm-phase1-card">
          <span class="ar-crm-phase1-card-label">Registros</span>
          <strong>${totalItens}</strong>
          <p>Itens importados para o CRM local.</p>
        </article>
        <article class="ar-crm-phase1-card">
          <span class="ar-crm-phase1-card-label">Última sincronização</span>
          <strong>${crm.ultimaSincronizacao ? escapeHtml(formatarDataHoraCrmAr(crm.ultimaSincronizacao)) : 'Ainda não'}</strong>
          <p>A importação é incremental e registrada no histórico.</p>
        </article>
        <article class="ar-crm-phase1-card">
          <span class="ar-crm-phase1-card-label">Próxima etapa</span>
          <strong>Comentários</strong>
          <p>Comentários, subcomentários e anexos serão adicionados depois da importação.</p>
        </article>
      </div>

      ${crm.loading ? renderHubLoading('Carregando registros do CRM...') : totalItens ? `
        <div class="ar-crm-phase1-table-wrap">
          <table class="ar-crm-phase1-table">
            <thead>
              <tr><th>Registro</th><th>Status</th><th>Responsável</th><th>Vencimento</th><th>Sincronização</th><th>Ações</th></tr>
            </thead>
            <tbody>
              ${itensPagina.map(item => `
                <tr>
                  <td><strong>${escapeHtml(item.nome || 'Sem nome')}</strong></td>
                  <td>${escapeHtml(obterRotuloStatusCrmAr(item.status))}</td>
                  <td>${escapeHtml(item.responsavel || 'Não atribuído')}</td>
                  <td>${escapeHtml(item.data_vencimento || '—')}</td>
                  <td><span class="ar-crm-sync-badge ${escapeAttr(item.sync_status || 'pending')}">${escapeHtml(obterRotuloEstadoSincronizacaoCrmAr(item.sync_status))}</span></td>
                  <td><button class="secondary-btn" type="button" onclick="visualizarCrmAr('${escapeAttr(item.id)}')">Visualizar</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="ar-crm-pagination" aria-label="Paginação do CRM">
          <span>Exibindo ${inicioPagina + 1}-${Math.min(inicioPagina + items.length, totalItens)} de ${totalItens}</span>
          <div>
            <button class="secondary-btn" type="button" onclick="selecionarPaginaCrmAr(${crm.pagina - 1})" ${crm.pagina <= 1 ? 'disabled' : ''}>Anterior</button>
            <strong>Página ${crm.pagina} de ${totalPaginas}</strong>
            <button class="secondary-btn" type="button" onclick="selecionarPaginaCrmAr(${crm.pagina + 1})" ${crm.pagina >= totalPaginas ? 'disabled' : ''}>Próxima</button>
          </div>
        </div>
      ` : '<div class="ar-crm-phase1-next-step"><strong>Nenhum registro importado</strong><span>Configure as listas do ClickUp e execute a primeira sincronização.</span></div>'}
    </section>
  `;
}

function aplicarFiltrosCrmAr(event) {
  event?.preventDefault();
  state.ar.crm.pagina = 1;
  carregarCrmAr(1);
}

function atualizarFiltroCrmAr(tipo, valor) {
  if (tipo === 'status') state.ar.crm.statusFiltro = String(valor || '');
  else if (tipo === 'syncStatus') state.ar.crm.syncFiltro = String(valor || '');
  else state.ar.crm.filtro = String(valor || '');
}

function limparFiltrosCrmAr() {
  state.ar.crm.filtro = '';
  state.ar.crm.statusFiltro = '';
  state.ar.crm.syncFiltro = '';
  state.ar.crm.pagina = 1;
  carregarCrmAr(1);
}

function abrirCadastroClienteCrmAr() {
  if (!pode('painel_ar', 'update')) {
    state.ar.crm.message = 'Seu usuario nao possui permissao para adicionar clientes no CRM AR.';
    renderPainelAr();
    return;
  }

  state.ar.crm.detalhe = null;
  const produtosCarregando = !(state.ar.produtos || []).length;
  const opcoesLocais = obterOpcoesCadastroCrmArLocais();
  const opcoesLocaisDisponiveis = opcoesLocais.situacoesLead.length > 0 && opcoesLocais.origensCliente.length > 0;
  state.ar.crm.cadastro = { aberto: true, salvando: false, produtosCarregando, opcoesCarregando: !opcoesLocaisDisponiveis, opcoes: opcoesLocais, message: '', draft: {} };
  renderPainelAr();
  if (produtosCarregando) carregarProdutosCadastroCrmAr();
  carregarOpcoesCadastroCrmAr();
}

async function carregarProdutosCadastroCrmAr() {
  try {
    const response = await chamarApi('getArData');
    if (!state.ar.crm.cadastro?.aberto) return;
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar os produtos.'));
    state.ar.produtos = response.data?.produtos || [];
    state.ar.crm.cadastro.produtosCarregando = false;
    renderPainelAr();
  } catch (erro) {
    if (!state.ar.crm.cadastro?.aberto) return;
    state.ar.crm.cadastro.produtosCarregando = false;
    state.ar.crm.cadastro.message = erro.message || 'Não foi possível carregar os produtos.';
    renderPainelAr();
  }
}

async function carregarOpcoesCadastroCrmAr() {
  try {
    const response = await chamarApi('getArCrmFormOptions');
    if (!state.ar.crm.cadastro?.aberto) return;
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar as opções do CRM.'));
    const opcoesRemotas = response.data || {};
    const opcoesAtuais = state.ar.crm.cadastro.opcoes || {};
    state.ar.crm.cadastro.opcoes = {
      origensCliente: Array.isArray(opcoesRemotas.origensCliente) && opcoesRemotas.origensCliente.length ? opcoesRemotas.origensCliente : (opcoesAtuais.origensCliente || []),
      situacoesLead: Array.isArray(opcoesRemotas.situacoesLead) && opcoesRemotas.situacoesLead.length ? opcoesRemotas.situacoesLead : (opcoesAtuais.situacoesLead || [])
    };
    state.ar.crm.cadastro.opcoesCarregando = false;
    renderPainelAr();
  } catch (erro) {
    if (!state.ar.crm.cadastro?.aberto) return;
    state.ar.crm.cadastro.opcoesCarregando = false;
    state.ar.crm.cadastro.message = erro.message || 'Não foi possível carregar as opções do CRM.';
    renderPainelAr();
  }
}

function cancelarCadastroClienteCrmAr() {
  state.ar.crm.cadastro = { aberto: false, salvando: false, message: '', draft: {} };
  renderPainelAr();
}

function valorCampoCadastroCrmAr(id) {
  return document.getElementById(id)?.value?.trim() || '';
}

function obterMascaraCampoCrmAr(nome = '') {
  const chave = normalizarNomeCampoCrm(nome);
  if (chave === 'cpf' || chave.includes('cpf')) return 'cpf';
  if (chave === 'cnpj' || chave.includes('cnpj')) return 'cnpj';
  if (chave.includes('telefone') || chave.includes('celular') || chave.includes('whatsapp')) return 'telefone';
  return '';
}

function aplicarMascaraCrmAr(input) {
  const mascara = input?.dataset?.crmMask;
  if (!input || !mascara) return;
  const posicao = input.selectionStart || 0;
  const anterior = input.value;
  input.value = formatarMascaraParceiro(input.value, mascara);
  const diferenca = input.value.length - anterior.length;
  input.setSelectionRange(Math.max(0, posicao + diferenca), Math.max(0, posicao + diferenca));
}

function obterOpcoesCadastroCrmArLocais() {
  const campos = (state.ar.crm.items || []).flatMap((item) => Array.isArray(item?.dados?.campos_personalizados) ? item.dados.campos_personalizados : []);
  const obterOpcoes = (nomes) => {
    const campo = campos.find((item) => nomes.some((nome) => normalizarNomeCampoCrm(item?.name || item?.field_name) === normalizarNomeCampoCrm(nome)));
    let config = campo?.type_config || {};
    if (typeof config === 'string') {
      try { config = JSON.parse(config); } catch (_error) { config = {}; }
    }
    return (Array.isArray(config?.options) ? config.options : []).map((option) => ({
      value: String(option.id ?? option.orderindex ?? option.value ?? '').trim(),
      label: String(option.name || option.label || option.value || option.id || '').trim()
    })).filter((option) => option.value && option.label);
  };
  return {
    origensCliente: obterOpcoes(['origem do cliente', 'origem']),
    situacoesLead: obterOpcoes(['situação do lead', 'situacao do lead', 'status do lead'])
  };
}

function produtosDisponiveisCadastroCrmAr() {
  return (state.ar.produtos || [])
    .filter((produto) => produto && (produto.descricao_comercial || produto.product_id))
    .map((produto) => ({
      value: String(produto.descricao_comercial || produto.product_id).trim(),
      sku: String(produto.product_id || '').trim()
    }))
    .filter((produto, indice, lista) => produto.value && lista.findIndex((item) => item.value.toLowerCase() === produto.value.toLowerCase()) === indice);
}

function opcaoCadastroCrmArValida(opcoes, valor) {
  const valorNormalizado = String(valor || '').trim().toLowerCase();
  return (Array.isArray(opcoes) ? opcoes : []).some((opcao) => String(opcao?.value ?? opcao ?? '').trim().toLowerCase() === valorNormalizado);
}

function renderCadastroClienteCrmAr() {
  const cadastro = state.ar.crm.cadastro || {};
  const salvando = Boolean(cadastro.salvando);
  const produtosCarregando = Boolean(cadastro.produtosCarregando);
  const opcoesCarregando = Boolean(cadastro.opcoesCarregando);
  const opcoes = cadastro.opcoes || {};
  const situacoesLead = Array.isArray(opcoes.situacoesLead) ? opcoes.situacoesLead : [];
  const origensCliente = Array.isArray(opcoes.origensCliente) ? opcoes.origensCliente : [];
  const situacaoLeadDisponivel = situacoesLead.length > 0;
  const origemClienteDisponivel = origensCliente.length > 0;
  const draft = cadastro.draft || {};
  const valor = (campo) => escapeAttr(draft[campo] || '');
  const valorMascarado = (campo, mascara) => escapeAttr(formatarMascaraParceiro(draft[campo] || '', mascara));
  return `
    <section class="hub-form-screen ar-crm-client-screen" aria-labelledby="ar-crm-client-title">
      <header class="hub-form-screen-header">
        <div>
          <button class="secondary-btn" type="button" onclick="cancelarCadastroClienteCrmAr()" ${salvando ? 'disabled' : ''}>Voltar para clientes</button>
          <span class="ar-crm-phase1-kicker">NOVO CADASTRO</span>
          <h2 id="ar-crm-client-title">Adicionar cliente</h2>
          <p>O cadastro sera criado no ClickUp e vinculado ao CRM local automaticamente.</p>
        </div>
      </header>

      ${cadastro.message ? `<p class="admin-message hub-form-screen-notice">${escapeHtml(cadastro.message)}</p>` : ''}

      <form class="hub-form-screen-content ar-crm-client-form" onsubmit="salvarCadastroClienteCrmAr(event)">
        <section class="hub-form-section">
          <div class="hub-form-section-title"><strong>Dados do cliente</strong><span>Campos principais</span></div>
          <div class="hub-form-grid">
            <label class="ar-crm-edit-field hub-form-span-2">
              <span>Nome do cliente</span>
              <input id="ar-crm-new-nome" class="config-input" type="text" autocomplete="name" required maxlength="180" value="${valor('nome')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Status</span>
              <select id="ar-crm-new-status" class="config-input" ${salvando ? 'disabled' : ''}>
                <option value="">Padrao da lista</option>
                ${CRM_STATUS_OPTIONS.map((status) => `<option value="${escapeAttr(status)}" ${draft.status === status ? 'selected' : ''}>${escapeHtml(obterRotuloStatusCrmAr(status))}</option>`).join('')}
              </select>
            </label>
            <label class="ar-crm-edit-field">
              <span>Situação do Lead</span>
              <select id="ar-crm-new-situacao-lead" class="config-input" ${salvando || opcoesCarregando || !situacaoLeadDisponivel ? 'disabled' : ''} ${situacaoLeadDisponivel ? 'required' : ''}>
                <option value="">${opcoesCarregando ? 'Carregando opções...' : situacaoLeadDisponivel ? 'Selecione' : 'Campo sem opções no ClickUp'}</option>
                ${situacoesLead.map((situacao) => `<option value="${escapeAttr(situacao.value ?? situacao)}" ${draft.situacao_lead === (situacao.value ?? situacao) ? 'selected' : ''}>${escapeHtml(situacao.label ?? situacao)}</option>`).join('')}
              </select>
            </label>
            <label class="ar-crm-edit-field">
              <span>CPF</span>
              <input id="ar-crm-new-cpf" class="config-input" type="text" inputmode="numeric" autocomplete="off" maxlength="14" data-crm-mask="cpf" value="${valorMascarado('cpf', 'cpf')}" oninput="aplicarMascaraCrmAr(this)" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>CNPJ</span>
              <input id="ar-crm-new-cnpj" class="config-input" type="text" inputmode="numeric" autocomplete="off" maxlength="18" data-crm-mask="cnpj" value="${valorMascarado('cnpj', 'cnpj')}" oninput="aplicarMascaraCrmAr(this)" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Razao social</span>
              <input id="ar-crm-new-razao-social" class="config-input" type="text" maxlength="180" value="${valor('razao_social')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>E-mail</span>
              <input id="ar-crm-new-email" class="config-input" type="email" autocomplete="email" maxlength="180" value="${valor('email')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Telefone</span>
              <input id="ar-crm-new-telefone" class="config-input" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" data-crm-mask="telefone" value="${valorMascarado('telefone', 'telefone')}" oninput="aplicarMascaraCrmAr(this)" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Nascimento</span>
              <input id="ar-crm-new-nascimento" class="config-input" type="date" value="${valor('nascimento')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Profissao/Ramo de atividade</span>
              <input id="ar-crm-new-profissao" class="config-input" type="text" maxlength="180" value="${valor('profissao_ramo')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Origem do cliente</span>
              <select id="ar-crm-new-origem" class="config-input" ${salvando || opcoesCarregando || !origemClienteDisponivel ? 'disabled' : ''} ${origemClienteDisponivel ? 'required' : ''}>
                <option value="">${opcoesCarregando ? 'Carregando opções...' : origemClienteDisponivel ? 'Selecione' : 'Campo sem opções no ClickUp'}</option>
                ${origensCliente.map((origem) => `<option value="${escapeAttr(origem.value ?? origem)}" ${(draft.origem_cliente === (origem.value ?? origem)) ? 'selected' : ''}>${escapeHtml(origem.label ?? origem)}</option>`).join('')}
              </select>
            </label>
          </div>
        </section>

        <section class="hub-form-section">
          <div class="hub-form-section-title"><strong>Pedido e indicacao</strong><span>Contexto comercial</span></div>
          <div class="hub-form-grid">
            <label class="ar-crm-edit-field">
              <span>Pedido atual</span>
              <input id="ar-crm-new-pedido" class="config-input" type="text" maxlength="120" value="${valor('pedido_atual')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Produto</span>
              <input id="ar-crm-new-produto" class="config-input" type="search" list="ar-crm-produtos-list" maxlength="160" autocomplete="off" placeholder="${produtosCarregando ? 'Carregando produtos...' : 'Buscar produto'}" value="${valor('produto')}" ${salvando || produtosCarregando ? 'disabled' : ''}>
              <datalist id="ar-crm-produtos-list">
                ${produtosDisponiveisCadastroCrmAr().map((produto) => `<option value="${escapeAttr(produto.value)}" label="${escapeAttr(produto.sku)}"></option>`).join('')}
              </datalist>
            </label>
            <label class="ar-crm-edit-field">
              <span>Parceiro de indicacao</span>
              <input id="ar-crm-new-parceiro" class="config-input" type="text" maxlength="160" value="${valor('parceiro_indicacao')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>E-mail CD/Parceiro</span>
              <input id="ar-crm-new-email-parceiro" class="config-input" type="email" maxlength="180" value="${valor('email_parceiro')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Inicio de validade</span>
              <input id="ar-crm-new-emissao" class="config-input" type="date" value="${valor('data_emissao')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field">
              <span>Fim de validade</span>
              <input id="ar-crm-new-vencimento" class="config-input" type="date" value="${valor('data_vencimento')}" ${salvando ? 'disabled' : ''}>
            </label>
            <label class="ar-crm-edit-field hub-form-span-2">
              <span>Descricao</span>
              <textarea id="ar-crm-new-descricao" class="config-input config-textarea" rows="4" maxlength="2000" ${salvando ? 'disabled' : ''}>${escapeHtml(draft.descricao || '')}</textarea>
            </label>
          </div>
        </section>

        <footer class="hub-form-screen-actions ar-crm-client-actions">
          <button class="secondary-btn" type="button" onclick="cancelarCadastroClienteCrmAr()" ${salvando ? 'disabled' : ''}>Cancelar</button>
          <button class="secondary-btn" type="button" onclick="salvarCadastroClienteCrmAr(null, true)" ${salvando ? 'disabled' : ''}>Salvar e sincronizar agora</button>
          <button class="save-btn" type="submit" ${salvando ? 'disabled' : ''}>${salvando ? 'Enviando...' : 'Adicionar cliente'}</button>
        </footer>
      </form>
    </section>
  `;
}

async function salvarCadastroClienteCrmAr(event, sincronizarAgora = false) {
  event?.preventDefault();
  const cadastro = state.ar.crm.cadastro;
  if (cadastro.salvando) return;
  const formulario = document.querySelector('.ar-crm-client-form');
  if (formulario && !formulario.reportValidity()) return;
  const cliente = {
    nome: valorCampoCadastroCrmAr('ar-crm-new-nome'),
    status: valorCampoCadastroCrmAr('ar-crm-new-status'),
    situacao_lead: valorCampoCadastroCrmAr('ar-crm-new-situacao-lead'),
    cpf: valorCampoCadastroCrmAr('ar-crm-new-cpf'),
    cnpj: valorCampoCadastroCrmAr('ar-crm-new-cnpj'),
    razao_social: valorCampoCadastroCrmAr('ar-crm-new-razao-social'),
    email: valorCampoCadastroCrmAr('ar-crm-new-email'),
    telefone: valorCampoCadastroCrmAr('ar-crm-new-telefone'),
    origem_cliente: valorCampoCadastroCrmAr('ar-crm-new-origem'),
    pedido_atual: valorCampoCadastroCrmAr('ar-crm-new-pedido'),
    produto: valorCampoCadastroCrmAr('ar-crm-new-produto'),
    parceiro_indicacao: valorCampoCadastroCrmAr('ar-crm-new-parceiro'),
    email_parceiro: valorCampoCadastroCrmAr('ar-crm-new-email-parceiro'),
    nascimento: valorCampoCadastroCrmAr('ar-crm-new-nascimento'),
    profissao_ramo: valorCampoCadastroCrmAr('ar-crm-new-profissao'),
    data_emissao: valorCampoCadastroCrmAr('ar-crm-new-emissao'),
    data_vencimento: valorCampoCadastroCrmAr('ar-crm-new-vencimento'),
    descricao: document.getElementById('ar-crm-new-descricao')?.value?.trim() || ''
  };

  if (!cliente.nome) {
    cadastro.message = 'Informe o nome do cliente.';
    cadastro.draft = cliente;
    renderPainelAr();
    return;
  }

  if (cliente.data_emissao && cliente.data_vencimento && cliente.data_vencimento < cliente.data_emissao) {
    cadastro.message = 'A data de fim de validade deve ser igual ou posterior ao início.';
    cadastro.draft = cliente;
    renderPainelAr();
    return;
  }

  const opcoes = cadastro.opcoes || {};
  if (cadastro.opcoesCarregando || !Array.isArray(opcoes.situacoesLead) || !opcoes.situacoesLead.length || !Array.isArray(opcoes.origensCliente) || !opcoes.origensCliente.length) {
    cadastro.message = 'As opcoes oficiais de Situacao do Lead e Origem do cliente ainda nao estao disponiveis no ClickUp.';
    cadastro.draft = cliente;
    renderPainelAr();
    return;
  }
  if (!opcaoCadastroCrmArValida(opcoes.situacoesLead, cliente.situacao_lead)) {
    cadastro.message = 'Selecione uma Situacao do Lead valida do ClickUp.';
    cadastro.draft = cliente;
    renderPainelAr();
    return;
  }
  if (!opcaoCadastroCrmArValida(opcoes.origensCliente, cliente.origem_cliente)) {
    cadastro.message = 'Selecione uma Origem do cliente valida do ClickUp.';
    cadastro.draft = cliente;
    renderPainelAr();
    return;
  }
  if (cliente.produto && !opcaoCadastroCrmArValida(produtosDisponiveisCadastroCrmAr(), cliente.produto)) {
    cadastro.message = 'Selecione um produto ativo da relacao de produtos.';
    cadastro.draft = cliente;
    renderPainelAr();
    return;
  }

  try {
    cadastro.salvando = true;
    cadastro.message = '';
    cadastro.draft = cliente;
    renderPainelAr();
    const response = await chamarApi('createArCrmClient', { cliente });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Nao foi possivel adicionar o cliente.'));
    const item = response.data?.item || response.data?.data?.item || null;
    state.ar.crm.cadastro = { aberto: false, salvando: false, message: '', draft: {} };
    await carregarCrmAr(1);
    const itemAtual = item?.id
      ? state.ar.crm.items.find((registro) => registro.id === item.id) || item
      : null;
    if (itemAtual?.id) {
      abrirDetalheCrmAr(itemAtual);
      if (sincronizarAgora) await sincronizarCadastroCrmAr(itemAtual.id);
      return;
    }
    state.ar.crm.message = 'Cliente adicionado e aguardando sincronização com o ClickUp.';
    if (item?.id && item?.dados?.clickup_task_id) visualizarCrmAr(item.id);
  } catch (erro) {
    state.ar.crm.cadastro = {
      aberto: true,
      salvando: false,
      produtosCarregando: false,
      opcoesCarregando: false,
      opcoes: cadastro.opcoes || {},
      message: erro.message || 'Nao foi possivel adicionar o cliente.',
      draft: cliente
    };
    renderPainelAr();
  }
}

function abrirDetalheCrmAr(item) {
  if (!item?.id) return;
  state.ar.crm.detalhe = item;
  state.ar.crm.editando = false;
  state.ar.crm.edicaoAlterada = false;
  state.ar.crm.salvandoEdicao = false;
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  state.ar.crm.atividade = { loading: true, saving: false, savingAction: '', respondingTo: '', repliesCollapsed: {}, reactionMenuFor: '', activeUsers: [], viewerId: '', mentionMenu: { campoId: '', query: '', index: 0 }, requestId, comments: [], attachments: [], attachmentView: 'list', message: '' };
  renderPainelAr();
  carregarAtividadeDetalheCrmAr(item, requestId);
}

async function sincronizarCadastroCrmAr(itemId = state.ar.crm.detalhe?.id) {
  const item = state.ar.crm.detalhe;
  if (!itemId || state.ar.crm.sincronizandoCadastro) return;
  if (!pode('painel_ar', 'update')) {
    state.ar.crm.atividade.message = 'Seu usuario nao possui permissao para sincronizar o CRM AR.';
    renderPainelAr();
    return;
  }

  state.ar.crm.sincronizandoCadastro = true;
  state.ar.crm.atividade.message = '';
  renderPainelAr();
  try {
    const response = await chamarApi('syncPendingArCrm', { itemId });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Nao foi possivel sincronizar o cadastro.'));
    await carregarCrmAr(state.ar.crm.pagina);
    const atualizado = state.ar.crm.items.find((registro) => registro.id === itemId);
    if (!atualizado) throw new Error('O cadastro sincronizado nao foi localizado no CRM.');
    state.ar.crm.sincronizandoCadastro = false;
    abrirDetalheCrmAr(atualizado);
    if (!atualizado.dados?.clickup_task_id) {
      state.ar.crm.atividade.message = 'A sincronizacao foi enfileirada, mas a tarefa ainda nao foi criada no ClickUp.';
      state.ar.crm.atividade.loading = false;
      renderPainelAr();
    }
  } catch (erro) {
    state.ar.crm.sincronizandoCadastro = false;
    state.ar.crm.atividade.message = erro.message || 'Nao foi possivel sincronizar o cadastro.';
    renderPainelAr();
  }
}

function visualizarCrmAr(id) {
  const item = state.ar.crm.items.find((registro) => registro.id === id);
  if (!item) return;
  abrirDetalheCrmAr(item);
}

async function carregarAtividadeDetalheCrmAr(item, requestId = state.ar.crm.atividade.requestId) {
  const atividade = state.ar.crm.atividade;
  const taskId = item.dados?.clickup_task_id || '';
  const isCurrentRequest = () => state.ar.crm.detalhe?.id === item.id
    && state.ar.crm.atividade.requestId === requestId
    && state.ar.crm.detalhe?.dados?.clickup_task_id === taskId;
  try {
    const response = await chamarApi('getArCrmActivity', { taskId, itemId: item.id });
    if (!isCurrentRequest()) return;
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar comentários e anexos.'));
    const dadosAtividade = response.data?.comments || response.data?.attachments
      ? response.data
      : response.data?.data || {};
    if ((dadosAtividade.taskId && dadosAtividade.taskId !== taskId)
      || (dadosAtividade.itemId && dadosAtividade.itemId !== item.id)) throw new Error('A atividade retornada não corresponde ao cadastro aberto.');
    atividade.comments = dadosAtividade.comments || [];
    atividade.attachments = dadosAtividade.attachments || [];
    atividade.activeUsers = dadosAtividade.activeUsers || [];
    atividade.viewerId = dadosAtividade.viewerId || '';
    if (!taskId) atividade.message = 'Atividade local pronta. Comentários e anexos serão enviados após a criação da tarefa no ClickUp.';
  } catch (erro) {
    if (!isCurrentRequest()) return;
    atividade.message = erro.message || 'Não foi possível carregar comentários e anexos.';
  } finally {
    if (!isCurrentRequest()) return;
    atividade.loading = false;
    renderPainelAr();
  }
}

function fecharVisualizacaoCrmAr() {
  state.ar.crm.detalhe = null;
  state.ar.crm.editando = false;
  state.ar.crm.edicaoAlterada = false;
  state.ar.crm.salvandoEdicao = false;
  state.ar.crm.sincronizandoCadastro = false;
  state.ar.crm.atividade = { loading: false, saving: false, savingAction: '', respondingTo: '', repliesCollapsed: {}, reactionMenuFor: '', activeUsers: [], viewerId: '', mentionMenu: { campoId: '', query: '', index: 0 }, requestId: '', comments: [], attachments: [], attachmentView: 'list', message: '' };
  renderPainelAr();
}

async function criarComentarioDetalheCrmAr() {
  const editor = document.getElementById('ar-crm-new-comment');
  const texto = editor?.innerText?.trim();
  const mentions = extrairMencoesEditorCrmAr(editor);
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id;
  if (state.ar.crm.atividade.saving) return;
  if (!taskId) {
    state.ar.crm.atividade.message = 'A tarefa ainda está aguardando sincronização com o ClickUp.';
    renderPainelAr();
    return;
  }
  if (!texto) {
    state.ar.crm.atividade.message = 'Digite um comentário antes de enviar.';
    renderPainelAr();
    return;
  }
  if (!taskId) {
    state.ar.crm.atividade.message = 'Este cadastro não possui uma tarefa do ClickUp vinculada.';
    renderPainelAr();
    return;
  }
  await executarAtividadeCrmAr('createArCrmComment', { taskId, commentText: texto, mentions });
}

function obterMenuMencoesCrmAr(campoId) {
  return Array.from(document.querySelectorAll('.ar-crm-mention-menu')).find((menu) => menu.dataset.for === campoId);
}

function normalizarTextoMencaoCrmAr(valor = '') {
  return String(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function obterPontoTextoCrmAr(root, offset) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let restante = Math.max(0, offset);
  let node;
  while ((node = walker.nextNode())) {
    if (restante <= node.nodeValue.length) return { node, offset: restante };
    restante -= node.nodeValue.length;
  }
  return { node: root, offset: root.childNodes.length };
}

function obterTextoAntesCursorCrmAr(campo) {
  const selection = window.getSelection();
  if (!campo || !selection?.rangeCount || !campo.contains(selection.anchorNode)) return campo?.innerText || '';
  const range = selection.getRangeAt(0).cloneRange();
  range.selectNodeContents(campo);
  range.setEnd(selection.anchorNode, selection.anchorOffset);
  return range.toString();
}

function atualizarMenuMencoesCrmAr(campo) {
  const menu = obterMenuMencoesCrmAr(campo?.id);
  if (!campo || !menu) return;
  const antes = obterTextoAntesCursorCrmAr(campo);
  const match = antes.match(/(?:^|\s)@([^\s@]*)$/u);
  if (!match) {
    menu.hidden = true;
    state.ar.crm.atividade.mentionMenu = { campoId: '', query: '', index: 0 };
    return;
  }
  const query = normalizarTextoMencaoCrmAr(match[1]);
  const usuarios = (state.ar.crm.atividade.activeUsers || []).filter((usuario) => {
    const nome = normalizarTextoMencaoCrmAr(usuario.nome);
    const email = normalizarTextoMencaoCrmAr(usuario.email);
    return !query || nome.includes(query) || email.includes(query);
  }).slice(0, 8);
  state.ar.crm.atividade.mentionMenu = { campoId: campo.id, query, index: 0 };
  menu.innerHTML = usuarios.length ? usuarios.map((usuario, index) => `<button type="button" class="ar-crm-mention-option ${index === 0 ? 'is-active' : ''}" data-mention-user-id="${escapeAttr(usuario.id)}" onmousedown="event.preventDefault()" onclick="selecionarMencaoComentarioCrmAr(this.dataset.mentionUserId, '${escapeAttr(campo.id)}')"><strong>${escapeHtml(usuario.nome)}</strong><small>${escapeHtml(usuario.email || '')}</small></button>`).join('') : '<span class="ar-crm-mention-empty">Nenhum usuário ativo encontrado.</span>';
  menu.hidden = false;
}

function aoDigitarComentarioCrmAr(campo) {
  ajustarAlturaEditorComentarioCrmAr(campo);
  atualizarMenuMencoesCrmAr(campo);
}

function selecionarMencaoComentarioCrmAr(userId, campoId) {
  const campo = document.getElementById(campoId);
  const usuario = (state.ar.crm.atividade.activeUsers || []).find((item) => String(item.id) === String(userId));
  if (!campo || !usuario) return;
  const selection = window.getSelection();
  if (!selection?.rangeCount || !campo.contains(selection.anchorNode)) return;
  const antes = obterTextoAntesCursorCrmAr(campo);
  const match = antes.match(/(?:^|\s)@([^\s@]*)$/u);
  if (!match) return;
  const caretOffset = antes.length;
  const deleteRange = document.createRange();
  const inicio = obterPontoTextoCrmAr(campo, caretOffset - match[0].length);
  const fim = obterPontoTextoCrmAr(campo, caretOffset);
  deleteRange.setStart(inicio.node, inicio.offset);
  deleteRange.setEnd(fim.node, fim.offset);
  deleteRange.deleteContents();
  const mention = document.createElement('span');
  mention.className = 'ar-crm-mention';
  mention.dataset.mentionUserId = usuario.id;
  mention.dataset.mentionUserName = usuario.nome;
  mention.textContent = `@${usuario.nome}`;
  deleteRange.insertNode(mention);
  const space = document.createTextNode(' ');
  mention.after(space);
  selection.removeAllRanges();
  const nextRange = document.createRange();
  nextRange.setStart(space, 1);
  nextRange.collapse(true);
  selection.addRange(nextRange);
  const menu = obterMenuMencoesCrmAr(campoId);
  if (menu) menu.hidden = true;
  campo.focus();
}

function extrairMencoesEditorCrmAr(campo) {
  return Array.from(campo?.querySelectorAll('[data-mention-user-id]') || []).map((elemento) => ({
    userId: elemento.dataset.mentionUserId,
    displayName: elemento.dataset.mentionUserName || elemento.textContent.replace(/^@/, '')
  })).filter((mention) => mention.userId);
}

function formatarTextoComentarioCrmAr(tipo, campoId = 'ar-crm-new-comment') {
  const campo = document.getElementById(campoId);
  if (!campo) return;
  campo.focus();
  if (tipo === 'negrito') document.execCommand('bold');
  if (tipo === 'italico') document.execCommand('italic');
  if (tipo === 'sublinhado') document.execCommand('underline');
  if (tipo === 'tachado') document.execCommand('strikeThrough');
  if (tipo === 'citacao') document.execCommand('formatBlock', false, 'blockquote');
  if (tipo === 'lista') document.execCommand('insertUnorderedList');
  if (tipo.startsWith('cor-')) document.execCommand('backColor', false, tipo.slice(4));
}

function acionarAtalhoComentarioCrmAr(event, campoId = 'ar-crm-new-comment') {
  const campo = document.getElementById(campoId);
  const menu = obterMenuMencoesCrmAr(campoId);
  const opcoes = menu && !menu.hidden ? Array.from(menu.querySelectorAll('.ar-crm-mention-option')) : [];
  if (opcoes.length && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(event.key)) {
    const mentionMenu = state.ar.crm.atividade.mentionMenu;
    if (event.key === 'Escape') {
      menu.hidden = true;
      return;
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      selecionarMencaoComentarioCrmAr(opcoes[mentionMenu.index]?.dataset.mentionUserId, campoId);
      return;
    }
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    mentionMenu.index = (mentionMenu.index + delta + opcoes.length) % opcoes.length;
    opcoes.forEach((opcao, index) => opcao.classList.toggle('is-active', index === mentionMenu.index));
    return;
  }
  if (!(event.ctrlKey || event.metaKey)) return;
  const atalhos = {
    b: 'negrito',
    i: 'italico',
    u: 'sublinhado'
  };
  const tecla = String(event.key || '').toLowerCase();
  const tipo = event.shiftKey && tecla === 'x' ? 'tachado' : atalhos[tecla];
  if (!tipo) return;
  event.preventDefault();
  formatarTextoComentarioCrmAr(tipo, campoId);
}

function ajustarAlturaEditorComentarioCrmAr(campo) {
  if (!campo) return;
  campo.style.height = 'auto';
  campo.style.height = `${Math.max(76, campo.scrollHeight)}px`;
  campo.focus();
}

function iniciarRedimensionamentoComentarioCrmAr(event) {
  const editor = document.getElementById('ar-crm-new-comment');
  if (!editor) return;
  event.preventDefault();
  const inicioY = event.clientY;
  const alturaInicial = editor.offsetHeight;
  const mover = (movimento) => {
    const altura = Math.max(76, Math.min(window.innerHeight * 0.55, alturaInicial + movimento.clientY - inicioY));
    editor.style.height = `${altura}px`;
  };
  const finalizar = () => {
    document.removeEventListener('mousemove', mover);
    document.removeEventListener('mouseup', finalizar);
  };
  document.addEventListener('mousemove', mover);
  document.addEventListener('mouseup', finalizar);
}

async function executarAtividadeCrmAr(action, payload) {
  const atividade = state.ar.crm.atividade;
  if (atividade.saving) return;
  const publicacao = ['createArCrmComment', 'replyArCrmComment'].includes(action);
  const comentarioPendente = publicacao
    ? (payload._pendingCommentId ? localizarComentarioCrmAr(atividade.comments, payload._pendingCommentId) : criarComentarioPendenteCrmAr(action, payload))
    : null;
  atividade.saving = true;
  atividade.savingAction = action === 'replyArCrmComment' ? 'Respondendo...' : 'Adicionando...';
  atividade.message = '';
  renderPainelAr();
  try {
    const response = await chamarApi(action, payload);
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível atualizar os comentários.'));
    if (comentarioPendente) {
      reconciliarComentarioPendenteCrmAr(comentarioPendente, response);
      delete comentarioPendente.hub_retry_payload;
    }
    const inseridoLocalmente = publicacao && Boolean(comentarioPendente);
    if (!inseridoLocalmente) await carregarAtividadeDetalheCrmAr(state.ar.crm.detalhe);
  } catch (erro) {
    if (comentarioPendente) {
      comentarioPendente.hub_pending = 'error';
      comentarioPendente.hub_error = erro.message || 'Não foi possível enviar o comentário.';
      comentarioPendente.hub_retry_payload = {
        action,
        payload: {
          taskId: payload.taskId,
          commentId: payload.commentId,
          commentText: payload.commentText,
          mentions: payload.mentions || [],
          _pendingCommentId: comentarioPendente.id
        }
      };
    }
    state.ar.crm.atividade.message = erro.message || 'Não foi possível atualizar os comentários.';
    renderPainelAr();
  } finally {
    state.ar.crm.atividade.saving = false;
    state.ar.crm.atividade.savingAction = '';
    renderPainelAr();
  }
}

async function reenviarComentarioPendenteCrmAr(commentId) {
  const comentario = localizarComentarioCrmAr(state.ar.crm.atividade.comments, commentId);
  const reenvio = comentario?.hub_retry_payload;
  if (!comentario || !reenvio || state.ar.crm.atividade.saving) return;
  comentario.hub_pending = true;
  comentario.hub_error = '';
  renderPainelAr();
  await executarAtividadeCrmAr(reenvio.action, reenvio.payload);
}

async function responderComentarioDetalheCrmAr(commentId) {
  if (!commentId || state.ar.crm.atividade.saving) return;
  state.ar.crm.atividade.respondingTo = commentId;
  state.ar.crm.atividade.message = '';
  renderPainelAr();
  document.getElementById('ar-crm-reply-editor')?.focus();
}

async function enviarRespostaComentarioCrmAr(commentId) {
  const editor = document.getElementById('ar-crm-reply-editor');
  const texto = editor?.innerText?.trim();
  const mentions = extrairMencoesEditorCrmAr(editor);
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id;
  if (!texto || !taskId || state.ar.crm.atividade.saving) return;
  state.ar.crm.atividade.respondingTo = '';
  state.ar.crm.atividade.repliesCollapsed[commentId] = false;
  await executarAtividadeCrmAr('replyArCrmComment', { taskId, commentId, commentText: texto, mentions });
}

function cancelarRespostaComentarioCrmAr() {
  state.ar.crm.atividade.respondingTo = '';
  renderPainelAr();
}

function alternarRespostasComentarioCrmAr(commentId) {
  const atividade = state.ar.crm.atividade;
  atividade.repliesCollapsed[commentId] = !atividade.repliesCollapsed[commentId];
  renderPainelAr();
}

function alternarMenuReacoesCrmAr(commentId) {
  const atividade = state.ar.crm.atividade;
  atividade.reactionMenuFor = atividade.reactionMenuFor === String(commentId) ? '' : String(commentId);
  renderPainelAr();
}

function localizarComentarioCrmAr(comentarios, commentId) {
  for (const comentario of comentarios || []) {
    if (String(comentario.id || '') === String(commentId)) return comentario;
    const encontrado = localizarComentarioCrmAr(comentario.replies, commentId);
    if (encontrado) return encontrado;
  }
  return null;
}

function obterIdComentarioRespostaCrmAr(response) {
  let atual = response;
  for (let nivel = 0; nivel < 5 && atual; nivel += 1) {
    if (typeof atual !== 'object') break;
    const item = atual;
    const id = item.id || item.comment_id || item.hist_id || item.comment?.id;
    if (id) return String(id).trim();
    atual = item.data;
  }
  return '';
}

function criarComentarioPendenteCrmAr(action, payload) {
  const atividade = state.ar.crm.atividade;
  const comentario = {
    id: `hub-pending-${Date.now()}`,
    comment_text: payload.commentText,
    date: String(Date.now()),
    user: { username: state.usuario?.nome || 'Você' },
    hub_mentions: (payload.mentions || []).map((mention) => {
      const usuario = (atividade.activeUsers || []).find((item) => String(item.id) === String(mention.userId));
      return usuario ? { user_id: usuario.id, display_name: usuario.nome } : null;
    }).filter(Boolean),
    hub_reactions: [],
    replies: [],
    hub_pending: true
  };
  const comentarios = atividade.comments || [];
  if (action === 'createArCrmComment') {
    comentarios.push(comentario);
    return comentario;
  }
  const pai = localizarComentarioCrmAr(comentarios, payload.commentId);
  if (!pai) return null;
  pai.replies = Array.isArray(pai.replies) ? pai.replies : [];
  pai.replies.push(comentario);
  return comentario;
}

function reconciliarComentarioPendenteCrmAr(comentario, response) {
  if (!comentario) return;
  const idConfirmado = obterIdComentarioRespostaCrmAr(response);
  if (idConfirmado) comentario.id = idConfirmado;
  comentario.hub_pending = false;
}

function removerComentarioCrmAr(comentarios, alvo) {
  const indice = (comentarios || []).indexOf(alvo);
  if (indice >= 0) {
    comentarios.splice(indice, 1);
    return true;
  }
  return (comentarios || []).some((comentario) => removerComentarioCrmAr(comentario.replies, alvo));
}

async function alternarReacaoComentarioCrmAr(commentId, emoji) {
  const atividade = state.ar.crm.atividade;
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id;
  const comentario = localizarComentarioCrmAr(atividade.comments, commentId);
  if (!taskId || !commentId || !emoji || atividade.saving || !comentario) return;
  const reacoesAnteriores = Array.isArray(comentario.hub_reactions) ? [...comentario.hub_reactions] : [];
  const reacaoAtual = reacoesAnteriores.findIndex((reaction) => String(reaction.user_id) === String(atividade.viewerId) && reaction.emoji === emoji);
  comentario.hub_reactions = reacaoAtual >= 0
    ? reacoesAnteriores.filter((_reaction, index) => index !== reacaoAtual)
    : [...reacoesAnteriores, { user_id: atividade.viewerId, emoji }];
  atividade.reactionMenuFor = '';
  atividade.saving = true;
  atividade.savingAction = 'Atualizando reação...';
  atividade.message = '';
  renderPainelAr();
  try {
    const response = await chamarApi('toggleArCrmReaction', { taskId, commentId, emoji });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível atualizar a reação.'));
  } catch (erro) {
    comentario.hub_reactions = reacoesAnteriores;
    atividade.message = erro.message || 'Não foi possível atualizar a reação.';
  } finally {
    atividade.saving = false;
    atividade.savingAction = '';
    renderPainelAr();
  }
}

async function editarComentarioDetalheCrmAr(commentId) {
  const comentario = (state.ar.crm.atividade.comments || []).find((item) => String(item.id || '') === String(commentId));
  const atual = comentario ? extrairTextoComentarioCrmAr(comentario) : '';
  const texto = window.prompt('Editar comentário:', atual);
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id;
  if (texto?.trim() && taskId) await executarAtividadeCrmAr('updateArCrmComment', { taskId, commentId, commentText: texto.trim() });
}

async function excluirComentarioDetalheCrmAr(commentId) {
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id;
  if (taskId && window.confirm('Excluir este comentário?')) await executarAtividadeCrmAr('deleteArCrmComment', { taskId, commentId });
}

async function adicionarAnexoDetalheCrmAr(input) {
  const arquivo = input?.files?.[0];
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id;
  if (!arquivo || !taskId) return;
  if (arquivo.size > 10 * 1024 * 1024) {
    state.ar.crm.atividade.message = 'O arquivo deve ter no máximo 10 MB.';
    renderPainelAr();
    return;
  }
  try {
    const response = await chamarApi('addArCrmAttachment', { taskId, file: arquivo });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível adicionar o anexo.'));
    await carregarAtividadeDetalheCrmAr(state.ar.crm.detalhe);
  } catch (erro) {
    state.ar.crm.atividade.message = erro.message || 'Não foi possível adicionar o anexo.';
    renderPainelAr();
  } finally {
    if (input) input.value = '';
  }
}

function renderDetalheCrmAr(item) {
  const dados = item.dados || {};
  const campos = (Array.isArray(dados.campos_personalizados) ? dados.campos_personalizados : []).map((campo) => ({ ...campo }));
  const cadastro = dados.cadastro && typeof dados.cadastro === 'object' ? dados.cadastro : dados;
  const camposFallback = [
    ['situacao_lead', 'Situação do Lead', ['situação do lead', 'situacao do lead', 'status do lead']],
    ['produto', 'Produto', ['produto']],
    ['cpf', 'CPF', ['cpf']],
    ['origem_cliente', 'Origem do cliente', ['origem do cliente', 'origem']],
    ['parceiro_indicacao', 'Parceiro de indicação', ['parceiro de indicação', 'parceiro de indicacao', 'parceiro']],
    ['email_parceiro', 'E-mail CD/Parceiro', ['e-mail cd/parceiro', 'email cd/parceiro', 'email parceiro']],
    ['nascimento', 'Nascimento', ['nascimento', 'data de nascimento']],
    ['profissao_ramo', 'Profissão/Ramo de atividade', ['profissão/ramo de atividade', 'profissao/ramo de atividade', 'profissão', 'profissao']]
  ];
  camposFallback.forEach(([chave, nome, aliases]) => {
    const valorFallback = cadastro?.[chave];
    if (valorFallback === null || valorFallback === undefined || String(valorFallback).trim() === '') return;
    const existente = selecionarCampoCrmAr(campos, aliases);
    if (existente) {
      if (obterValorCampoCrmAr(existente) === '—') {
        existente.value = valorFallback;
        existente.valor_original = valorFallback;
        existente.display_value = valorFallback;
      }
      return;
    }
    campos.push({ id: `local-cadastro-${chave}`, name: nome, type: 'text', value: valorFallback, valor_original: valorFallback, display_value: valorFallback, local_only: true });
  });
  const descricao = dados.descricao || 'Sem descrição.';
  const usados = new Set();
  const campoSituacaoLead = selecionarCampoCrmAr(campos, ['situação do lead', 'situacao do lead', 'status do lead']);
  const campoCpf = selecionarCampoCrmAr(campos, ['cpf']);
  const nomeCliente = item.nome || 'Sem nome';
  [campoSituacaoLead].filter(Boolean).forEach((campo) => usados.add(campo));
  const cliente = selecionarCamposCrmAr(campos, ['cpf', 'cnpj', 'razão social', 'razao social', 'nascimento', 'profissão', 'profissao', 'e-mail', 'email', 'telefone', 'celular', 'whatsapp', 'origem do cliente'], usados)
    .filter((campo) => {
      const nomeCampo = normalizarNomeCampoCrm(obterNomeCampoCrm(campo)).replace(/[-\s]/g, '');
      return !nomeCampo.includes('emailcd/parceiro');
    });
  ordenarCamposCrmAr(cliente, [
    ['nascimento'],
    ['telefone', 'celular', 'whatsapp'],
    ['e-mail', 'email'],
    ['cpf'],
    ['cnpj'],
    ['razão social', 'razao social']
  ]);
  const pedido = selecionarCamposCrmAr(campos, ['pedido atual', 'produto', 'data de emissão', 'data emissao', 'data de vencimento', 'vencimento', 'renovação', 'renovacao'], usados);
  ordenarCamposCrmAr(pedido, [
    ['pedido atual'],
    ['produto'],
    ['data de emissão', 'data emissao', 'emissao'],
    ['data de vencimento', 'vencimento', 'renovação', 'renovacao']
  ]);
  const parceiro = selecionarCamposCrmAr(campos, ['parceiro de indicação', 'parceiro', 'indicação', 'indicacao'], usados);
  const vencimentoExiste = pedido.some((campo) => normalizarNomeCampoCrm(obterNomeCampoCrm(campo)).includes('vencimento'));
  if (!vencimentoExiste && item.data_vencimento) {
    pedido.push({ name: 'Data de Vencimento', value: item.data_vencimento });
  }
  const outros = campos.filter((campo) => !usados.has(campo) && obterValorCampoCrmAr(campo) !== '—');
  const cpf = campoCpf ? formatarCampoCrmAr('cpf', obterValorCampoCrmAr(campoCpf)) : '';
  const podeEditar = pode('painel_ar', 'update');
  const taskId = dados.clickup_task_id || '';
  const cadastroPendente = !taskId || item.sync_status !== 'synced' || dados.cadastro_pendente_clickup;

  return `
    <section class="ar-crm-detail-screen" aria-labelledby="ar-crm-detail-title">
      <div class="ar-crm-detail-screen-header">
        <div>
          <button class="secondary-btn" type="button" onclick="fecharVisualizacaoCrmAr()">← Voltar para clientes</button>
          <span class="ar-crm-phase1-kicker">${cadastroPendente ? 'CADASTRO PENDENTE' : 'CADASTRO IMPORTADO'}</span>
          ${state.ar.crm.editando ? `<label class="ar-crm-edit-field ar-crm-edit-title-field"><span>Nome do cliente</span><input id="ar-crm-edit-name" class="config-input ar-crm-edit-input ar-crm-edit-title" type="text" value="${escapeAttr(nomeCliente)}" aria-label="Nome do cliente" required oninput="marcarAlteracaoCamposCrmAr()" ${state.ar.crm.salvandoEdicao ? 'disabled' : ''}></label>` : `<h3 id="ar-crm-detail-title">${escapeHtml(nomeCliente)}</h3>`}
          <div class="ar-crm-header-pills" aria-label="Status do cadastro">
            ${state.ar.crm.editando ? renderEditorStatusCrmAr(item.status) : `<div class="ar-crm-header-status-item ar-crm-status-${escapeAttr(obterClasseStatusCrmAr(item.status))}"><span class="ar-crm-header-status-label">Status</span><span class="ar-crm-lead-pill">${escapeHtml(obterRotuloStatusCrmAr(item.status))}</span></div>`}
            ${state.ar.crm.editando && campoSituacaoLead ? renderEditorSituacaoLeadCrmAr(campoSituacaoLead) : `<div class="ar-crm-header-status-item ar-crm-status-${escapeAttr(obterClasseStatusCrmAr(campoSituacaoLead ? obterValorCampoCrmAr(campoSituacaoLead) : ''))}"><span class="ar-crm-header-status-label">Situação do Lead</span><span class="ar-crm-lead-pill">${escapeHtml(campoSituacaoLead ? obterValorCampoCrmAr(campoSituacaoLead) : '—')}</span></div>`}
          </div>
        </div>
        <div class="ar-crm-detail-header-actions">
          ${state.ar.crm.editando ? `<button class="secondary-btn" type="button" onclick="cancelarEdicaoCamposCrmAr()" ${state.ar.crm.salvandoEdicao ? 'disabled' : ''}>Cancelar</button><button id="ar-crm-save-fields" class="save-btn" type="button" onclick="salvarCamposCrmAr()" ${!state.ar.crm.edicaoAlterada || state.ar.crm.salvandoEdicao ? 'disabled' : ''}>${state.ar.crm.salvandoEdicao ? 'Salvando...' : 'Salvar'}</button>` : `${podeEditar ? `<button class="save-btn" type="button" onclick="sincronizarCadastroCrmAr('${escapeAttr(item.id)}')" ${state.ar.crm.sincronizandoCadastro ? 'disabled' : ''}>${state.ar.crm.sincronizandoCadastro ? 'Sincronizando...' : 'Sincronizar agora'}</button>` : ''}${podeEditar && taskId ? '<button class="secondary-btn" type="button" onclick="editarCamposCrmAr()">Editar campos</button>' : ''}`}
          <span class="ar-crm-sync-badge ${escapeAttr(item.sync_status || 'pending')}">${escapeHtml(obterRotuloEstadoSincronizacaoCrmAr(item.sync_status))}</span>
          ${dados.clickup_url ? `<a class="secondary-btn" href="${escapeAttr(dados.clickup_url)}" target="_blank" rel="noopener">Abrir no ClickUp</a>` : ''}
        </div>
      </div>
      <div class="ar-crm-detail-layout">
        <main class="ar-crm-detail-main">
          ${renderGrupoCamposCrmAr('Dados do cliente', cliente)}
          ${renderGrupoCamposCrmAr('Dados do Pedido', pedido, 'ar-crm-order-data', cpf ? `<button class="secondary-btn ar-crm-related-orders-button" type="button" onclick="abrirPedidosRelacionadosCrmAr('${escapeAttr(cpf)}')">Ver pedidos deste CPF</button>` : '')}
          ${renderGrupoCamposCrmAr('Parceiro de Indicação', parceiro)}
          ${renderGrupoCamposCrmAr('Outras informações', outros, 'ar-crm-secondary-data')}
          <div class="ar-crm-detail-section ar-crm-description-block">
            ${state.ar.crm.editando ? '' : '<span>Descrição</span>'}
            ${state.ar.crm.editando ? `<label class="ar-crm-edit-field"><span>Descrição</span><textarea id="ar-crm-edit-description" class="config-input config-textarea ar-crm-edit-input" rows="4" oninput="marcarAlteracaoCamposCrmAr()" ${state.ar.crm.salvandoEdicao ? 'disabled' : ''}>${escapeHtml(dados.descricao || '')}</textarea></label>` : `<p>${escapeHtml(descricao)}</p>`}
          </div>
          <div class="ar-crm-sync-meta" aria-label="Origem e sincronização">
            <span>Lista: ${escapeHtml(dados.lista?.name || dados.lista?.id || '—')}</span>
            <span>Pasta: ${escapeHtml(dados.pasta?.name || dados.pasta?.id || '—')}</span>
            <span>Criado: ${escapeHtml(formatarDataHoraCrmAr(dados.data_criacao) || '—')}</span>
            <span>Atualizado: ${escapeHtml(formatarDataHoraCrmAr(dados.data_atualizacao) || '—')}</span>
            <span>ID: ${escapeHtml(dados.clickup_task_id || '—')}</span>
          </div>
          ${renderAnexosCrmAr()}
        </main>
        ${renderAtividadeCrmAr()}
      </div>
      ${renderPedidosRelacionadosCrmAr()}
    </section>
  `;
}

function extrairTextoComentarioCrmAr(comentario) {
  if (typeof comentario?.comment_text === 'string') return comentario.comment_text;
  if (Array.isArray(comentario?.comment_text)) return comentario.comment_text.map((item) => item.text || item.value || '').join('');
  return comentario?.comment_text?.text || comentario?.text || 'Comentário sem texto';
}

function achatarRespostasCrmAr(respostas = []) {
  return respostas.flatMap((resposta) => [
    resposta,
    ...achatarRespostasCrmAr(Array.isArray(resposta.replies) ? resposta.replies : [])
  ]);
}

function escaparRegexCrmAr(valor = '') {
  return String(valor).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderTextoComentarioCrmAr(comentario) {
  let html = escapeHtml(extrairTextoComentarioCrmAr(comentario));
  const mencoes = Array.isArray(comentario.hub_mentions) ? comentario.hub_mentions : [];
  mencoes
    .filter((mention) => mention.display_name)
    .sort((a, b) => String(b.display_name).length - String(a.display_name).length)
    .forEach((mention) => {
      const token = `@${mention.display_name}`;
      const escapedToken = escapeHtml(token);
      html = html.replace(new RegExp(escaparRegexCrmAr(escapedToken), 'g'), `<span class="ar-crm-mention" data-mention-user-id="${escapeAttr(mention.user_id || '')}">${escapedToken}</span>`);
    });
  return html;
}

function renderReacoesComentarioCrmAr(comentario) {
  const reacoes = Array.isArray(comentario.hub_reactions) ? comentario.hub_reactions : [];
  const agrupadas = new Map();
  reacoes.forEach((reaction) => {
    const atual = agrupadas.get(reaction.emoji) || { total: 0, active: false };
    atual.total += 1;
    atual.active = atual.active || String(reaction.user_id) === String(state.ar.crm.atividade.viewerId);
    agrupadas.set(reaction.emoji, atual);
  });
  const pills = Array.from(agrupadas.entries()).map(([emoji, dados]) => `<button type="button" class="ar-crm-reaction-pill ${dados.active ? 'is-active' : ''}" onclick="alternarReacaoComentarioCrmAr('${escapeAttr(comentario.id || '')}', '${escapeAttr(emoji)}')" aria-label="Reagir com ${escapeAttr(emoji)}">${emoji} <span>${dados.total}</span></button>`).join('');
  const menuAberto = state.ar.crm.atividade.reactionMenuFor === String(comentario.id || '');
  const menu = menuAberto ? `<span class="ar-crm-reaction-menu">${['👍', '❤️', '😂', '😮', '😢', '🎉'].map((emoji) => `<button type="button" onclick="alternarReacaoComentarioCrmAr('${escapeAttr(comentario.id || '')}', '${escapeAttr(emoji)}')" aria-label="Reagir com ${escapeAttr(emoji)}">${emoji}</button>`).join('')}</span>` : '';
  return `<div class="ar-crm-comment-reactions">${pills}${menu}<button type="button" class="ar-crm-reaction-trigger" onclick="alternarMenuReacoesCrmAr('${escapeAttr(comentario.id || '')}')" aria-label="Adicionar reação">☺</button></div>`;
}

function renderComentarioCrmAr(comentario, nivel = 0) {
  const id = comentario.id || '';
  const autor = comentario.user?.username || comentario.user?.initials || 'Usuário';
  const estadoEnvio = comentario.hub_pending === 'error' ? 'Falha no envio' : comentario.hub_pending ? 'Enviando…' : formatarDataHoraCrmAr(comentario.date) || '';
  const respostas = nivel === 0 ? achatarRespostasCrmAr(Array.isArray(comentario.replies) ? comentario.replies : []) : [];
  const respostaAberta = nivel === 0 && state.ar.crm.atividade.respondingTo === String(id);
  const respostasRecolhidas = nivel === 0 && respostas.length > 1 && state.ar.crm.atividade.repliesCollapsed[id] !== false;
  return `<article class="ar-crm-comment-item" style="--crm-comment-level:${Math.min(nivel, 4)}">
    <div><strong>${escapeHtml(autor)}</strong><small class="${comentario.hub_pending === 'error' ? 'is-error' : comentario.hub_pending ? 'is-pending' : ''}">${escapeHtml(estadoEnvio)}</small></div>
    <p>${renderTextoComentarioCrmAr(comentario)}</p>
    ${nivel === 0 ? `<div class="ar-crm-comment-actions">
      <button type="button" data-comment-id="${escapeAttr(id)}" onclick="responderComentarioDetalheCrmAr(this.dataset.commentId)">Responder</button>
      ${respostas.length ? `<button type="button" class="ar-crm-replies-toggle" onclick="alternarRespostasComentarioCrmAr('${escapeAttr(id)}')" aria-expanded="${respostasRecolhidas ? 'false' : 'true'}">${respostasRecolhidas ? '▸' : '▾'} ${respostas.length} ${respostas.length === 1 ? 'resposta' : 'respostas'}</button>` : ''}
      ${renderReacoesComentarioCrmAr(comentario)}
    </div>` : ''}
    ${comentario.hub_pending === 'error' ? `<div class="ar-crm-comment-pending-error"><span>${escapeHtml(comentario.hub_error || 'Não foi possível enviar.')}</span><button type="button" onclick="reenviarComentarioPendenteCrmAr('${escapeAttr(id)}')">Reenviar</button></div>` : ''}
    ${respostaAberta ? `<div class="ar-crm-reply-compose">
      <div class="ar-crm-comment-toolbar" aria-label="Formatação da resposta">
        <button type="button" title="Negrito" onclick="formatarTextoComentarioCrmAr('negrito', 'ar-crm-reply-editor')"><strong>B</strong></button>
        <button type="button" title="Itálico" onclick="formatarTextoComentarioCrmAr('italico', 'ar-crm-reply-editor')"><em>I</em></button>
        <button type="button" title="Sublinhado" onclick="formatarTextoComentarioCrmAr('sublinhado', 'ar-crm-reply-editor')"><u>U</u></button>
        <button type="button" title="Tachado" onclick="formatarTextoComentarioCrmAr('tachado', 'ar-crm-reply-editor')"><s>S</s></button>
        <button type="button" class="ar-crm-format-color-yellow" title="Destacar em amarelo" onclick="formatarTextoComentarioCrmAr('cor-#fff3a3', 'ar-crm-reply-editor')">A</button>
        <button type="button" class="ar-crm-format-color-blue" title="Destacar em azul" onclick="formatarTextoComentarioCrmAr('cor-#cfe8ff', 'ar-crm-reply-editor')">A</button>
        <button type="button" class="ar-crm-format-color-red" title="Destacar em vermelho" onclick="formatarTextoComentarioCrmAr('cor-#ffd6d6', 'ar-crm-reply-editor')">A</button>
      </div>
      <div class="ar-crm-reply-editor-wrap"><div id="ar-crm-reply-editor" class="ar-crm-reply-editor" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="Escreva uma resposta..." oninput="aoDigitarComentarioCrmAr(this)" onkeydown="acionarAtalhoComentarioCrmAr(event, 'ar-crm-reply-editor')"></div><div class="ar-crm-mention-menu" data-for="ar-crm-reply-editor" hidden></div></div>
      <div><button type="button" class="secondary-btn" onclick="cancelarRespostaComentarioCrmAr()">Cancelar</button><button type="button" class="save-btn" onclick="enviarRespostaComentarioCrmAr('${escapeAttr(id)}')" ${state.ar.crm.atividade.saving ? 'disabled' : ''}>${state.ar.crm.atividade.saving ? 'Respondendo...' : 'Enviar resposta'}</button></div>
    </div>` : ''}
    ${respostas.length && !respostasRecolhidas ? `<div class="ar-crm-comment-replies">${respostas.map((resposta) => renderComentarioCrmAr(resposta, nivel + 1)).join('')}</div>` : ''}
  </article>`;
}

function renderAtividadeCrmAr() {
  const atividade = state.ar.crm.atividade;
  const comentarios = atividade.comments || [];
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id || '';
  return `<aside class="ar-crm-comments-column" aria-label="Comentários">
    <div class="ar-crm-comments-header"><span>Comentários</span><small>${comentarios.length}</small></div>
    ${atividade.loading ? renderHubLoading('Carregando atividade...') : `
      ${atividade.message ? `<p class="admin-message">${escapeHtml(atividade.message)}</p>` : ''}
      ${!taskId ? '<p class="ar-crm-detail-muted">Este cadastro ainda não possui uma tarefa no ClickUp. A atividade será liberada após a sincronização.</p>' : `<div class="ar-crm-comment-compose">
        <div class="ar-crm-comment-toolbar" aria-label="Formatação do comentário">
          <button type="button" title="Negrito" onclick="formatarTextoComentarioCrmAr('negrito')"><strong>B</strong></button>
          <button type="button" title="Itálico" onclick="formatarTextoComentarioCrmAr('italico')"><em>I</em></button>
          <button type="button" title="Sublinhado" onclick="formatarTextoComentarioCrmAr('sublinhado')"><u>U</u></button>
          <button type="button" title="Tachado" onclick="formatarTextoComentarioCrmAr('tachado')"><s>S</s></button>
          <button type="button" title="Citação" onclick="formatarTextoComentarioCrmAr('citacao')">❝</button>
          <button type="button" title="Lista" onclick="formatarTextoComentarioCrmAr('lista')">☷</button>
          <button type="button" class="ar-crm-format-color-yellow" title="Destacar em amarelo" onclick="formatarTextoComentarioCrmAr('cor-#fff3a3')">A</button>
          <button type="button" class="ar-crm-format-color-blue" title="Destacar em azul" onclick="formatarTextoComentarioCrmAr('cor-#cfe8ff')">A</button>
          <button type="button" class="ar-crm-format-color-red" title="Destacar em vermelho" onclick="formatarTextoComentarioCrmAr('cor-#ffd6d6')">A</button>
        </div>
        <div class="ar-crm-comment-editor-wrap"><div id="ar-crm-new-comment" class="ar-crm-comment-editor" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="Adicionar comentário" oninput="aoDigitarComentarioCrmAr(this)" onkeydown="acionarAtalhoComentarioCrmAr(event)"></div><div class="ar-crm-mention-menu" data-for="ar-crm-new-comment" hidden></div><span class="ar-crm-comment-resize-handle" title="Redimensionar" onmousedown="iniciarRedimensionamentoComentarioCrmAr(event)"></span></div>
        <div class="ar-crm-comment-submit"><button class="save-btn" type="button" onclick="criarComentarioDetalheCrmAr()" ${atividade.saving ? 'disabled' : ''}>${atividade.saving ? atividade.savingAction : 'Adicionar comentário'}</button></div>
      </div>`}
      <div class="ar-crm-comments-list">
        ${comentarios.length ? comentarios.map((comentario) => renderComentarioCrmAr(comentario)).join('') : '<p class="ar-crm-detail-muted">Nenhum comentário encontrado.</p>'}
      </div>
    `}
  </aside>`;
}

function alternarVisualizacaoAnexosCrmAr(view) {
  state.ar.crm.atividade.attachmentView = view === 'grid' ? 'grid' : 'list';
  renderPainelAr();
}

function renderAnexoPreviewCrmAr(anexo, index) {
  const url = anexo.url || anexo.thumbnail || '';
  const previewUrl = anexo.thumbnail || ((anexo.type || anexo.content_type || anexo.mime_type || '').startsWith('image/') ? anexo.url || '' : '');
  const nome = anexo.title || anexo.filename || `Anexo ${index + 1}`;
  const kind = getHubAttachmentPreviewKind({ nome, tipo: anexo.type || anexo.content_type || anexo.mime_type || '' });
  const previewSource = kind === 'pdf' ? anexo.thumbnail || '' : previewUrl;
  const openAttrs = url
    ? `role="button" tabindex="0" data-attachment-url="${escapeAttr(url)}" aria-label="Visualizar ${escapeAttr(nome)}" onclick="window.open(this.dataset.attachmentUrl, '_blank', 'noopener,noreferrer')" onkeydown="if(event.key === 'Enter' || event.key === ' ') { event.preventDefault(); window.open(this.dataset.attachmentUrl, '_blank', 'noopener,noreferrer'); }"`
    : 'aria-disabled="true"';
  if ((kind === 'image' || kind === 'pdf') && previewSource) return `<div class="hub-attachment-preview is-${kind}" ${openAttrs}><img src="${escapeAttr(previewSource)}" alt="Prévia de ${escapeAttr(nome)}" loading="lazy"></div>`;
  return `<div class="hub-attachment-preview is-unavailable" ${openAttrs}><i data-lucide="file" aria-hidden="true"></i><span>Prévia indisponível</span></div>`;
}

function renderAnexosCrmAr() {
  const anexos = state.ar.crm.atividade.attachments || [];
  const taskId = state.ar.crm.detalhe?.dados?.clickup_task_id || '';
  const view = state.ar.crm.atividade.attachmentView === 'grid' ? 'grid' : 'list';
  return `<section class="hub-attachment-manager ar-crm-attachments-fixed" aria-label="Anexos" data-attachment-manager="HubAttachmentManager">
    <header class="hub-attachment-manager-header">
      <strong>Anexos</strong>
      <div class="hub-attachment-manager-toolbar" role="toolbar" aria-label="Ações dos anexos">
        <button class="icon-btn ${view === 'list' ? 'is-active' : ''}" type="button" onclick="window.alternarVisualizacaoAnexosCrmAr('list')" aria-label="Exibir anexos em lista" title="Exibir em lista" aria-pressed="${view === 'list' ? 'true' : 'false'}"><i data-lucide="list" aria-hidden="true"></i></button>
        <button class="icon-btn ${view === 'grid' ? 'is-active' : ''}" type="button" onclick="window.alternarVisualizacaoAnexosCrmAr('grid')" aria-label="Exibir anexos em miniaturas" title="Exibir em miniaturas" aria-pressed="${view === 'grid' ? 'true' : 'false'}"><i data-lucide="layout-grid" aria-hidden="true"></i></button>
        ${taskId ? '<label class="icon-btn hub-attachment-manager-include" aria-label="Incluir anexo" title="Incluir anexo"><i data-lucide="file-plus-2" aria-hidden="true"></i><input type="file" onchange="adicionarAnexoDetalheCrmAr(this)" hidden></label>' : ''}
      </div>
    </header>
    ${anexos.length ? `<div class="hub-attachment-manager-list ${view === 'grid' ? 'is-grid-view' : ''}" aria-label="Arquivos anexados">${anexos.map((anexo, index) => {
      const url = anexo.url || anexo.thumbnail || '';
      const nome = anexo.title || anexo.filename || `Anexo ${index + 1}`;
      return view === 'grid'
        ? `<article class="hub-attachment-manager-item is-grid-item">${renderAnexoPreviewCrmAr(anexo, index)}<a class="hub-attachment-manager-name" href="${url ? escapeAttr(url) : '#'}" ${url ? 'target="_blank" rel="noopener"' : 'aria-disabled="true"'}>${escapeHtml(nome)}</a></article>`
        : `<article class="hub-attachment-manager-item"><i data-lucide="archive" aria-hidden="true"></i>${url ? `<a href="${escapeAttr(url)}" target="_blank" rel="noopener">${escapeHtml(nome)}</a>` : `<span class="ar-crm-attachment-unavailable">${escapeHtml(nome)} — link indisponível</span>`}</article>`;
    }).join('')}</div>` : '<p>Nenhum anexo encontrado.</p>'}
  </section>`;
}

function normalizarNomeCampoCrm(nome) {
  return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function obterNomeCampoCrm(campo) {
  return campo?.name || campo?.field_name || 'Campo';
}

function selecionarCampoCrmAr(campos, termos) {
  const normalizados = termos.map(normalizarNomeCampoCrm);
  return campos.find((campo) => normalizados.includes(normalizarNomeCampoCrm(obterNomeCampoCrm(campo))))
    || campos.find((campo) => {
      const nome = normalizarNomeCampoCrm(obterNomeCampoCrm(campo));
      return normalizados.some((termo) => nome.includes(termo));
    });
}

function selecionarCamposCrmAr(campos, termos, usados) {
  const encontrados = campos.filter((campo) => {
    const nome = normalizarNomeCampoCrm(obterNomeCampoCrm(campo));
    const corresponde = termos.some((termo) => nome.includes(normalizarNomeCampoCrm(termo)));
    if (corresponde) usados.add(campo);
    return corresponde;
  });
  return encontrados;
}

function ordenarCamposCrmAr(campos, ordem) {
  const ordenados = [];
  ordem.forEach((termos) => {
    campos.forEach((campo) => {
      const nome = normalizarNomeCampoCrm(obterNomeCampoCrm(campo));
      if (!ordenados.includes(campo) && termos.some((termo) => nome.includes(normalizarNomeCampoCrm(termo)))) {
        ordenados.push(campo);
      }
    });
  });
  campos.forEach((campo) => {
    if (!ordenados.includes(campo)) ordenados.push(campo);
  });
  campos.splice(0, campos.length, ...ordenados);
}

function obterRotuloCampoCrmAr(nome) {
  const chave = normalizarNomeCampoCrm(nome);
  if (chave.includes('parceiro de indicacao')) return 'Nome';
  if (chave.includes('data de emissao') || chave.includes('emissao')) return 'Início de Validade';
  if (chave.includes('data de vencimento') || chave.includes('vencimento') || chave.includes('renovacao')) return 'Fim de Validade';
  return nome;
}

function obterStatusOptionsCrmAr(atual = '') {
  return Array.from(new Set([atual, ...CRM_STATUS_OPTIONS].map((status) => String(status || '').trim()).filter(Boolean)));
}

function obterClasseStatusCrmAr(valor = '') {
  const normalizado = normalizarNomeCampoCrm(valor).replace(/[_-]+/g, ' ');
  const equivalencias = {
    'em prospeccao': 'em-prospeccao',
    'prospeccao': 'em-prospeccao',
    'novo': 'em-andamento',
    'primeiro contato realizado': 'em-andamento',
    'qualificado': 'em-andamento',
    'em qualificacao': 'em-andamento',
    'em renovacao': 'em-andamento',
    'em validacao': 'em-andamento',
    'em negociacao': 'em-atencao',
    'aguardando pagamento': 'em-atencao',
    'cliente': 'cliente-ativo',
    'cliente ativo': 'cliente-ativo',
    'convertido': 'cliente-ativo',
    'pos venda': 'cliente-ativo',
    'finalizado': 'finalizado',
    'concluido': 'finalizado',
    'lead perdido': 'lead-perdido',
    'perdido': 'lead-perdido',
    'desqualificado': 'lead-perdido'
  };
  return equivalencias[normalizado]
    || 'neutro';
}

function renderEditorStatusCrmAr(atual = '') {
  const options = obterStatusOptionsCrmAr(atual).map((status) => ({
    value: status,
    label: obterRotuloStatusCrmAr(status)
  }));
  const combo = renderDropdownCrmAr('ar-crm-edit-status', atual, options, 'Status', 'status', 'status', true);
  return `<label class="ar-crm-header-status-item ar-crm-status-edit ar-crm-status-${escapeAttr(obterClasseStatusCrmAr(atual))}"><span class="ar-crm-header-status-label">Status</span><div class="ar-crm-status-edit-row">${combo}<button class="secondary-btn ar-crm-status-next" type="button" onclick="avancarStatusCrmAr()" aria-label="Avançar status" title="Avançar status" ${state.ar.crm.salvandoEdicao ? 'disabled' : ''}>▶</button></div></label>`;
}

function renderEditorSituacaoLeadCrmAr(campo) {
  const atual = obterValorCampoCrmAr(campo) === '—' ? '' : obterValorCampoCrmAr(campo);
  const options = Array.isArray(campo.type_config?.options)
    ? campo.type_config.options.map((option) => ({
      value: String(option.id ?? option.orderindex ?? option.value ?? ''),
      label: String(option.name || option.label || option.value || option.id || '')
    }))
    : obterStatusOptionsCrmAr(atual);
  const classeStatus = obterClasseStatusCrmAr(atual);
  const combo = renderDropdownCrmAr(campo.id || 'ar-crm-edit-situacao-lead', atual, options, 'Situação do Lead', 'custom', campo.type || 'dropdown', true);
  return `<label class="ar-crm-header-status-item ar-crm-status-edit ar-crm-lead-situacao-edit ar-crm-status-${escapeAttr(classeStatus)}"><span class="ar-crm-header-status-label">Situação do Lead</span>${combo}</label>`;
}

function renderDropdownCrmAr(id, valorAtual, options, rotulo, tipo = 'custom', campoTipo = tipo, statusVisual = false) {
  const valor = String(valorAtual || '');
  const menuId = `${id}-menu`;
  const maiorOpcao = options.reduce((maior, option) => Math.max(maior, String(typeof option === 'string' ? option : option.label || '').length), 0);
  const larguraDropdown = Math.min(220, Math.max(112, Math.round(maiorOpcao * 7.2 + 28)));
  const optionButtons = options.map((option) => {
    const label = typeof option === 'string' ? option : option.label;
    const value = typeof option === 'string' ? option : option.value;
    const selecionada = String(value) === String(valorAtual);
    return `<button class="ar-crm-dropdown-option hub-filter-dropdown-option ${selecionada ? 'is-selected' : ''}" type="button" role="option" aria-selected="${selecionada ? 'true' : 'false'}" data-value="${escapeAttr(value)}" data-label="${escapeAttr(label)}" onclick="selecionarDropdownCrmAr(this)">${escapeHtml(label)}</button>`;
  }).join('');
  return `<div class="ar-crm-combobox hub-filter-combobox" style="--crm-dropdown-width:${larguraDropdown}px" data-dropdown-type="${escapeAttr(tipo)}"><input id="${escapeAttr(id)}" class="config-input ar-crm-edit-input ${tipo === 'custom' ? 'ar-crm-edit-custom-field' : ''}" type="text" value="${escapeAttr(valor)}" data-field-id="${tipo === 'custom' ? escapeAttr(id) : ''}" data-field-type="${escapeAttr(campoTipo)}" data-selected-value="${escapeAttr(valor)}" data-status-presentation="${statusVisual ? 'true' : 'false'}" data-dropdown-menu-id="${escapeAttr(menuId)}" aria-label="${escapeAttr(rotulo)}" aria-expanded="false" autocomplete="off" required onfocus="abrirDropdownCrmAr(this, event)" oninput="filtrarDropdownCrmAr(this, event)" ${state.ar.crm.salvandoEdicao ? 'disabled' : ''}><div id="${escapeAttr(menuId)}" class="ar-crm-dropdown-menu hub-filter-dropdown-menu" data-dropdown-input-id="${escapeAttr(id)}" role="listbox" aria-label="${escapeAttr(rotulo)}" hidden>${optionButtons}</div></div>`;
}

function posicionarDropdownCrmAr(input, menu) {
  const rect = input.getBoundingClientRect();
  const margem = 8;
  const alturaMaxima = Math.min(280, window.innerHeight - (margem * 2));
  const larguraDisponivel = Math.max(1, window.innerWidth - (margem * 2));
  const largura = Math.min(rect.width, larguraDisponivel);
  const esquerda = Math.min(
    Math.max(margem, rect.left),
    Math.max(margem, window.innerWidth - largura - margem),
  );
  menu.hidden = false;
  menu.style.left = `${esquerda}px`;
  menu.style.width = `${largura}px`;
  menu.style.maxHeight = `${alturaMaxima}px`;
  const altura = Math.min(menu.scrollHeight, alturaMaxima);
  const abaixo = window.innerHeight - rect.bottom - margem;
  const top = abaixo >= Math.min(altura, 280) ? rect.bottom + 4 : Math.max(margem, rect.top - altura - 4);
  menu.style.top = `${top}px`;
}

function reposicionarDropdownsCrmAr() {
  document.querySelectorAll('.ar-crm-dropdown-menu:not([hidden])').forEach((menu) => {
    const input = document.getElementById(menu.dataset.dropdownInputId || '');
    if (input) posicionarDropdownCrmAr(input, menu);
  });
}

function atualizarClasseStatusCrmAr(valor, campo = document.querySelector('.ar-crm-status-edit')) {
  if (!campo) return;
  Array.from(campo.classList)
    .filter((classe) => classe.startsWith('ar-crm-status-') && classe !== 'ar-crm-status-edit')
    .forEach((classe) => campo.classList.remove(classe));
  const slug = obterClasseStatusCrmAr(valor);
  campo.classList.add(`ar-crm-status-${slug}`);
}

function abrirDropdownCrmAr(input, event) {
  event?.stopPropagation();
  document.querySelectorAll('.ar-crm-dropdown-menu:not([hidden])').forEach((menu) => {
    menu.hidden = true;
    document.getElementById(menu.dataset.dropdownInputId || '')?.setAttribute('aria-expanded', 'false');
  });
  const menu = document.getElementById(input?.dataset?.dropdownMenuId || '');
  if (!menu) return;
  if (menu.parentElement !== document.body) document.body.appendChild(menu);
  input.setAttribute('aria-expanded', 'true');
  posicionarDropdownCrmAr(input, menu);
}

function filtrarDropdownCrmAr(input, event) {
  event?.stopPropagation();
  input.dataset.selectedValue = '';
  const menu = document.getElementById(input?.dataset?.dropdownMenuId || '');
  if (!menu) return;
  const termo = normalizarNomeCampoCrm(input.value);
  menu.querySelectorAll('.ar-crm-dropdown-option').forEach((option) => {
    option.hidden = termo && !normalizarNomeCampoCrm(option.dataset.label).includes(termo);
  });
  posicionarDropdownCrmAr(input, menu);
  if (input.dataset.statusPresentation === 'true') atualizarClasseStatusCrmAr(input.value, input.closest('.ar-crm-status-edit'));
  marcarAlteracaoCamposCrmAr();
}

function selecionarDropdownCrmAr(option) {
  const menu = option?.closest('.ar-crm-dropdown-menu');
  const input = document.getElementById(menu?.dataset?.dropdownInputId || '');
  if (!input) return;
  input.value = option.dataset.label || '';
  input.dataset.selectedValue = option.dataset.value || '';
  menu.querySelectorAll('.ar-crm-dropdown-option').forEach((item) => {
    const selecionada = item === option;
    item.classList.toggle('is-selected', selecionada);
    item.setAttribute('aria-selected', selecionada ? 'true' : 'false');
  });
  if (menu) menu.hidden = true;
  input.setAttribute('aria-expanded', 'false');
  if (input.dataset.statusPresentation === 'true') atualizarClasseStatusCrmAr(input.value, input.closest('.ar-crm-status-edit'));
  marcarAlteracaoCamposCrmAr();
}

function fecharDropdownCrmAr(event) {
  if (event?.target?.closest?.('.ar-crm-combobox')) return;
  document.querySelectorAll('.ar-crm-dropdown-menu').forEach((menu) => {
    menu.hidden = true;
    const input = document.getElementById(menu.dataset.dropdownInputId || '');
    input?.setAttribute('aria-expanded', 'false');
    const combo = input?.closest('.ar-crm-combobox');
    if (input && combo && menu.parentElement === document.body) combo.appendChild(menu);
  });
}

function renderGrupoCamposCrmAr(titulo, campos, classe = '', acao = '') {
  if (!campos.length && !acao) return '';
  return `
    <section class="ar-crm-detail-section ar-crm-field-group ${escapeAttr(classe)}">
      <div class="ar-crm-field-group-heading"><span>${escapeHtml(titulo)}</span>${acao}</div>
      <div class="ar-crm-field-group-grid">
        ${campos.map((campo) => {
          const nome = obterNomeCampoCrm(campo);
          const rotulo = obterRotuloCampoCrmAr(nome);
          return `<div class="ar-crm-field">${state.ar.crm.editando ? renderControleCampoCrmAr(campo, rotulo) : `<small>${escapeHtml(rotulo)}</small><strong>${escapeHtml(formatarCampoCrmAr(nome, obterValorCampoCrmAr(campo)))}</strong>`}</div>`;
        }).join('')}
      </div>
    </section>
  `;
}

function campoCrmArEditavel(campo) {
  return ['text', 'short_text', 'textarea', 'date', 'number', 'currency', 'dropdown', 'drop_down', 'url', 'email', 'phone'].includes(String(campo?.type || '').toLowerCase());
}

function valorCampoEdicaoCrmAr(campo) {
  const valor = campo?.value ?? '';
  if (String(campo?.type || '').toLowerCase() === 'date' && /^\d{10,13}$/.test(String(valor))) {
    const data = new Date(String(valor).length === 10 ? Number(valor) * 1000 : Number(valor));
    if (!Number.isNaN(data.getTime())) return data.toISOString().slice(0, 10);
  }
  return typeof valor === 'object' ? '' : String(valor);
}

function valorCampoEdicaoFormatadoCrmAr(campo) {
  const valor = valorCampoEdicaoCrmAr(campo);
  const mascara = obterMascaraCampoCrmAr(obterNomeCampoCrm(campo));
  return mascara ? formatarMascaraParceiro(valor, mascara) : valor;
}

function renderControleCampoCrmAr(campo, rotulo) {
  if (!campoCrmArEditavel(campo)) return `<div class="ar-crm-edit-field"><span>${escapeHtml(rotulo)}</span><strong>${escapeHtml(formatarCampoCrmAr(obterNomeCampoCrm(campo), obterValorCampoCrmAr(campo)))} <small>(somente leitura)</small></strong></div>`;
  const tipo = String(campo.type || '').toLowerCase();
  const id = escapeAttr(campo.id || '');
  const mascara = obterMascaraCampoCrmAr(rotulo || obterNomeCampoCrm(campo));
  const valor = escapeAttr(valorCampoEdicaoFormatadoCrmAr(campo));
  if ((tipo === 'dropdown' || tipo === 'drop_down') && Array.isArray(campo.type_config?.options)) {
    const options = campo.type_config.options.map((option) => ({
      value: String(option.id ?? option.orderindex ?? option.value ?? ''),
      label: String(option.name || option.label || option.value || option.id || '')
    }));
    const input = renderDropdownCrmAr(campo.id || '', obterValorCampoCrmAr(campo) === '—' ? '' : obterValorCampoCrmAr(campo), options, rotulo, 'custom', tipo);
    return `<label class="ar-crm-edit-field"><span>${escapeHtml(rotulo)}</span>${input}</label>`;
  }
  const inputType = tipo === 'date' ? 'date' : tipo === 'number' || tipo === 'currency' ? 'number' : 'text';
  const maskAttribute = mascara ? ` data-crm-mask="${escapeAttr(mascara)}" oninput="aplicarMascaraCrmAr(this); marcarAlteracaoCamposCrmAr()"` : ' oninput="marcarAlteracaoCamposCrmAr()"';
  return `<label class="ar-crm-edit-field"><span>${escapeHtml(rotulo)}</span><input class="config-input ar-crm-edit-input ar-crm-edit-custom-field" data-field-id="${id}" data-field-type="${escapeAttr(tipo)}" type="${inputType}" value="${valor}" aria-label="${escapeAttr(rotulo)}"${maskAttribute} ${state.ar.crm.salvandoEdicao ? 'disabled' : ''}></label>`;
}

function editarCamposCrmAr() {
  const item = state.ar.crm.detalhe;
  const taskId = item?.dados?.clickup_task_id;
  if (!item || !taskId) return;
  if (!pode('painel_ar', 'update')) {
    state.ar.crm.atividade.message = 'Seu usuário não possui permissão para editar o CRM AR.';
    renderPainelAr();
    return;
  }
  state.ar.crm.editando = true;
  state.ar.crm.edicaoAlterada = false;
  renderPainelAr();
}

function marcarAlteracaoCamposCrmAr() {
  const item = state.ar.crm.detalhe;
  if (!item) return;
  const nome = document.getElementById('ar-crm-edit-name')?.value?.trim() || '';
  const descricao = document.getElementById('ar-crm-edit-description')?.value ?? '';
  const status = document.getElementById('ar-crm-edit-status')?.value?.trim() || '';
  const camposAlterados = Array.from(document.querySelectorAll('.ar-crm-edit-custom-field')).some((input) => {
    const original = (item.dados?.campos_personalizados || []).find((campo) => String(campo.id) === String(input.dataset.fieldId));
    if (!original) return false;
    const tipo = String(original.type || '').toLowerCase();
    const originalValue = ['dropdown', 'drop_down'].includes(tipo) ? obterValorCampoCrmAr(original) : valorCampoEdicaoFormatadoCrmAr(original);
    return String(input.value) !== String(originalValue ?? '');
  });
  state.ar.crm.edicaoAlterada = nome !== String(item.nome || '').trim()
    || descricao !== String(item.dados?.descricao || '')
    || status !== String(item.status || '').trim()
    || camposAlterados;
  const botaoSalvar = document.getElementById('ar-crm-save-fields');
  if (botaoSalvar) botaoSalvar.disabled = !state.ar.crm.edicaoAlterada || state.ar.crm.salvandoEdicao;
}

function avancarStatusCrmAr() {
  const input = document.getElementById('ar-crm-edit-status');
  if (!input || state.ar.crm.salvandoEdicao) return;
  const options = obterStatusOptionsCrmAr(input.value);
  const atual = options.findIndex((status) => normalizarNomeCampoCrm(status) === normalizarNomeCampoCrm(input.value));
  input.value = options[(atual + 1) % options.length] || options[0] || '';
  atualizarClasseStatusCrmAr(input.value);
  marcarAlteracaoCamposCrmAr();
}

function cancelarEdicaoCamposCrmAr() {
  state.ar.crm.editando = false;
  state.ar.crm.edicaoAlterada = false;
  renderPainelAr();
}

async function salvarCamposCrmAr() {
  const item = state.ar.crm.detalhe;
  const taskId = item?.dados?.clickup_task_id;
  const nome = document.getElementById('ar-crm-edit-name')?.value?.trim();
  const descricao = document.getElementById('ar-crm-edit-description')?.value ?? '';
  if (!item || !taskId || !nome || state.ar.crm.salvandoEdicao) return;
  if (!pode('painel_ar', 'update')) {
    state.ar.crm.atividade.message = 'Seu usuário não possui permissão para editar o CRM AR.';
    renderPainelAr();
    return;
  }
  const changes = {};
  if (nome !== String(item.nome || '').trim()) changes.name = nome;
  if (descricao !== String(item.dados?.descricao || '')) changes.description = descricao;
  const status = document.getElementById('ar-crm-edit-status')?.value?.trim() || '';
  if (status !== String(item.status || '').trim()) changes.status = status;
  const customFields = Array.from(document.querySelectorAll('.ar-crm-edit-custom-field'))
    .map((input) => {
      const original = (item.dados?.campos_personalizados || []).find((campo) => String(campo.id) === String(input.dataset.fieldId));
      let value = input.value;
      if (['dropdown', 'drop_down'].includes(String(input.dataset.fieldType || '').toLowerCase())) {
        const options = Array.isArray(original?.type_config?.options) ? original.type_config.options : [];
        const option = options.find((candidate) => normalizarNomeCampoCrm(candidate.name || candidate.label || candidate.value) === normalizarNomeCampoCrm(input.value));
        value = option ? (option.id ?? option.orderindex ?? option.value) : (input.value ? input.value : null);
      }
      return { id: input.dataset.fieldId, value };
    })
    .filter((field) => {
      const original = (item.dados?.campos_personalizados || []).find((campo) => String(campo.id) === String(field.id));
      if (!field.id || !original) return false;
      const tipo = String(original.type || '').toLowerCase();
      const originalValue = ['dropdown', 'drop_down'].includes(tipo)
        ? obterValorCampoCrmAr(original)
        : valorCampoEdicaoFormatadoCrmAr(original);
      return String(field.value ?? '') !== String(originalValue ?? '');
    });
  if (customFields.length) changes.custom_fields = customFields;
  if (!Object.keys(changes).length) {
    state.ar.crm.editando = false;
    state.ar.crm.edicaoAlterada = false;
    renderPainelAr();
    return;
  }

  try {
    state.ar.crm.salvandoEdicao = true;
    renderPainelAr();
    const response = await chamarApi('updateArCrmTask', { taskId, itemId: item.id, changes });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível salvar os campos.'));
    if (Object.prototype.hasOwnProperty.call(changes, 'name')) item.nome = nome;
    if (Object.prototype.hasOwnProperty.call(changes, 'status')) item.status = status;
    item.dados = { ...(item.dados || {}), descricao };
    customFields.forEach((field) => {
      const atual = (item.dados.campos_personalizados || []).find((campo) => String(campo.id) === String(field.id));
      if (atual) {
        atual.value = field.value;
        atual.valor_original = field.value;
        const options = Array.isArray(atual.type_config?.options) ? atual.type_config.options : [];
        const option = options.find((item) => [item.id, item.orderindex, item.value].some((value) => String(value ?? '') === String(field.value ?? '')));
        atual.display_value = option?.name || option?.label || option?.value || field.value || '—';
      }
    });
    state.ar.crm.editando = false;
    state.ar.crm.edicaoAlterada = false;
    state.ar.crm.salvandoEdicao = false;
    item.sync_status = 'pending';
    renderPainelAr();
  } catch (erro) {
    state.ar.crm.salvandoEdicao = false;
    state.ar.crm.atividade.message = erro.message || 'Não foi possível salvar os campos.';
    renderPainelAr();
  }
}

function obterCampoRelacionadoCrmAr(campos, termos, fallback = '—') {
  const campo = selecionarCampoCrmAr(campos, termos);
  return campo ? formatarCampoCrmAr(obterNomeCampoCrm(campo), obterValorCampoCrmAr(campo)) : fallback;
}

function renderPedidosRelacionadosCrmAr() {
  const modal = state.ar.crm.pedidosRelacionados;
  if (!modal.aberto) return '';
  return `
    <div class="modal-backdrop ar-crm-related-modal-backdrop" role="dialog" aria-modal="true" aria-label="Pedidos relacionados ao CPF" onclick="if(event.target === this) fecharPedidosRelacionadosCrmAr()">
      <section class="ar-crm-related-modal">
        <header class="ar-crm-related-modal-header">
          <div><span class="ar-crm-phase1-kicker">PEDIDOS RELACIONADOS</span><h3>Pedidos do CPF ${escapeHtml(formatarCampoCrmAr('cpf', modal.cpf))}</h3></div>
          <button class="secondary-btn" type="button" onclick="fecharPedidosRelacionadosCrmAr()">Fechar</button>
        </header>
        ${modal.loading ? renderHubLoading('Carregando pedidos...') : modal.message ? `<p class="admin-message">${escapeHtml(modal.message)}</p>` : modal.items.length ? `
          <div class="ar-crm-related-list">
            ${modal.items.map((registro) => {
              const campos = Array.isArray(registro.campos_personalizados) ? registro.campos_personalizados : [];
              const atual = state.ar.crm.detalhe?.id === registro.id;
              return `<article class="ar-crm-related-card ${atual ? 'is-current' : ''}">
                ${atual ? '<span class="ar-crm-current-pill">Cadastro atual</span>' : ''}
                <div class="ar-crm-related-grid">
                  <div><small>Pedido</small><strong>${escapeHtml(obterCampoRelacionadoCrmAr(campos, ['pedido atual'], registro.nome || '—'))}</strong></div>
                  <div><small>CNPJ</small><strong>${escapeHtml(obterCampoRelacionadoCrmAr(campos, ['cnpj']))}</strong></div>
                  <div><small>Produto</small><strong>${escapeHtml(obterCampoRelacionadoCrmAr(campos, ['produto']))}</strong></div>
                  <div><small>Razão Social</small><strong>${escapeHtml(obterCampoRelacionadoCrmAr(campos, ['razão social', 'razao social']))}</strong></div>
                  <div class="ar-crm-related-validity"><small>Início de Validade</small><strong>${escapeHtml(obterCampoRelacionadoCrmAr(campos, ['data de emissão', 'data emissao', 'emissao']))}</strong></div>
                  <div class="ar-crm-related-validity"><small>Fim de Validade</small><strong>${escapeHtml(obterCampoRelacionadoCrmAr(campos, ['data de vencimento', 'vencimento', 'renovação', 'renovacao']))}</strong></div>
                </div>
              </article>`;
            }).join('')}
          </div>
        ` : '<p class="quick-link-empty">Nenhum outro pedido encontrado para este CPF.</p>'}
      </section>
    </div>
  `;
}

function formatarCampoCrmAr(nome, valor) {
  const chave = String(nome || '').toLowerCase();
  const texto = String(valor ?? '').trim();
  const digitos = texto.replace(/\D/g, '');

  if (chave.includes('data') || chave.includes('vencimento') || chave.includes('venc.') || chave.includes('renova') || chave.includes('prazo')) {
    const timestamp = Number(texto);
    const data = /^\d{10,13}$/.test(texto)
      ? new Date(texto.length === 10 ? timestamp * 1000 : timestamp)
      : new Date(texto);

    if (!Number.isNaN(data.getTime())) {
      return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(data);
    }
  }

  if ((chave.includes('cpf') && digitos.length <= 11) || chave === 'cpf') {
    return digitos.slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  if (chave.includes('cnpj')) {
    return digitos.slice(0, 14).replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2');
  }
  if (chave.includes('telefone') || chave.includes('celular') || chave.includes('whatsapp')) {
    const numero = digitos.startsWith('55') && digitos.length > 11 ? digitos.slice(2) : digitos;
    return numero.length > 10
      ? numero.slice(0, 11).replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2')
      : numero.slice(0, 10).replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2');
  }
  if (chave.includes('valor') || chave.includes('preço') || chave.includes('preco')) {
    const numero = Number(texto.replace(/[^\d,.-]/g, '').replace(',', '.'));
    if (Number.isFinite(numero)) return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  return texto;
}

function obterValorCampoCrmAr(campo) {
  if (campo?.display_value) return campo.display_value;

  const config = campo?.type_config || {};
  const options = Array.isArray(config.options) ? config.options : [];
  const rawValue = campo?.value;
  const rawId = rawValue && typeof rawValue === 'object'
    ? (rawValue.id ?? rawValue.orderindex)
    : rawValue;
  const option = options.find((item) => [item.id, item.orderindex, item.value].some((value) => String(value ?? '') === String(rawId ?? '')));

  return option?.name || option?.label || rawValue || '—';
}

function selecionarPaginaCrmAr(pagina) {
  const totalPaginas = Math.max(1, Math.ceil(state.ar.crm.totalItens / state.ar.crm.itensPorPagina));
  const proximaPagina = Math.max(1, Math.min(Number(pagina) || 1, totalPaginas));
  state.ar.crm.pagina = proximaPagina;
  carregarCrmAr(proximaPagina);
}


function renderValidacoesAr() {
  const validacoes = state.ar.validacoes;
  const podeEmitir = pode('painel_ar.validacoes', 'emitir_recibo');
  const podeImportar = pode('painel_ar.validacoes', 'importar');

  if (validacoes.aba === 'emitir' && !podeEmitir) {
    validacoes.aba = 'consultar';
  }

  if (validacoes.aba === 'importacao' && !podeImportar) {
    validacoes.aba = 'consultar';
  }

  return `
    <section class="ar-validacoes hub-ds-panel">
      <header class="val-top">
        <h1><i data-lucide="clipboard-list" aria-hidden="true"></i>Validações</h1>
        ${renderSubnavValidacoesAr()}
        <div class="val-actions">
          ${validacoes.aba === 'emitir' ? `
            ${pode('painel_ar.validacoes', 'importar') ? '<button class="hub-ds-button ar-validacoes-action-with-icon" type="button" onclick="abrirModalLancamentoManualValidacoesAr()"><i data-lucide="plus" aria-hidden="true"></i><span>Lançamento</span></button>' : ''}
            <button class="hub-ds-button ar-validacoes-action-with-icon ar-validacoes-tax-action" type="button" onclick="abrirConfiguracaoImpostosValidacoesAr()" aria-label="Configurar impostos do recibo" title="Configurar impostos do recibo"><i data-lucide="settings" aria-hidden="true"></i><span class="ar-validacoes-action-copy"><strong>Impostos</strong></span></button>

          ` : validacoes.aba === 'consultar' ? '<button class="hub-ds-button" type="button" onclick="carregarValidacoesAr()">Atualizar</button>' : ''}
        </div>
      </header>
      ${validacoes.message ? `<p class="hub-ds-message">${escapeHtml(validacoes.message)}</p>` : ''}
      ${renderConteudoValidacoesAr()}
    </section>
  `;
}

function renderSubnavValidacoesAr() {
  const validacoes = state.ar.validacoes;
  const podeEmitir = pode('painel_ar.validacoes', 'emitir_recibo');
  const podeImportar = pode('painel_ar.validacoes', 'importar');
  const itens = [
    ['emitir', 'Pendentes', podeEmitir],
    ['consultar', 'Recibos emitidos', true],
    ['importacao', 'Importar', podeImportar]
  ];
  return `<nav class="val-tabs" aria-label="Validações">
    ${itens.filter(([, , permitido]) => permitido).map(([id, nome]) => `
      <button type="button" aria-pressed="${validacoes.aba === id}" onclick="selecionarSubabaValidacoesAr('${id}')">
        ${nome}${id === 'emitir' ? `<span class="hub-ds-count">${validacoes.pendentes.length}</span>` : ''}
      </button>`).join('')}
  </nav>`;
}

function renderConteudoValidacoesAr() {
  const aba = state.ar.validacoes.aba;

  if (aba === 'consultar') {
    return renderConsultarRecibosAr();
  }

  if (aba === 'importacao') {
    return renderImportacaoValidacoesAr();
  }

  return renderEmitirReciboAr();
}

function renderEmitirReciboAr() {
  const validacoes = state.ar.validacoes;
  const podeEmitir = pode('painel_ar.validacoes', 'emitir_recibo');
  const filtros = validacoes.filtros;
  const totalPendente = validacoes.pendentes
    .reduce((total, item) => total + (Number(item.valor_tot_comiss) || 0), 0);
  const totalSelecionado = validacoes.pendentes
    .filter(item => validacoes.selecionados.includes(item.id))
    .reduce((total, item) => total + (Number(item.valor_tot_comiss) || 0), 0);
  const filtrosAvancadosAtivos = [filtros.codigoEntidade, filtros.produto, filtros.pedido, filtros.cliente]
    .filter(valor => String(valor || '').trim()).length;

  return `
    <div class="ar-validacoes-panel">
      <div class="val-tools">
        <form class="ar-validacoes-filters" role="search" aria-label="Filtros principais dos recibos" onsubmit="event.preventDefault(); carregarValidacoesAr()">
          <input class="hub-ds-input ar-validacoes-filter-partner" value="${escapeAttr(filtros.parceiro)}" placeholder="Parceiro ou código" aria-label="Buscar por parceiro ou código do vendedor" oninput="alterarFiltroValidacoesAr('parceiro', this.value)">
          <input class="hub-ds-input ar-validacoes-filter-date" type="text" inputmode="numeric" autocomplete="off" maxlength="10" value="${escapeAttr(formatarDataFiltroValidacoesAr(filtros.dataInicio))}" placeholder="Data inicial" aria-label="Data inicial" oninput="mascararDataDigitadaValidacoesAr(this)" onchange="alterarFiltroDataValidacoesAr('dataInicio', this.value)">
          <input class="hub-ds-input ar-validacoes-filter-date" type="text" inputmode="numeric" autocomplete="off" maxlength="10" value="${escapeAttr(formatarDataFiltroValidacoesAr(filtros.dataFim))}" placeholder="Data final" aria-label="Data final" oninput="mascararDataDigitadaValidacoesAr(this)" onchange="alterarFiltroDataValidacoesAr('dataFim', this.value)">
          <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ar-validacoes-search-button" type="submit" aria-label="Aplicar filtros" title="Aplicar filtros" ${validacoes.loading ? 'disabled' : ''}><i data-lucide="search" aria-hidden="true"></i></button>
          <button class="hub-ds-button ar-validacoes-filter-trigger ${filtrosAvancadosAtivos ? 'is-active' : ''}" type="button" onclick="abrirFiltrosValidacoesAr()" aria-haspopup="dialog" aria-controls="ar-validacoes-filter-modal" aria-expanded="${validacoes.filtrosModalAberto ? 'true' : 'false'}" aria-label="Filtros${filtrosAvancadosAtivos ? ` (${filtrosAvancadosAtivos} ativos)` : ''}" title="Filtros"><i data-lucide="sliders-horizontal" aria-hidden="true"></i>Filtros${filtrosAvancadosAtivos ? `<span class="ar-validacoes-filter-count" aria-hidden="true">${filtrosAvancadosAtivos}</span>` : ''}</button>
          <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ar-validacoes-refresh-button" type="button" onclick="carregarValidacoesAr()" aria-label="Atualizar lançamentos" title="Atualizar lançamentos" ${validacoes.loading ? 'disabled' : ''}><i data-lucide="refresh-cw" aria-hidden="true"></i></button>
        </form>
        <div class="val-total">Total pendente <strong>${formatarMoedaNumeroAr(totalPendente)}</strong></div>
      </div>
      ${renderTabelaValidacoesPendentesAr()}
      ${renderBarraSelecaoValidacoesAr(totalSelecionado)}
      ${renderModalFiltrosValidacoesAr()}
      ${renderModalConfiguracaoImpostosValidacoesAr()}
      ${renderLancamentoManualValidacoesAr()}
    </div>
  `;
}

function renderModalFiltrosValidacoesAr() {
  const validacoes = state.ar.validacoes;
  if (!validacoes.filtrosModalAberto) return '';
  const filtros = validacoes.filtrosRascunho;

  return `
    <div class="modal-backdrop ar-validacoes-filter-backdrop" role="presentation" onclick="fecharFiltrosValidacoesAr(event)">
      <section id="ar-validacoes-filter-modal" class="small-modal hub-ds-dialog ar-validacoes-filter-modal" role="dialog" aria-modal="true" aria-labelledby="ar-validacoes-filter-title" tabindex="-1" onclick="event.stopPropagation()">
        <header class="small-modal-header">
          <div>
            <span class="hub-ds-crumb">Emitir recibo</span>
            <h3 class="hub-ds-heading" id="ar-validacoes-filter-title">Mais filtros</h3>
            <p>Escolha critérios adicionais para localizar os lançamentos.</p>
          </div>
          <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ar-validacoes-filter-close" type="button" onclick="fecharFiltrosValidacoesAr()" aria-label="Fechar filtros" title="Fechar filtros"><i data-lucide="x" aria-hidden="true"></i></button>
        </header>
        <form class="ar-validacoes-filter-form" onsubmit="aplicarFiltrosAvancadosValidacoesAr(event)">
          <label class="hub-ds-field"><span>Código da entidade</span><input class="hub-ds-input" name="codigoEntidade" value="${escapeAttr(filtros.codigoEntidade)}" placeholder="Código da entidade"></label>
          <label class="hub-ds-field"><span>Produto</span><input class="hub-ds-input" name="produto" value="${escapeAttr(filtros.produto)}" placeholder="Produto"></label>
          <label class="hub-ds-field"><span>Pedido</span><input class="hub-ds-input" name="pedido" value="${escapeAttr(filtros.pedido)}" placeholder="Número do pedido"></label>
          <label class="hub-ds-field"><span>Nome do cliente</span><input class="hub-ds-input" name="cliente" value="${escapeAttr(filtros.cliente)}" placeholder="Nome do cliente"></label>
          <footer class="hub-ds-form-actions ar-validacoes-filter-actions">
            <button class="hub-ds-button" type="button" onclick="limparFiltrosValidacoesAr()"><i data-lucide="rotate-ccw" aria-hidden="true"></i> Limpar filtros</button>
            <div>
              <button class="hub-ds-button" type="button" onclick="fecharFiltrosValidacoesAr()">Cancelar</button>
              <button class="hub-ds-button hub-ds-button--primary" type="submit" ${validacoes.loading ? 'disabled' : ''}><i data-lucide="filter" aria-hidden="true"></i> Aplicar filtros</button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  `;
}

function renderModalConfiguracaoImpostosValidacoesAr() {
  const impostos = state.ar.validacoes.impostos;
  if (!impostos.aberto) return '';

  const form = impostos.form;
  const totalPercentual = impostos.itens.reduce((total, item) => total + (Number(item.percentual) || 0), 0);

  return `
    <div class="modal-backdrop ar-impostos-modal-backdrop" role="presentation" onclick="if(event.target === this) fecharConfiguracaoImpostosValidacoesAr()">
      <section class="small-modal hub-ds-dialog ar-impostos-modal" role="dialog" aria-modal="true" aria-labelledby="ar-impostos-modal-title">
        <div class="small-modal-header">
          <h3 class="hub-ds-heading" id="ar-impostos-modal-title">Configurar impostos do recibo</h3>
          <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button" type="button" onclick="fecharConfiguracaoImpostosValidacoesAr()" aria-label="Fechar configuração de impostos" title="Fechar"><i data-lucide="x" aria-hidden="true"></i></button>
        </div>
        <p class="ar-impostos-modal-help">Os percentuais serão calculados sobre a comissão bruta em cada nova emissão. Recibos emitidos mantêm os valores e nomes usados na data da emissão.</p>
        ${impostos.loading ? renderHubLoading('Carregando impostos...') : `
          <div class="ar-impostos-list">
            ${impostos.itens.length ? impostos.itens.map(item => `
              <div class="ar-impostos-item">
                <div><strong>${escapeHtml(item.nome)}</strong><span>${escapeHtml(formatarPercentualImpostoValidacoesAr(item.percentual))}%</span></div>
                <div class="ar-impostos-item-actions">
                  <button class="hub-ds-button hub-ds-button--sm" type="button" onclick="editarImpostoValidacoesAr('${escapeAttr(item.id)}')">Editar</button>
                  <button class="hub-ds-button hub-ds-button--danger hub-ds-button--sm" type="button" onclick="excluirImpostoValidacoesAr('${escapeAttr(item.id)}')">Excluir</button>
                </div>
              </div>
            `).join('') : '<p class="hub-ds-message">Nenhum imposto cadastrado.</p>'}
          </div>
          <p class="ar-impostos-total">Percentual total configurado: <strong>${escapeHtml(formatarPercentualImpostoValidacoesAr(totalPercentual))}%</strong></p>
          <form class="ar-impostos-form" onsubmit="event.preventDefault(); salvarImpostoValidacoesAr()">
            <h4>${form.id ? 'Editar imposto' : 'Novo imposto'}</h4>
            <label class="hub-ds-field"><span>Nome do imposto</span><input class="hub-ds-input" type="text" maxlength="80" value="${escapeAttr(form.nome)}" oninput="alterarCampoImpostoValidacoesAr('nome', this.value)" required></label>
            <label class="hub-ds-field"><span>Percentual (%)</span><input class="hub-ds-input" type="number" min="0" max="100" step="0.01" inputmode="decimal" value="${escapeAttr(form.percentual)}" oninput="alterarCampoImpostoValidacoesAr('percentual', this.value)" required></label>
            <div class="hub-ds-form-actions">
              ${form.id ? '<button class="hub-ds-button" type="button" onclick="novoImpostoValidacoesAr()">Novo</button>' : ''}
              <button class="hub-ds-button hub-ds-button--primary" type="submit" ${impostos.saving ? 'disabled' : ''}>${impostos.saving ? 'Salvando...' : form.id ? 'Salvar alterações' : 'Adicionar imposto'}</button>
            </div>
          </form>
        `}
      </section>
    </div>
  `;
}

function formatarPercentualImpostoValidacoesAr(percentual) {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(Number(percentual) || 0);
}

function mostrarToastImpostosValidacoesAr(mensagem, erro = false) {
  if (erro) window.hubToast?.error(mensagem);
  else window.hubToast?.success(mensagem);
}

async function abrirConfiguracaoImpostosValidacoesAr() {
  const impostos = state.ar.validacoes.impostos;
  impostos.aberto = true;
  impostos.loading = true;
  impostos.message = '';
  impostos.form = { id: '', nome: '', percentual: '' };
  renderPainelAr();

  try {
    const response = await chamarApi('getArImpostosRecibo');
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar os impostos.'));
    impostos.itens = response.data || [];
  } catch (erro) {
    impostos.message = erro.message || 'Erro ao carregar impostos.';
    mostrarToastImpostosValidacoesAr(impostos.message, true);
  } finally {
    impostos.loading = false;
    renderPainelAr();
  }
}

function fecharConfiguracaoImpostosValidacoesAr() {
  state.ar.validacoes.impostos.aberto = false;
  renderPainelAr();
}

function novoImpostoValidacoesAr() {
  state.ar.validacoes.impostos.form = { id: '', nome: '', percentual: '' };
  state.ar.validacoes.impostos.message = '';
  renderPainelAr();
}

function editarImpostoValidacoesAr(id) {
  const imposto = state.ar.validacoes.impostos.itens.find(item => item.id === id);
  if (!imposto) return;

  state.ar.validacoes.impostos.form = {
    id: imposto.id,
    nome: imposto.nome || '',
    percentual: String(imposto.percentual ?? '')
  };
  state.ar.validacoes.impostos.message = '';
  renderPainelAr();
}

function alterarCampoImpostoValidacoesAr(campo, valor) {
  if (!['nome', 'percentual'].includes(campo)) return;
  state.ar.validacoes.impostos.form[campo] = valor;
}

async function salvarImpostoValidacoesAr() {
  const impostos = state.ar.validacoes.impostos;
  const nome = String(impostos.form.nome || '').trim();
  const percentual = Number(String(impostos.form.percentual || '').replace(',', '.'));

  if (!nome || !Number.isFinite(percentual) || percentual < 0 || percentual > 100) {
    impostos.message = 'Informe o nome do imposto e um percentual entre 0 e 100.';
    mostrarToastImpostosValidacoesAr(impostos.message, true);
    renderPainelAr();
    return;
  }

  impostos.saving = true;
  impostos.message = '';
  renderPainelAr();

  try {
    const response = await chamarApi('saveArImpostoRecibo', {
      id: impostos.form.id || null,
      nome,
      percentual
    });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível salvar o imposto.'));

    impostos.itens = await carregarListaImpostosValidacoesAr();
    impostos.form = { id: '', nome: '', percentual: '' };
    impostos.message = 'Imposto salvo. O cálculo será aplicado aos próximos recibos emitidos.';
    mostrarToastImpostosValidacoesAr(impostos.message);
  } catch (erro) {
    impostos.message = erro.message || 'Erro ao salvar imposto.';
    mostrarToastImpostosValidacoesAr(impostos.message, true);
  } finally {
    impostos.saving = false;
    renderPainelAr();
  }
}

async function carregarListaImpostosValidacoesAr() {
  const response = await chamarApi('getArImpostosRecibo');
  if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível atualizar a lista de impostos.'));
  return response.data || [];
}

async function excluirImpostoValidacoesAr(id) {
  const imposto = state.ar.validacoes.impostos.itens.find(item => item.id === id);
  if (!imposto || !window.confirm(`Excluir o imposto "${imposto.nome}"? Essa alteração valerá para as próximas emissões; recibos já emitidos não serão alterados.`)) return;

  const impostos = state.ar.validacoes.impostos;
  impostos.saving = true;
  impostos.message = '';
  renderPainelAr();

  try {
    const response = await chamarApi('deleteArImpostoRecibo', { id });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível excluir o imposto.'));
    impostos.itens = await carregarListaImpostosValidacoesAr();
    if (impostos.form.id === id) impostos.form = { id: '', nome: '', percentual: '' };
    impostos.message = 'Imposto excluído. Recibos já emitidos mantêm o cálculo original.';
    mostrarToastImpostosValidacoesAr(impostos.message);
  } catch (erro) {
    impostos.message = erro.message || 'Erro ao excluir imposto.';
    mostrarToastImpostosValidacoesAr(impostos.message, true);
  } finally {
    impostos.saving = false;
    renderPainelAr();
  }
}

function obterNomeParceiroValidacaoAr(item) {
  return item?.nome_parceiro_hub || item?.parceiro_nome || item?.cod_vendedor || item?.codigo_entidade || '';
}

function renderBarraSelecaoValidacoesAr(totalSelecionado) {
  const { pendentes, selecionados, loading } = state.ar.validacoes;
  const podeEmitir = pode('painel_ar.validacoes', 'emitir_recibo');

  if (!selecionados.length) return '';

  const primeiro = pendentes.find(item => selecionados.includes(item.id));
  const parceiro = obterNomeParceiroValidacaoAr(primeiro) || 'Parceiro selecionado';

  return `
    <div class="hub-ds-selection" role="status">
      <div>
        <strong>${selecionados.length} ${selecionados.length === 1 ? 'selecionado' : 'selecionados'}</strong>
        <span>${escapeHtml(parceiro)} · ${escapeHtml(formatarMoedaNumeroAr(totalSelecionado))}</span>
      </div>
      <button class="hub-ds-button" type="button" onclick="limparSelecaoValidacoesAr()">Limpar</button>
      <button class="hub-ds-button hub-ds-button--primary" type="button" onclick="emitirReciboValidacoesAr()" ${podeEmitir && !loading ? '' : 'disabled'}>Emitir recibo</button>
    </div>
  `;
}

function chaveParceiroReciboAr(item) {
  return item.parceiro_id || item.cod_vendedor || item.parceiro_nome || item.codigo_entidade || 'sem-parceiro';
}

function selecaoParceiroReciboAr() {
  const { pendentes, selecionados } = state.ar.validacoes;
  const ids = new Set(selecionados);
  const primeiro = pendentes.find(item => ids.has(item.id));
  const chave = primeiro && chaveParceiroReciboAr(primeiro);
  const elegiveis = primeiro ? pendentes.filter(item => chaveParceiroReciboAr(item) === chave) : pendentes;
  const unico = elegiveis.length > 0 && elegiveis.every(item => chaveParceiroReciboAr(item) === chaveParceiroReciboAr(elegiveis[0]));
  return { ids, chave, elegiveis, unico };
}

function renderTabelaValidacoesPendentesAr() {
  const { pendentes, selecionados, loading } = state.ar.validacoes;
  const { campo: campoOrdenado, direcao } = state.ar.validacoes.ordenacaoPendentes;
  const pendentesOrdenados = ordenarListaPendentesValidacoesAr(pendentes, campoOrdenado, direcao);
  const { ids, chave, elegiveis, unico } = selecaoParceiroReciboAr();
  const todosSelecionados = unico && elegiveis.every(item => ids.has(item.id));
  const cabecalhoOrdenavel = (rotulo, campo) => {
    const ativo = campoOrdenado === campo;
    return `<button class="ar-validacoes-sort" type="button" onclick="ordenarPendentesValidacoesAr('${campo}')" aria-label="Ordenar por ${rotulo}${ativo ? (direcao === 'asc' ? ', crescente' : ', decrescente') : ''}"><span>${rotulo}</span><span aria-hidden="true">${ativo ? (direcao === 'asc' ? '↑' : '↓') : '↕'}</span></button>`;
  };

  if (loading) {
    return renderHubLoading('Carregando lançamentos pendentes...');
  }

  if (!pendentes.length) {
    return '<p class="quick-link-empty">Nenhum lançamento pendente encontrado.</p>';
  }

  return renderHubDataTable({
    wrapperClass: 'ar-validacoes-table-wrap hub-ds-compact-table',
    scrollLabel: 'Lançamentos pendentes',
    itemLabel: 'lançamentos',
    ariaLabel: 'Paginação de lançamentos pendentes',
    tableHtml: `
      <table class="hub-data-table ar-validacoes-data-table" data-hub-pagination-key="ar-validacoes-pendentes" data-hub-pagination-data-change-page="${state.ar.validacoes.paginaPendentes}">
        <thead>
          <tr>
            <th><input type="checkbox" ${todosSelecionados ? 'checked' : ''} onchange="alternarTodasValidacoesVisiveisAr(this.checked)" ${unico ? '' : 'disabled'} aria-label="Selecionar lançamentos do mesmo parceiro em todas as páginas" title="Selecione primeiro um parceiro para marcar seus lançamentos"></th>
            <th>${cabecalhoOrdenavel('Parceiro', 'parceiro')}</th>
            <th>${cabecalhoOrdenavel('Data', 'data')}</th>
            <th>${cabecalhoOrdenavel('Produto', 'produto')}</th>
            <th>${cabecalhoOrdenavel('Pedido', 'pedido')}</th>
            <th>${cabecalhoOrdenavel('Cliente', 'cliente')}</th>
            <th>${cabecalhoOrdenavel('Comissão', 'comissao')}</th>
          </tr>
        </thead>
        <tbody>
          ${pendentesOrdenados.map(item => `
            <tr class="${selecionados.includes(item.id) ? 'selected' : ''}">
              <td><input type="checkbox" ${selecionados.includes(item.id) ? 'checked' : ''} ${chave != null && chaveParceiroReciboAr(item) !== chave ? 'disabled title="Selecione apenas um parceiro por recibo"' : ''} onchange="alternarValidacaoSelecionadaAr('${escapeAttr(item.id)}')" aria-label="Selecionar lançamento de ${escapeAttr(obterNomeParceiroValidacaoAr(item) || 'parceiro')}"></td>
              <td title="${escapeAttr([obterNomeParceiroValidacaoAr(item) || '-', item.cod_vendedor].filter(Boolean).join(' · '))}"><strong>${escapeHtml(obterNomeParceiroValidacaoAr(item) || '-')}</strong>${item.cod_vendedor ? `<small>${escapeHtml(item.cod_vendedor)}</small>` : ''}</td>
              <td title="${escapeAttr(formatarDataCurtaAr(item.data_validacao))}">${escapeHtml(formatarDataCurtaAr(item.data_validacao))}</td>
              <td title="${escapeAttr(item.produto || '-')}">${escapeHtml(item.produto || '-')}</td>
              <td title="${escapeAttr(item.pedido || '-')}">${escapeHtml(item.pedido || '-')}</td>
              <td title="${escapeAttr(item.nome_cliente || '-')}">${escapeHtml(item.nome_cliente || '-')}</td>
              <td title="${escapeAttr(formatarMoedaNumeroAr(Number(item.valor_tot_comiss) || 0))}">${escapeHtml(formatarMoedaNumeroAr(Number(item.valor_tot_comiss) || 0))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `
  });
}

function renderLancamentoManualValidacoesAr() {
  const manual = state.ar.validacoes.lancamentoManual;
  if (!manual.aberto || !pode('painel_ar.validacoes', 'importar')) return '';

  const form = manual.form;
  return `
    <div class="modal-backdrop ar-validacoes-manual-backdrop" role="presentation" onclick="fecharModalLancamentoManualValidacoesAr(event)">
      <section class="small-modal hub-ds-dialog ar-validacoes-manual-modal" role="dialog" aria-modal="true" aria-labelledby="ar-validacoes-manual-title" onclick="event.stopPropagation()">
        <header class="small-modal-header">
          <div>
            <span class="hub-ds-crumb">Emitir recibo</span>
            <h3 class="hub-ds-heading" id="ar-validacoes-manual-title">Lançamento manual</h3>
            <p>Cadastre um lançamento pendente para emissão de recibo.</p>
          </div>
          <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button" type="button" onclick="fecharModalLancamentoManualValidacoesAr()" aria-label="Fechar lançamento manual" title="Fechar"><i data-lucide="x" aria-hidden="true"></i></button>
        </header>
        <form class="ar-validacoes-manual-form" onsubmit="criarLancamentoManualValidacoesAr(event)">
          <label class="hub-ds-field ar-validacoes-manual-partner-field"><span>Parceiro *</span><input id="ar_manual_parceiro" class="hub-ds-input" name="parceiro" value="${escapeAttr(form.parceiro)}" placeholder="Digite para buscar parceiro" autocomplete="off" required oninput="alterarBuscaParceiroLancamentoManualValidacoesAr(this)" onfocus="filtrarParceirosLancamentoManualValidacoesAr(this)" onkeydown="navegarSugestoesParceiroLancamentoManualAr(event, this)" onblur="window.setTimeout(() => fecharSugestoesParceiroLancamentoManualAr(this), 150)"><div id="ar_manual_parceiro_sugestoes" class="ar-validacoes-manual-partner-suggestions" role="listbox" aria-label="Parceiros encontrados" hidden></div></label>
          <label class="hub-ds-field"><span>Código do vendedor</span><input id="ar_manual_codigo" class="hub-ds-input" name="codigo" value="${escapeAttr(form.codigo)}" placeholder="Código do vendedor"></label>
          <label class="hub-ds-field"><span>Data de validação *</span><input id="ar_manual_data" class="hub-ds-input" name="data" type="text" inputmode="numeric" autocomplete="off" maxlength="10" value="${escapeAttr(form.data)}" placeholder="DD/MM/AAAA" oninput="mascararDataDigitadaValidacoesAr(this)" required></label>
          <label class="hub-ds-field"><span>Produto *</span><input id="ar_manual_produto" class="hub-ds-input" name="produto" value="${escapeAttr(form.produto)}" placeholder="Produto" required></label>
          <label class="hub-ds-field"><span>Pedido</span><input id="ar_manual_pedido" class="hub-ds-input" name="pedido" value="${escapeAttr(form.pedido)}" placeholder="Número do pedido"></label>
          <label class="hub-ds-field"><span>Nome do cliente</span><input id="ar_manual_cliente" class="hub-ds-input" name="cliente" value="${escapeAttr(form.cliente)}" placeholder="Nome do cliente"></label>
          <label class="hub-ds-field"><span>Valor da comissão *</span><input id="ar_manual_valor" class="hub-ds-input" name="valor" type="number" step="0.01" value="${escapeAttr(form.valor)}" placeholder="0,00" required></label>
          ${manual.message ? `<p class="hub-ds-error ar-validacoes-manual-message" role="alert">${escapeHtml(manual.message)}</p>` : ''}
          <footer class="hub-ds-form-actions ar-validacoes-manual-actions">
            <button class="hub-ds-button" type="button" onclick="fecharModalLancamentoManualValidacoesAr()">Cancelar</button>
            <button class="hub-ds-button hub-ds-button--primary" type="submit" ${state.ar.validacoes.loading ? 'disabled' : ''}>${state.ar.validacoes.loading ? 'Salvando...' : 'Salvar lançamento'}</button>
          </footer>
        </form>
      </section>
    </div>
  `;
}

function renderConsultarRecibosAr() {
  const { recibos, loading, filtrosRecibos } = state.ar.validacoes;
  const recibosFiltrados = filtrarListaRecibosAr(recibos, filtrosRecibos);

  return `
    <div class="ar-validacoes-panel">
      <form class="ar-recibos-filters" role="search" aria-label="Buscar recibos emitidos" onsubmit="aplicarFiltrosRecibosValidacoesAr(event)">
        <input class="hub-ds-input" name="numero" value="${escapeAttr(filtrosRecibos.numero)}" placeholder="Nº do recibo" aria-label="Número do recibo" oninput="alterarFiltroRecibosValidacoesAr('numero', this.value)">
        <input class="hub-ds-input" name="parceiro" value="${escapeAttr(filtrosRecibos.parceiro)}" placeholder="Parceiro" aria-label="Parceiro" oninput="alterarFiltroRecibosValidacoesAr('parceiro', this.value)">
        <input class="hub-ds-input" name="pedido" value="${escapeAttr(filtrosRecibos.pedido)}" placeholder="Nº do pedido" aria-label="Número do pedido" oninput="alterarFiltroRecibosValidacoesAr('pedido', this.value)">
        <input class="hub-ds-input" name="cliente" value="${escapeAttr(filtrosRecibos.cliente)}" placeholder="Nome do cliente" aria-label="Nome do cliente" oninput="alterarFiltroRecibosValidacoesAr('cliente', this.value)">
        <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ar-recibos-search-button" type="submit" aria-label="Buscar recibos" title="Buscar recibos"><i data-lucide="search" aria-hidden="true"></i></button>
        <details class="hub-row-actions-menu ar-recibos-status-filter-menu" data-hub-action-menu data-hub-action-min-width="170" data-hub-action-max-width="220" data-hub-action-gap="6" data-hub-action-flip-vertical="true" data-hub-action-keyboard="true" data-hub-action-focus="selected">
          <summary class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ${filtrosRecibos.status !== 'todos' ? 'is-active' : ''}" aria-haspopup="menu" aria-label="Filtrar por status${filtrosRecibos.status !== 'todos' ? `: ${escapeAttr(obterRotuloStatusHub(filtrosRecibos.status))}` : ''}" title="Filtrar por status"><i data-lucide="filter" aria-hidden="true"></i></summary>
          <div class="hub-row-actions-popover" data-hub-action-popover role="menu" aria-label="Filtrar recibos por status">
            ${[['emitido', 'Emitidos'], ['quitado', 'Quitados'], ['cancelado', 'Cancelados'], ['todos', 'Todos']].map(([status, rotulo]) => `<button type="button" role="menuitemradio" aria-checked="${filtrosRecibos.status === status ? 'true' : 'false'}" onclick="alterarStatusFiltroRecibosValidacoesAr('${status}')">${rotulo}${filtrosRecibos.status === status ? '<i data-lucide="check" aria-hidden="true"></i>' : ''}</button>`).join('')}
          </div>
        </details>
        <button class="hub-ds-button ar-recibos-clear-button" type="button" onclick="limparFiltrosRecibosValidacoesAr()">Limpar</button>
      </form>

      ${loading ? renderHubLoading('Carregando recibos...') : renderTabelaRecibosAr(recibosFiltrados, Object.entries(filtrosRecibos).some(([campo, valor]) => campo === 'status' ? valor !== 'emitido' : String(valor || '').trim()))}
    </div>
  `;
}

function normalizarBuscaReciboAr(valor) {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR');
}

function filtrarListaRecibosAr(recibos, filtros = {}) {
  const normalizados = Object.fromEntries(Object.entries(filtros).map(([campo, valor]) => [campo, normalizarBuscaReciboAr(valor)]));
  return recibos.filter(recibo => {
    const itens = Array.isArray(recibo.ar_recibo_itens) ? recibo.ar_recibo_itens : [];
    const pedidos = [recibo.pedido, ...itens.flatMap(item => { const validacoes = Array.isArray(item.ar_validacoes) ? item.ar_validacoes : [item.ar_validacoes || {}]; return [...validacoes.map(validacao => validacao.pedido), item.pedido]; })];
    const clientes = [recibo.nome_cliente, ...itens.flatMap(item => { const validacoes = Array.isArray(item.ar_validacoes) ? item.ar_validacoes : [item.ar_validacoes || {}]; return [...validacoes.map(validacao => validacao.nome_cliente), item.nome_cliente]; })];
    return (!normalizados.numero || normalizarBuscaReciboAr(recibo.numero).includes(normalizados.numero))
      && (!normalizados.parceiro || normalizarBuscaReciboAr(recibo.parceiro_nome).includes(normalizados.parceiro))
      && (!normalizados.pedido || pedidos.some(valor => normalizarBuscaReciboAr(valor).includes(normalizados.pedido)))
      && (!normalizados.cliente || clientes.some(valor => normalizarBuscaReciboAr(valor).includes(normalizados.cliente)))
      && (!filtros.status || filtros.status === 'todos' || String(recibo.status || '').toLocaleLowerCase('pt-BR') === filtros.status);
  });
}

function alterarFiltroRecibosValidacoesAr(campo, valor) {
  if (!Object.prototype.hasOwnProperty.call(state.ar.validacoes.filtrosRecibos, campo)) return;
  state.ar.validacoes.filtrosRecibos[campo] = String(valor || '');
}

function aplicarFiltrosRecibosValidacoesAr(event) {
  event.preventDefault();
  renderPainelAr();
}

function alterarStatusFiltroRecibosValidacoesAr(status) {
  const opcoes = ['emitido', 'quitado', 'cancelado', 'todos'];
  if (!opcoes.includes(status)) return;
  state.ar.validacoes.filtrosRecibos.status = status;
  state.ar.validacoes.paginaRecibos = 1;
  renderPainelAr();
}

function limparFiltrosRecibosValidacoesAr() {
  state.ar.validacoes.filtrosRecibos = { numero: '', parceiro: '', pedido: '', cliente: '', status: 'emitido' };
  state.ar.validacoes.paginaRecibos = 1;
  renderPainelAr();
}

function renderTabelaRecibosAr(recibos, temFiltros = false) {
  const podeCancelar = pode('painel_ar.validacoes', 'cancelar_recibo');
  if (!recibos.length) {
    return temFiltros ? '<p class="hub-ds-message">Nenhum recibo corresponde aos filtros informados.</p>' : '<p class="hub-ds-message">Nenhum recibo emitido até agora.</p>';
  }

  return renderHubDataTable({
    wrapperClass: 'ar-recibos-table hub-ds-compact-table',
    scrollLabel: 'Recibos emitidos',
    itemLabel: 'recibos',
    ariaLabel: 'Paginação de recibos',
    tableHtml: `
      <table class="hub-data-table ar-recibos-data-table" data-hub-pagination-key="ar-validacoes-recibos">
        <thead>
          <tr>
            <th>Número</th>
            <th>Parceiro</th>
            <th>Data</th>
            <th>Valor</th>
            <th>Status</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${recibos.map(recibo => `
            <tr>
              <td>${escapeHtml(recibo.numero || '-')}</td>
              <td title="${escapeAttr(recibo.parceiro_nome || '-')}">${escapeHtml(recibo.parceiro_nome || '-')}</td>
              <td>${escapeHtml(formatarDataCurtaAr(recibo.data_emissao))}</td>
              <td>${escapeHtml(formatarMoedaNumeroAr(Number(recibo.valor_total) || 0))}</td>
              <td><span class="hub-ds-status ${recibo.status === 'cancelado' ? 'hub-ds-status--danger' : recibo.status === 'quitado' ? 'hub-ds-status--info' : 'hub-ds-status--success'}">${escapeHtml(obterRotuloStatusHub(recibo.status, '—'))}</span></td>
              <td><div class="ar-recibos-actions">
                <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ar-recibo-action-icon" type="button" onclick="visualizarReciboValidacoesAr('${escapeAttr(recibo.id)}')" aria-label="Visualizar recibo ${escapeAttr(recibo.numero || '')}" title="Visualizar recibo"><i data-lucide="search" aria-hidden="true"></i></button>
                ${recibo.status === 'emitido' ? `<button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ar-recibo-action-icon ar-recibo-mark-paid-button" type="button" onclick="marcarReciboQuitadoValidacoesAr(event, '${escapeAttr(recibo.id)}')" ${!podeCancelar ? 'disabled' : ''} aria-label="Marcar recibo ${escapeAttr(recibo.numero || '')} como quitado" title="Marcar como quitado"><i data-lucide="check-circle-2" aria-hidden="true"></i></button>` : ''}
                <button class="hub-ds-button hub-ds-button--ghost hub-ds-button--sm hub-ds-icon-button ar-recibo-action-icon" type="button" onclick="cancelarReciboValidacoesAr('${escapeAttr(recibo.id)}')" ${recibo.status !== 'emitido' || !podeCancelar ? 'disabled' : ''} aria-label="Cancelar recibo ${escapeAttr(recibo.numero || '')}" title="Cancelar recibo"><i data-lucide="x" aria-hidden="true"></i></button>
              </div></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `
  });
}

function formatarEnderecoCorretoraReciboAr(configuracao, erro = false) {
  if (erro) return 'Não foi possível carregar o endereço cadastrado no Hub.';

  const registro = configuracao || {};
  const logradouro = [registro.endereco_logradouro, registro.endereco_numero]
    .filter(Boolean)
    .join(', ');
  const localizacao = [
    registro.endereco_bairro,
    [registro.endereco_cidade, registro.endereco_uf].filter(Boolean).join('/'),
    registro.endereco_cep ? `CEP: ${registro.endereco_cep}` : ''
  ].filter(Boolean).join(' · ');
  const linhas = [
    [logradouro, registro.endereco_complemento].filter(Boolean).join(' · '),
    localizacao
  ].filter(Boolean);

  return linhas.length ? linhas.map(escapeHtml).join('<br>') : 'Endereço não cadastrado no Hub.';
}

function renderConteudoReciboValidacoesAr(recibo, enderecoCorretora, erroEndereco = false) {

  const itens = [...(recibo.ar_recibo_itens || [])].sort((itemA, itemB) => {
    const dataA = itemA.ar_validacoes?.data_validacao;
    const dataB = itemB.ar_validacoes?.data_validacao;
    if (!dataA) return dataB ? 1 : 0;
    if (!dataB) return -1;
    return String(dataA).localeCompare(String(dataB));
  });
  const datasValidacao = itens
    .map(item => item.ar_validacoes?.data_validacao)
    .filter(Boolean)
    .sort();
  const periodoValidacao = datasValidacao.length
    ? datasValidacao[0] === datasValidacao[datasValidacao.length - 1]
      ? formatarDataCurtaAr(datasValidacao[0])
      : `${formatarDataCurtaAr(datasValidacao[0])} a ${formatarDataCurtaAr(datasValidacao[datasValidacao.length - 1])}`
    : '—';
  const formatarValorOpcional = valor => valor == null || valor === ''
    ? '—'
    : formatarMoedaNumeroAr(Number(valor) || 0);
  const imposto = recibo.valor_impostos ?? null;
  const liquido = recibo.valor_liquido ?? recibo.total_liquido ?? recibo.valor_total;
  const impostosDetalhesHtml = (Array.isArray(recibo.impostos) ? recibo.impostos : []).map(item => `
    <small>${escapeHtml(item.nome || 'Imposto')} (${escapeHtml(formatarPercentualImpostoValidacoesAr(item.percentual))}%)</small>
  `).join('');
  const logoPadraoHub = obterCaminhoAssetHub('assets/logo-transmares.png');
  const logoConfiguradaHub = document.querySelector('.brand-logo-slot img')?.currentSrc || logoPadraoHub;
  const enderecoCorretoraHtml = formatarEnderecoCorretoraReciboAr(enderecoCorretora, erroEndereco);

  return `
        <div class="ar-recibo-print">
          <header class="ar-recibo-report-header">
            <div class="ar-recibo-report-heading">
              <h2>Relatório Analítico de Repasse <span>Campanha do Contador-Revendedor</span></h2>
              <div class="ar-recibo-report-accent" aria-hidden="true"></div>
            </div>
            <div class="ar-recibo-report-company">
              <img src="${escapeAttr(logoConfiguradaHub)}" onerror="this.onerror=null;this.src='${escapeAttr(logoPadraoHub)}'" alt="Transmares Corretora de Seguros e Certificação Digital">
              <address>
                ${enderecoCorretoraHtml}
              </address>
            </div>
          </header>

          <div class="ar-recibo-report-top-grid">
            <section class="ar-recibo-report-panel ar-recibo-report-partner" aria-label="Dados do revendedor">
              <div class="ar-recibo-report-fields">
                <span>Nome:</span><strong>${escapeHtml(recibo.parceiro_nome || '—')}</strong>
                <span>Código:</span><strong>${escapeHtml(recibo.cod_vendedor || itens.map(item => item.ar_validacoes?.cod_vendedor).find(Boolean) || '—')}</strong>
                <span>Dados Bancários/PIX:</span><strong>${escapeHtml(recibo.dados_bancarios_pix || recibo.chave_pix || '—')}</strong>
                <span>Deduções:</span><strong>${escapeHtml(formatarValorOpcional(recibo.deducoes))}</strong>
              </div>
            </section>
            <section class="ar-recibo-report-panel ar-recibo-report-receipt" aria-label="Dados do recibo">
              <div class="ar-recibo-report-right-fields">
                <span>Nº do recibo:</span><strong>${escapeHtml(recibo.numero || '—')}</strong>
                <span>Observações:</span><strong class="ar-recibo-report-observation">${escapeHtml(recibo.observacao || '—')}</strong>
              </div>
              <div class="ar-recibo-report-dates">
                <div><span>Data de emissão:</span><strong>${escapeHtml(formatarDataCurtaAr(recibo.data_emissao))}</strong></div>
                <div><span>Extrato do Período:</span><strong>${escapeHtml(periodoValidacao)}</strong></div>
              </div>
              <section class="ar-recibo-report-totals" aria-label="Resumo financeiro">
                <div><span>Total comissão bruta</span><strong>${escapeHtml(formatarMoedaNumeroAr(Number(recibo.valor_total) || 0))}</strong></div>
                <div class="is-deduction"><span>Impostos</span><strong>${escapeHtml(formatarValorOpcional(imposto))}</strong>${impostosDetalhesHtml ? `<div class="ar-recibo-tax-details">${impostosDetalhesHtml}</div>` : ''}</div>
                <div class="is-net"><span>Total comissão líquida</span><strong>${escapeHtml(formatarValorOpcional(liquido))}</strong></div>
              </section>
            </section>
          </div>

          <div class="ar-recibo-report-table-wrap">
            <table class="ar-recibo-report-table">
              <colgroup>
                <col class="ar-recibo-col-date"><col class="ar-recibo-col-order"><col class="ar-recibo-col-product"><col class="ar-recibo-col-client"><col class="ar-recibo-col-voucher"><col class="ar-recibo-col-value"><col class="ar-recibo-col-commission">
              </colgroup>
              <thead><tr><th>Data validação</th><th>Pedido</th><th>Produto</th><th>Nome cliente</th><th>Voucher</th><th>Valor</th><th>Comissão</th></tr></thead>
              <tbody>
                ${itens.length
                  ? itens.map(item => {
                    const validacao = item.ar_validacoes || {};
                    const descricao = String(item.descricao || '').split(' | ');
                    const produto = validacao.produto || descricao[0] || '—';
                    const pedido = validacao.pedido || descricao[1] || '—';
                    const cliente = validacao.nome_cliente || descricao[2] || '—';
                    const dadosAdicionais = validacao.dados_adicionais || {};
                    const camposExtras = dadosAdicionais.campos || {};
                    const rotulosExtras = dadosAdicionais.rotulos || {};
                    const voucher = Object.entries(camposExtras).find(([chave]) => {
                      const nomeCampo = normalizarCabecalhoRepasseAr(rotulosExtras[chave] || chave);
                      return nomeCampo.includes('voucher');
                    })?.[1];
                    const valorVenda = validacao.valor_bruto;

                    return `<tr><td>${escapeHtml(validacao.data_validacao ? formatarDataCurtaAr(validacao.data_validacao) : '—')}</td><td>${escapeHtml(pedido)}</td><td title="${escapeAttr(produto)}">${escapeHtml(produto)}</td><td title="${escapeAttr(cliente)}">${escapeHtml(cliente)}</td><td>${escapeHtml(voucher == null || voucher === '' ? '—' : String(voucher))}</td><td>${escapeHtml(formatarValorOpcional(valorVenda))}</td><td>${escapeHtml(formatarMoedaNumeroAr(Number(item.valor_tot_comiss) || 0))}</td></tr>`;
                  }).join('')
                  : '<tr><td colspan="7">Nenhum item vinculado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
  `;
}

function renderImportacaoValidacoesAr() {
  const repasse = state.ar.validacoes.importacaoRepasse;
  const podeImportarPermissao = pode('painel_ar.validacoes', 'importar');
  const podeExcluirImportacao = pode('painel_ar.validacoes', 'excluir_importacao');
  const podeSelecionarArquivo = podeImportarPermissao && !repasse.loteExistente && !repasse.loading;
  const podeImportar = podeImportarPermissao && Boolean(repasse.mesBase) && repasse.linhas.length > 0 && !repasse.erros.length && !repasse.loteExistente && !repasse.loading;

  return `
    <div class="ar-validacoes-panel">
      <section class="ar-import-repasse">
        <div class="ar-import-repasse-header">
          <div>
            <strong>Importar repasse</strong>
            <span>Selecione a planilha e informe o mês-base antes de importar.</span>
          </div>
          <button class="hub-ds-button" type="button" onclick="limparImportacaoRepasseAr()">Limpar</button>
        </div>

        <div class="ar-import-controls">
          <label class="hub-ds-field">
            <span>Mês-base</span>
            <input class="hub-ds-input" type="text" inputmode="numeric" autocomplete="off" placeholder="MM/AAAA" maxlength="7" value="${escapeAttr(formatarEntradaMesBaseRepasseAr(repasse.mesBase))}" oninput="mascararEntradaMesBaseRepasseAr(this)" onchange="alterarMesBaseRepasseAr(this.value)">
          </label>
          <label class="hub-ds-field ar-import-file-dropzone${podeSelecionarArquivo ? '' : ' is-disabled'}" ondragover="arrastarArquivoRepasseAr(event, this)" ondragleave="sairArrasteArquivoRepasseAr(event, this)" ondrop="soltarArquivoRepasseAr(event, this)">
            <span>Planilha de repasse</span>
            <input class="ar-import-file-input" type="file" accept=".xlsx,.xls" onchange="processarArquivoRepasseAr(event)" ${podeSelecionarArquivo ? '' : 'disabled'}>
            ${repasse.arquivoNome ? `<small>${escapeHtml(repasse.arquivoNome)}</small>` : ''}
          </label>
          <button class="hub-ds-button hub-ds-button--primary" type="button" onclick="importarRepasseValidacoesAr()" ${podeImportar ? '' : 'disabled'}>
            ${repasse.loading ? 'Importando...' : 'Importar repasse'}
          </button>
        </div>

        ${repasse.message ? `<p class="hub-ds-message">${escapeHtml(repasse.message)}</p>` : ''}
        ${repasse.loteExistente ? `
          <div class="ar-import-existing">
            <p>Já existe importação de repasse para ${escapeHtml(formatarMesBaseRepasseAr(repasse.mesBase))}. Para importar novamente, exclua este mês-base primeiro.</p>
            <button class="hub-ds-button hub-ds-button--danger hub-ds-button--sm" type="button" onclick="excluirMesBaseRepasseAr()" ${repasse.loading || !podeExcluirImportacao ? 'disabled' : ''}>Excluir mês-base</button>
          </div>
        ` : ''}
        ${repasse.resumo ? renderResumoImportacaoRepasseAr(repasse) : ''}
        ${repasse.cabecalhos.length ? renderMapeamentoRepasseAr(repasse) : ''}
        ${repasse.erros.length ? renderErrosImportacaoRepasseAr(repasse.erros) : ''}
        ${repasse.linhas.length ? renderPreviewImportacaoRepasseAr(repasse.linhas) : ''}
      </section>


    </div>
  `;
}

const CAMPOS_REPASSE_AR = [
  ['codigo_entidade', 'Código da entidade', 'texto'],
  ['cod_vendedor', 'Código do vendedor', 'texto'],
  ['nome_vendedor', 'Parceiro / nome do vendedor', 'texto'],
  ['agente_validacao', 'Agente de validação', 'texto'],
  ['cod_produto', 'Código do produto', 'texto'],
  ['produto', 'Produto', 'texto'],
  ['pedido', 'Pedido', 'texto'],
  ['status_pedido', 'Status do pedido', 'texto'],
  ['data_pedido', 'Data do pedido', 'data'],
  ['data_validacao', 'Data da validação', 'data'],
  ['data_verificacao', 'Data da verificação', 'data'],
  ['data_emissao_renovacao', 'Data de emissão / renovação', 'data'],
  ['nome_cliente', 'Nome do cliente', 'texto'],
  ['cod_ac', 'Código AC', 'texto'],
  ['grupo_produto', 'Grupo do produto', 'texto'],
  ['link_repasse', 'Link do repasse', 'texto'],
  ['valor_bruto', 'Valor bruto', 'numero'],
  ['valor_faturamento', 'Valor de faturamento', 'numero'],
  ['valor_tot_comiss', 'Comissão (obrigatório)', 'numero']
];

const ALIASES_CAMPOS_REPASSE_AR = {
  codigo_entidade: ['codent', 'codentidade', 'codigoentidade'],
  cod_vendedor: ['codvendedor'],
  nome_vendedor: ['nomevendedor', 'parceiro', 'nomedoparceiro', 'descentidade'],
  agente_validacao: ['descagenteval', 'descagentevalidacao', 'agentevalidacao'],
  cod_produto: ['codproduto'],
  produto: ['descproduto', 'produto'],
  pedido: ['pedido', 'numeropedido'],
  status_pedido: ['statuspedido'],
  data_pedido: ['dtpedido', 'datapedido'],
  data_validacao: ['dtvalidacao', 'datavalidacao'],
  data_verificacao: ['dtverificacao', 'dataverificacao'],
  data_emissao_renovacao: ['dtemissaorenovacao', 'dataemissaorenovacao'],
  nome_cliente: ['nomecliente', 'cliente'],
  cod_ac: ['codac', 'codigoac'],
  grupo_produto: ['descgrupo', 'grupoproduto'],
  link_repasse: ['link', 'linkrepasse'],
  valor_bruto: ['valbruto', 'valorbruto'],
  valor_faturamento: ['valfaturamento', 'valorfaturamento'],
  valor_tot_comiss: ['valortotcomiss', 'valortotalcomissao', 'valorcomissao', 'comissao']
};

function sugerirMapeamentoRepasseAr(cabecalhos) {
  const mapeamentos = {};

  for (const [chave] of CAMPOS_REPASSE_AR) {
    const aliases = [chave.replace(/_/g, ''), ...(ALIASES_CAMPOS_REPASSE_AR[chave] || [])];
    const cabecalhoCorrespondente = aliases
      .map(alias => cabecalhos.find(nome => normalizarCabecalhoRepasseAr(nome) === alias))
      .find(nome => nome && !Object.values(mapeamentos).includes(chave));

    if (cabecalhoCorrespondente) mapeamentos[cabecalhoCorrespondente] = chave;
  }

  for (const cabecalho of cabecalhos) {
    if (!mapeamentos[cabecalho]) mapeamentos[cabecalho] = 'ignorar';
  }

  return mapeamentos;
}

function chaveConfiguracaoRepasseAr(cabecalhos) {
  const texto = JSON.stringify(cabecalhos);
  let hash = 2166136261;
  for (let indice = 0; indice < texto.length; indice += 1) {
    hash ^= texto.charCodeAt(indice);
    hash = Math.imul(hash, 16777619);
  }
  return `ar-repasse-mapeamento-v1:${(hash >>> 0).toString(36)}`;
}

function carregarConfiguracaoMapeamentoRepasseAr(cabecalhos) {
  try {
    const armazenado = localStorage.getItem(chaveConfiguracaoRepasseAr(cabecalhos));
    if (!armazenado) return null;
    const configuracao = JSON.parse(armazenado);
    const cabecalhosValidos = new Set(cabecalhos);
    const camposValidos = new Set(CAMPOS_REPASSE_AR.map(([chave]) => chave));
    const extras = (configuracao.camposExtras || []).filter(campo => {
      return campo && campo.salvarProximas !== false
        && cabecalhosValidos.has(campo.cabecalho) && campo.chave && campo.rotulo;
    }).map(campo => ({
      ...campo,
      salvarProximas: campo.salvarProximas !== false,
      tipo: ['texto', 'numero', 'valor', 'data'].includes(campo.tipo) ? campo.tipo : 'texto'
    }));
    const extrasValidos = new Set(extras.map(campo => `extra:${campo.chave}`));
    const mapeamentos = {};
    const camposUsados = new Set();

    for (const cabecalho of cabecalhos) {
      const destino = configuracao.mapeamentos?.[cabecalho] || 'ignorar';
      const destinoValido = destino === 'ignorar'
        || camposValidos.has(destino)
        || extrasValidos.has(destino);
      const repetido = camposUsados.has(destino) && destino !== 'ignorar';
      mapeamentos[cabecalho] = destinoValido && !repetido ? destino : 'ignorar';
      if (mapeamentos[cabecalho] !== 'ignorar') camposUsados.add(mapeamentos[cabecalho]);
    }

    const tiposValidos = new Set(['texto', 'numero', 'valor', 'data']);
    const tiposColunas = Object.fromEntries(cabecalhos
      .map(cabecalho => {
        const extra = extras.find(campo => campo.cabecalho === cabecalho);
        const tipo = configuracao.tiposColunas?.[cabecalho] || extra?.tipo;
        return [cabecalho, tiposValidos.has(tipo) ? tipo : ''];
      })
      .filter(([, tipo]) => tipo));

    return { mapeamentos, tiposColunas, camposExtras: extras };
  } catch {
    return null;
  }
}

function salvarConfiguracaoMapeamentoRepasseAr(repasse) {
  if (!repasse.cabecalhos.length) return;
  const extrasSalvos = repasse.camposExtras.filter(campo => campo.salvarProximas !== false);
  const chavesExtrasSalvas = new Set(extrasSalvos.map(campo => `extra:${campo.chave}`));
  const mapeamentosSalvos = Object.fromEntries(Object.entries(repasse.mapeamentos).map(([cabecalho, destino]) => [
    cabecalho,
    destino.startsWith('extra:') && !chavesExtrasSalvas.has(destino) ? 'ignorar' : destino
  ]));

  try {
    localStorage.setItem(chaveConfiguracaoRepasseAr(repasse.cabecalhos), JSON.stringify({
      mapeamentos: mapeamentosSalvos,
      tiposColunas: repasse.tiposColunas,
      camposExtras: extrasSalvos
    }));
  } catch {
    // O mapeamento continua utilizável mesmo quando o navegador bloqueia o armazenamento local.
  }
}

function renderMapeamentoRepasseAr(repasse) {
  const amostra = repasse.linhasOriginais.slice(0, 2);
  const camposUsados = new Set(Object.values(repasse.mapeamentos).filter(campo => campo !== 'ignorar'));

  return `
    <section class="ar-import-mapping" aria-label="Mapeamento de colunas">
      <div class="ar-import-mapping-header">
        <div><strong>Mapeie as colunas</strong><p>O mapeamento e o tipo de dado ficam salvos neste navegador e são reaplicados em planilhas com os mesmos cabeçalhos.</p></div>
      </div>
      <div class="ar-import-mapping-list">
        ${repasse.cabecalhos.map((cabecalho, indice) => {
          const destino = repasse.mapeamentos[cabecalho] || 'ignorar';
          const extra = repasse.camposExtras.find(campo => campo.cabecalho === cabecalho);
          const tipoAtual = repasse.tiposColunas[cabecalho] || extra?.tipo || CAMPOS_REPASSE_AR.find(([chave]) => chave === destino)?.[2] || 'texto';
          const valorAmostra = amostra.map(linha => textoRepasseAr(linha[cabecalho])).filter(Boolean).join(' · ');
          const opcoes = CAMPOS_REPASSE_AR.map(([chave, rotulo]) => {
            const usado = camposUsados.has(chave) && destino !== chave;
            return `<option value="${chave}" ${destino === chave ? 'selected' : ''} ${usado ? 'disabled' : ''}>${escapeHtml(rotulo)}</option>`;
          }).join('');

          return `
            <article class="ar-import-mapping-row">
              <div class="ar-import-mapping-source"><strong>${escapeHtml(cabecalho || `Coluna ${indice + 1}`)}</strong><small title="${escapeAttr(valorAmostra)}">Ex.: ${escapeHtml(valorAmostra || 'sem valor')}</small></div>
              <label class="hub-ds-field"><span>Campo no sistema</span><select class="hub-ds-input" onchange="alterarMapeamentoRepasseAr('${escapeAttr(cabecalho)}', this.value)">
                <option value="ignorar" ${destino === 'ignorar' ? 'selected' : ''}>Ignorar coluna</option>
                ${opcoes}
                ${extra ? `<option value="extra:${escapeAttr(extra.chave)}" selected>Campo extra</option>` : ''}
              </select></label>
              <label class="hub-ds-field ar-import-extra-type${extra ? '' : ' ar-import-column-type'}"><span>Tipo do dado</span><select class="hub-ds-input" onchange="alterarTipoColunaRepasseAr('${escapeAttr(cabecalho)}', this.value)"><option value="texto" ${tipoAtual === 'texto' ? 'selected' : ''}>Texto</option><option value="numero" ${tipoAtual === 'numero' ? 'selected' : ''}>Número</option><option value="valor" ${tipoAtual === 'valor' ? 'selected' : ''}>Valor (R$)</option><option value="data" ${tipoAtual === 'data' ? 'selected' : ''}>Data</option></select></label>
              ${extra
                ? `<label class="hub-ds-field ar-import-extra-label"><span>Nome do campo extra</span><input class="hub-ds-input" value="${escapeAttr(extra.rotulo)}" onchange="renomearCampoExtraRepasseAr('${escapeAttr(extra.chave)}', this.value)"></label><label class="ar-import-extra-save"><input type="checkbox" ${extra.salvarProximas !== false ? 'checked' : ''} onchange="alterarPersistenciaCampoExtraRepasseAr('${escapeAttr(extra.chave)}', this.checked)"><span>Salvar para próximas importações</span></label>`
                : `<button class="hub-ds-button" type="button" onclick="adicionarCampoExtraRepasseAr('${escapeAttr(cabecalho)}')">Adicionar como campo extra</button>`}
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function alterarMapeamentoRepasseAr(cabecalho, destino) {
  const repasse = state.ar.validacoes.importacaoRepasse;
  if (destino.startsWith('extra:')) return;
  const outroCabecalho = Object.entries(repasse.mapeamentos).find(([nome, campo]) => nome !== cabecalho && campo === destino);
  if (destino !== 'ignorar' && !destino.startsWith('extra:') && outroCabecalho) {
    repasse.message = 'Cada campo padrão pode receber apenas uma coluna da planilha.';
    renderPainelAr();
    return;
  }

  repasse.mapeamentos[cabecalho] = destino;
  repasse.camposExtras = repasse.camposExtras.filter(campo => campo.cabecalho !== cabecalho);
  salvarConfiguracaoMapeamentoRepasseAr(repasse);
  recalcularLinhasRepasseAr();
  renderPainelAr();
}

function alterarTipoColunaRepasseAr(cabecalho, tipo) {
  const repasse = state.ar.validacoes.importacaoRepasse;
  if (!['texto', 'numero', 'valor', 'data'].includes(tipo)) return;
  repasse.tiposColunas[cabecalho] = tipo;
  const extra = repasse.camposExtras.find(campo => campo.cabecalho === cabecalho);
  if (extra) extra.tipo = tipo;
  salvarConfiguracaoMapeamentoRepasseAr(repasse);
  recalcularLinhasRepasseAr();
  renderPainelAr();
}

function adicionarCampoExtraRepasseAr(cabecalho) {
  const repasse = state.ar.validacoes.importacaoRepasse;
  const base = normalizarCabecalhoRepasseAr(cabecalho) || `campo_${repasse.camposExtras.length + 1}`;
  let chave = base;
  let indice = 2;
  while (repasse.camposExtras.some(campo => campo.chave === chave)) chave = `${base}_${indice++}`;

  const rotulo = String(cabecalho || `Campo ${indice}`).trim();
  repasse.camposExtras.push({ chave, rotulo, cabecalho, tipo: 'texto', salvarProximas: true });
  repasse.mapeamentos[cabecalho] = `extra:${chave}`;
  salvarConfiguracaoMapeamentoRepasseAr(repasse);
  recalcularLinhasRepasseAr();
  renderPainelAr();
}

function renomearCampoExtraRepasseAr(chave, rotulo) {
  const repasse = state.ar.validacoes.importacaoRepasse;
  const campo = repasse.camposExtras.find(item => item.chave === chave);
  if (!campo) return;
  campo.rotulo = String(rotulo || '').trim() || campo.rotulo;
  salvarConfiguracaoMapeamentoRepasseAr(repasse);
  recalcularLinhasRepasseAr();
  renderPainelAr();
}

function alterarPersistenciaCampoExtraRepasseAr(chave, salvarProximas) {
  const repasse = state.ar.validacoes.importacaoRepasse;
  const campo = repasse.camposExtras.find(item => item.chave === chave);
  if (!campo) return;
  campo.salvarProximas = salvarProximas === true;
  salvarConfiguracaoMapeamentoRepasseAr(repasse);
  renderPainelAr();
}

function recalcularLinhasRepasseAr() {
  const repasse = state.ar.validacoes.importacaoRepasse;
  const resultado = normalizarLinhasRepasseAr(repasse.linhasOriginais, repasse.mapeamentos, repasse.camposExtras, repasse.tiposColunas);
  repasse.linhas = resultado.linhas;
  repasse.erros = resultado.erros;
}

function renderResumoImportacaoRepasseAr(repasse) {
  return `
    <div class="ar-import-summary">
      <div><span>Mês-base</span><strong>${escapeHtml(formatarMesBaseRepasseAr(repasse.mesBase))}</strong></div>
      <div><span>Arquivo</span><strong>${escapeHtml(repasse.arquivoNome || '-')}</strong></div>
      <div><span>Linhas válidas</span><strong>${repasse.linhas.length}</strong></div>
      <div><span>Alertas</span><strong>${repasse.erros.length}</strong></div>
    </div>
  `;
}

function renderErrosImportacaoRepasseAr(erros) {
  return `
    <div class="ar-import-errors">
      <strong>Corrija antes de importar</strong>
      ${erros.slice(0, 8).map(erro => `<span>${escapeHtml(erro)}</span>`).join('')}
      ${erros.length > 8 ? `<small>+ ${erros.length - 8} alerta(s)</small>` : ''}
    </div>
  `;
}

function renderPreviewImportacaoRepasseAr(linhas) {
  const total = linhas.reduce((soma, linha) => soma + (Number(linha.valor_tot_comiss) || 0), 0);
  const extras = state.ar.validacoes.importacaoRepasse.camposExtras;
  const colunas = [
    ['Parceiro', linha => linha.nome_vendedor || linha.codigo_entidade || '-'],
    ['Pedido', linha => linha.pedido || '-'],
    ['Produto', linha => linha.produto || '-'],
    ['Cliente', linha => linha.nome_cliente || '-'],
    ['Validação', linha => formatarDataCurtaAr(linha.data_validacao)],
    ['Comissão', linha => formatarMoedaNumeroAr(Number(linha.valor_tot_comiss) || 0)],
    ...extras.map(extra => [extra.rotulo, linha => {
      const valor = linha.dados_adicionais?.campos?.[extra.chave];
      if (valor == null || valor === '') return '-';
      return extra.tipo === 'valor' ? formatarMoedaNumeroAr(Number(valor) || 0) : String(valor);
    }])
  ];
  return `
    <div class="ar-import-preview">
      <div class="ar-import-preview-head">
        <strong>Prévia do repasse</strong>
        <span>${linhas.length} linha(s) · ${escapeHtml(formatarMoedaNumeroAr(total))}</span>
      </div>
      <div class="ar-import-preview-table hub-ds-table-scroll" tabindex="0" role="region" aria-label="Prévia das linhas importadas">
        <table class="ar-import-preview-grid hub-ds-table">
          <thead><tr>${colunas.map(([rotulo]) => `<th>${escapeHtml(rotulo)}</th>`).join('')}</tr></thead>
          <tbody>${linhas.slice(0, 10).map(linha => `
            <tr>${colunas.map(([, obterValor]) => `<td>${escapeHtml(obterValor(linha))}</td>`).join('')}</tr>
          `).join('')}</tbody>
        </table>
      </div>
      ${linhas.length > 10 ? `<small>Mostrando 10 de ${linhas.length} linha(s).</small>` : ''}
    </div>
  `;
}

function renderGeradorLinksAr() {
  return `
    <section class="ar-mvp-shell">
      <div class="ar-flow ar-flow-grid hub-ds-flow">
  <section class="ar-flow-card ar-flow-product hub-ds-panel">
    <div class="ar-flow-card-header">
      <h2 class="hub-ds-heading">Produto</h2>
    </div>

    <div class="ar-flow-card-body">
      ${renderPainelProdutoMvpAr()}
    </div>
  </section>

  <section class="ar-flow-card ar-flow-partner hub-ds-panel">
    <div class="ar-flow-card-header">
      <h2 class="hub-ds-heading">Parceiro</h2>
    </div>

    <div class="ar-flow-card-body">
      ${renderPainelParceiroMvpAr()}
    </div>
  </section>

  <section class="ar-flow-card ar-flow-budget hub-ds-panel">
    <div class="ar-flow-card-header">
      <h2 class="hub-ds-heading">Resumo do produto</h2>
    </div>

    <div class="ar-flow-card-body">
      ${renderOrcamentoAr()}
    </div>
  </section>

  <section class="ar-flow-card ar-flow-links hub-ds-panel">
    <div class="ar-flow-card-header">
      <h2 class="hub-ds-heading">Links</h2>
    </div>

    <div class="ar-flow-card-body">
      <div class="ar-links-header-action">
        ${renderAcaoGerarLinksAr()}
      </div>
      <div class="ar-links-result">${renderResultadoAr()}</div>
    </div>
  </section>
</div>
    </section>
  `;
}

function renderAcaoGerarLinksAr() {
  const produto = obterProdutoSelecionadoAr();
  const parceiro = obterParceiroSelecionadoAr();

  return `
    <div class="ar-action-box">
      ${state.ar.gerando ? `
        <p class="ar-action-status" role="status">Gerando links automaticamente...</p>
      ` : state.ar.message ? `
        <p class="ar-action-status is-error" role="alert">${escapeHtml(state.ar.message)}</p>
        ${produto && parceiro ? '<button class="secondary-btn ar-retry-links-btn" type="button" onclick="gerarLinksAr()">Tentar novamente</button>' : ''}
      ` : state.ar.resultado ? `
        <p class="ar-action-status is-success" role="status">Links gerados automaticamente.</p>
      ` : produto && parceiro ? `
        <p class="ar-action-status" role="status">Preparando geração automática...</p>
      ` : ''}
    </div>
  `;
}

function renderPainelParceiroMvpAr() {
  const parceiro = obterParceiroSelecionadoAr();

  return `
    <label class="ar-autocomplete-wrap ar-partner-search-wrap hub-ds-field">
      <span>Buscar parceiro</span>
      <div class="ar-autocomplete-field">
        <input
          id="ar_parceiro_busca"
          class="ar-mvp-input"
          type="search"
          value="${escapeAttr(state.ar.parceiroBusca || '')}"
          placeholder="Digite o nome do parceiro"
          oninput="alterarBuscaParceiroAr(this.value)"
          autocomplete="off">

        <div id="ar_sugestoes_parceiros" class="ar-suggestions ar-partner-suggestions" hidden></div>
      </div>
    </label>

    ${parceiro ? renderParceiroSelecionadoCardAr(parceiro) : `
      <p class="ar-compact-empty">Selecione um parceiro para continuar.</p>
    `}
  `;
}
function renderParceiroSelecionadoCardAr(parceiro) {
  const nome = parceiro.nome_completo || parceiro.nome || 'Parceiro';
  const status = parceiro.status || 'não informado';
  const codigo = parceiro.codigo_revendedor || parceiro.codigo || 'sem código';
  const email = parceiro.email_cadastro_certificado || parceiro.email_comercial || parceiro.email || '';
  const whatsapps = [parceiro.whatsapp_pessoal || parceiro.whatsapp, parceiro.whatsapp_comercial].filter(Boolean);
  const contatos = [email, ...whatsapps].filter(Boolean).join(' · ') || 'Sem contatos informados';

  return `
    <article class="ar-compact-selection-summary" aria-label="Resumo do parceiro selecionado">
      <div class="ar-compact-summary-line ar-compact-summary-primary">
        <strong>${escapeHtml(nome)}</strong>
        <span>Código: ${escapeHtml(codigo)}</span>
        <span>Status: ${escapeHtml(obterRotuloStatusHub(status, 'Não informado'))}</span>
      </div>
      <div class="ar-compact-summary-line ar-compact-summary-secondary" title="${escapeAttr(contatos)}">
        ${email ? `<button class="ar-partner-email-copy" type="button" onclick="copiarEmailParceiroAr('${escapeAttr(email)}', this)" title="Copiar e-mail">${escapeHtml(email)}</button>` : ''}
        ${whatsapps.length ? `<span>${escapeHtml(whatsapps.join(' · '))}</span>` : ''}
        ${email || whatsapps.length ? '' : 'Sem contatos informados'}
      </div>
    </div>
  `;
}
function obterIniciaisAr(nome) {
  return String(nome || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(parte => parte.charAt(0).toUpperCase())
    .join('') || 'AR';
}

function renderLinhaParceiroMvpAr(rotulo, valor) {
  return `
    <div class="ar-mvp-line">
      <label>${escapeHtml(rotulo)}</label>
      <div>${escapeHtml(valor || '')}</div>
    </div>
  `;
}

function renderParceiroSelecionadoAr(parceiro) {
  const contatos = [
    ['E-mail para cadastro', parceiro.email_cadastro_certificado || parceiro.email_comercial],
    ['WhatsApp pessoal', parceiro.whatsapp_pessoal],
    ['WhatsApp comercial', parceiro.whatsapp_comercial],
    ['Empresa/escritório', parceiro.empresa || parceiro.escritorio || parceiro.nome_empresa]
  ].filter(([, valor]) => valor);
  const status = parceiro.status || 'não informado';
  const statusNormalizado = normalizarBuscaAr(status);
  const statusAtivo = statusNormalizado === 'ativo' || statusNormalizado === 'sim' || statusNormalizado === 'regular';

  return `
    <article id="ar_parceiro_card" class="ar-partner-card">
      <div class="ar-partner-head">
        <div>
          <span>Parceiro selecionado</span>
          <strong>${escapeHtml(parceiro.nome_completo || parceiro.nome || 'Parceiro')}</strong>
        </div>
        <em class="${statusAtivo ? 'is-active' : ''}">${escapeHtml(obterRotuloStatusHub(status, 'Não informado'))}</em>
      </div>
      <div class="ar-partner-code">
        <span>Código do parceiro</span>
        <strong>${escapeHtml(parceiro.codigo_revendedor || 'sem código')}</strong>
      </div>
      ${contatos.length ? `
        <div class="ar-partner-grid">
          ${contatos.map(([rotulo, valor]) => `
            <div>
              <span>${escapeHtml(rotulo)}</span>
              <strong>${escapeHtml(valor)}</strong>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </article>
  `;
}

function renderPainelProdutoMvpAr() {
  const produto = obterProdutoSelecionadoAr();

  return `
    ${renderBuscaProdutoUnicaAr()}

    ${produto ? renderProdutoSelecionadoResumoAr(produto) : `
      <p class="ar-compact-empty">Selecione um produto para continuar.</p>
    `}
  `;
}
function renderBuscaProdutoUnicaAr() {
  return `
    <label class="ar-autocomplete-wrap ar-product-search-wrap hub-ds-field">
      <span>Buscar produto</span>
      <div class="ar-autocomplete-field">
        <input
          id="ar_produto_busca"
          class="ar-mvp-input"
          type="search"
          value="${escapeAttr(state.ar.produtoBusca || '')}"
          placeholder="Ex.: e-CPF A1, cartão, 12 meses, Soluti..."
          oninput="alterarBuscaProdutoAr(this.value)"
          autocomplete="off">

        <div id="ar_sugestoes_produtos" class="ar-suggestions ar-product-suggestions" hidden></div>
      </div>
    </label>
  `;
}
function renderProdutoSelecionadoResumoAr(produto) {
  const nome = produto.descricao_comercial || produto.produto || 'Certificado digital';
  const detalhes = [
    produto.modelo || 'Modelo não informado',
    produto.ac ? `AC: ${produto.ac}` : '',
    produto.validade ? `Validade: ${produto.validade}` : '',
    produto.midia ? `Mídia: ${produto.midia}` : ''
  ].filter(Boolean).join(' · ');

  return `
    <article class="ar-compact-selection-summary" aria-label="Resumo do produto selecionado">
      <div class="ar-compact-summary-line ar-compact-summary-primary">
        <strong>${escapeHtml(nome)}</strong>
      </div>
      <div class="ar-compact-summary-line ar-compact-summary-secondary" title="${escapeAttr(detalhes)}">
        ${escapeHtml(detalhes)}
      </div>
    </div>
  `;
}
function alterarBuscaProdutoAr(valor) {
  const tinhaProdutoSelecionado = Boolean(state.ar.produtoId);

  invalidarGeracaoLinksAr();
  state.ar.produtoBusca = valor;
  state.ar.produtoId = '';
  state.ar.resultado = null;
  state.ar.alertas = [];

  if (tinhaProdutoSelecionado) {
    atualizarGeradorLinksDomAr();

    requestAnimationFrame(() => {
      const input = document.getElementById('ar_produto_busca');

      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }

      atualizarSugestoesProdutoUnicoDomAr();
    });

    return;
  }

  atualizarSugestoesProdutoUnicoDomAr();
}
function atualizarSugestoesProdutoUnicoDomAr() {
  const box = document.getElementById('ar_sugestoes_produtos');

  if (!box) return;

  const produtos = produtosFiltradosBuscaUnicaAr();

  if (!state.ar.produtoBusca || !produtos.length) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }

  box.hidden = false;
  box.innerHTML = produtos.map(produto => `
  <button type="button" onclick="selecionarProdutoCompletoAr('${escapeAttr(produto.id)}')">
    <strong>${escapeHtml(produto.descricao_comercial || produto.produto || 'Certificado digital')}</strong>

    <span>
      ${escapeHtml(produto.modelo || 'Modelo não informado')}
      ${produto.validade ? ` · Validade: ${escapeHtml(produto.validade)}` : ''}
    </span>

    <small class="ar-product-suggestion-meta">
      ${[produto.ac ? `AC: ${escapeHtml(produto.ac)}` : '', produto.midia ? `Mídia: ${escapeHtml(produto.midia)}` : ''].filter(Boolean).join(' · ')}
    </small>
  </button>
`).join('');
}

function produtosFiltradosBuscaUnicaAr() {
  const busca = normalizarBuscaAr(state.ar.produtoBusca || '');

  if (!busca) return [];

  const termos = busca.split(' ').filter(Boolean);

  return state.ar.produtos.filter(produto => {
    const texto = normalizarBuscaAr([
      produto.id,
      produto.descricao_comercial,
      produto.produto,
      produto.product_id,
      produto.ac,
      produto.tipo_certificado,
      produto.midia,
      produto.modelo,
      produto.validade,
      produto.grupo,
      produto.codigo_grupo,
      produto.grupo_com_desconto,
      produto.grupo_sem_desconto,
      produto.termos_busca,
      produto.preco_com_desconto,
      produto.preco_sem_desconto
    ].join(' '));

    return termos.every(termo => texto.includes(termo));
  }).slice(0, 10);
}
function selecionarProdutoCompletoAr(id) {
  const produto = state.ar.produtos.find(item => item.id === id);

  if (!produto) return;

  invalidarGeracaoLinksAr();
  state.ar.produtoId = id;
  state.ar.produtoBusca = [
    produto.descricao_comercial || produto.produto,
    produto.modelo,
    produto.validade
  ].filter(Boolean).join(' | ');

  state.ar.resultado = null;
  state.ar.alertas = [];

  atualizarGeradorLinksDomAr();
  tentarGerarLinksAutomaticamenteAr();
}


function renderCampoProdutoMvpAr(rotulo, chave) {
  return `
    <label class="ar-autocomplete-wrap">
      <span>${escapeHtml(rotulo)}</span>
      <div>
        <input class="ar-mvp-input" type="search" value="${escapeAttr(state.ar.filtros[chave] || '')}" onfocus="ativarCampoProdutoAr('${escapeAttr(chave)}')" oninput="alterarFiltroProdutoAr('${escapeAttr(chave)}', this.value)" autocomplete="off">
        <div id="ar_sugestoes_produto_${escapeAttr(chave)}" class="ar-suggestions" hidden></div>
      </div>
    </label>
  `;
}

function renderResumoProdutoMvpAr(produto) {
  if (!produto) {
    return '';
  }

  return `
    <div class="ar-mvp-band product">
      <strong>PRODUTO:</strong>
      <span>${escapeHtml(produto.descricao_comercial || 'Produto')}</span>
    </div>
  `;
}

function renderListaProdutosAr() {
  carregarOrdenacaoGruposProdutosAr();
  const larguraContainerLista = obterLargurasColunasProdutosAr().reduce((total, largura) => total + largura, 2);
  const totalFiltrosAtivos = contarFiltrosListaProdutosAr();
  const rotuloBotaoFiltros = totalFiltrosAtivos
    ? `Filtros: ${totalFiltrosAtivos} ativo${totalFiltrosAtivos === 1 ? '' : 's'}`
    : 'Filtros';

  return `
    <section>
      <div class="ar-products-content-shell hub-ds-panel" style="--ar-products-content-width: ${larguraContainerLista}px">
        <div class="ar-toolbar hub-ds-toolbar">
          <h1><i data-lucide="package" aria-hidden="true"></i>Lista de produtos</h1>
          <span class="hub-ds-count" role="status" aria-label="Total de produtos" id="produtos-total">${produtosFiltradosAr().length}</span>
          <label class="ar-products-search-control">
            <i data-lucide="search" aria-hidden="true"></i>
            <input type="search" value="${escapeAttr(state.ar.busca)}" class="hub-ds-input" placeholder="Buscar produto, AC ou SKU" aria-label="Buscar por descrição, AC, modelo, validade ou SKU" oninput="alterarBuscaAr(this.value)">
          </label>
          <div class="ar-products-toolbar-actions">
            ${state.ar.listaStatusProdutos === 'ativo' && pode('painel_ar.produtos', 'update') ? '<button class="hub-ds-button ar-matriz-novo-grupo" type="button" onclick="iniciarNovoGrupoMatrizProdutosAr()">Novo grupo</button>' : ''}
            <div class="ar-products-filter-menu">
              <button
                class="secondary-btn ar-products-filter-btn ${totalFiltrosAtivos ? 'has-active-filters' : ''}"
                type="button"
                onclick="alternarFiltrosListaProdutosAr()"
                aria-label="${escapeAttr(rotuloBotaoFiltros)}"
                aria-expanded="${state.ar.filtrosListaAberto ? 'true' : 'false'}"
                title="${escapeAttr(rotuloBotaoFiltros)}"
              >
                <i class="ar-products-filter-icon" data-lucide="filter" aria-hidden="true"></i>Filtros${totalFiltrosAtivos ? ` (${totalFiltrosAtivos})` : ''}
              </button>
              ${state.ar.filtrosListaAberto ? renderDropdownFiltrosListaProdutosAr() : ''}
            </div>
            <details class="ar-products-sort-menu">
              <summary class="secondary-btn ar-products-settings-btn" aria-label="Ordenar grupos" title="Ordenar grupos"><span data-produtos-ordem>${state.ar.ordenacaoGruposProdutos === 'desc' ? 'Z–A' : 'A–Z'}</span></summary>
              <div class="ar-products-sort-dropdown" role="group" aria-label="Ordenar grupos de produtos">
                <span>Ordem dos grupos</span>
                <button type="button" class="${state.ar.ordenacaoGruposProdutos === 'asc' ? 'is-selected' : ''}" aria-pressed="${state.ar.ordenacaoGruposProdutos === 'asc'}" onclick="definirOrdenacaoGruposProdutosAr('asc')">A–Z</button>
                <button type="button" class="${state.ar.ordenacaoGruposProdutos === 'desc' ? 'is-selected' : ''}" aria-pressed="${state.ar.ordenacaoGruposProdutos === 'desc'}" onclick="definirOrdenacaoGruposProdutosAr('desc')">Z–A</button>
              </div>
            </details>
          </div>
        </div>
      <div id="ar_produtos_lista_resultado">
          ${renderTabelaProdutosAr()}
        </div>
      </div>
      <div id="produtos-selecao">${renderBarraProdutosSelecionadosAr()}</div>
      ${renderModalVisualizacaoProdutosAr()}
    </section>
  `;
}

function produtosFiltradosAr() {
  if (state.ar.aba === 'produtos') {
    const produtosLista = obterProdutosBaseListaProdutosAr();
    const termos = normalizarBuscaAr(state.ar.busca).split(' ').filter(Boolean);
    const gruposFiltro = new Set(
      (state.ar.listaGrupos || []).map(grupo => normalizarBuscaAr(grupo))
    );
    const acFiltro = normalizarBuscaAr(state.ar.listaAc);

    return produtosLista.filter(produto => {
      const texto = normalizarBuscaAr([
        produto.descricao_comercial,
        produto.product_id,
        produto.ac,
        produto.tipo_certificado,
        produto.midia,
        produto.modelo,
        produto.validade,
        produto.grupo,
        produto.codigo_grupo,
        produto.grupo_com_desconto,
        produto.grupo_sem_desconto,
        produto.termos_busca
      ].join(' '));
      const grupoProduto = normalizarBuscaAr(obterGrupoProdutoListaAr(produto));
      const acProduto = normalizarBuscaAr(produto.ac);

      return termos.every(termo => texto.indexOf(termo) >= 0)
        && (!gruposFiltro.size || gruposFiltro.has(grupoProduto))
        && (!acFiltro || acProduto === acFiltro);
    });
  }

  const filtros = state.ar.filtros || {};

  return state.ar.produtos.filter(produto => {
    return campoProdutoCombinaAr(produto.ac, filtros.ac)
      && campoProdutoCombinaAr([produto.descricao_comercial, produto.product_id, produto.tipo_certificado, produto.grupo, produto.codigo_grupo, produto.grupo_com_desconto, produto.grupo_sem_desconto, produto.termos_busca].join(' '), filtros.produto)
      && campoProdutoCombinaAr(produto.midia, filtros.midia)
      && campoProdutoCombinaAr(produto.modelo, filtros.modelo)
      && campoProdutoCombinaAr(produto.validade, filtros.validade);
  });
}

function renderTabelaProdutosAr() {
  if (state.ar.listaStatusProdutos === 'inativo' && state.ar.produtosInativosCarregando) {
    return renderHubLoading('Carregando produtos inativos...');
  }

  const produtos = produtosFiltradosAr();
  const podeEditar = state.ar.listaStatusProdutos === 'ativo' && pode('painel_ar.produtos', 'update');
  // O cartão em edição fica fora da busca e dos filtros, para o rascunho não sumir.
  const edicao = podeEditar ? state.ar.edicaoMatriz : null;

  if (!produtos.length && !edicao) {
    return `
      ${renderMensagemListaProdutosAr()}
      ${renderChipsGruposProdutosAr()}
      <p class="quick-link-empty">Nenhum produto encontrado.</p>
    `;
  }

  const selecionados = new Set(state.ar.produtosListaSelecionados);
  const selecionaveis = produtosSelecionaveisAr();

  return `
    ${renderMensagemListaProdutosAr()}
    ${renderChipsGruposProdutosAr(selecionaveis.length ? selecionaveis.every(produto => selecionados.has(produto.id)) : undefined)}
    <div class="ar-matriz-area">
      <div class="ar-matriz-grade">
        ${edicao ? renderCartaoEdicaoMatrizAr() : ''}
        ${agruparProdutosListaAr(produtos).filter(grupo => !edicao || edicao.original.novo || grupo.nome !== edicao.original.nome).map(grupo => renderCartaoGrupo(
          { nome: grupo.nome, produtos: grupo.produtos, selecionados, podeEditar, bloqueado: Boolean(edicao) },
          { escapeHtml, escapeAttr, moeda: formatarMoedaProdutoAr }
        )).join('')}
      </div>
    </div>
  `;
}

// todosMarcados ausente: não há produtos para selecionar.
function renderChipsGruposProdutosAr(todosMarcados) {
  const selecionados = state.ar.listaGrupos || [];
  // Grupo filtrado sem produtos no status atual continua visível para ser desmarcado.
  const grupos = [...new Set([...obterOpcoesFiltroListaProdutosAr('grupo'), ...selecionados])]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const chip = (rotulo, grupo, ativo) => `<button class="hub-ds-button hub-ds-button--sm ${ativo ? 'hub-ds-button--primary' : ''}" type="button" data-group="${escapeAttr(grupo)}" aria-pressed="${ativo}" onclick="alternarChipGrupoProdutosAr(this.dataset.group)">${escapeHtml(rotulo)}</button>`;

  return `
    <div class="ar-matriz-chips" role="group" aria-label="Filtrar por grupo">
      ${chip('Todos', '', !selecionados.length)}
      ${grupos.map(grupo => chip(grupo, grupo, selecionados.includes(grupo))).join('')}
      ${todosMarcados === undefined ? '' : `<label class="ar-matriz-todos"><input type="checkbox" data-selecionar-produtos${todosMarcados ? ' checked' : ''}>Selecionar todos</label>`}
    </div>
  `;
}

// Chip vazio é o "Todos".
function alternarChipGrupoProdutosAr(grupo) {
  if (grupo) {
    alternarFiltroGrupoListaProdutosAr(grupo, !(state.ar.listaGrupos || []).includes(grupo));
  } else {
    state.ar.listaGrupos = [];
    atualizarListaProdutosDomAr();
    atualizarIndicadorFiltrosListaProdutosAr();
  }

  Array.from(document.querySelectorAll('.ar-matriz-chips button'))
    .find(botao => botao.dataset.group === grupo)?.focus();
}

// Com a edição aberta, os produtos do cartão em edição não têm caixa de seleção.
function produtosSelecionaveisAr() {
  const edicao = state.ar.listaStatusProdutos === 'ativo' ? state.ar.edicaoMatriz : null;
  const produtos = produtosFiltradosAr();

  if (!edicao || edicao.original.novo) return produtos;

  return produtos.filter(produto => obterGrupoProdutoListaAr(produto) !== edicao.original.nome);
}

function definirMensagemListaProdutosAr(mensagem, tipo = 'erro') {
  state.ar.mensagemProdutosLista = mensagem;
  state.ar.tipoMensagemProdutosLista = mensagem ? tipo : '';
}

const valoresUnicosProdutosAr = (produtos, campo) => [...new Set(produtos.map(produto => String(produto[campo] || '').trim()).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));

function obterOpcoesEdicaoMatrizAr(edicao) {
  const todos = state.ar.produtos;
  const doGrupo = edicao.original.novo
    ? todos
    : todos.filter(produto => obterGrupoProdutoListaAr(produto) === edicao.original.nome);

  return {
    modelos: valoresUnicosProdutosAr(todos, 'modelo'),
    midias: valoresUnicosProdutosAr(todos, 'midia'),
    validades: valoresUnicosProdutosAr(todos, 'validade'),
    acs: valoresUnicosProdutosAr(doGrupo, 'ac')
  };
}

function renderCartaoEdicaoMatrizAr() {
  const edicao = state.ar.edicaoMatriz;

  return renderCartaoEdicao(edicao.rascunho, {
    original: edicao.original,
    alteracoes: contarAlteracoes(edicao.original, edicao.rascunho),
    salvando: edicao.salvando,
    opcoes: obterOpcoesEdicaoMatrizAr(edicao),
    erro: edicao.erro
  }, { escapeHtml, escapeAttr });
}

// Inclui o que não conta como alteração, como o nome de um grupo ainda sem produtos.
function edicaoMatrizAlteradaAr() {
  const edicao = state.ar.edicaoMatriz;

  return Boolean(edicao) && JSON.stringify(edicao.original) !== JSON.stringify(edicao.rascunho);
}

// Devolve false quando há gravação em curso ou o usuário prefere continuar editando.
function descartarEdicaoMatrizAr(pergunta) {
  if (state.ar.edicaoMatriz?.salvando) return false;
  if (edicaoMatrizAlteradaAr() && !window.confirm(pergunta)) return false;

  state.ar.edicaoMatriz = null;
  return true;
}

function focarEdicaoMatrizAr(seletor = '') {
  const cartao = document.querySelector('.ar-matriz-card-edicao');
  const campo = cartao?.querySelector(seletor || '.ar-matriz-campo');

  if (!seletor) cartao?.scrollIntoView({ block: 'start' });
  campo?.focus({ preventScroll: !seletor });
}

function abrirEdicaoMatrizAr(dados) {
  if (!pode('painel_ar.produtos', 'update') || state.ar.listaStatusProdutos !== 'ativo') {
    definirMensagemListaProdutosAr('Seu usuário não possui permissão para editar produtos.');
    atualizarListaProdutosDomAr();
    return;
  }

  if (!descartarEdicaoMatrizAr('Existem alterações não salvas. Deseja descartá-las?')) return;

  // O cartão em edição não tem caixas de seleção: os produtos dele saem da seleção.
  const idsEmEdicao = new Set((dados.produtos || []).map(produto => produto.id));
  state.ar.produtosListaSelecionados = state.ar.produtosListaSelecionados.filter(id => !idsEmEdicao.has(id));

  const original = criarRascunho(dados);
  const rascunho = criarRascunho(dados);
  state.ar.edicaoMatriz = { original, rascunho, salvando: false, erro: '' };
  definirMensagemListaProdutosAr('');
  atualizarListaProdutosDomAr();
  focarEdicaoMatrizAr();
}

function iniciarEdicaoMatrizProdutosAr(nomeGrupo) {
  const edicao = state.ar.edicaoMatriz;

  if (edicao && !edicao.original.novo && edicao.original.nome === nomeGrupo) return;

  // O rascunho traz o grupo inteiro, mesmo com busca ou filtro ativos.
  abrirEdicaoMatrizAr({
    nome: nomeGrupo,
    produtos: state.ar.produtos.filter(produto => obterGrupoProdutoListaAr(produto) === nomeGrupo)
  });
}

function iniciarNovoGrupoMatrizProdutosAr() {
  if (state.ar.edicaoMatriz?.original.novo) {
    focarEdicaoMatrizAr();
    return;
  }

  abrirEdicaoMatrizAr({ nome: '', novo: true });
}

function cancelarEdicaoMatrizProdutosAr() {
  if (!descartarEdicaoMatrizAr('Deseja cancelar e descartar as alterações deste grupo?')) return;

  definirMensagemListaProdutosAr('');
  atualizarListaProdutosDomAr();
}

// Digitar atualiza o rascunho e o contador sem redesenhar o cartão, para não perder o foco.
function atualizarContadorEdicaoMatrizAr() {
  const edicao = state.ar.edicaoMatriz;
  const total = contarAlteracoes(edicao.original, edicao.rascunho);
  const contador = document.querySelector('.ar-matriz-card-edicao [data-alteracoes]');
  const salvar = document.querySelector('.ar-matriz-card-edicao [data-salvar]');

  if (contador) {
    contador.textContent = textoAlteracoes(total);
    contador.hidden = !total;
  }
  if (salvar) salvar.disabled = !total || edicao.salvando;
}

function alterarCampoMatrizProdutosAr(elemento) {
  const edicao = state.ar.edicaoMatriz;
  if (!edicao || edicao.salvando) return;

  const { tipo, linha, coluna, item, solto, campo, original } = elemento.dataset;
  const { rascunho } = edicao;
  const alvo = {
    grupo: () => rascunho,
    linha: () => rascunho.linhas[linha],
    solto: () => rascunho.semClassificacao[solto],
    item: () => rascunho.linhas[linha]?.celulas[rascunho.validades[coluna]]?.[item]
  }[tipo]?.();

  if (!alvo) return;

  alvo[campo] = elemento.value;
  if (original !== undefined) elemento.classList.toggle('ar-matriz-alterado', valorAlterado(campo, original, elemento.value));
  atualizarContadorEdicaoMatrizAr();
}

function renomearValidadeMatrizProdutosAr(elemento) {
  const edicao = state.ar.edicaoMatriz;
  if (!edicao || edicao.salvando) return;

  const indice = Number(elemento.dataset.coluna);
  const erro = renomearValidade(edicao.rascunho, indice, elemento.value, obterOpcoesEdicaoMatrizAr(edicao).validades);

  elemento.value = edicao.rascunho.validades[indice];
  if (erro) window.alert(erro);
  atualizarContadorEdicaoMatrizAr();
}

function alterarEstruturaEdicaoMatrizAr(alterar) {
  const edicao = state.ar.edicaoMatriz;
  if (!edicao || edicao.salvando) return;

  const seletor = alterar(edicao.rascunho);
  atualizarListaProdutosDomAr();
  if (seletor) focarEdicaoMatrizAr(seletor);
}

function adicionarProdutoMatrizAr(linha, coluna) {
  alterarEstruturaEdicaoMatrizAr(rascunho => {
    const { celulas } = rascunho.linhas[linha];
    (celulas[rascunho.validades[coluna]] ||= []).push({
      id: null, descricao_comercial: '', product_id: '', preco_com_desconto: '', preco_sem_desconto: ''
    });

    return `[data-tipo="item"][data-linha="${linha}"][data-coluna="${coluna}"]`;
  });
}

function removerProdutoMatrizAr(linha, coluna, item) {
  alterarEstruturaEdicaoMatrizAr(rascunho => {
    const { celulas } = rascunho.linhas[linha];
    const validade = rascunho.validades[coluna];
    celulas[validade].splice(item, 1);
    if (!celulas[validade].length) delete celulas[validade];

    return `[data-adicionar="${linha}-${coluna}"]`;
  });
}

function adicionarModeloMatrizAr() {
  alterarEstruturaEdicaoMatrizAr(rascunho => {
    rascunho.linhas.push({ chave: '', modelo: '', midia: '', celulas: {} });

    return `[data-tipo="linha"][data-linha="${rascunho.linhas.length - 1}"]`;
  });
}

function adicionarValidadeMatrizAr() {
  alterarEstruturaEdicaoMatrizAr(rascunho => {
    // Só cabe uma coluna sem nome, porque os produtos são guardados pelo nome da validade.
    if (!rascunho.validades.includes('')) rascunho.validades.push('');

    return `input[data-coluna="${rascunho.validades.indexOf('')}"]:not([data-tipo])`;
  });
}

window.addEventListener('beforeunload', event => {
  if (!edicaoMatrizAlteradaAr()) return;
  event.preventDefault();
  event.returnValue = '';
});

function removerLinhaMatrizAr(linha) {
  alterarEstruturaEdicaoMatrizAr(rascunho => {
    const itens = Object.values(rascunho.linhas[linha].celulas).flat();
    if (itens.length && !window.confirm('Remover a linha e os produtos novos dela?')) return '';

    rascunho.linhas.splice(linha, 1);
    return '';
  });
}

function removerValidadeMatrizAr(coluna) {
  alterarEstruturaEdicaoMatrizAr(rascunho => {
    const validade = rascunho.validades[coluna];
    const temItens = rascunho.linhas.some(linha => linha.celulas[validade]?.length);
    if (temItens && !window.confirm('Remover a coluna e os produtos novos dela?')) return '';

    rascunho.linhas.forEach(linha => delete linha.celulas[validade]);
    rascunho.validades.splice(coluna, 1);
    return '';
  });
}

async function salvarEdicaoMatrizProdutosAr() {
  const edicao = state.ar.edicaoMatriz;
  if (!edicao || edicao.salvando || !contarAlteracoes(edicao.original, edicao.rascunho)) return;

  const redesenhar = () => {
    // Não traz o usuário de volta caso ele já tenha saído da tela.
    if (document.getElementById('ar_produtos_lista_resultado')) atualizarListaProdutosDomAr();
  };
  const falhar = mensagem => {
    edicao.salvando = false;
    edicao.erro = mensagem;
    redesenhar();
  };

  if (!pode('painel_ar.produtos', 'update')) {
    falhar('Seu usuário não possui permissão para editar produtos.');
    return;
  }

  // A sessão pode ter sido encerrada enquanto a resposta não chegava.
  const abandonada = () => state.ar.edicaoMatriz !== edicao;

  edicao.salvando = true;
  edicao.erro = '';
  definirMensagemListaProdutosAr('');
  redesenhar();

  // A gravação vai para produção: só segue se o rascunho partiu dos dados atuais.
  try {
    const atual = await chamarApi('getArData');

    if (!atual.ok || !Array.isArray(atual.data?.produtos)) {
      throw new Error(obterMensagemApi(atual, 'Não foi possível conferir os dados atuais. Tente salvar novamente.'));
    }
    if (abandonada()) return;
    state.ar.produtos = atual.data.produtos;
  } catch (erroConferencia) {
    falhar(erroConferencia.message || 'Não foi possível conferir os dados atuais. Tente salvar novamente.');
    return;
  }

  const { original } = edicao;
  const produtosGrupo = state.ar.produtos.filter(produto => obterGrupoProdutoListaAr(produto) === original.nome);

  if (!original.novo && grupoDesatualizado(original, produtosGrupo)) {
    falhar('Este grupo mudou desde que a edição foi aberta. Cancele e edite novamente.');
    return;
  }

  const { erro, ...payload } = montarPayload(edicao.original, edicao.rascunho, {
    produtos: state.ar.produtos,
    grupos: [...state.ar.produtos, ...state.ar.produtosInativos].map(obterGrupoProdutoListaAr)
  });

  if (erro) {
    falhar(erro);
    return;
  }

  const skuAtual = new Map(state.ar.produtos.map(produto => [produto.id, String(produto.product_id || '').trim()]));

  if (
    payload.atualizar.some(produto => produto.product_id !== skuAtual.get(produto.id))
    && !window.confirm('A alteração de SKU será usada nos próximos links gerados. Deseja continuar?')
  ) {
    edicao.salvando = false;
    redesenhar();
    return;
  }

  try {
    const response = await chamarApi('saveArProductGroup', payload);

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar o grupo de produtos.'));
    }

    if (abandonada()) return;

    const salvos = Array.isArray(response.data?.produtos) ? response.data.produtos : [];
    const porId = new Map(state.ar.produtos.map(produto => [produto.id, produto]));
    salvos.forEach(produto => porId.set(produto.id, { ...porId.get(produto.id), ...produto }));
    state.ar.produtos = [...porId.values()]
      .sort((a, b) => String(a.descricao_comercial || '').localeCompare(String(b.descricao_comercial || ''), 'pt-BR'));
    state.ar.edicaoMatriz = null;

    // Grupo novo não fica escondido por um filtro de grupo ativo.
    if (payload.novo && state.ar.listaGrupos?.length) {
      state.ar.listaGrupos = [...state.ar.listaGrupos, payload.grupo];
    }

    definirMensagemListaProdutosAr('Grupo salvo com sucesso.', 'sucesso');
    redesenhar();
  } catch (erroGravacao) {
    falhar(erroGravacao.message || 'Não foi possível salvar o grupo de produtos.');
  }
}

const LARGURAS_PADRAO_COLUNAS_PRODUTOS_AR = [56, 300, 158, 154, 180];
const LARGURA_MINIMA_COLUNAS_PRODUTOS_AR = [56, 300, 120, 120, 180];
const LARGURA_MAXIMA_COLUNA_PRODUTOS_AR = 900;
const CHAVE_LARGURAS_COLUNAS_PRODUTOS_AR = 'hub-ar-produtos-larguras-colunas-v2';

function obterLargurasColunasProdutosAr() {
  if (Array.isArray(state.ar.largurasColunasProdutos)) return state.ar.largurasColunasProdutos;

  try {
    const salvas = JSON.parse(window.localStorage.getItem(CHAVE_LARGURAS_COLUNAS_PRODUTOS_AR) || 'null');
    if (Array.isArray(salvas) && salvas.length === LARGURAS_PADRAO_COLUNAS_PRODUTOS_AR.length) {
      state.ar.largurasColunasProdutos = salvas.map((largura, indice) => Math.min(
        LARGURA_MAXIMA_COLUNA_PRODUTOS_AR,
        Math.max(LARGURA_MINIMA_COLUNAS_PRODUTOS_AR[indice], Number(largura) || LARGURAS_PADRAO_COLUNAS_PRODUTOS_AR[indice])
      ));
      return state.ar.largurasColunasProdutos;
    }
  } catch { /* preferências locais podem estar indisponíveis */ }

  state.ar.largurasColunasProdutos = [...LARGURAS_PADRAO_COLUNAS_PRODUTOS_AR];
  return state.ar.largurasColunasProdutos;
}

function obterEstiloLargurasColunasProdutosAr() {
  const [selecao, descricao, desconto, padrao, sku] = obterLargurasColunasProdutosAr();
  return `--ar-products-columns: ${selecao}px minmax(${descricao}px, 1fr) ${sku}px ${padrao}px ${desconto}px;`;
}

document.getElementById('app').addEventListener('change', event => {
  if (!event.target.matches('[data-selecionar-produtos]') || state.ar.aba !== 'produtos') return;
  const ids = new Set(state.ar.produtosListaSelecionados);
  for (const produto of produtosSelecionaveisAr()) {
    if (event.target.checked) ids.add(produto.id);
    else ids.delete(produto.id);
  }
  state.ar.produtosListaSelecionados = [...ids];
  atualizarSelecaoProdutosAr();
});

function renderCabecalhoColunaProdutosAr(rotulo, indice, marcado = false) {
  return `<span role="columnheader">${rotulo || `<input type="checkbox" data-selecionar-produtos aria-label="Selecionar todos os produtos filtrados" ${marcado ? 'checked' : ''}>`}<button class="ar-products-column-resizer" type="button" data-column-index="${indice}" aria-label="Redimensionar coluna${rotulo ? ` ${escapeAttr(rotulo)}` : ''}" title="Arraste para redimensionar a coluna"></button></span>`;
}

function salvarLargurasColunasProdutosAr() {
  try {
    window.localStorage.setItem(CHAVE_LARGURAS_COLUNAS_PRODUTOS_AR, JSON.stringify(obterLargurasColunasProdutosAr()));
  } catch { /* preferências locais podem estar indisponíveis */ }
}

function aplicarLargurasColunasProdutosAr() {
  const estilo = obterEstiloLargurasColunasProdutosAr();
  document.querySelectorAll('.ar-products-table').forEach(tabela => tabela.setAttribute('style', estilo));
}

function ajustarLarguraColunaProdutosAr(indice, largura) {
  const larguras = obterLargurasColunasProdutosAr();
  larguras[indice] = Math.min(
    LARGURA_MAXIMA_COLUNA_PRODUTOS_AR,
    Math.max(LARGURA_MINIMA_COLUNAS_PRODUTOS_AR[indice], largura)
  );
  aplicarLargurasColunasProdutosAr();
  const containerLista = document.querySelector('.ar-products-content-shell');
  if (containerLista) {
    containerLista.style.setProperty('--ar-products-content-width', `${larguras.reduce((total, valor) => total + valor, 2)}px`);
  }
}

function iniciarRedimensionamentoColunaProdutosAr(event) {
  const alca = event.target.closest?.('.ar-products-column-resizer');
  if (!alca || !alca.closest('.ar-products-table')) return;

  const indice = Number(alca.dataset.columnIndex);
  const celula = alca.closest('.ar-products-head > span');
  if (!Number.isInteger(indice) || !celula) return;

  event.preventDefault();
  state.ar.redimensionamentoColunaProdutos = {
    indice,
    inicioX: event.clientX,
    inicioLargura: celula.getBoundingClientRect().width
  };
  document.body.classList.add('is-resizing-ar-products-column');
  alca.setPointerCapture?.(event.pointerId);
}

function moverRedimensionamentoColunaProdutosAr(event) {
  const redimensionamento = state.ar.redimensionamentoColunaProdutos;
  if (!redimensionamento) return;
  ajustarLarguraColunaProdutosAr(
    redimensionamento.indice,
    redimensionamento.inicioLargura + event.clientX - redimensionamento.inicioX
  );
}

function finalizarRedimensionamentoColunaProdutosAr() {
  if (!state.ar.redimensionamentoColunaProdutos) return;
  salvarLargurasColunasProdutosAr();
  state.ar.redimensionamentoColunaProdutos = null;
  document.body.classList.remove('is-resizing-ar-products-column');
}

function ajustarColunaProdutosComTecladoAr(event) {
  const alca = event.target.closest?.('.ar-products-column-resizer');
  if (!alca || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const indice = Number(alca.dataset.columnIndex);
  ajustarLarguraColunaProdutosAr(indice, obterLargurasColunasProdutosAr()[indice] + (event.key === 'ArrowRight' ? 12 : -12));
  salvarLargurasColunasProdutosAr();
}

document.addEventListener('pointermove', moverRedimensionamentoColunaProdutosAr);
document.addEventListener('pointerup', finalizarRedimensionamentoColunaProdutosAr);
document.addEventListener('pointercancel', finalizarRedimensionamentoColunaProdutosAr);

function renderMensagemListaProdutosAr() {
  if (!state.ar.mensagemProdutosLista) return '';

  const tipo = state.ar.tipoMensagemProdutosLista === 'sucesso' ? 'is-success' : 'is-error';

  return `
    <p class="ar-products-edit-feedback ${tipo}" role="${tipo === 'is-error' ? 'alert' : 'status'}">
      ${escapeHtml(state.ar.mensagemProdutosLista)}
    </p>
  `;
}

function renderCampoEdicaoProdutoGrupoAr(produtoId, campo, valor, rotulo, inputMode = 'text') {
  return `
    <input
      class="ar-products-edit-input"
      type="text"
      inputmode="${escapeAttr(inputMode)}"
      value="${escapeAttr(valor)}"
      aria-label="${escapeAttr(rotulo)}"
      data-product-id="${escapeAttr(produtoId)}"
      data-field="${escapeAttr(campo)}"
      oninput="alterarRascunhoProdutoGrupoAr(this.dataset.productId, this.dataset.field, this.value)"
      ${state.ar.edicaoProdutosGrupo?.salvando ? 'disabled' : ''}
      autocomplete="off"
    >
  `;
}

function criarRascunhoProdutoGrupoAr(produto) {
  const formatarValor = valor => {
    const numero = parseMoedaAr(valor);

    if (numero == null) return '';

    return numero.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return {
    descricao_comercial: String(produto.descricao_comercial || ''),
    preco_com_desconto: formatarValor(produto.preco_com_desconto),
    preco_sem_desconto: formatarValor(produto.preco_sem_desconto),
    product_id: String(produto.product_id || '')
  };
}

function criarEstadoVazioEdicaoGrupoProdutosAr() {
  return {
    nome: '',
    original: {},
    rascunho: {},
    alterado: false,
    salvando: false
  };
}

function iniciarEdicaoGrupoProdutosAr(nomeGrupo) {
  if (!pode('painel_ar.produtos', 'update')) {
    state.ar.mensagemProdutosLista = 'Seu usuário não possui permissão para editar produtos.';
    state.ar.tipoMensagemProdutosLista = 'erro';
    atualizarListaProdutosDomAr();
    return;
  }

  const edicaoAtual = state.ar.edicaoProdutosGrupo || criarEstadoVazioEdicaoGrupoProdutosAr();

  if (edicaoAtual.nome === nomeGrupo) return;

  if (edicaoAtual.nome && edicaoAtual.alterado) {
    const descartar = window.confirm('Existem alterações não salvas. Deseja descartá-las e editar outro grupo?');

    if (!descartar) return;
  }

  const produtosGrupo = state.ar.produtos.filter(produto => obterGrupoProdutoListaAr(produto) === nomeGrupo);
  const rascunho = {};

  produtosGrupo.forEach(produto => {
    rascunho[produto.id] = criarRascunhoProdutoGrupoAr(produto);
  });

  state.ar.edicaoProdutosGrupo = {
    nome: nomeGrupo,
    original: Object.fromEntries(
      Object.entries(rascunho).map(([id, valores]) => [id, { ...valores }])
    ),
    rascunho,
    alterado: false,
    salvando: false
  };
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';

  atualizarListaProdutosDomAr();

  window.requestAnimationFrame(() => {
    const acoesGrupo = Array.from(document.querySelectorAll('.ar-products-group-actions'))
      .find(elemento => elemento.dataset.group === nomeGrupo);
    const primeiroCampo = acoesGrupo
      ?.closest('.ar-products-group-shell')
      ?.querySelector('.ar-products-edit-input');

    primeiroCampo?.focus();
  });
}

function alterarRascunhoProdutoGrupoAr(produtoId, campo, valor) {
  const edicao = state.ar.edicaoProdutosGrupo;
  const camposPermitidos = ['descricao_comercial', 'preco_com_desconto', 'preco_sem_desconto', 'product_id'];

  if (
    !edicao?.nome
    || edicao.salvando
    || !edicao.rascunho?.[produtoId]
    || !camposPermitidos.includes(campo)
  ) return;

  edicao.rascunho[produtoId][campo] = valor;
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';
  edicao.alterado = Object.keys(edicao.rascunho).some(id => {
    return camposPermitidos.some(chave => {
      return edicao.rascunho[id]?.[chave] !== edicao.original[id]?.[chave];
    });
  });

  const acoes = Array.from(document.querySelectorAll('.ar-products-group-actions'))
    .find(elemento => elemento.dataset.group === edicao.nome);
  const botaoSalvar = acoes?.querySelector('.ar-products-group-save-btn');

  acoes?.classList.toggle('has-changes', edicao.alterado);

  if (botaoSalvar) {
    botaoSalvar.disabled = !edicao.alterado;
  }
}

function cancelarEdicaoGrupoProdutosAr() {
  const edicao = state.ar.edicaoProdutosGrupo;

  if (edicao?.alterado) {
    const descartar = window.confirm('Deseja cancelar e descartar as alterações deste grupo?');

    if (!descartar) return;
  }

  state.ar.edicaoProdutosGrupo = criarEstadoVazioEdicaoGrupoProdutosAr();
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';
  atualizarListaProdutosDomAr();
}

function parseValorEdicaoProdutoGrupoAr(valor) {
  const original = String(valor ?? '').trim();

  if (!original) return null;

  let texto = original
    .replace(/\s/g, '')
    .replace(/R\$/gi, '')
    .replace(/[^\d,.-]/g, '');

  if (!texto || !/\d/.test(texto)) return Number.NaN;

  const negativo = texto.startsWith('-');
  texto = texto.replace(/-/g, '');

  const ultimaVirgula = texto.lastIndexOf(',');
  const ultimoPonto = texto.lastIndexOf('.');

  if (ultimaVirgula >= 0 && ultimoPonto >= 0) {
    texto = ultimaVirgula > ultimoPonto
      ? texto.replace(/\./g, '').replace(',', '.')
      : texto.replace(/,/g, '');
  } else if (ultimaVirgula >= 0) {
    texto = texto.replace(/\./g, '').replace(',', '.');
  } else if (ultimoPonto >= 0) {
    const partes = texto.split('.');
    const casasFinais = partes.at(-1)?.length || 0;

    if (partes.length > 2) {
      texto = casasFinais <= 2
        ? `${partes.slice(0, -1).join('')}.${partes.at(-1)}`
        : partes.join('');
    } else if (casasFinais === 3 && partes[0].length <= 3) {
      texto = partes.join('');
    }
  }

  const numero = Number(texto);

  if (!Number.isFinite(numero)) return Number.NaN;

  return negativo ? -numero : numero;
}

function validarEdicaoGrupoProdutosAr() {
  const edicao = state.ar.edicaoProdutosGrupo;
  const payload = [];
  const erros = [];
  const skus = new Map();

  Object.entries(edicao?.rascunho || {}).forEach(([id, produto]) => {
    const descricao = String(produto.descricao_comercial || '').trim();
    const sku = String(produto.product_id || '').trim();
    const precoComDesconto = parseValorEdicaoProdutoGrupoAr(produto.preco_com_desconto);
    const precoSemDesconto = parseValorEdicaoProdutoGrupoAr(produto.preco_sem_desconto);

    if (!descricao) {
      erros.push('Todos os produtos precisam ter uma descrição.');
    } else if (descricao.length > 300) {
      erros.push(`A descrição do SKU ${sku || '-'} ultrapassa 300 caracteres.`);
    }

    if (!sku) {
      erros.push('Todos os produtos precisam ter um SKU.');
    } else if (sku.length > 100) {
      erros.push(`O SKU ${sku} ultrapassa 100 caracteres.`);
    }

    if (Number.isNaN(precoComDesconto) || Number.isNaN(precoSemDesconto)) {
      erros.push(`Há valor inválido no produto ${sku || descricao || '-'}.`);
    } else {
      if (precoComDesconto !== null && precoComDesconto < 0) {
        erros.push(`O valor com desconto de ${sku || descricao} não pode ser negativo.`);
      }

      if (precoSemDesconto !== null && precoSemDesconto < 0) {
        erros.push(`O valor padrão de ${sku || descricao} não pode ser negativo.`);
      }

      if (
        precoComDesconto !== null
        && precoSemDesconto !== null
        && precoComDesconto > precoSemDesconto
      ) {
        erros.push(`O valor com desconto de ${sku || descricao} não pode superar o valor padrão.`);
      }
    }

    const skuNormalizado = sku.toLocaleLowerCase('pt-BR');

    if (skuNormalizado && skus.has(skuNormalizado)) {
      erros.push(`O SKU ${sku} está repetido no grupo.`);
    } else if (skuNormalizado) {
      skus.set(skuNormalizado, id);
    }

    payload.push({
      id,
      descricao_comercial: descricao,
      preco_com_desconto: Number.isNaN(precoComDesconto) ? null : precoComDesconto,
      preco_sem_desconto: Number.isNaN(precoSemDesconto) ? null : precoSemDesconto,
      product_id: sku
    });
  });

  const idsGrupo = new Set(payload.map(produto => produto.id));

  state.ar.produtos.forEach(produto => {
    if (idsGrupo.has(produto.id)) return;

    const skuExistente = String(produto.product_id || '').trim().toLocaleLowerCase('pt-BR');

    if (skuExistente && skus.has(skuExistente)) {
      erros.push(`O SKU ${produto.product_id} já está vinculado a outro produto.`);
    }
  });

  return {
    payload,
    erros: Array.from(new Set(erros))
  };
}

async function salvarEdicaoGrupoProdutosAr() {
  const edicao = state.ar.edicaoProdutosGrupo;

  if (!edicao?.nome || !edicao.alterado || edicao.salvando) return;

  if (!pode('painel_ar.produtos', 'update')) {
    state.ar.mensagemProdutosLista = 'Seu usuário não possui permissão para editar produtos.';
    state.ar.tipoMensagemProdutosLista = 'erro';
    atualizarListaProdutosDomAr();
    return;
  }

  const { payload, erros } = validarEdicaoGrupoProdutosAr();

  if (erros.length) {
    state.ar.mensagemProdutosLista = erros[0];
    state.ar.tipoMensagemProdutosLista = 'erro';
    atualizarListaProdutosDomAr();
    return;
  }

  const alterouSku = payload.some(produto => {
    return produto.product_id !== edicao.original?.[produto.id]?.product_id;
  });

  if (
    alterouSku
    && !window.confirm('A alteração de SKU será usada nos próximos links gerados. Deseja continuar?')
  ) {
    return;
  }

  edicao.salvando = true;
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';
  atualizarListaProdutosDomAr();

  try {
    const response = await chamarApi('updateArProductsGroup', {
      grupo: edicao.nome,
      produtos: payload
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível atualizar os produtos.'));
    }

    const atualizados = Array.isArray(response.data?.produtos) ? response.data.produtos : [];
    const atualizadosPorId = new Map(atualizados.map(produto => [produto.id, produto]));

    state.ar.produtos = state.ar.produtos.map(produto => {
      return atualizadosPorId.has(produto.id)
        ? { ...produto, ...atualizadosPorId.get(produto.id) }
        : produto;
    });
    state.ar.edicaoProdutosGrupo = criarEstadoVazioEdicaoGrupoProdutosAr();
    state.ar.mensagemProdutosLista = 'Produto(s) atualizado(s) com sucesso.';
    state.ar.tipoMensagemProdutosLista = 'sucesso';
    atualizarListaProdutosDomAr();
  } catch (erro) {
    state.ar.edicaoProdutosGrupo.salvando = false;
    state.ar.mensagemProdutosLista = erro.message || 'Erro ao atualizar os produtos.';
    state.ar.tipoMensagemProdutosLista = 'erro';
    atualizarListaProdutosDomAr();
  }
}

function renderDropdownFiltrosListaProdutosAr() {
  const grupos = obterOpcoesFiltroListaProdutosAr('grupo');
  const acs = obterOpcoesFiltroListaProdutosAr('ac');

  return `
    <div class="ar-products-filter-dropdown">
      <div class="ar-products-filter-content">
       <fieldset class="ar-products-filter-group">
        <legend>Grupo do produto</legend>
        <small>Selecione um ou mais grupos para filtrar.</small>
        <div class="ar-products-filter-group-options">
          ${grupos.map(grupo => {
            const selecionado = (state.ar.listaGrupos || []).includes(grupo);

            return `
              <label class="ar-products-filter-group-option">
                <input
                  type="checkbox"
                  value="${escapeAttr(grupo)}"
                  ${selecionado ? 'checked' : ''}
                  onchange="alternarFiltroGrupoListaProdutosAr(this.value, this.checked)"
                >
                <span>${escapeHtml(grupo)}</span>
              </label>
            `;
          }).join('')}
        </div>
       </fieldset>

      <label class="ar-products-filter-ac">
        <span>Status do produto</span>
        <select onchange="alterarStatusListaProdutosAr(this.value)">
          <option value="ativo" ${state.ar.listaStatusProdutos === 'ativo' ? 'selected' : ''}>Ativos</option>
          <option value="inativo" ${state.ar.listaStatusProdutos === 'inativo' ? 'selected' : ''}>Inativos</option>
        </select>
      </label>

      <label class="ar-products-filter-ac">
        <span>AC</span>
        <select onchange="alterarFiltroListaProdutosAr('ac', this.value)">
          <option value="">Todas</option>
          ${acs.map(ac => `<option value="${escapeAttr(ac)}" ${state.ar.listaAc === ac ? 'selected' : ''}>${escapeHtml(ac)}</option>`).join('')}
        </select>
      </label>
      </div>

      <div class="ar-products-filter-footer">
        <button class="secondary-btn ar-products-clear-filters" type="button" onclick="limparFiltrosListaProdutosAr()">Limpar filtros</button>
        <button class="save-btn ar-products-apply-filters" type="button" onclick="aplicarFiltrosListaProdutosAr()">Aplicar</button>
      </div>
      </div>
    </details>
  `;
}

function renderBarraProdutosSelecionadosAr() {
  const total = state.ar.produtosListaSelecionados.length;

  if (!total) return '';

  return `
    <div class="hub-ds-selection" role="status">
      <strong>${total} produto${total === 1 ? '' : 's'} selecionado${total === 1 ? '' : 's'}</strong>
      <button class="secondary-btn" type="button" onclick="limparProdutosListaSelecionadosAr()">Limpar</button>
      ${state.ar.listaStatusProdutos === 'ativo' ? `
        ${pode('painel_ar.produtos', 'update') ? `<button class="secondary-btn ar-products-status-action" type="button" onclick="alterarStatusProdutosSelecionadosAr('inativo')" ${state.ar.alterandoStatusProdutos ? 'disabled' : ''}>Inativar produto${total === 1 ? '' : 's'}</button>` : ''}
        <button class="save-btn" type="button" onclick="abrirVisualizacaoProdutosClienteAr()">Visualizar para cliente</button>
      ` : `
        ${pode('painel_ar.produtos', 'update') ? `<button class="save-btn ar-products-status-action" type="button" onclick="alterarStatusProdutosSelecionadosAr('ativo')" ${state.ar.alterandoStatusProdutos ? 'disabled' : ''}>Reativar produto${total === 1 ? '' : 's'}</button>` : ''}
      `}
    </div>
  `;
}

function obterOpcoesAcProdutoGrupoAr(nomeGrupo) {
  return [...new Set(
    state.ar.produtos
      .filter(produto => obterGrupoProdutoListaAr(produto) === nomeGrupo)
      .map(produto => String(produto.ac || '').trim())
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function renderLinhaNovoProdutoGrupoAr(grupo) {
  const draft = state.ar.novoProdutoGrupo;
  if (!draft || draft.grupo !== grupo.nome) return '';

  const acs = obterOpcoesAcProdutoGrupoAr(grupo.nome);
  const opcoesAc = acs.length
    ? acs.map(ac => `<option value="${escapeAttr(ac)}" ${draft.ac === ac ? 'selected' : ''}>${escapeHtml(ac)}</option>`).join('')
    : '<option value="">Sem AC definida neste grupo</option>';

  return `
    <article class="ar-products-row hub-ds-compact-row ar-products-new-row" role="row" aria-label="Novo produto">
      <span class="ar-products-select-cell" aria-hidden="true"></span>
      <span class="ar-products-edit-cell ar-products-new-description-cell">
        <input class="ar-products-edit-input ar-products-new-input" type="text" maxlength="300" placeholder="Descrição do produto *" aria-label="Descrição do produto" value="${escapeAttr(draft.descricao)}" oninput="alterarRascunhoNovoProdutoGrupoAr('descricao', this.value)" ${draft.salvando ? 'disabled' : ''} autocomplete="off">
        <select class="ar-products-edit-input ar-products-new-ac-select" aria-label="Autoridade certificadora" onchange="alterarRascunhoNovoProdutoGrupoAr('ac', this.value)" ${draft.salvando || acs.length < 2 ? 'disabled' : ''}>
          ${acs.length > 1 ? '<option value="">Selecione a AC</option>' : ''}
          ${opcoesAc}
        </select>
      </span>
      <span class="ar-products-edit-cell"><input class="ar-products-edit-input ar-products-new-input" type="text" inputmode="decimal" placeholder="Com desconto" aria-label="Valor com desconto" value="${escapeAttr(draft.precoComDesconto)}" oninput="alterarRascunhoNovoProdutoGrupoAr('precoComDesconto', this.value)" ${draft.salvando ? 'disabled' : ''} autocomplete="off"></span>
      <span class="ar-products-edit-cell"><input class="ar-products-edit-input ar-products-new-input" type="text" inputmode="decimal" placeholder="Valor padrão" aria-label="Valor padrão" value="${escapeAttr(draft.precoSemDesconto)}" oninput="alterarRascunhoNovoProdutoGrupoAr('precoSemDesconto', this.value)" ${draft.salvando ? 'disabled' : ''} autocomplete="off"></span>
      <span class="ar-products-edit-cell"><input class="ar-products-edit-input ar-products-new-input" type="text" maxlength="100" placeholder="SKU *" aria-label="SKU" value="${escapeAttr(draft.sku)}" oninput="alterarRascunhoNovoProdutoGrupoAr('sku', this.value)" ${draft.salvando ? 'disabled' : ''} autocomplete="off"></span>
    </article>
  `;
}

function iniciarNovoProdutoGrupoAr(grupo) {
  if (!pode('painel_ar.produtos', 'update') || state.ar.listaStatusProdutos !== 'ativo') return;
  if (state.ar.edicaoProdutosGrupo?.nome || state.ar.novoProdutoGrupo) return;

  const acs = obterOpcoesAcProdutoGrupoAr(grupo);
  state.ar.novoProdutoGrupo = {
    grupo,
    descricao: '',
    sku: '',
    precoComDesconto: '',
    precoSemDesconto: '',
    ac: acs.length === 1 ? acs[0] : '',
    acs,
    salvando: false,
    erro: ''
  };
  state.ar.gruposProdutosExpandidos[grupo] = true;
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';
  atualizarListaProdutosDomAr();

  const details = Array.from(document.querySelectorAll('.ar-products-group[data-group]'))
    .find(elemento => elemento.dataset.group === grupo);
  if (details) details.open = true;
  window.requestAnimationFrame(() => {
    const campo = details?.closest('.ar-products-group-shell')?.querySelector('.ar-products-new-input');
    campo?.focus();
  });
}

function alterarRascunhoNovoProdutoGrupoAr(campo, valor) {
  const draft = state.ar.novoProdutoGrupo;
  if (!draft || draft.salvando || !['descricao', 'sku', 'precoComDesconto', 'precoSemDesconto', 'ac'].includes(campo)) return;
  draft[campo] = valor;
  draft.erro = '';
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';
}

function cancelarNovoProdutoGrupoAr() {
  if (state.ar.novoProdutoGrupo?.salvando) return;
  state.ar.novoProdutoGrupo = null;
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';
  atualizarListaProdutosDomAr();
}

async function salvarNovoProdutoGrupoAr() {
  const draft = state.ar.novoProdutoGrupo;
  if (!draft || draft.salvando) return;

  const descricao = String(draft.descricao || '').trim();
  const sku = String(draft.sku || '').trim();
  const precoComDesconto = parseValorEdicaoProdutoGrupoAr(draft.precoComDesconto);
  const precoSemDesconto = parseValorEdicaoProdutoGrupoAr(draft.precoSemDesconto);

  if (!descricao || descricao.length > 300) state.ar.mensagemProdutosLista = 'Informe uma descrição com até 300 caracteres.';
  else if (!sku || sku.length > 100) state.ar.mensagemProdutosLista = 'Informe um SKU com até 100 caracteres.';
  else if (Number.isNaN(precoComDesconto) || Number.isNaN(precoSemDesconto)) state.ar.mensagemProdutosLista = 'Informe valores válidos para os preços.';
  else if ((precoComDesconto != null && precoComDesconto < 0) || (precoSemDesconto != null && precoSemDesconto < 0)) state.ar.mensagemProdutosLista = 'Os preços não podem ser negativos.';
  else if (precoComDesconto != null && precoSemDesconto != null && precoComDesconto > precoSemDesconto) state.ar.mensagemProdutosLista = 'O valor com desconto não pode superar o valor padrão.';
  else if (draft.acs.length > 0 && !draft.acs.includes(draft.ac)) state.ar.mensagemProdutosLista = 'Selecione uma AC já definida para este grupo.';

  if (state.ar.mensagemProdutosLista) {
    state.ar.tipoMensagemProdutosLista = 'erro';
    atualizarListaProdutosDomAr();
    const details = Array.from(document.querySelectorAll('.ar-products-group[data-group]'))
      .find(elemento => elemento.dataset.group === draft.grupo);
    if (details) details.open = true;
    return;
  }

  if (!pode('painel_ar.produtos', 'update')) {
    state.ar.mensagemProdutosLista = 'Seu usuário não possui permissão para adicionar produtos.';
    state.ar.tipoMensagemProdutosLista = 'erro';
    atualizarListaProdutosDomAr();
    return;
  }

  draft.salvando = true;
  draft.erro = '';
  atualizarListaProdutosDomAr();

  try {
    const response = await chamarApi('createArProduct', {
      grupo: draft.grupo,
      descricao_comercial: descricao,
      product_id: sku,
      preco_com_desconto: precoComDesconto,
      preco_sem_desconto: precoSemDesconto,
      ac: String(draft.ac || '').trim() || null
    });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível adicionar o produto.'));

    const produto = response.data?.produto;
    if (!produto?.id) throw new Error('O produto foi salvo, mas não foi possível atualizar a lista. Recarregue a tela.');
    state.ar.produtos = [...state.ar.produtos, produto]
      .sort((a, b) => String(a.descricao_comercial || '').localeCompare(String(b.descricao_comercial || ''), 'pt-BR'));
    state.ar.gruposProdutosExpandidos[draft.grupo] = true;
    state.ar.novoProdutoGrupo = null;
    state.ar.mensagemProdutosLista = 'Produto adicionado com sucesso.';
    state.ar.tipoMensagemProdutosLista = 'sucesso';
  } catch (erro) {
    if (state.ar.novoProdutoGrupo) {
      state.ar.novoProdutoGrupo.salvando = false;
      state.ar.novoProdutoGrupo.erro = erro.message || 'Não foi possível adicionar o produto.';
      state.ar.mensagemProdutosLista = state.ar.novoProdutoGrupo.erro;
      state.ar.tipoMensagemProdutosLista = 'erro';
    }
  }

  atualizarListaProdutosDomAr();
}

function renderModalVisualizacaoProdutosAr() {
  if (!state.ar.modalVisualizacaoProdutos) return '';

  const produtos = obterProdutosListaSelecionadosAr();

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Visualização para cliente">
      <section class="small-modal ar-products-preview-modal">
        <div class="small-modal-header">
          <div>
            <h3>Visualização para cliente</h3>
            <p>${produtos.length} produto${produtos.length === 1 ? '' : 's'} selecionado${produtos.length === 1 ? '' : 's'}</p>
          </div>
          <button class="icon-btn" type="button" onclick="fecharVisualizacaoProdutosClienteAr()" aria-label="Fechar">×</button>
        </div>

        <div class="ar-products-preview-table">
          <div class="ar-products-preview-row ar-products-preview-head">
            <span>Descrição do produto</span>
            <span>$ Com Desconto</span>
            <span>$ Padrão</span>
          </div>
          ${produtos.map(produto => {
            const temPrecoComDesconto = parseMoedaAr(produto.preco_com_desconto) != null;
            return `
              <div class="ar-products-preview-row">
                <span>${escapeHtml(produto.descricao_comercial || produto.produto || 'Produto')}</span>
                <span>${escapeHtml(temPrecoComDesconto ? formatarMoedaProdutoAr(produto.preco_com_desconto) : '--')}</span>
                <span>${escapeHtml(formatarMoedaProdutoAr(produto.preco_sem_desconto))}</span>
              </div>
            `;
          }).join('')}
        </div>

        <div class="small-modal-actions">
          <button class="secondary-btn" type="button" onclick="fecharVisualizacaoProdutosClienteAr()">Fechar</button>
          <button id="ar_copy_produtos_cliente" class="save-btn" type="button" onclick="copiarVisualizacaoProdutosClienteAr()">Copiar visualização</button>
        </div>
      </section>
    </div>
  `;
}

function obterOpcoesFiltroListaProdutosAr(tipo) {
  const valores = obterProdutosBaseListaProdutosAr().map(produto => {
    if (tipo === 'grupo') return obterGrupoProdutoListaAr(produto);
    return produto.ac || '';
  }).filter(Boolean);

  return Array.from(new Set(valores)).sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
}

function contarFiltrosListaProdutosAr() {
  return (state.ar.listaGrupos || []).length + (state.ar.listaAc ? 1 : 0)
    + (state.ar.listaStatusProdutos === 'inativo' ? 1 : 0);
}

function obterProdutosBaseListaProdutosAr() {
  return state.ar.listaStatusProdutos === 'inativo'
    ? state.ar.produtosInativos
    : state.ar.produtos;
}

function atualizarIndicadorFiltrosListaProdutosAr() {
  const botao = document.querySelector('.ar-products-filter-btn');

  if (!botao) return;

  const totalFiltrosAtivos = contarFiltrosListaProdutosAr();
  const rotulo = totalFiltrosAtivos
    ? `Filtros: ${totalFiltrosAtivos} ativo${totalFiltrosAtivos === 1 ? '' : 's'}`
    : 'Filtros';

  botao.classList.toggle('has-active-filters', totalFiltrosAtivos > 0);
  botao.setAttribute('aria-label', rotulo);
  botao.setAttribute('title', rotulo);
}

function obterGrupoProdutoListaAr(produto) {
  // Sem espaços nas pontas, como o banco e o rascunho comparam o nome do grupo.
  return [produto.tipo_certificado, produto.grupo, produto.ac]
    .map(valor => String(valor || '').trim())
    .find(Boolean) || 'Produtos';
}

function obterClasseGrupoProdutosAr(nome) {
  return normalizarBuscaAr(nome) === 'oab' ? 'ar-products-group-oab' : '';
}

function agruparProdutosListaAr(produtos) {
  carregarOrdenacaoGruposProdutosAr();

  const grupos = new Map();

  produtos.forEach(produto => {
    const nomeGrupo = obterGrupoProdutoListaAr(produto);

    if (!grupos.has(nomeGrupo)) {
      grupos.set(nomeGrupo, []);
    }

    grupos.get(nomeGrupo).push(produto);
  });

  const gruposOrdenados = Array.from(grupos.entries()).map(([nome, itens]) => ({
    nome,
    produtos: itens
  }));

  const ordem = state.ar.ordenacaoGruposProdutos === 'desc' ? -1 : 1;
  return gruposOrdenados.sort((a, b) => ordem * a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
}

function carregarOrdenacaoGruposProdutosAr() {
  if (state.ar.ordenacaoGruposProdutosInicializada) return;
  try {
    const preferencia = window.localStorage.getItem('hub-ar-produtos-ordenacao-grupos-v1');
    if (preferencia === 'asc' || preferencia === 'desc') state.ar.ordenacaoGruposProdutos = preferencia;
  } catch { /* usa a ordem padrão */ }
  state.ar.ordenacaoGruposProdutosInicializada = true;
}

function renderOpcoesProdutosAr() {
  const produtos = produtosFiltradosAr().slice(0, 8);

  if (!produtos.length) {
    return '<p class="quick-link-empty">Nenhum produto encontrado.</p>';
  }

  return produtos.map(produto => `
    <button class="ar-product-option ${state.ar.produtoId === produto.id ? 'selected' : ''}" type="button" onclick="selecionarProdutoAr('${escapeAttr(produto.id)}')">
      <strong>${escapeHtml(produto.descricao_comercial || 'Produto')}</strong>
      <span>${escapeHtml([produto.product_id, produto.ac, produto.modelo].filter(Boolean).join(' | '))}</span>
      <b>Validade: ${escapeHtml(produto.validade || '-')}</b>
      <small>${escapeHtml(produto.grupo_com_desconto || produto.codigo_grupo || produto.grupo || 'Sem grupo')} | Com desc.: ${escapeHtml(produto.preco_com_desconto || 'Não disponível')} | Sem desc.: ${escapeHtml(produto.preco_sem_desconto || 'Não disponível')}</small>
    </button>
  `).join('');
}

function renderSugestoesProdutoCampoAr(chave) {
  if (state.ar.campoProdutoAtivo !== chave || !normalizarBuscaAr(state.ar.filtros[chave])) {
    return '';
  }

  const valores = obterSugestoesProdutoCampoAr(chave);

  if (!valores.length) {
    return '<div class="ar-suggestions"><p>Nenhuma correspondência encontrada.</p></div>';
  }

  return `
    <div class="ar-suggestions">
      ${valores.map(valor => `
        <button type="button" onclick="selecionarSugestaoProdutoAr('${escapeAttr(chave)}', '${escapeAttr(valor)}')">
          <strong>${escapeHtml(valor)}</strong>
        </button>
      `).join('')}
    </div>
  `;
}

function obterSugestoesProdutoCampoAr(chave) {
  const filtro = normalizarBuscaAr(state.ar.filtros[chave]);
  const getter = {
    ac: produto => produto.ac,
    produto: produto => produto.descricao_comercial,
    midia: produto => produto.midia,
    modelo: produto => produto.modelo,
    validade: produto => produto.validade
  }[chave] || (() => '');
  const valores = [];

  state.ar.produtos.forEach(produto => {
    const valor = getter(produto);

    if (valor && normalizarBuscaAr(valor).indexOf(filtro) >= 0 && valores.indexOf(valor) === -1) {
      valores.push(valor);
    }
  });

  return valores.sort((a, b) => String(a).localeCompare(String(b))).slice(0, 8);
}

function parceirosFiltradosAr() {
  const busca = normalizarBuscaAr(state.ar.parceiroBusca || '');

  if (!busca) return [];

  const termos = busca.split(' ').filter(Boolean);

  return state.ar.parceiros.filter(parceiro => {
    const texto = normalizarBuscaAr([
      parceiro.id,
      parceiro.nome,
      parceiro.nome_completo,
      parceiro.nome_empresa,
      parceiro.empresa,
      parceiro.escritorio,
      parceiro.cnpj,
      parceiro.codigo_revendedor,
      parceiro.codigo,
      parceiro.status,
      parceiro.email_cadastro_certificado,
      parceiro.email_comercial,
      parceiro.email,
      parceiro.whatsapp,
      parceiro.whatsapp_pessoal,
      parceiro.whatsapp_comercial
    ].join(' '));

    return termos.every(termo => texto.includes(termo));
  }).slice(0, 8);
}

function renderSugestoesParceirosAr() {
  if (!normalizarBuscaAr(state.ar.parceiroBusca) || state.ar.parceiroId) {
    return '';
  }

  const parceiros = parceirosFiltradosAr();

  if (!parceiros.length) {
    return '<div class="ar-suggestions"><p>Nenhum parceiro encontrado.</p></div>';
  }

  return `
    <div class="ar-suggestions">
      ${parceiros.map(parceiro => `
        <button type="button" onclick="selecionarParceiroAr('${escapeAttr(parceiro.id)}')">
          <strong>${escapeHtml(parceiro.nome_completo || parceiro.nome || 'Parceiro')}</strong>
          <span>${escapeHtml([parceiro.codigo_revendedor || 'sem código', obterRotuloStatusHub(parceiro.status, '—')].join(' | '))}</span>
        </button>
      `).join('')}
    </div>
  `;
}

function atualizarSugestoesProdutoDomAr(chave) {
  const box = document.getElementById(`ar_sugestoes_produto_${chave}`);
  document.querySelectorAll('.ar-mvp-fields .ar-autocomplete-wrap').forEach(item => {
    item.classList.remove('is-active');
  });

  if (!box) {
    return;
  }

  if (state.ar.campoProdutoAtivo !== chave || !normalizarBuscaAr(state.ar.filtros[chave])) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }

  const valores = obterSugestoesProdutoCampoAr(chave);
  box.closest('.ar-autocomplete-wrap')?.classList.add('is-active');
  box.hidden = false;
  box.innerHTML = valores.length
    ? valores.map(valor => `
      <button type="button" onclick="selecionarSugestaoProdutoAr('${escapeAttr(chave)}', '${escapeAttr(valor)}')">
        <strong>${escapeHtml(valor)}</strong>
      </button>
    `).join('')
    : '<p>Nenhuma correspondência encontrada.</p>';
}

function atualizarSugestoesParceiroDomAr() {
  const box = document.getElementById('ar_sugestoes_parceiros');

  if (!box) {
    return;
  }

  if (!normalizarBuscaAr(state.ar.parceiroBusca) || state.ar.parceiroId) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }

  const parceiros = parceirosFiltradosAr();
  box.closest('.ar-autocomplete-wrap')?.classList.add('is-active');
  box.hidden = false;
  box.innerHTML = parceiros.length
    ? parceiros.map(parceiro => `
      <button type="button" onclick="selecionarParceiroAr('${escapeAttr(parceiro.id)}')">
        <strong>${escapeHtml(parceiro.nome_completo || parceiro.nome || 'Parceiro')}</strong>
          <span>${escapeHtml([parceiro.codigo_revendedor || 'sem código', obterRotuloStatusHub(parceiro.status, '—')].join(' | '))}</span>
      </button>
    `).join('')
    : '<p>Nenhum parceiro encontrado.</p>';
}

function renderOpcoesParceirosAr() {
  const parceiros = parceirosFiltradosAr();

  if (!parceiros.length) {
    return '<p class="quick-link-empty">Nenhum parceiro encontrado.</p>';
  }

  return parceiros.map(parceiro => `
    <button class="ar-partner-option ${state.ar.parceiroId === parceiro.id ? 'selected' : ''}" type="button" onclick="selecionarParceiroAr('${escapeAttr(parceiro.id)}')">
      <strong>${escapeHtml(parceiro.nome_completo || parceiro.nome || 'Parceiro')}</strong>
      <span>${escapeHtml([parceiro.codigo_revendedor || 'sem código', obterRotuloStatusHub(parceiro.status, '—')].join(' | '))}</span>
      ${parceiro.nome_empresa || parceiro.email_cadastro_certificado ? `<small>${escapeHtml([parceiro.nome_empresa, parceiro.email_cadastro_certificado].filter(Boolean).join(' | '))}</small>` : ''}
    </button>
  `).join('');
}

function renderResumoSelecaoAr() {
  const produto = obterProdutoSelecionadoAr();
  const parceiro = obterParceiroSelecionadoAr();

  return `
    <div class="ar-selection">
      <div>
        <span>Produto</span>
        <strong>${escapeHtml(produto?.descricao_comercial || 'Nenhum produto selecionado')}</strong>
      </div>
      <div>
        <span>Parceiro</span>
        <strong>${escapeHtml(parceiro?.nome_completo || parceiro?.nome || 'Nenhum parceiro selecionado')}</strong>
        ${parceiro ? renderDetalhesParceiroAr(parceiro) : ''}
      </div>
    </div>
  `;
}

function renderDetalhesParceiroAr(parceiro) {
  const linhas = [
    ['Empresa', parceiro.nome_empresa],
    ['CNPJ', parceiro.cnpj_empresa],
    ['Código revendedor', parceiro.codigo_revendedor || 'sem código'],
    ['Status', parceiro.status || 'não informado'],
    ['E-mail para cadastro', parceiro.email_cadastro_certificado],
    ['WhatsApp pessoal', parceiro.whatsapp_pessoal],
    ['WhatsApp comercial', parceiro.whatsapp_comercial],
    ['E-mail comercial', parceiro.email_comercial],
    ['Observação', parceiro.observacoes || parceiro.observacao]
  ];

  return `
    <dl class="ar-partner-details">
      ${linhas.filter(([, valor]) => valor).map(([rotulo, valor]) => `
        <div><dt>${escapeHtml(rotulo)}</dt><dd>${rotulo === 'E-mail para cadastro' || rotulo === 'E-mail comercial'
          ? `<button class="ar-partner-email-copy" type="button" onclick="copiarEmailParceiroAr('${escapeAttr(valor)}', this)" title="Copiar e-mail">${escapeHtml(valor)}</button>`
          : escapeHtml(valor)}</dd></div>
      `).join('')}
    </dl>
  `;
}

async function copiarEmailParceiroAr(email, botao) {
  try {
    await navigator.clipboard.writeText(email);
    const textoOriginal = botao.textContent;
    botao.textContent = 'E-mail copiado';
    botao.classList.add('copied');
    window.setTimeout(() => {
      botao.textContent = textoOriginal;
      botao.classList.remove('copied');
    }, 1600);
  } catch (erro) {
    botao.textContent = 'Não foi possível copiar';
    window.setTimeout(() => {
      botao.textContent = email;
    }, 1600);
  }
}

function renderOrcamentoAr() {
  const produto = obterProdutoSelecionadoAr();

  if (!produto) {
    return `
      <div class="ar-empty-state">
        <strong>Nenhum produto selecionado</strong>
        <p>Busque e selecione um produto para visualizar o orçamento.</p>
      </div>
    `;
  }

  const texto = montarTextoOrcamentoAr(produto);
  const economia = formatarEconomiaProdutoAr(produto);
  const temPrecoComDesconto = parseMoedaAr(produto.preco_com_desconto) != null;
  const precoComDesconto = temPrecoComDesconto ? formatarMoedaProdutoAr(produto.preco_com_desconto) : '--';
  const precoSemDesconto = formatarMoedaProdutoAr(produto.preco_sem_desconto);

  return `
    <article class="ar-budget-card">
      <div class="ar-budget-top ar-budget-top-compact">
  <div>
    <h3>${escapeHtml(produto.descricao_comercial || produto.produto || 'Certificado digital')}</h3>
           <p>Resumo do produto selecionado.</p>
        </div>

        </div>

      <div class="ar-budget-values ar-budget-values-inline">
        <div class="ar-budget-value primary">
          <span>Com desconto</span>
          <strong>${escapeHtml(precoComDesconto)}</strong>
        </div>

        <div class="ar-budget-value">
          <span>Sem desconto</span>
          <strong>${escapeHtml(precoSemDesconto)}</strong>
        </div>

        <div class="ar-budget-value economy">
          <span>Economia</span>
          <strong>${escapeHtml(temPrecoComDesconto ? economia : '--')}</strong>
        </div>
      </div>

      <div class="ar-whatsapp-preview">
        <span>Prévia para WhatsApp</span>
        <pre>${escapeHtml(texto)}</pre>
      </div>

      <button
        id="ar_copy_orcamento" 
        class="secondary-btn ar-copy-budget-btn" 
        type="button" 
        onclick="copiarOrcamentoAr()">
       Copiar orçamento
    </button>
    </article>
  `;
}

function renderResultadoAr() {
  const resultado = state.ar.resultado;

  if (!resultado) {
    if (state.ar.gerando || state.ar.message) return '';
    return `
      <div class="ar-empty-state">
        <strong>Nenhum link gerado ainda</strong>
        <p>Os links são gerados automaticamente após selecionar produto e parceiro.</p>
      </div>
    `;
  }

  const links = normalizarLinksResultadoAr(resultado);

  if (!links.length) {
    return `
      <div class="ar-empty-state">
        <strong>Links não encontrados</strong>
        <p>A API retornou uma resposta, mas nenhum link válido foi identificado.</p>
      </div>
    `;
  }

  return `
    <section class="ar-generated-links">
      <div class="ar-generated-links-list">
        ${links.map(link => `
          <article class="ar-generated-link-card">
            <div class="ar-generated-link-info">
              <span>${escapeHtml(link.rotulo)}</span>
              <small>${escapeHtml(link.url)}</small>
            </div>

            <div class="ar-generated-link-actions">
              <a 
                class="link-sub-btn" 
                href="${escapeAttr(link.url)}" 
                target="_blank" 
                rel="noopener">
                Abrir
              </a>

              <button 
                id="ar_copy_result_${escapeAttr(link.id)}"
                class="link-sub-btn" 
                type="button" 
                onclick="copiarLinkResultadoAr('${escapeAttr(link.id)}', '${escapeAttr(link.url)}')">
                Copiar
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;
}
function normalizarLinksResultadoAr(resultado) {
  const links = [];

  if (resultado.link_com_desconto) {
    links.push({
      id: 'com_desconto',
      rotulo: 'Com desconto',
      titulo: 'Link comercial com desconto',
      url: resultado.link_com_desconto
    });
  }

  if (resultado.link_sem_desconto) {
    links.push({
      id: 'sem_desconto',
      rotulo: 'Sem desconto',
      titulo: 'Link comercial sem desconto',
      url: resultado.link_sem_desconto
    });
  }

  if (Array.isArray(resultado.links)) {
    resultado.links.forEach((item, index) => {
      const url = item.url || item.link || '';

      if (!url) return;

      links.push({
        id: item.id || `extra_${index}`,
        rotulo: item.rotulo || item.tipo || `Link ${index + 1}`,
        titulo: item.titulo || item.nome || item.rotulo || `Link ${index + 1}`,
        url
      });
    });
  }

  return links;
}

async function copiarLinkResultadoAr(id, url) {
  const botao = document.getElementById(`ar_copy_result_${id}`);

  try {
    await navigator.clipboard.writeText(url);

    if (botao) {
      botao.textContent = 'Copiado';
      botao.classList.add('copied');

      window.setTimeout(() => {
        botao.textContent = 'Copiar';
        botao.classList.remove('copied');
      }, 1400);
    }
  } catch (erro) {
    if (botao) {
      botao.textContent = 'Erro';

      window.setTimeout(() => {
        botao.textContent = 'Copiar';
      }, 1400);
    }
  }
}

function obterLinksResultadoAr() {
  return {
    com_desconto: state.ar.resultado?.links?.com_desconto || state.ar.resultado?.link_com_desconto || '',
    sem_desconto: state.ar.resultado?.links?.sem_desconto || state.ar.resultado?.link_sem_desconto || ''
  };
}

function alterarBuscaAr(valor) {
  state.ar.busca = valor;
  window.clearTimeout(state.ar.buscaTimer);
  state.ar.buscaTimer = window.setTimeout(() => {
    atualizarListaProdutosDomAr();
  }, 180);
}

function atualizarListaProdutosDomAr() {
  if (state.ar.aba !== 'produtos') return;

  const resultado = document.getElementById('ar_produtos_lista_resultado');

  if (!resultado) {
    renderPainelAr();
    return;
  }

  resultado.innerHTML = renderTabelaProdutosAr();
  atualizarSelecaoProdutosAr();
  document.getElementById('produtos-total').textContent = produtosFiltradosAr().length;
  document.querySelector('[data-produtos-ordem]').textContent = state.ar.ordenacaoGruposProdutos === 'desc' ? 'Z–A' : 'A–Z';

  aplicarIconesLucideHub(resultado);
}

function fecharFiltrosListaAoClicarForaAr(event) {
  if (!state.ar.filtrosListaAberto || state.ar.aba !== 'produtos') return;
  if (event.target.closest('.ar-products-filter-menu')) return;

  state.ar.filtrosListaAberto = false;
  renderPainelAr();
}

function alternarFiltrosListaProdutosAr() {
  state.ar.filtrosListaAberto = !state.ar.filtrosListaAberto;
  renderPainelAr();
}

function aplicarFiltrosListaProdutosAr() {
  state.ar.filtrosListaAberto = false;
  renderPainelAr();
}

function alterarFiltroListaProdutosAr(tipo, valor) {
  if (tipo === 'ac') {
    state.ar.listaAc = valor;
  }

  renderPainelAr();
}

async function alterarStatusListaProdutosAr(status) {
  if (!['ativo', 'inativo'].includes(status) || state.ar.listaStatusProdutos === status) return;

  if (!descartarEdicaoMatrizAr('Existem alterações não salvas. Deseja descartá-las e trocar o status?')) {
    renderPainelAr();
    return;
  }

  state.ar.listaStatusProdutos = status;
  state.ar.produtosListaSelecionados = [];
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';

  if (status !== 'inativo' || state.ar.produtosInativosCarregados) {
    renderPainelAr();
    return;
  }

  state.ar.produtosInativosCarregando = true;
  renderPainelAr();

  try {
    const response = await chamarApi('getArProductsByStatus', { status: 'inativo' });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível carregar os produtos inativos.'));
    state.ar.produtosInativos = Array.isArray(response.data?.produtos) ? response.data.produtos : [];
    state.ar.produtosInativosCarregados = true;
  } catch (erro) {
    state.ar.mensagemProdutosLista = erro.message || 'Não foi possível carregar os produtos inativos.';
    state.ar.tipoMensagemProdutosLista = 'erro';
  } finally {
    state.ar.produtosInativosCarregando = false;
    renderPainelAr();
  }
}

function alternarFiltroGrupoListaProdutosAr(grupo, selecionado) {
  const gruposSelecionados = new Set(state.ar.listaGrupos || []);

  if (selecionado) {
    gruposSelecionados.add(grupo);
  } else {
    gruposSelecionados.delete(grupo);
  }

  state.ar.listaGrupos = Array.from(gruposSelecionados);
  atualizarListaProdutosDomAr();
  atualizarIndicadorFiltrosListaProdutosAr();
}

function limparFiltrosListaProdutosAr() {
  state.ar.listaGrupos = [];
  state.ar.listaAc = '';
  state.ar.listaStatusProdutos = 'ativo';
  renderPainelAr();
}

async function alterarStatusProdutosSelecionadosAr(status) {
  const produtoIds = [...new Set(state.ar.produtosListaSelecionados)];
  if (!produtoIds.length || !['ativo', 'inativo'].includes(status) || state.ar.alterandoStatusProdutos) return;

  if (!pode('painel_ar.produtos', 'update')) {
    state.ar.mensagemProdutosLista = 'Seu usuário não possui permissão para alterar o status dos produtos.';
    state.ar.tipoMensagemProdutosLista = 'erro';
    renderPainelAr();
    return;
  }

  const rascunho = state.ar.edicaoMatriz?.original;
  const emEdicao = rascunho && !rascunho.novo && state.ar.produtos.some(produto => (
    produtoIds.includes(produto.id) && obterGrupoProdutoListaAr(produto) === rascunho.nome
  ));

  if (emEdicao) {
    definirMensagemListaProdutosAr('Salve ou cancele a edição antes de inativar produtos do grupo em edição.');
    renderPainelAr();
    return;
  }

  const acao = status === 'inativo' ? 'inativar' : 'reativar';
  const descricaoImpacto = status === 'inativo'
    ? 'Eles deixarão de aparecer na lista ativa e não poderão ser usados para gerar novos links.'
    : 'Eles voltarão a aparecer na lista ativa e poderão ser usados para gerar links.';
  if (!window.confirm(`Deseja ${acao} ${produtoIds.length} produto${produtoIds.length === 1 ? '' : 's'}? ${descricaoImpacto}`)) return;

  state.ar.alterandoStatusProdutos = true;
  state.ar.mensagemProdutosLista = '';
  state.ar.tipoMensagemProdutosLista = '';
  renderPainelAr();

  try {
    const response = await chamarApi('updateArProductsStatus', { produtoIds, status });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível alterar o status dos produtos.'));

    const atualizados = Array.isArray(response.data?.produtos) ? response.data.produtos : [];
    const idsAtualizados = new Set(atualizados.map(produto => produto.id));

    if (status === 'inativo') {
      state.ar.produtos = state.ar.produtos.filter(produto => !idsAtualizados.has(produto.id));
      const inativosPorId = new Map(state.ar.produtosInativos.map(produto => [produto.id, produto]));
      atualizados.forEach(produto => inativosPorId.set(produto.id, produto));
      state.ar.produtosInativos = Array.from(inativosPorId.values())
        .sort((a, b) => String(a.descricao_comercial || '').localeCompare(String(b.descricao_comercial || ''), 'pt-BR'));
      state.ar.produtosInativosCarregados = true;
    } else {
      state.ar.produtosInativos = state.ar.produtosInativos.filter(produto => !idsAtualizados.has(produto.id));
      const ativosPorId = new Map(state.ar.produtos.map(produto => [produto.id, produto]));
      atualizados.forEach(produto => ativosPorId.set(produto.id, produto));
      state.ar.produtos = Array.from(ativosPorId.values())
        .sort((a, b) => String(a.descricao_comercial || '').localeCompare(String(b.descricao_comercial || ''), 'pt-BR'));
    }

    state.ar.produtosListaSelecionados = [];
    state.ar.mensagemProdutosLista = `${atualizados.length} produto${atualizados.length === 1 ? '' : 's'} ${status === 'inativo' ? 'inativado' : 'reativado'}${atualizados.length === 1 ? '' : 's'} com sucesso.`;
    state.ar.tipoMensagemProdutosLista = 'sucesso';
  } catch (erro) {
    state.ar.mensagemProdutosLista = erro.message || 'Não foi possível alterar o status dos produtos.';
    state.ar.tipoMensagemProdutosLista = 'erro';
  } finally {
    state.ar.alterandoStatusProdutos = false;
    renderPainelAr();
  }
}

function alternarProdutoListaSelecionadoAr(id) {
  const selecionados = new Set(state.ar.produtosListaSelecionados);

  if (selecionados.has(id)) {
    selecionados.delete(id);
  } else {
    selecionados.add(id);
  }

  state.ar.produtosListaSelecionados = Array.from(selecionados);
  atualizarSelecaoProdutosAr();
}

function atualizarSelecaoProdutosAr() {
  const barra = document.getElementById('produtos-selecao');
  if (!barra) return renderPainelAr();
  const selecionados = new Set(state.ar.produtosListaSelecionados.map(String));
  const linhas = document.querySelectorAll('#ar_produtos_lista_resultado input[data-produto-id]');
  let marcados = 0;
  for (const campo of linhas) {
    campo.checked = selecionados.has(campo.dataset.produtoId);
    if (campo.checked) marcados++;
  }
  const todos = document.querySelector('[data-selecionar-produtos]');
  if (todos) {
    todos.checked = marcados === linhas.length;
    todos.indeterminate = marcados > 0 && marcados < linhas.length;
  }
  barra.innerHTML = renderBarraProdutosSelecionadosAr();
}

function limparProdutosListaSelecionadosAr() {
  state.ar.produtosListaSelecionados = [];
  state.ar.modalVisualizacaoProdutos = false;
  atualizarSelecaoProdutosAr();
}

function abrirVisualizacaoProdutosClienteAr() {
  if (!state.ar.produtosListaSelecionados.length) return;

  state.ar.modalVisualizacaoProdutos = true;
  renderPainelAr();
}

function fecharVisualizacaoProdutosClienteAr() {
  state.ar.modalVisualizacaoProdutos = false;
  renderPainelAr();
}

function obterProdutosListaSelecionadosAr() {
  const selecionados = new Set(state.ar.produtosListaSelecionados);
  return state.ar.produtos.filter(produto => selecionados.has(produto.id));
}

function montarTextoVisualizacaoProdutosClienteAr() {
  return obterProdutosListaSelecionadosAr().map(produto => {
    const temPrecoComDesconto = parseMoedaAr(produto.preco_com_desconto) != null;
    return [
      produto.descricao_comercial || produto.produto || 'Produto',
      `Com desconto: ${temPrecoComDesconto ? formatarMoedaProdutoAr(produto.preco_com_desconto) : '--'}`,
      `Padrão: ${formatarMoedaProdutoAr(produto.preco_sem_desconto)}`
    ].join('\n');
  }).join('\n\n');
}

async function copiarVisualizacaoProdutosClienteAr() {
  const botao = document.getElementById('ar_copy_produtos_cliente');
  const texto = montarTextoVisualizacaoProdutosClienteAr();

  if (!texto) return;

  try {
    await navigator.clipboard.writeText(texto);

    if (botao) {
      botao.textContent = 'Visualização copiada';
      botao.classList.add('is-saved');

      window.setTimeout(() => {
        botao.textContent = 'Copiar visualização';
        botao.classList.remove('is-saved');
      }, 1600);
    }
  } catch (erro) {
    if (botao) {
      botao.textContent = 'Erro ao copiar';

      window.setTimeout(() => {
        botao.textContent = 'Copiar visualização';
      }, 1600);
    }
  }
}

function atualizarBotaoToggleTodosProdutosAr() {
  const grupos = Array.from(document.querySelectorAll('#ar_produtos_lista_resultado .ar-products-group'));
  const todosRecolhidos = grupos.length > 0 && grupos.every(grupo => !grupo.open);
  const botao = document.querySelector('.ar-products-toggle-btn');
  if (!botao) return;

  const rotulo = todosRecolhidos ? 'Expandir todos' : 'Recolher todos';
  botao.querySelector('span').textContent = rotulo;
  const icone = botao.querySelector('[data-lucide]');
  if (icone) {
    icone.setAttribute('data-lucide', todosRecolhidos ? 'chevron-down' : 'chevron-up');
    aplicarIconesLucideHub(icone.parentElement);
  }
}

function registrarEstadoGrupoProdutosAr(grupo) {
  const nome = grupo?.dataset?.group;
  if (!nome) return;
  state.ar.gruposProdutosExpandidos ||= {};
  state.ar.gruposProdutosExpandidos[nome] = grupo.open;
}

function alternarTodosGruposProdutosAr() {
  const grupos = Array.from(document.querySelectorAll('#ar_produtos_lista_resultado .ar-products-group'));
  const deveExpandir = grupos.length > 0 && grupos.every(grupo => !grupo.open);

  grupos.forEach(grupo => { grupo.open = deveExpandir; });
  atualizarBotaoToggleTodosProdutosAr();
}

function definirOrdenacaoGruposProdutosAr(ordem) {
  if (!['asc', 'desc'].includes(ordem)) return;
  state.ar.ordenacaoGruposProdutos = ordem;
  try {
    window.localStorage.setItem('hub-ar-produtos-ordenacao-grupos-v1', ordem);
  } catch { /* preferência local é opcional */ }
  document.querySelector('.ar-products-sort-menu')?.removeAttribute('open');
  document.querySelectorAll('.ar-products-sort-dropdown button').forEach(botao => {
    const selecionado = botao.textContent.trim() === (ordem === 'asc' ? 'A–Z' : 'Z–A');
    botao.classList.toggle('is-selected', selecionado);
    botao.setAttribute('aria-pressed', String(selecionado));
  });
  atualizarListaProdutosDomAr();
}

function campoProdutoCombinaAr(valor, filtro) {
  const textoFiltro = normalizarBuscaAr(filtro);

  if (!textoFiltro) {
    return true;
  }

  return normalizarBuscaAr(valor).indexOf(textoFiltro) >= 0;
}

function alterarFiltroProdutoAr(chave, valor) {
  state.ar.campoProdutoAtivo = chave;
  state.ar.filtros[chave] = valor;
  state.ar.produtoId = '';
  state.ar.resultado = null;
  state.ar.alertas = [];

  atualizarSugestoesProdutoDomAr(chave);
}

function ativarCampoProdutoAr(chave) {
  state.ar.campoProdutoAtivo = chave;
  atualizarSugestoesProdutoDomAr(chave);
}

function selecionarSugestaoProdutoAr(chave, valor) {
  state.ar.filtros[chave] = valor;
  const box = document.getElementById(`ar_sugestoes_produto_${chave}`);
  const input = box?.closest('.ar-autocomplete-wrap')?.querySelector('input');

  if (input) {
    input.value = valor;
  }

  selecionarProdutoPorFiltrosAr();
  state.ar.resultado = null;
  state.ar.alertas = [];

  if (!state.ar.produtoId) {
    if (box) {
      box.hidden = false;
      box.innerHTML = '<p>Complete os outros campos para identificar o produto.</p>';
    }
    return;
  }

  state.ar.campoProdutoAtivo = '';
  atualizarGeradorLinksDomAr();
}

function alterarBuscaParceiroAr(valor) {
  const tinhaParceiroSelecionado = Boolean(state.ar.parceiroId || state.ar.resultado);

  invalidarGeracaoLinksAr();
  state.ar.parceiroBusca = valor;
  state.ar.parceiroId = '';
  state.ar.resultado = null;
  state.ar.alertas = [];

  if (tinhaParceiroSelecionado) {
    atualizarGeradorLinksDomAr();

    requestAnimationFrame(() => {
      const input = document.getElementById('ar_parceiro_busca');

      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }

      atualizarSugestoesParceiroDomAr();
    });

    return;
  }

  atualizarSugestoesParceiroDomAr();
}

function confirmarParceiroDigitadoAr(valor) {
  selecionarParceiroPorTextoAr(valor);
  atualizarGeradorLinksDomAr();
}

function confirmarProdutoDigitadoAr() {
  selecionarProdutoPorFiltrosAr();
  atualizarGeradorLinksDomAr();
}

function selecionarParceiroPorTextoAr(valor) {
  const texto = normalizarBuscaAr(valor);
  const parceiro = state.ar.parceiros.find(item => {
    return normalizarBuscaAr(item.nome_completo || item.nome) === texto
      || normalizarBuscaAr(item.codigo_revendedor) === texto;
  });

  state.ar.parceiroId = parceiro ? parceiro.id : '';
}

function selecionarProdutoPorFiltrosAr() {
  const filtrados = produtosFiltradosAr();

  if (filtrados.length === 1) {
    state.ar.produtoId = filtrados[0].id;
    return;
  }

  const filtros = state.ar.filtros || {};
  const produtoExato = state.ar.produtos.find(produto => {
    return (!filtros.ac || normalizarBuscaAr(produto.ac) === normalizarBuscaAr(filtros.ac))
      && (!filtros.produto || normalizarBuscaAr(produto.descricao_comercial) === normalizarBuscaAr(filtros.produto))
      && (!filtros.midia || normalizarBuscaAr(produto.midia) === normalizarBuscaAr(filtros.midia))
      && (!filtros.modelo || normalizarBuscaAr(produto.modelo) === normalizarBuscaAr(filtros.modelo))
      && (!filtros.validade || normalizarBuscaAr(produto.validade) === normalizarBuscaAr(filtros.validade));
  });

  state.ar.produtoId = produtoExato ? produtoExato.id : '';
}

function agendarRenderPainelAr() {
  window.clearTimeout(state.ar.renderTimer);
  state.ar.renderTimer = window.setTimeout(() => {
    renderPainelAr();
  }, 220);
}

function atualizarGeradorLinksDomAr() {
  const fluxo = document.querySelector('.ar-flow-grid');

  if (!fluxo) {
    renderPainelAr();
    return;
  }

  const produto = fluxo.querySelector('.ar-flow-product .ar-flow-card-body');
  const parceiro = fluxo.querySelector('.ar-flow-partner .ar-flow-card-body');
  const resumo = fluxo.querySelector('.ar-flow-budget .ar-flow-card-body');
  const links = fluxo.querySelector('.ar-links-result');
  const acaoLinks = fluxo.querySelector('.ar-links-header-action');

  if (!produto || !parceiro || !resumo || !links || !acaoLinks) {
    renderPainelAr();
    return;
  }

  produto.innerHTML = renderPainelProdutoMvpAr();
  parceiro.innerHTML = renderPainelParceiroMvpAr();
  resumo.innerHTML = renderOrcamentoAr();
  acaoLinks.innerHTML = renderAcaoGerarLinksAr();
  links.innerHTML = renderResultadoAr();
}

function selecionarProdutoAr(id) {
  invalidarGeracaoLinksAr();
  state.ar.produtoId = id;
  state.ar.resultado = null;
  state.ar.alertas = [];
  atualizarGeradorLinksDomAr();
  tentarGerarLinksAutomaticamenteAr();
}

function selecionarParceiroAr(id) {
  invalidarGeracaoLinksAr();
  state.ar.parceiroId = id;
  const parceiro = obterParceiroSelecionadoAr();
  state.ar.parceiroBusca = parceiro ? (parceiro.nome_completo || parceiro.nome) : state.ar.parceiroBusca;
  state.ar.resultado = null;
  state.ar.alertas = [];
  atualizarGeradorLinksDomAr();
  tentarGerarLinksAutomaticamenteAr();
}

function selecionarSubabaValidacoesAr(aba) {
  if (aba === 'emitir' && !pode('painel_ar.validacoes', 'emitir_recibo')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para emitir recibos.';
    renderPainelAr();
    return;
  }

  if (aba === 'importacao' && !pode('painel_ar.validacoes', 'importar')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para importar repasses.';
    renderPainelAr();
    return;
  }

  state.ar.validacoes.aba = aba;
  state.ar.validacoes.message = '';
  renderPainelAr();

  if (!state.ar.validacoes.loading && (aba === 'emitir' || aba === 'consultar')) {
    carregarValidacoesAr();
  }
}

function alterarFiltroValidacoesAr(chave, valor) {
  state.ar.validacoes.filtros[chave] = valor;
  state.ar.validacoes.paginaPendentes = 1;
}

function abrirFiltrosValidacoesAr() {
  const validacoes = state.ar.validacoes;
  validacoes.filtrosRascunho = {
    codigoEntidade: validacoes.filtros.codigoEntidade || '',
    produto: validacoes.filtros.produto || '',
    pedido: validacoes.filtros.pedido || '',
    cliente: validacoes.filtros.cliente || ''
  };
  validacoes.filtrosModalAberto = true;
  renderPainelAr();
}

function fecharFiltrosValidacoesAr(event) {
  if (event && event.target !== event.currentTarget) return;
  state.ar.validacoes.filtrosModalAberto = false;
  renderPainelAr();
}

async function aplicarFiltrosAvancadosValidacoesAr(event) {
  event.preventDefault();
  const validacoes = state.ar.validacoes;
  const valores = Object.fromEntries(new FormData(event.currentTarget).entries());
  validacoes.filtros.codigoEntidade = String(valores.codigoEntidade || '').trim();
  validacoes.filtros.produto = String(valores.produto || '').trim();
  validacoes.filtros.pedido = String(valores.pedido || '').trim();
  validacoes.filtros.cliente = String(valores.cliente || '').trim();
  validacoes.filtrosRascunho = { ...validacoes.filtrosRascunho, ...validacoes.filtros };
  validacoes.filtrosModalAberto = false;
  validacoes.paginaPendentes = 1;
  await carregarValidacoesAr();
}

async function limparFiltrosValidacoesAr() {
  const validacoes = state.ar.validacoes;
  validacoes.filtros = {
    parceiro: '',
    codigoEntidade: '',
    dataInicio: '',
    dataFim: '',
    produto: '',
    pedido: '',
    cliente: ''
  };
  validacoes.filtrosRascunho = {
    codigoEntidade: '',
    produto: '',
    pedido: '',
    cliente: ''
  };
  validacoes.filtrosModalAberto = false;
  validacoes.paginaPendentes = 1;
  await carregarValidacoesAr();
}

function alterarFiltroDataValidacoesAr(chave, valor) {
  const dataIso = converterDataDigitadaValidacoesAr(valor);
  if (String(valor || '').trim() && !dataIso) {
    state.ar.validacoes.message = 'Informe a data no formato DD/MM/AAAA.';
    renderPainelAr();
    return;
  }
  state.ar.validacoes.message = '';
  alterarFiltroValidacoesAr(chave, dataIso);
}

function mascararDataDigitadaValidacoesAr(input) {
  const digitos = String(input.value || '').replace(/\D/g, '').slice(0, 8);
  input.value = digitos.length > 4
    ? `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`
    : digitos.length > 2
      ? `${digitos.slice(0, 2)}/${digitos.slice(2)}`
      : digitos;
}

function formatarDataFiltroValidacoesAr(valor) {
  const partes = String(valor || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : String(valor || '');
}

function converterDataDigitadaValidacoesAr(valor) {
  const partes = String(valor || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!partes) return '';
  const dia = Number(partes[1]);
  const mes = Number(partes[2]);
  const ano = Number(partes[3]);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (data.getUTCFullYear() !== ano || data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return '';
  return `${partes[3]}-${partes[2]}-${partes[1]}`;
}

async function carregarValidacoesAr(manterMensagem = false, pendenteAlvoId = '') {
  try {
    state.ar.validacoes.loading = true;
    if (!manterMensagem) {
      state.ar.validacoes.message = '';
    }
    renderPainelAr();

    const response = await chamarApi('getArValidacoesData', {
      filtros: state.ar.validacoes.filtros
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível carregar as validações.'));
    }

    state.ar.validacoes.pendentes = response.data.pendentes || [];
    state.ar.validacoes.paginaPendentes = Math.min(
      state.ar.validacoes.paginaPendentes,
      Math.max(1, Math.ceil(state.ar.validacoes.pendentes.length / state.ar.validacoes.tamanhoPaginaPendentes))
    );
    if (pendenteAlvoId) {
      const ordenados = ordenarListaPendentesValidacoesAr(
        state.ar.validacoes.pendentes,
        state.ar.validacoes.ordenacaoPendentes.campo,
        state.ar.validacoes.ordenacaoPendentes.direcao
      );
      const indiceAlvo = ordenados.findIndex(item => String(item.id) === String(pendenteAlvoId));
      if (indiceAlvo >= 0) state.ar.validacoes.paginaPendentes = Math.floor(indiceAlvo / state.ar.validacoes.tamanhoPaginaPendentes) + 1;
    }
    state.ar.validacoes.recibos = response.data.recibos || [];
    state.ar.validacoes.selecionados = state.ar.validacoes.selecionados.filter(id => {
      return state.ar.validacoes.pendentes.some(item => item.id === id);
    });
  } catch (erro) {
    state.ar.validacoes.message = erro.message || 'Erro ao carregar as validações.';
  } finally {
    state.ar.validacoes.loading = false;
    renderPainelAr();
  }
}

function alternarValidacaoSelecionadaAr(id) {
  const item = selecaoParceiroReciboAr().elegiveis.find(registro => String(registro.id) === String(id));
  if (!item) return;
  id = item.id;
  const selecionados = state.ar.validacoes.selecionados;

  if (selecionados.includes(id)) {
    state.ar.validacoes.selecionados = selecionados.filter(item => item !== id);
  } else {
    state.ar.validacoes.selecionados = [...selecionados, id];
  }

  renderPainelAr();
}

function alternarTodasValidacoesVisiveisAr(marcar) {
  const { elegiveis, unico } = selecaoParceiroReciboAr();
  if (marcar && !unico) return;
  const idsPendentes = elegiveis.map(item => item.id);

  if (marcar) {
    state.ar.validacoes.selecionados = Array.from(new Set([
      ...state.ar.validacoes.selecionados,
      ...idsPendentes
    ]));
  } else {
    state.ar.validacoes.selecionados = state.ar.validacoes.selecionados.filter(id => !idsPendentes.includes(id));
  }

  renderPainelAr();
}

function ordenarPendentesValidacoesAr(campo) {
  const validacoes = state.ar.validacoes;
  const camposOrdenaveis = ['parceiro', 'data', 'produto', 'pedido', 'cliente', 'comissao'];
  if (!camposOrdenaveis.includes(campo)) return;

  if (validacoes.ordenacaoPendentes.campo === campo) {
    validacoes.ordenacaoPendentes.direcao = validacoes.ordenacaoPendentes.direcao === 'asc' ? 'desc' : 'asc';
  } else {
    validacoes.ordenacaoPendentes = { campo, direcao: 'asc' };
  }
  validacoes.paginaPendentes = 1;
  renderPainelAr();
}

function ordenarListaPendentesValidacoesAr(registros, campo, direcao) {
  const multiplicador = direcao === 'desc' ? -1 : 1;
  const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
  const valorTexto = item => {
    if (campo === 'parceiro') return obterNomeParceiroValidacaoAr(item);
    if (campo === 'produto') return item.produto || '';
    if (campo === 'pedido') return item.pedido || '';
    if (campo === 'cliente') return item.nome_cliente || '';
    return '';
  };

  return registros.map((registro, indice) => ({ registro, indice })).sort((a, b) => {
    let comparacao = 0;
    if (campo === 'comissao') {
      comparacao = (Number(a.registro.valor_tot_comiss) || 0) - (Number(b.registro.valor_tot_comiss) || 0);
    } else if (campo === 'data') {
      comparacao = String(a.registro.data_validacao || '').localeCompare(String(b.registro.data_validacao || ''));
    } else {
      comparacao = collator.compare(String(valorTexto(a.registro)), String(valorTexto(b.registro)));
    }

    return comparacao ? comparacao * multiplicador : a.indice - b.indice;
  }).map(item => item.registro);
}

function limparSelecaoValidacoesAr() {
  state.ar.validacoes.selecionados = [];
  renderPainelAr();
}

function abrirModalLancamentoManualValidacoesAr() {
  if (!pode('painel_ar.validacoes', 'importar')) return;
  const manual = state.ar.validacoes.lancamentoManual;
  manual.aberto = true;
  manual.message = '';
  manual.form = { parceiro: '', codigo: '', data: '', produto: '', pedido: '', cliente: '', valor: '' };
  renderPainelAr();
  document.getElementById('ar_manual_parceiro')?.focus();
  carregarParceirosLancamentoManualValidacoesAr();
}

async function carregarParceirosLancamentoManualValidacoesAr() {
  const manual = state.ar.validacoes.lancamentoManual;
  if (manual.parceirosCarregados || manual.parceirosCarregando) return;
  manual.parceirosCarregando = true;
  const response = await chamarApi('getArManualPartners');
  manual.parceirosCarregando = false;
  if (!response.ok) {
    manual.message = obterMensagemApi(response, 'Não foi possível carregar os parceiros ativos.');
    if (manual.aberto) renderPainelAr();
    return;
  }
  manual.parceiros = Array.isArray(response.data) ? response.data : [];
  manual.parceirosCarregados = true;
  const input = document.getElementById('ar_manual_parceiro');
  if (manual.aberto && input && document.activeElement === input) filtrarParceirosLancamentoManualValidacoesAr(input);
}

function normalizarBuscaParceiroLancamentoManualAr(valor = '') {
  return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ').trim();
}

function alterarBuscaParceiroLancamentoManualValidacoesAr(input) {
  if (input?.dataset.selectedPartnerId) {
    input.dataset.selectedPartnerId = '';
    const codigo = document.getElementById('ar_manual_codigo');
    if (codigo) codigo.value = '';
  }
  filtrarParceirosLancamentoManualValidacoesAr(input);
}

function nomeParceiroLancamentoManualAr(parceiro = {}) {
  return String(parceiro.nome_completo || parceiro.nome || parceiro.nome_empresa || '').trim();
}

function filtrarParceirosLancamentoManualValidacoesAr(input) {
  const manual = state.ar.validacoes.lancamentoManual;
  const lista = document.getElementById('ar_manual_parceiro_sugestoes');
  if (!input || !lista) return;
  const consulta = normalizarBuscaParceiroLancamentoManualAr(input.value);
  if (consulta.length < 2) {
    lista.hidden = true;
    lista.innerHTML = '';
    return;
  }
  if (!manual.parceirosCarregados) {
    lista.innerHTML = `<div class="ar-validacoes-manual-partner-empty">${manual.parceirosCarregando ? 'Carregando parceiros...' : 'A lista de parceiros ainda não foi carregada.'}</div>`;
    lista.hidden = false;
    return;
  }
  const termos = consulta.split(' ').filter(Boolean);
  const encontrados = manual.parceiros.filter(parceiro => {
    const pesquisavel = normalizarBuscaParceiroLancamentoManualAr([
      nomeParceiroLancamentoManualAr(parceiro), parceiro.codigo_revendedor, parceiro.nome_empresa
    ].filter(Boolean).join(' '));
    return termos.every(termo => pesquisavel.includes(termo));
  }).sort((a, b) => Number(Boolean(b.principal_codigo_revendedor)) - Number(Boolean(a.principal_codigo_revendedor))
    || nomeParceiroLancamentoManualAr(a).localeCompare(nomeParceiroLancamentoManualAr(b), 'pt-BR'))
    .slice(0, 8);
  lista.innerHTML = encontrados.length ? encontrados.map(parceiro => {
    const codigo = String(parceiro.codigo_revendedor || '').trim();
    const nome = nomeParceiroLancamentoManualAr(parceiro) || 'Parceiro sem nome';
    const detalhes = [codigo ? `Código ${codigo}` : '', parceiro.nome_empresa && parceiro.nome_empresa !== nome ? parceiro.nome_empresa : '', parceiro.principal_codigo_revendedor ? 'Cadastro principal' : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="ar-validacoes-manual-partner-option" role="option" data-partner-id="${escapeAttr(parceiro.id)}" onmousedown="event.preventDefault()" onclick="selecionarParceiroLancamentoManualValidacoesAr(this)"><strong>${escapeHtml(nome)}</strong>${detalhes ? `<small>${escapeHtml(detalhes)}</small>` : ''}</button>`;
  }).join('') : `<div class="ar-validacoes-manual-partner-empty">Nenhum parceiro encontrado.</div>`;
  lista.hidden = false;
}

function selecionarParceiroLancamentoManualValidacoesAr(botao) {
  const parceiro = state.ar.validacoes.lancamentoManual.parceiros.find(item => String(item.id) === String(botao?.dataset.partnerId));
  const input = document.getElementById('ar_manual_parceiro');
  const codigo = document.getElementById('ar_manual_codigo');
  if (!parceiro || !input || !codigo) return;
  input.value = nomeParceiroLancamentoManualAr(parceiro);
  input.dataset.selectedPartnerId = String(parceiro.id);
  codigo.value = String(parceiro.codigo_revendedor || '');
  document.getElementById('ar_manual_parceiro_sugestoes').hidden = true;
}

function fecharSugestoesParceiroLancamentoManualAr(input) {
  const lista = input?.closest('.ar-validacoes-manual-partner-field')?.querySelector('.ar-validacoes-manual-partner-suggestions');
  if (lista) lista.hidden = true;
}

function navegarSugestoesParceiroLancamentoManualAr(event, input) {
  if (event.key === 'Escape') {
    fecharSugestoesParceiroLancamentoManualAr(input);
    return;
  }
  if (event.key === 'Enter' && !document.getElementById('ar_manual_parceiro_sugestoes')?.hidden) {
    const primeiraOpcao = document.querySelector('#ar_manual_parceiro_sugestoes .ar-validacoes-manual-partner-option');
    if (primeiraOpcao) {
      event.preventDefault();
      selecionarParceiroLancamentoManualValidacoesAr(primeiraOpcao);
    }
  }
}

function fecharModalLancamentoManualValidacoesAr(event) {
  if (event && event.target !== event.currentTarget) return;
  state.ar.validacoes.lancamentoManual.aberto = false;
  state.ar.validacoes.lancamentoManual.message = '';
  renderPainelAr();
}

async function criarLancamentoManualValidacoesAr(event) {
  event?.preventDefault();
  if (!pode('painel_ar.validacoes', 'importar')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para criar lançamentos.';
    renderPainelAr();
    return;
  }

  const validacoes = state.ar.validacoes;
  const manual = validacoes.lancamentoManual;
  const valores = Object.fromEntries(new FormData(event.currentTarget).entries());
  manual.form = {
    parceiro: valores.parceiro || '',
    codigo: valores.codigo || '',
    data: valores.data || '',
    produto: valores.produto || '',
    pedido: valores.pedido || '',
    cliente: valores.cliente || '',
    valor: valores.valor || ''
  };
  manual.message = '';
  const valor = manual.form.valor;
  const parceiroNome = manual.form.parceiro;
  const dataDigitada = manual.form.data;
  const dataValidacao = converterDataDigitadaValidacoesAr(dataDigitada);
  const produto = manual.form.produto;

  if (!parceiroNome.trim() || !dataValidacao || !produto.trim() || !valor) {
    manual.message = dataDigitada && !dataValidacao
      ? 'Confira a data: use o formato DD/MM/AAAA e informe uma data válida.'
      : 'Informe parceiro, data, produto e valor da comissão.';
    renderPainelAr();
    return;
  }

  try {
    validacoes.loading = true;
    validacoes.message = '';
    renderPainelAr();

    const response = await chamarApi('createArValidacaoManual', {
      parceiro_id: document.getElementById('ar_manual_parceiro')?.dataset.selectedPartnerId || '',
      parceiro_nome: parceiroNome.trim(),
      cod_vendedor: manual.form.codigo,
      data_validacao: dataValidacao,
      produto: produto.trim(),
      pedido: manual.form.pedido,
      nome_cliente: manual.form.cliente,
      valor_tot_comiss: valor
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível salvar o lançamento manual.'));
    }

    manual.aberto = false;
    manual.form = { parceiro: '', codigo: '', data: '', produto: '', pedido: '', cliente: '', valor: '' };
    validacoes.filtros = { parceiro: '', codigoEntidade: '', dataInicio: '', dataFim: '', produto: '', pedido: '', cliente: '' };
    validacoes.filtrosRascunho = { codigoEntidade: '', produto: '', pedido: '', cliente: '' };
    validacoes.filtrosModalAberto = false;
    validacoes.paginaPendentes = 1;
    validacoes.message = 'Lançamento manual salvo.';
    await carregarValidacoesAr(true, response.data?.id || '');
  } catch (erro) {
    validacoes.loading = false;
    manual.message = erro.message || 'Erro ao salvar o lançamento manual.';
    renderPainelAr();
  }
}

async function emitirReciboValidacoesAr() {
  if (state.ar.validacoes.loading) return;

  if (!pode('painel_ar.validacoes', 'emitir_recibo')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para emitir recibos.';
    renderPainelAr();
    return;
  }

  const selecionados = state.ar.validacoes.pendentes.filter(item => {
    return state.ar.validacoes.selecionados.includes(item.id);
  });

  if (!selecionados.length) {
    state.ar.validacoes.message = 'Selecione ao menos um lançamento.';
    renderPainelAr();
    return;
  }

  const chavesParceiro = new Set(selecionados.map(chaveParceiroReciboAr));

  if (chavesParceiro.size > 1) {
    state.ar.validacoes.message = 'Selecione lançamentos de um único parceiro para emitir o recibo.';
    renderPainelAr();
    return;
  }

  try {
    state.ar.validacoes.loading = true;
    state.ar.validacoes.message = '';
    renderPainelAr();

    const response = await chamarApi('emitirArRecibo', {
      parceiro_id: selecionados[0].parceiro_id || null,
      validacao_ids: selecionados.map(item => item.id)
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível emitir o recibo.'));
    }

    state.ar.validacoes.selecionados = [];
    state.ar.validacoes.aba = 'consultar';
    state.ar.validacoes.message = 'Recibo emitido com sucesso.';
    await carregarValidacoesAr(true);
  } catch (erro) {
    state.ar.validacoes.loading = false;
    state.ar.validacoes.message = erro.message || 'Erro ao emitir o recibo.';
    renderPainelAr();
  }
}

async function visualizarReciboValidacoesAr(id) {
  const recibo = state.ar.validacoes.recibos.find(item => item.id === id);

  if (!recibo) return;

  const janela = window.open('', '_blank');

  if (!janela) {
    state.ar.validacoes.message = 'O navegador bloqueou a nova aba do recibo. Permita pop-ups para este site e tente novamente.';
    renderPainelAr();
    return;
  }

  try {
    janela.blur();
    window.focus();
  } catch {
    // O navegador pode bloquear a alteração de foco entre abas.
  }

  const estilos = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
    .map(link => `<link rel="stylesheet" href="${escapeAttr(link.href)}">`)
    .join('');
  const estilosInline = Array.from(document.querySelectorAll('style'))
    .map(style => style.outerHTML)
    .join('');
  const temaEscuro = state.temaAtual === 'escuro' ? ' dark' : '';
  const titulo = `Recibo ${recibo.numero || ''}`.trim();
  let enderecoCorretora = null;
  let erroEndereco = false;
  let dadosBancariosPix = '';

  janela.opener = null;
  janela.document.title = titulo;
  janela.document.body.textContent = 'Carregando recibo...';

  let parceiroCadastroRecibo = null;
  const codigoVendedor = String(recibo.cod_vendedor || recibo.ar_recibo_itens?.map(item => item.ar_validacoes?.cod_vendedor).find(Boolean) || '').trim();
  if (codigoVendedor) {
    try {
      const respostaParceiro = await chamarApi('getAdminPartnerPaymentDetailsByCode', { codigo_revendedor: codigoVendedor });
      if (!respostaParceiro.ok) throw new Error(obterMensagemApi(respostaParceiro, 'Não foi possível carregar os dados PIX do parceiro.'));
      const parceiro = respostaParceiro.data.record;
      parceiroCadastroRecibo = parceiro || null;
      if (parceiro) {
        if (parceiro.chave_pix) {
          dadosBancariosPix = parceiro.chave_pix;
        } else {
          window.hubToast?.error(`O vendedor ${codigoVendedor} foi localizado, mas não tem chave PIX cadastrada.`);
        }
      } else {
        window.hubToast?.error(`Nenhum parceiro foi encontrado com o código do vendedor ${codigoVendedor}.`);
      }
    } catch (erro) {
      console.warn('Não foi possível localizar os dados PIX pelo código do revendedor.', erro);
      window.hubToast?.error(erro.message || 'Não foi possível consultar os dados PIX do parceiro.');
    }
  } else {
    window.hubToast?.error(`O recibo ${recibo.numero || ''} não tem Código do Vendedor para localizar os dados PIX.`.trim());
  }


  try {
    if (!supabase) throw new Error('Supabase indisponível.');
    const { data, error } = await supabase
      .from('corretora_configuracoes')
      .select('endereco_logradouro, endereco_numero, endereco_complemento, endereco_bairro, endereco_cidade, endereco_uf, endereco_cep')
      .eq('status', 'ativo')
      .order('updated_at', { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    enderecoCorretora = data || {};
  } catch (erro) {
    erroEndereco = true;
    console.error('Não foi possível carregar o endereço da corretora para o recibo.', erro);
  }

  if (janela.closed) return;

  janela.document.open();
  janela.document.write(`<!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${escapeHtml(titulo)}</title>
        ${estilos}${estilosInline}
        <style>
          body.ar-recibo-preview-page { background: var(--hub-ds-subtle); color: var(--hub-ds-text); margin: 0; min-height: 100vh; padding: 24px; }
          .ar-recibo-preview-page .ar-recibo-preview-shell { aspect-ratio: 297 / 210; background: #fff; box-sizing: border-box; margin: 0 auto; max-width: 1122px; padding: 1cm; width: 100%; }
          .ar-recibo-preview-controls { display: flex; gap: 8px; justify-content: flex-end; margin: 0 auto 14px; max-width: 1122px; }
          .ar-recibo-preview-page .ar-recibo-print { background: transparent; border: 0; border-radius: 0; box-sizing: border-box; padding: 0; width: 100%; }
          @media (max-width: 760px) { body.ar-recibo-preview-page { padding: 12px; } }
          @page { size: A4 landscape; margin: 1cm; }
          @media print {
            body.ar-recibo-preview-page { background: #fff; margin: 0; padding: 0; }
            .ar-recibo-preview-controls { display: none !important; }
            .ar-recibo-preview-page .ar-recibo-preview-shell { aspect-ratio: auto; background: transparent; margin: 0; max-width: none; padding: 0; width: auto; }
            .ar-recibo-preview-page .ar-recibo-print { align-content: start !important; background: transparent; display: grid !important; gap: 14px; grid-auto-rows: max-content; min-height: 0 !important; padding: 0; width: 100%; }
            .ar-recibo-preview-page .ar-recibo-report-header { align-items: flex-start !important; display: flex !important; justify-content: space-between; }
            .ar-recibo-preview-page .ar-recibo-report-top-grid { display: grid !important; gap: 16px; grid-template-columns: minmax(0, 1.05fr) minmax(0, .95fr) !important; }
            .ar-recibo-preview-page .ar-recibo-report-partner,
            .ar-recibo-preview-page .ar-recibo-report-receipt { break-inside: avoid; min-width: 0; page-break-inside: avoid; }
            .ar-recibo-preview-page .ar-recibo-report-fields { display: grid !important; gap: 3px 12px; grid-template-columns: minmax(135px, 175px) minmax(0, 1fr) !important; }
            .ar-recibo-preview-page .ar-recibo-report-right-fields { display: grid !important; gap: 4px; grid-template-columns: 125px minmax(0, 1fr) !important; }
            .ar-recibo-preview-page .ar-recibo-report-dates { align-items: flex-start !important; display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; gap: 8px !important; justify-content: space-between !important; }
            .ar-recibo-preview-page .ar-recibo-report-dates > div { flex: 1 1 0; min-width: 0; }
            .ar-recibo-preview-page .ar-recibo-report-dates strong { display: inline !important; font-size: 10px; margin: 0 0 0 4px !important; }
            .ar-recibo-preview-page .ar-recibo-report-totals { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
          }
        </style>
      </head>
      <body class="ar-recibo-preview-page${temaEscuro}">
        <main class="hub-layout">
          <div class="ar-recibo-preview-controls no-print">
            <button class="secondary-btn" type="button" onclick="window.close()">Fechar</button>
            <button class="save-btn" type="button" onclick="window.print()">Imprimir / salvar PDF</button>
          </div>
          <div class="ar-recibo-preview-shell">${renderConteudoReciboValidacoesAr({ ...recibo, parceiro_nome: parceiroCadastroRecibo?.nome_completo || parceiroCadastroRecibo?.nome || recibo.parceiro_nome, cod_vendedor: parceiroCadastroRecibo?.codigo_revendedor || codigoVendedor, chave_pix: dadosBancariosPix, dados_bancarios_pix: dadosBancariosPix }, enderecoCorretora, erroEndereco)}</div>
        </main>
      </body>
    </html>`);
  janela.document.close();
}

function fecharReciboValidacoesAr() {
  state.ar.validacoes.reciboAtivo = null;
  renderPainelAr();
}

async function cancelarReciboValidacoesAr(id) {
  if (!pode('painel_ar.validacoes', 'cancelar_recibo')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para cancelar recibos.';
    renderPainelAr();
    return;
  }

  const recibo = state.ar.validacoes.recibos.find(item => item.id === id);

  if (!window.confirm(`Cancelar o recibo ${recibo?.numero || ''}? Os lançamentos vinculados voltarão para pendente.`)) {
    return;
  }

  try {
    state.ar.validacoes.loading = true;
    state.ar.validacoes.message = '';
    renderPainelAr();

    const response = await chamarApi('cancelarArRecibo', {
      recibo_id: id
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível cancelar o recibo.'));
    }

    state.ar.validacoes.reciboAtivo = null;
    state.ar.validacoes.message = 'Recibo cancelado. Lançamentos retornaram para pendente.';
    await carregarValidacoesAr(true);
  } catch (erro) {
    state.ar.validacoes.loading = false;
    state.ar.validacoes.message = erro.message || 'Erro ao cancelar o recibo.';
    renderPainelAr();
  }
}

async function marcarReciboQuitadoValidacoesAr(event, id) {
  if (!pode('painel_ar.validacoes', 'cancelar_recibo')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para atualizar o status do recibo.';
    renderPainelAr();
    return;
  }

  const recibo = state.ar.validacoes.recibos.find(item => item.id === id);
  if (!recibo || recibo.status !== 'emitido') return;
  if (!window.confirm(`Marcar o recibo ${recibo.numero || ''} como quitado?`)) return;

  const botao = event?.currentTarget;
  if (botao?.disabled) return;
  if (botao) {
    botao.disabled = true;
    botao.setAttribute('aria-busy', 'true');
  }

  try {
    const response = await chamarApi('markArReceiptPaid', { recibo_id: id });
    if (!response.ok) throw new Error(obterMensagemApi(response, 'Não foi possível marcar o recibo como quitado.'));

    Object.assign(recibo, response.data || {}, { status: 'quitado' });
    renderPainelAr();
    window.hubToast?.success(`Recibo ${recibo.numero || ''} marcado como quitado.`.trim());
  } catch (erro) {
    if (botao?.isConnected) {
      botao.disabled = false;
      botao.removeAttribute('aria-busy');
    }
    window.hubToast?.error(erro.message || 'Erro ao marcar o recibo como quitado.');
  }
}

async function alterarMesBaseRepasseAr(valor) {
  const repasse = state.ar.validacoes.importacaoRepasse;
  const mesBase = converterMesBaseDigitadoRepasseAr(valor);
  if (String(valor || '').trim() && !mesBase) {
    repasse.mesBase = '';
    repasse.loteExistente = null;
    repasse.message = 'Informe o mês-base no formato MM/AAAA.';
    renderPainelAr();
    return;
  }

  repasse.mesBase = mesBase;
  repasse.loteExistente = null;
  repasse.message = '';
  recalcularLinhasRepasseAr();
  if (repasse.resumo) repasse.resumo.validas = repasse.linhas.length;

  if (!valor) {
    renderPainelAr();
    return;
  }

  try {
    repasse.loading = true;
    renderPainelAr();

    const response = await chamarApi('checkArRepasseImportado', {
      mes_base: normalizarMesBaseRepasseAr(mesBase)
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível verificar o mês-base.'));
    }

    repasse.loteExistente = response.data || null;
    repasse.message = repasse.loteExistente ? 'Este mês-base já possui importação de repasse.' : '';
  } catch (erro) {
    repasse.message = erro.message || 'Erro ao verificar o mês-base.';
  } finally {
    repasse.loading = false;
    renderPainelAr();
  }
}

async function processarArquivoRepasseAr(event) {
  if (!pode('painel_ar.validacoes', 'importar')) {
    state.ar.validacoes.importacaoRepasse.message = 'Seu usuário não possui permissão para importar repasses.';
    renderPainelAr();
    return;
  }

  const arquivo = event.dataTransfer?.files?.[0] || event.target?.files?.[0];
  const repasse = state.ar.validacoes.importacaoRepasse;

  if (!arquivo) return;

  if (!/\.(xlsx|xls)$/i.test(arquivo.name || '')) {
    repasse.message = 'Selecione um arquivo de planilha .xlsx ou .xls.';
    renderPainelAr();
    return;
  }

  try {
    repasse.loading = true;
    repasse.message = '';
    repasse.arquivoNome = arquivo.name;
    repasse.cabecalhos = [];
    repasse.linhasOriginais = [];
    repasse.mapeamentos = {};
    repasse.tiposColunas = {};
    repasse.camposExtras = [];
    repasse.linhas = [];
    repasse.erros = [];
    repasse.resumo = null;
    renderPainelAr();

    const xlsx = await carregarXlsxAr();
    const buffer = await arquivo.arrayBuffer();
    const workbook = xlsx.read(buffer, { type: 'array', cellDates: true });
    const sheetName = escolherAbaRepasseAr(workbook, xlsx);

    if (!sheetName) {
      throw new Error('Não encontrei uma aba com a estrutura de Base de Dados.');
    }

    const worksheet = workbook.Sheets[sheetName];
    const linhasOriginais = xlsx.utils.sheet_to_json(worksheet, {
      defval: '',
      raw: true
    });
    const cabecalhos = Object.keys(linhasOriginais[0] || {});

    if (!cabecalhos.length) {
      throw new Error('A aba selecionada não tem cabeçalhos reconhecíveis.');
    }

    repasse.cabecalhos = cabecalhos;
    repasse.linhasOriginais = linhasOriginais;
    const configuracaoSalva = carregarConfiguracaoMapeamentoRepasseAr(cabecalhos);
    repasse.mapeamentos = configuracaoSalva?.mapeamentos || sugerirMapeamentoRepasseAr(cabecalhos);
    repasse.tiposColunas = configuracaoSalva?.tiposColunas || {};
    repasse.camposExtras = configuracaoSalva?.camposExtras || [];
    recalcularLinhasRepasseAr();
    repasse.resumo = {
      aba: sheetName,
      total: linhasOriginais.length,
      validas: repasse.linhas.length
    };
    repasse.message = repasse.linhas.length
      ? `Planilha lida: ${repasse.linhas.length} linha(s) na aba ${sheetName}. Revise os campos sugeridos antes de importar.`
      : 'Nenhuma linha válida encontrada na planilha.';
  } catch (erro) {
    repasse.message = erro.message || 'Erro ao ler a planilha de repasse.';
  } finally {
    repasse.loading = false;
    renderPainelAr();
  }
}

function arrastarArquivoRepasseAr(event, elemento) {
  if (elemento.classList.contains('is-disabled')) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  elemento.classList.add('is-drag-over');
}

function sairArrasteArquivoRepasseAr(event, elemento) {
  if (elemento.contains(event.relatedTarget)) return;
  elemento.classList.remove('is-drag-over');
}

function soltarArquivoRepasseAr(event, elemento) {
  event.preventDefault();
  elemento.classList.remove('is-drag-over');
  if (elemento.classList.contains('is-disabled')) return;
  const arquivo = event.dataTransfer?.files?.[0];
  if (!arquivo) return;
  processarArquivoRepasseAr({ dataTransfer: { files: [arquivo] } });
}

async function importarRepasseValidacoesAr() {
  if (!pode('painel_ar.validacoes', 'importar')) {
    state.ar.validacoes.importacaoRepasse.message = 'Seu usuário não possui permissão para importar repasses.';
    renderPainelAr();
    return;
  }

  const repasse = state.ar.validacoes.importacaoRepasse;

  if (!repasse.mesBase || !repasse.linhas.length || repasse.erros.length || repasse.loteExistente) {
    repasse.message = 'Confira mês-base, planilha e alertas antes de importar.';
    renderPainelAr();
    return;
  }

  try {
    repasse.loading = true;
    repasse.message = '';
    renderPainelAr();

    const response = await chamarApi('importArRepasse', {
      mes_base: normalizarMesBaseRepasseAr(repasse.mesBase),
      nome_arquivo: repasse.arquivoNome,
      linhas: repasse.linhas
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível importar o repasse.'));
    }

    state.ar.validacoes.message = `Repasse importado com sucesso: ${response.data?.total_importadas || repasse.linhas.length} lançamento(s).`;
    repasse.message = '';
    repasse.loteExistente = {
      id: response.data?.importacao_id,
      mes_base: response.data?.mes_base
    };
    repasse.linhas = [];
    repasse.linhasOriginais = [];
    repasse.cabecalhos = [];
    repasse.mapeamentos = {};
    repasse.tiposColunas = {};
    repasse.camposExtras = [];
    repasse.erros = [];
    repasse.resumo = null;
    repasse.loading = false;
    state.ar.validacoes.aba = 'emitir';
    await carregarValidacoesAr(true);
  } catch (erro) {
    repasse.loading = false;
    repasse.message = erro.message || 'Erro ao importar o repasse.';
    renderPainelAr();
  }
}

async function excluirMesBaseRepasseAr() {
  if (!pode('painel_ar.validacoes', 'excluir_importacao')) {
    state.ar.validacoes.importacaoRepasse.message = 'Seu usuário não possui permissão para excluir importações.';
    renderPainelAr();
    return;
  }

  const repasse = state.ar.validacoes.importacaoRepasse;

  if (!repasse.mesBase || !repasse.loteExistente) {
    repasse.message = 'Selecione um mês-base importado para excluir.';
    renderPainelAr();
    return;
  }

  const mesBaseFormatado = formatarMesBaseRepasseAr(repasse.mesBase);
  const confirmado = window.confirm(
    `Excluir a importação de repasse de ${mesBaseFormatado}? Apenas lançamentos pendentes e sem recibo serão removidos.`
  );

  if (!confirmado) return;

  try {
    repasse.loading = true;
    repasse.message = '';
    renderPainelAr();

    const response = await chamarApi('deleteArRepasseImportado', {
      mes_base: normalizarMesBaseRepasseAr(repasse.mesBase)
    });

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível excluir o mês-base.'));
    }

    const total = response.data?.total_excluidas || 0;
    state.ar.validacoes.message = `Mês-base ${mesBaseFormatado} excluído: ${total} lançamento(s) removido(s).`;
    state.ar.validacoes.importacaoRepasse = {
      mesBase: '',
      arquivoNome: '',
      cabecalhos: [],
      linhasOriginais: [],
      mapeamentos: {},
      camposExtras: [],
      linhas: [],
      erros: [],
      resumo: null,
      loteExistente: null,
      loading: false,
      message: ''
    };
    await carregarValidacoesAr(true);
  } catch (erro) {
    repasse.loading = false;
    repasse.message = erro.message || 'Erro ao excluir o mês-base.';
    renderPainelAr();
  }
}

function limparImportacaoRepasseAr() {
  state.ar.validacoes.importacaoRepasse = {
    mesBase: '',
    arquivoNome: '',
    cabecalhos: [],
    linhasOriginais: [],
    mapeamentos: {},
    camposExtras: [],
    linhas: [],
    erros: [],
    resumo: null,
    loteExistente: null,
    loading: false,
    message: ''
  };
  renderPainelAr();
}

function tentarGerarLinksAutomaticamenteAr() {
  if (!state.ar.produtoId || !state.ar.parceiroId || state.ar.gerando) return;

  const produtoId = state.ar.produtoId;
  const parceiroId = state.ar.parceiroId;

  requestAnimationFrame(() => {
    if (
      state.ar.produtoId === produtoId
      && state.ar.parceiroId === parceiroId
      && !state.ar.gerando
    ) {
      gerarLinksAr();
    }
  });
}

async function gerarLinksAr() {
  if (!state.ar.produtoId || !state.ar.parceiroId) {
    state.ar.message = 'Selecione um produto e um parceiro.';
    renderPainelAr();
    return;
  }

  const geracaoLinksToken = state.ar.geracaoLinksToken;
  const produtoId = state.ar.produtoId;
  const parceiroId = state.ar.parceiroId;
  const requisicaoAindaAtual = () => (
    state.ar.geracaoLinksToken === geracaoLinksToken
    && state.ar.produtoId === produtoId
    && state.ar.parceiroId === parceiroId
  );

  try {
    state.ar.message = '';
    state.ar.gerando = true;
    atualizarGeradorLinksDomAr();

    const response = await chamarApi('generateArLinks', {
      produto_id: produtoId,
      parceiro_id: parceiroId
    });

    if (!requisicaoAindaAtual()) return;

    if (!response.ok) {
      throw new Error(obterMensagemApi(response, 'Não foi possível gerar os links.'));
    }

    state.ar.gerando = false;
    state.ar.resultado = response.data;
    state.ar.alertas = response.data.alertas || [];
    await esperar(500);
    if (!requisicaoAindaAtual()) return;
    atualizarGeradorLinksDomAr();
  } catch (erro) {
    if (!requisicaoAindaAtual()) return;
    state.ar.gerando = false;
    state.ar.resultado = null;
    state.ar.message = erro.message || 'Erro ao gerar links.';
    atualizarGeradorLinksDomAr();
  }
}

async function copiarTextoAr(botaoId, texto, original) {
  const botao = document.getElementById(botaoId);

  try {
    await navigator.clipboard.writeText(texto);

    if (botao) {
      botao.textContent = 'Link copiado';
      botao.classList.add('copied');
      window.setTimeout(() => {
        botao.textContent = original;
        botao.classList.remove('copied');
      }, 1600);
    }
  } catch (erro) {
    if (botao) {
      botao.textContent = 'Erro ao copiar';
      window.setTimeout(() => {
        botao.textContent = original;
      }, 1600);
    }
  }
}

async function copiarOrcamentoAr() {
  const texto = montarTextoOrcamentoAr();
  const botao = document.getElementById('ar_copy_orcamento');

  if (!texto || !botao) return;

  try {
    await navigator.clipboard.writeText(texto);
    botao.textContent = 'Orçamento copiado';
    botao.classList.add('copied');
    window.setTimeout(() => {
      botao.textContent = 'Copiar orçamento';
      botao.classList.remove('copied');
    }, 1600);
  } catch (erro) {
    botao.textContent = 'Erro ao copiar';
    window.setTimeout(() => {
      botao.textContent = 'Copiar orçamento';
    }, 1600);
  }
}

function montarTextoOrcamentoAr() {
  const produto = obterProdutoSelecionadoAr();

  if (!produto) {
    return '';
  }

  const temPrecoComDesconto = parseMoedaAr(produto.preco_com_desconto) != null;
  const linhas = [
    'Segue orçamento do certificado digital:',
    '',
    `*${produto.descricao_comercial || 'Produto'} | ${produto.modelo || '-'}*`,
    `Validade: *${produto.validade || '-'}*`,
    ''
  ];

  if (temPrecoComDesconto) {
    linhas.push(
      `Valor com desconto: *${formatarMoedaProdutoAr(produto.preco_com_desconto)}*`,
      `Valor sem desconto: ${formatarMoedaProdutoAr(produto.preco_sem_desconto)}`,
      '',
      `Economia: *${formatarEconomiaProdutoAr(produto)}*`
    );
  } else {
    linhas.push(`Valor: ${formatarMoedaProdutoAr(produto.preco_sem_desconto)}`);
  }

  linhas.push('----');

  return linhas.join('\n');
}

function obterProdutoSelecionadoAr() {
  return state.ar.produtos.find(produto => produto.id === state.ar.produtoId) || null;
}

function obterParceiroSelecionadoAr() {
  return state.ar.parceiros.find(parceiro => parceiro.id === state.ar.parceiroId) || null;
}

function formatarEconomiaProdutoAr(produto) {
  const com = parseMoedaAr(produto.preco_com_desconto);
  const sem = parseMoedaAr(produto.preco_sem_desconto);

  if (com == null || sem == null) {
    return 'Não disponível';
  }

  return formatarMoedaNumeroAr(Math.max(sem - com, 0));
}

function formatarMoedaProdutoAr(valor) {
  const numero = parseMoedaAr(valor);

  if (numero == null) {
    return valor || 'Não disponível';
  }

  return formatarMoedaNumeroAr(numero);
}

function parseMoedaAr(valor) {
  if (valor === '' || valor == null) {
    return null;
  }

  let texto = String(valor)
    .trim()
    .replace(/[^\d,.-]/g, '');

  if (!texto) {
    return null;
  }

  const negativo = texto.includes('-');
  texto = texto.replace(/-/g, '');

  const temVirgula = texto.includes(',');
  const temPonto = texto.includes('.');

  let normalizado = texto;

  if (temVirgula && temPonto) {
    const ultimaVirgula = texto.lastIndexOf(',');
    const ultimoPonto = texto.lastIndexOf('.');

    if (ultimaVirgula > ultimoPonto) {
      normalizado = texto.replace(/\./g, '').replace(',', '.');
    } else {
      normalizado = texto.replace(/,/g, '');
    }
  } else if (temVirgula) {
    normalizado = texto.replace(/\./g, '').replace(',', '.');
  } else if (temPonto) {
    const partes = texto.split('.');
    const ultimaParte = partes[partes.length - 1];

    if (ultimaParte.length <= 2) {
      normalizado = texto.replace(/,/g, '');
    } else {
      normalizado = texto.replace(/\./g, '');
    }
  } else if (/^\d+$/.test(texto) && texto.length > 3) {
    normalizado = String(Number(texto) / 100);
  }

  const numero = Number(normalizado);
  const valorFinal = negativo ? -numero : numero;

  return Number.isNaN(valorFinal) ? null : valorFinal;
}

function formatarMoedaNumeroAr(valor) {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function formatarDataCurtaAr(valor) {
  if (!valor) return '-';

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(valor))) {
    const [ano, mes, dia] = String(valor).split('-');
    return `${dia}/${mes}/${ano}`;
  }

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return String(valor);
  }

  return data.toLocaleDateString('pt-BR');
}

function formatarMesBaseRepasseAr(valor) {
  if (!valor) return '-';

  const [ano, mes] = String(valor).slice(0, 7).split('-');
  const data = new Date(Number(ano), Number(mes) - 1, 1);

  if (Number.isNaN(data.getTime())) {
    return String(valor);
  }

  const nomeMes = data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);
}

function formatarEntradaMesBaseRepasseAr(valor) {
  if (!valor) return '';
  const [ano, mes] = String(valor).slice(0, 7).split('-');
  return ano && mes ? `${mes}/${ano}` : String(valor);
}

function mascararEntradaMesBaseRepasseAr(input) {
  const digitos = String(input.value || '').replace(/\D/g, '').slice(0, 6);
  input.value = digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
}

function converterMesBaseDigitadoRepasseAr(valor) {
  const correspondencia = String(valor || '').trim().match(/^(\d{2})\/(\d{4})$/);
  if (!correspondencia) return '';
  const mes = Number(correspondencia[1]);
  if (mes < 1 || mes > 12) return '';
  return `${correspondencia[2]}-${correspondencia[1]}`;
}

function normalizarMesBaseRepasseAr(valor) {
  if (!valor) return '';
  return `${String(valor).slice(0, 7)}-01`;
}

function normalizarCabecalhoRepasseAr(valor) {
  return String(valor || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function textoRepasseAr(valor) {
  if (valor == null) return '';
  return String(valor).trim();
}

function numeroRepasseAr(valor) {
  if (typeof valor === 'number') return valor;
  let texto = textoRepasseAr(valor).replace(/\s/g, '').replace(/[^\d,.-]/g, '');
  if (!texto) return null;

  const negativo = texto.startsWith('-') || (String(valor).includes('(') && String(valor).includes(')'));
  texto = texto.replace(/-/g, '');
  const ultimaVirgula = texto.lastIndexOf(',');
  const ultimoPonto = texto.lastIndexOf('.');
  let normalizado = texto;
  if (ultimaVirgula >= 0 && ultimoPonto >= 0) {
    const separadorDecimal = ultimaVirgula > ultimoPonto ? ',' : '.';
    const separadorMilhar = separadorDecimal === ',' ? '.' : ',';
    normalizado = texto.split(separadorMilhar).join('');
    if (separadorDecimal === ',') normalizado = normalizado.replace(',', '.');
  } else if (ultimaVirgula >= 0) {
    normalizado = texto.replace(/\./g, '').replace(',', '.');
  } else if (ultimoPonto >= 0) {
    const casasDecimais = texto.length - ultimoPonto - 1;
    normalizado = casasDecimais === 3 ? texto.replace(/\./g, '') : texto;
  }
  const numero = Number(normalizado);

  return Number.isNaN(numero) ? null : negativo ? -Math.abs(numero) : numero;
}

function dataRepasseAr(valor) {
  if (!valor) return '';

  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10);
  }

  if (typeof valor === 'number') {
    const base = new Date(Date.UTC(1899, 11, 30));
    base.setUTCDate(base.getUTCDate() + valor);
    return base.toISOString().slice(0, 10);
  }

  const texto = textoRepasseAr(valor);

  if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
    return texto.slice(0, 10);
  }

  const partes = texto.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (partes) {
    const ano = partes[3].length === 2 ? `20${partes[3]}` : partes[3];
    return `${ano}-${partes[2].padStart(2, '0')}-${partes[1].padStart(2, '0')}`;
  }

  const data = new Date(texto);
  return Number.isNaN(data.getTime()) ? '' : data.toISOString().slice(0, 10);
}

function normalizarLinhasRepasseAr(linhasOriginais, mapeamentos = {}, camposExtras = [], tiposColunas = {}) {
  const linhas = [];
  const erros = [];
  const tipoPorCampo = new Map(CAMPOS_REPASSE_AR.map(([chave, , tipo]) => [chave, tipo]));

  linhasOriginais.forEach((linha, index) => {
    const numeroLinha = index + 2;
    const registro = {};
    for (const [cabecalho, campo] of Object.entries(mapeamentos)) {
      if (campo === 'ignorar' || campo.startsWith('extra:')) continue;
      const valorBruto = linha[cabecalho];
      const tipo = tiposColunas[cabecalho] || tipoPorCampo.get(campo);
      registro[campo] = ['numero', 'valor'].includes(tipo)
        ? numeroRepasseAr(valorBruto)
        : tipo === 'data'
          ? dataRepasseAr(valorBruto)
          : textoRepasseAr(valorBruto);
    }

    const codigoEntidade = registro.codigo_entidade || '';
    const nomeVendedor = registro.nome_vendedor || '';
    const produto = registro.produto || '';
    const pedido = registro.pedido || '';
    const cliente = registro.nome_cliente || '';
    const valorComissao = registro.valor_tot_comiss;

    const temDadosMapeados = Object.entries(mapeamentos).some(([cabecalho, campo]) => {
      return campo !== 'ignorar' && String(linha[cabecalho] ?? '').trim() !== '';
    }) || camposExtras.some(campo => String(linha[campo.cabecalho] ?? '').trim() !== '');

    if (!temDadosMapeados) {
      return;
    }

    if (!nomeVendedor && !registro.cod_vendedor && !codigoEntidade) {
      erros.push(`Linha ${numeroLinha}: parceiro não identificado.`);
    }

    if (!produto) {
      erros.push(`Linha ${numeroLinha}: produto não informado.`);
    }

    if (!pedido) {
      erros.push(`Linha ${numeroLinha}: pedido não informado.`);
    }

    if (valorComissao == null) {
      erros.push(`Linha ${numeroLinha}: valor de comissão inválido.`);
    }

    registro.nome_vendedor = nomeVendedor;
    registro.data_validacao = registro.data_validacao || normalizarMesBaseRepasseAr(state.ar.validacoes.importacaoRepasse.mesBase);
    registro.valor_tot_comiss = valorComissao ?? 0;
    registro.dados_adicionais = {
      campos: {},
      rotulos: {},
      tipos: {}
    };

    for (const campoExtra of camposExtras) {
      const bruto = linha[campoExtra.cabecalho];
      if (bruto == null || String(bruto).trim() === '') continue;
      const tipo = tiposColunas[campoExtra.cabecalho] || campoExtra.tipo;
      const valor = ['numero', 'valor'].includes(tipo)
        ? numeroRepasseAr(bruto)
        : tipo === 'data'
          ? dataRepasseAr(bruto)
          : textoRepasseAr(bruto);
      if (valor == null || (tipo === 'data' && !valor)) {
        erros.push(`Linha ${numeroLinha}: valor inválido para o campo extra "${campoExtra.rotulo}".`);
        continue;
      }
      registro.dados_adicionais.campos[campoExtra.chave] = valor;
      registro.dados_adicionais.rotulos[campoExtra.chave] = campoExtra.rotulo;
      registro.dados_adicionais.tipos[campoExtra.chave] = tipo;
    }

    linhas.push(registro);
  });

  return { linhas, erros };
}

function escolherAbaRepasseAr(workbook, xlsx) {
  const nomes = workbook.SheetNames || [];
  const candidatas = nomes.map(nome => {
    const worksheet = workbook.Sheets[nome];
    const primeiraLinha = xlsx.utils.sheet_to_json(worksheet, {
      header: 1,
      range: 0,
      blankrows: false
    })[0] || [];
    const headers = primeiraLinha.map(normalizarCabecalhoRepasseAr);
    const score = [
      'codent',
      'nomevendedor',
      'descproduto',
      'pedido',
      'dtvalidacao',
      'valortotcomiss'
    ].filter(cabecalho => headers.includes(cabecalho)).length;
    const nomeNormalizado = normalizarBuscaAr(nome);
    const bonus = nomeNormalizado.includes('base') && nomeNormalizado.includes('dados') ? 2 : 0;
    return { nome, score: score + bonus };
  });

  return candidatas.sort((a, b) => b.score - a.score)[0]?.nome || '';
}

function carregarXlsxAr() {
  if (window.XLSX) {
    return Promise.resolve(window.XLSX);
  }

  return new Promise((resolve, reject) => {
    const scriptExistente = document.querySelector('script[data-ar-xlsx]');
    if (scriptExistente) {
      scriptExistente.addEventListener('load', () => resolve(window.XLSX));
      scriptExistente.addEventListener('error', () => reject(new Error('Não foi possível carregar o leitor de planilhas.')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
    script.async = true;
    script.dataset.arXlsx = 'true';
    script.onload = () => resolve(window.XLSX);
    script.onerror = () => reject(new Error('Não foi possível carregar o leitor de planilhas.'));
    document.head.appendChild(script);
  });
}

function normalizarBuscaAr(texto) {
  return String(texto || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function abrirLink(url) {
  if (!url) return;
  window.open(url, '_blank', 'noopener');
}

function obterHashHubAtual() {
  return String(window.location.hash || '').replace(/^#/, '').trim();
}

function normalizarHashHub(valor = '') {
  return String(valor || '')
    .trim()
    .toLowerCase()
    .replace(/^#+/, '')
    .replace(/^\/+|\/+$/g, '');
}

function atualizarHashHub(hash = '', { replace = false } = {}) {
  const url = new URL(window.location.href);
  const normalizado = normalizarHashHub(hash);
  url.hash = normalizado ? `#${normalizado}` : '';

  if (replace) {
    window.history.replaceState({}, '', url);
  } else if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== `${url.pathname}${url.search}${url.hash}`) {
    window.history.pushState({}, '', url);
  }
}

function atualizarRotaAdminHub(aba = '', { replace = false } = {}) {
  const rotaAba = obterRotaAdminPorAba(aba);
  const baseAdmin = montarCaminhoHub('administracao').replace(/\/+$/g, '');
  const url = new URL(window.location.href);
  url.pathname = rotaAba ? `${baseAdmin}/${rotaAba}` : baseAdmin;
  url.hash = '';

  if (replace) {
    window.history.replaceState({}, '', url);
  } else if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== `${url.pathname}${url.search}${url.hash}`) {
    window.history.pushState({}, '', url);
  }
}

const HUB_BREADCRUMB_LABELS = {
  inicio: 'Hub',
  administracao: 'Administração',
  'central-senhas': 'Central de Senhas',
  'painel-ar': 'Painel AR',
  operacoes: 'Operações',
  corretora: 'Corretora',
  'consultoria-360': 'Consultoria 360°',
  crm: 'CRM',
  'links-corretora': 'Links Corretora',
  'links-ar': 'Links AR',
  'links-gestao': 'Links Gestão',
  financeiro: 'Financeiro',
  dashboard: 'Dashboard',
  demandas: 'Demandas à contabilidade',
  fechamentos: 'Fechamento mensal',
  lancamentos: 'Lançamentos',
  conciliacao: 'Conciliação',
  cartoes: 'Cartões',
  relatorios: 'Relatórios',
  cadastros: 'Cadastros',
  fechamento: 'Fechamento',
  auditoria: 'Auditoria',
  configuracoes: 'Configurações',
  'rh-dp': 'RH & DP',
  colaboradores: 'Colaboradores',
  categorias: 'Categorias',
  grupos: 'Grupos',
  usuarios: 'Usuários',
  perfis: 'Perfis',
  'parceiros-indicacao': 'Parceiros de Indicação',
  'logs-integracoes': 'Logs de Integrações',
  limites: 'Limites',
  identidade: 'Identidade',
  aparencia: 'Aparência',
  logo: 'Logo',
  'home-exibicao': 'Home e Exibição',
  acessos: 'Senhas Salvas',
  historico: 'Histórico',
  links: 'Links Úteis',
  inicio: 'Início',
  gerar: 'Gerar Links',
  produtos: 'Lista Produtos',
  validacoes: 'Validações',
  emitir: 'Emitir Recibo',
  consultar: 'Consultar Recibos',
  importacao: 'Importação',
  cadastro: 'Cadastro sequencial'
};

const HUB_BREADCRUMB_ADMIN_ROUTES = {
  ...HUB_ADMIN_ROUTE_TABS
};

function obterLabelBreadcrumbHub(chave = '') {
  if (String(chave) === '200') return 'CRM 2.0';
  if (['201', '202', '203'].includes(String(chave))) return 'Cadastro';
  if (String(chave) === '204') return 'Pedidos';
  if (String(chave) === '205') return 'Oportunidades';
  if (String(chave) === '206') return 'Configurações';
  if (String(chave) === '207') return 'Configurações';
  if (String(chave) === 'comunicacao') return 'Comunicação';
  if (String(chave) === 'automacoes') return 'Automações';
  return HUB_BREADCRUMB_LABELS[chave] || String(chave || '')
    .split('-')
    .filter(Boolean)
    .map(parte => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(' ');
}

function obterBreadcrumbHub() {
  if (['admin/modulos', 'configuracoes/modulos'].includes(obterRotaRelativaAtualHub().split('#')[0].replace(/^\/+|\/+$/g, ''))) {
    return [
      { label: 'Hub', path: montarCaminhoHub() },
      { label: 'Administração', path: montarCaminhoHub('admin') },
      { label: 'Configurar módulos', path: `${montarCaminhoHub('admin')}/modulos` }
    ];
  }

  const contexto = obterContextoRotaHub();
  const itens = [
    {
      label: 'Hub',
      path: montarCaminhoHub()
    }
  ];

  if (!contexto.modulo || contexto.modulo === 'inicio') {
    return itens;
  }

  const pathModulo = montarCaminhoHub(contexto.modulo);
  itens.push({
    label: obterLabelBreadcrumbHub(contexto.modulo),
    path: pathModulo
  });

  if (contexto.modulo === 'administracao' && contexto.principal) {
    const rotaAdmin = HUB_BREADCRUMB_ADMIN_ROUTES[contexto.principal] || contexto.principal;
    itens.push({
      label: obterLabelBreadcrumbHub(contexto.principal),
      path: `${pathModulo.replace(/\/+$/g, '')}/${rotaAdmin}`
    });
  } else if (contexto.modulo === 'painel-ar' && ['201', '202', '203', '204', '205', '206'].includes(contexto.principal)) {
    itens.push({
      label: 'CRM 2.0',
      path: `${pathModulo.replace(/\/+$/g, '')}/200`
    });
    itens.push({
      label: ['201', '202', '203'].includes(contexto.principal) ? 'Cadastro' : contexto.principal === '204' ? 'Pedidos' : contexto.principal === '205' ? 'Oportunidades' : contexto.principal === '206' ? 'Comunicação' : 'Automações',
      path: `${pathModulo.replace(/\/+$/g, '')}/${contexto.principal}`
    });
  } else if (contexto.principal) {
    itens.push({
      label: obterLabelBreadcrumbHub(contexto.principal),
      path: `${pathModulo.replace(/\/+$/g, '')}/${contexto.principal}`
    });
  }

  if (contexto.secundaria && contexto.secundaria !== contexto.principal) {
    const ultimoPath = itens[itens.length - 1]?.path || pathModulo;
    itens.push({
      label: obterLabelBreadcrumbHub(contexto.secundaria),
      path: `${ultimoPath.replace(/\/+$/g, '')}/${contexto.secundaria}`
    });
  }

  return itens;
}

function renderHubBreadcrumbItem(item, index, itens) {
  const ultimo = index === itens.length - 1;

  if (ultimo) {
    return `<span class="hub-breadcrumb-current" aria-current="page">${escapeHtml(item.label)}</span>`;
  }

  return `
    <a href="${escapeAttr(item.path)}" onclick="event.preventDefault(); navegarParaRota('${escapeAttr(item.path)}')">
      ${escapeHtml(item.label)}
    </a>
  `;
}

function renderHubBreadcrumb(itens = obterBreadcrumbHub(), separador = '>') {
  return `
    <nav class="hub-breadcrumb" aria-label="Caminho da página">
      ${itens.map((item, index) => `
        ${index > 0 ? `<span class="hub-breadcrumb-separator" aria-hidden="true">${escapeHtml(separador)}</span>` : ''}
        ${renderHubBreadcrumbItem(item, index, itens)}
      `).join('')}
    </nav>
  `;
}

function obterContextoRotaHub() {
  const partesRota = obterPartesDaRotaAtual();
  const modulo = normalizarIdModuloRota(partesRota[0] || '') || 'inicio';
  const hash = normalizarHashHub(obterHashHubAtual());
  const partes = hash ? hash.split('/') : partesRota.slice(1);
  const rotaDetalheUsuario = modulo === 'administracao'
    && partes[0] === 'cadastros'
    && partes[1] === 'usuarios';
  const principal = rotaDetalheUsuario
    ? 'usuarios'
    : partes.length > 1 && ['cadastros', 'parametros', 'sistema'].includes(partes[0])
    ? partes[partes.length - 1]
    : partes[0];

  return {
    modulo,
    hash,
    principal: principal || '',
    secundaria: rotaDetalheUsuario ? '' : partes[1] || ''
  };
}

function sincronizarContextoAdminPelaRota() {
  const { modulo, principal } = obterContextoRotaHub();
  if (modulo !== 'administracao' || !principal) return;

  const abasValidas = ['identidade', 'aparencia', 'logo', 'limites', 'categorias', 'grupos', 'home-exibicao', 'usuarios', 'perfis', 'parceiros-indicacao', 'logs-integracoes', 'auditoria'];
  if (abasValidas.includes(principal)) {
    state.admin.aba = principal;
  }
}

function sincronizarContextoSenhasPelaRota() {
  const { modulo, principal, secundaria } = obterContextoRotaHub();
  if (modulo !== 'central-senhas') return;

  if (!principal) {
    normalizarAbaCentralSenhasPorStatus();
    return;
  }

  if (principal === 'links') {
    state.passwords.aba = 'links';
    const escopo = ['corretora', 'ar', 'gestao', 'todos'].includes(secundaria) ? secundaria : 'todos';
    state.links.escopo = escopo;
    state.links.titulo = escopo === 'todos'
      ? 'Gerenciamento de Links'
      : obterMetaLinks(`links-${escopo}`).titulo;
  } else if (principal === 'acessos' || principal === 'historico') {
    if (pode('central_senhas', 'view') || pode('central_senhas', 'create')) {
      state.passwords.aba = 'acessos';
    } else if (podeAcessarGerenciamentoLinks()) {
      state.passwords.aba = 'links';
      state.links.escopo = 'todos';
      state.links.titulo = 'Gerenciamento de Links';
    }
  }
}

function normalizarAbaCentralSenhasPorStatus() {
  const podeAcessos = (pode('central_senhas', 'view') || pode('central_senhas', 'create')
    || pode('central_senhas', 'update') || pode('central_senhas', 'delete'))
    && submoduloHomeEstaAtivoPorChave('central_senhas.acessos');
  const podeLinks = (pode('central_senhas', 'view') || podeAcessarGerenciamentoLinks())
    && submoduloHomeEstaAtivoPorChave('central_senhas.links');
  const atualEstaAtiva = state.passwords.aba === 'links' ? podeLinks : podeAcessos;

  if (atualEstaAtiva) return true;
  if (podeAcessos) {
    state.passwords.aba = 'acessos';
    return true;
  }
  if (podeLinks) {
    state.passwords.aba = 'links';
    state.links.escopo = 'todos';
    state.links.titulo = 'Gerenciamento de Links';
    return true;
  }
  return false;
}

function sincronizarContextoArPelaRota() {
  const { modulo, principal, secundaria } = obterContextoRotaHub();
  if (modulo !== 'painel-ar') return;

  if (principal === 'crm2' || (principal === '200' && secundaria === 'cadastro')) {
    const url = new URL(window.location.href);
    url.pathname = `${montarCaminhoHub('painel-ar').replace(/\/+$/g, '')}/200`;
    url.hash = '';
    window.history.replaceState({}, '', url);
    state.ar.aba = 'crm2';
    return;
  }

  const abasValidas = ['gerar', 'produtos', 'validacoes', 'crm', 'crm2-cadastro', 'crm2-pf', 'crm2-pj', 'crm2-vinculos', 'crm2-pedidos', 'crm2-oportunidades', 'crm2-comunicacao', 'crm2-automacoes'];
  if (principal === '200') {
    state.ar.aba = 'crm2';
    return;
  }
  if (principal === '201') {
    state.ar.aba = 'crm2-cadastro';
    return;
  }
  if (principal === '202') {
    state.ar.aba = 'crm2-cadastro';
    return;
  }
  if (principal === '203') {
    state.ar.aba = 'crm2-cadastro';
    return;
  }
  if (principal === '204') {
    state.ar.aba = 'crm2-pedidos';
    return;
  }
  if (principal === '205') {
    state.ar.aba = 'crm2-oportunidades';
    return;
  }
  if (principal === '206') {
    state.ar.aba = 'crm2-comunicacao';
    return;
  }
  if (principal === '207') {
    state.ar.aba = 'crm2-automacoes';
    return;
  }
  if (principal && abasValidas.includes(principal)) {
    state.ar.aba = principal;
  }

  if (state.ar.aba === 'validacoes' && secundaria) {
    const subAbasValidas = ['emitir', 'consultar', 'importacao'];
    if (subAbasValidas.includes(secundaria)) {
      state.ar.validacoes.aba = secundaria;
    }
  }
}

function sincronizarContextoHubPelaRota() {
  sincronizarContextoAdminPelaRota();
  sincronizarContextoSenhasPelaRota();
  sincronizarContextoArPelaRota();
}

function renderHubUserBox() {
  return `
    <div class="user-box hub-user-box">
      <div class="hub-user-box-copy">
        <strong>${escapeHtml(state.usuario?.nome || '')}</strong>
        <span>${escapeHtml(state.usuario?.email || '')}</span>
      </div>
      <div class="hub-user-box-actions">
        <button class="theme-btn icon-only" onclick="alternarTema()" title="${state.temaAtual === 'escuro' ? 'Ativar modo claro' : 'Ativar modo escuro'}" aria-label="${state.temaAtual === 'escuro' ? 'Ativar modo claro' : 'Ativar modo escuro'}">
          <i data-lucide="${state.temaAtual === 'escuro' ? 'sun' : 'moon'}" aria-hidden="true"></i>
        </button>
        <button class="secondary-btn logout-btn" type="button" onclick="sair()">Sair</button>
      </div>
    </div>
  `;
}

function renderHubTopbar(breadcrumb = obterBreadcrumbHub(), acoes = '') {
  return `
    <div class="hub-vidro-navegacao no-print">
      ${renderCabecalhoVidro(breadcrumb, 'hub-ds-header', acoes)}
    </div>
  `;
}

function itemMenuAbrangeRotaVidro(item, rota, modulo) {
  if (item.id === modulo || item.moduleId === modulo) return true;
  const [caminhoAtual, hashAtual = ''] = rota.split('#');
  const corresponde = [item.route, item.legacyRoute].filter(Boolean).some(destino => {
    const [caminho, hash = ''] = normalizarRotaComparacaoHub(destino).split('#');
    if (caminho === '/') return rota === '/';
    if (hash) return caminho === caminhoAtual && (hashAtual === hash || hashAtual.startsWith(`${hash}/`));
    return caminho === caminhoAtual || caminhoAtual.startsWith(`${caminho}/`);
  });
  return corresponde || item.children?.some(filho => itemMenuAbrangeRotaVidro(filho, rota, modulo)) || false;
}

function mostrarModuloAtivoNaCapsula(root) {
  const seletor = '.hub-vidro-menu-global, .hub-vidro-produtos .hub-ds-nav, .hub-vidro-validacoes .hub-ds-nav';
  const menu = root.matches?.(seletor) ? root : root.querySelector?.(seletor);
  const restaurar = menu?.dataset.hubRestaurarFoco;
  if (restaurar) {
    delete menu.dataset.hubRestaurarFoco;
    menu.querySelector(`[data-hub-nav-id="${CSS.escape(restaurar)}"]`)?.focus({ preventScroll: true });
  }
  const foco = document.activeElement;
  const ativo = menu?.contains(foco) ? foco : menu?.querySelector('[aria-current]');
  if (!ativo || menu.scrollWidth <= menu.clientWidth) return;
  const borda = menu.getBoundingClientRect();
  const item = ativo.getBoundingClientRect();
  if (item.right > borda.right - 6) menu.scrollLeft += item.right - borda.right + 6;
  else if (item.left < borda.left + 6) menu.scrollLeft += item.left - borda.left - 6;
}

document.getElementById('app').addEventListener('focusin', event => {
  const menu = event.target.closest('.hub-vidro-menu-global');
  if (menu && !event.target.closest('.hub-cascata')) mostrarModuloAtivoNaCapsula(menu);
});
window.addEventListener('resize', () => mostrarModuloAtivoNaCapsula(document.getElementById('app')));

function obterCaminhoMenuHub(item = {}) {
  const rota = item.legacyRoute || item.route || '/';
  const [pathname = '/', hash = ''] = String(rota || '/').split('#');
  const base = obterBaseHub(window.location.pathname);
  const caminho = pathname === '/'
    ? (base ? `${base}/` : '/')
    : `${base || ''}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;

  return hash ? `${caminho}#${hash}` : caminho;
}

function obterRotaRelativaAtualHub() {
  const base = obterBaseHub(window.location.pathname);
  const pathname = window.location.pathname || '/';
  const rota = base ? pathname.slice(base.length) : pathname;
  const normalizada = rota.replace(/\/+$/g, '') || '/';

  return `${normalizada}${window.location.hash || ''}`;
}

function normalizarRotaComparacaoHub(rota = '') {
  const [pathname = '/', hash = ''] = String(rota || '/').split('#');
  const normalizada = pathname.replace(/\/+$/g, '') || '/';
  return `${normalizada}${hash ? `#${hash}` : ''}`;
}

function normalizarRotaSubmoduloHome(rota = '') {
  const [pathname = '/', hash = ''] = String(rota || '/').split('#');
  let caminho = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  const aliasesFinanceiro = {
    'financeiro/lancamentos/contas-pagar': 'financeiro/lancamentos/pagar',
    'financeiro/lancamentos/contas-receber': 'financeiro/lancamentos/receber',
    'financeiro/lancamentos/recorrencias': 'financeiro/lancamentos/recorrentes'
  };
  caminho = aliasesFinanceiro[caminho] || caminho;
  const hashInformado = normalizarHashHub(hash);
  if (caminho === 'central-senhas' && ['acessos', 'links', 'links/corretora', 'links/ar', 'links/gestao'].includes(hashInformado)) {
    return `/central-senhas/${hashInformado}`;
  }
  const alias = HUB_ROUTE_ALIASES[caminho];
  const alvo = alias || caminho;
  const [caminhoFinal = '', hashFinal = ''] = String(alvo).split('#');
  const hashNormalizado = normalizarHashHub(hash || hashFinal);
  return `/${caminhoFinal.replace(/^\/+|\/+$/g, '')}${hashNormalizado ? `#${hashNormalizado}` : ''}`;
}

function obterAliasCanonicoRotaHub() {
  const base = obterBaseHub(window.location.pathname);
  const pathname = window.location.pathname || '/';
  const caminhoRelativo = (base ? pathname.slice(base.length) : pathname)
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
  const alias = HUB_ROUTE_ALIASES[caminhoRelativo];
  if (!alias || alias === caminhoRelativo) return '';

  const [caminhoDestino = '', hashDestino = ''] = String(alias).split('#');
  const hash = normalizarHashHub(window.location.hash || hashDestino);
  const destino = `${base}${caminhoDestino ? `/${caminhoDestino.replace(/^\/+|\/+$/g, '')}` : '/'}${hash ? `#${hash}` : ''}`;
  const atual = `${window.location.pathname}${window.location.hash || ''}`;
  return destino === atual ? '' : destino;
}

function rotaSubmoduloCorresponde(item, rota = obterRotaRelativaAtualHub()) {
  const rotaAtual = normalizarRotaSubmoduloHome(rota);
  const rotaConfigurada = normalizarRotaSubmoduloHome(item.route);
  const [caminhoAtual = '/', hashAtual = ''] = rotaAtual.split('#');
  const [caminhoConfigurado = '/', hashConfigurado = ''] = rotaConfigurada.split('#');

  if (item.matchHash) {
    const hashBase = normalizarHashHub(item.matchHash);
    return caminhoAtual === caminhoConfigurado
      && (hashAtual === hashBase || hashAtual.startsWith(`${hashBase}/`));
  }

  if (caminhoAtual !== caminhoConfigurado
    && !caminhoAtual.startsWith(`${caminhoConfigurado.replace(/\/$/, '')}/`)) {
    return false;
  }

  if (!hashConfigurado) return true;
  return hashAtual === hashConfigurado || hashAtual.startsWith(`${hashConfigurado}/`);
}

function obterSubmoduloHomePelaRota(rota = obterRotaRelativaAtualHub()) {
  return [...HOME_SUBMODULES]
    .sort((a, b) => normalizarRotaSubmoduloHome(b.route).length - normalizarRotaSubmoduloHome(a.route).length)
    .find(item => rotaSubmoduloCorresponde(item, rota)) || null;
}

function submoduloHomeEstaAtivo(item) {
  if (!item) return true;
  const configuracao = state.homeModuleSettings || {};
  const submodules = new Map((configuracao.submodules || []).map(submodule => [submodule.key, submodule]));
  const module = (configuracao.modules || []).find(candidate => candidate.slug === item.parent);
  const recurso = submodules.get(item.key);
  const grupo = item.group ? submodules.get(item.group) : null;
  return module?.status !== 'inativo'
    && recurso?.status !== 'inativo'
    && grupo?.status !== 'inativo';
}

function submoduloHomeEstaAtivoPorChave(chave) {
  return submoduloHomeEstaAtivo(HOME_SUBMODULES.find(item => item.key === chave));
}

// O Painel AR não tem tela de entrada: abre a primeira aba liberada ao perfil.
function obterPrimeiraAbaDisponivelAr() {
  return ['gerar', 'crm2', 'produtos', 'validacoes', 'crm'].find(aba => {
    const item = obterSubmoduloArPorAba(aba);
    return item && submoduloHomeEstaAtivo(item) && podeAcessarAbaAr(aba);
  }) || 'gerar';
}

function obterSubmoduloArPorAba(aba) {
  const chavePorAba = {
    gerar: 'painel_ar.gerar_links',
    produtos: 'painel_ar.produtos',
    validacoes: 'painel_ar.validacoes',
    crm: 'painel_ar.crm',
    crm2: 'painel_ar.crm_2',
    'crm2-cadastro': 'painel_ar.crm2.cadastro_pf',
    'crm2-pf': 'painel_ar.crm2.cadastro_pf',
    'crm2-pj': 'painel_ar.crm2.cadastro_pj',
    'crm2-vinculos': 'painel_ar.crm2.vinculos',
    'crm2-pedidos': 'painel_ar.crm2.pedidos',
    'crm2-oportunidades': 'painel_ar.crm2.oportunidades',
    'crm2-comunicacao': 'painel_ar.crm2.comunicacao',
    'crm2-automacoes': 'painel_ar.crm2.automacoes'
  };
  return HOME_SUBMODULES.find(item => item.key === chavePorAba[aba]) || null;
}

function itemMenuEstaAtivoHub(item = {}) {
  const atual = obterRotaRelativaAtualHub();
  return [item.route, item.legacyRoute]
    .filter(Boolean)
    .map(normalizarRotaComparacaoHub)
    .some(rota => rota === atual);
}

function itemMenuPodeAparecerHub(item = {}) {
  const acessoCentralSenhas = item.id === 'central-senhas'
    && (pode('central_senhas', 'view') || podeAcessarGerenciamentoLinks());

  if (item.permission && !pode(item.permission.resource, item.permission.action || 'view')) {
    if (!acessoCentralSenhas) return false;
  }

  if (item.moduleId && !canAccessModule(state.permissions, item.moduleId)) {
    if (!acessoCentralSenhas) return false;
  }

  const submodulo = obterSubmoduloHomePelaRota(item.route || '');
  if (submodulo && !submoduloHomeEstaAtivo(submodulo)) return false;

  return true;
}

function filtrarMenuHub(items = HUB_MENU_TREE) {
  return items
    .filter(itemMenuPodeAparecerHub)
    .map(item => {
      const children = Array.isArray(item.children) ? filtrarMenuHub(item.children) : [];
      return { ...item, children };
    })
    .filter(item => item.type !== 'group' || item.children.length);
}

function encontrarItemMenuHub(id, items = filtrarMenuHub()) {
  for (const item of items) {
    if (item.id === id) return item;
    const encontrado = encontrarItemMenuHub(id, item.children || []);
    if (encontrado) return encontrado;
  }

  return null;
}

function itemMenuTemAtivoHub(item = {}) {
  if (itemMenuEstaAtivoHub(item)) return true;
  return (item.children || []).some(itemMenuTemAtivoHub);
}

function obterIconeMenuHub(item = {}) {
  const mapa = {
    inicio: 'house',
    dashboards: 'layout-dashboard',
    'central-senhas': 'key-round',
    operacoes: 'workflow',
    'operacoes-cobranca': 'receipt-text',
    financeiro: 'landmark',
    'rh-dp': 'users-round',
    administracao: 'settings'
  };
  return mapa[item.id] || 'circle-help';
}

function grupoMenuAbertoHub(item = {}) {
  if (state.sidebar.collapsed) return false;
  if (state.sidebar.searchQuery.trim()) return true;
  if (itemMenuTemAtivoHub(item)) return true;
  if (state.sidebar.openGroups[item.id] === false) return false;
  return state.sidebar.openGroups[item.id] === true;
}

function renderHubSidebarRoute(item, nivel = 0) {
  const ativo = itemMenuEstaAtivoHub(item);
  const planejado = !['active', 'alias-required'].includes(item.status || 'active');
  const classe = nivel > 0
    ? 'hub-sidebar-menu-button hub-sidebar-menu-button--subitem hub-sidebar-subitem'
    : 'hub-sidebar-menu-button hub-sidebar-menu-button--route hub-sidebar-link';
  const caminho = obterCaminhoMenuHub(item);

  return `
    <button
      class="${classe} ${ativo ? 'active' : ''}"
      type="button"
      ${planejado ? 'disabled' : `onclick="navegarMenuSidebarHub('${escapeAttr(caminho)}')"` }
      title="${escapeAttr(item.label || '')}"
      ${state.sidebar.collapsed ? `aria-label="${escapeAttr(item.label || '')}"` : ''}
      aria-current="${ativo ? 'page' : 'false'}"
    >
      ${nivel === 0 ? `<span class="hub-sidebar-icon" aria-hidden="true"><i data-lucide="${obterIconeMenuHub(item)}"></i></span>` : ''}
      <span class="hub-sidebar-label">${escapeHtml(item.label || '')}</span>
      ${planejado ? '<span class="hub-sidebar-badge">Em breve</span>' : ''}
    </button>
  `;
}

function renderHubSidebarFloatingRoute(item, nivel = 0) {
  const ativo = itemMenuEstaAtivoHub(item);
  const planejado = !['active', 'alias-required'].includes(item.status || 'active');
  const caminho = obterCaminhoMenuHub(item);

  return `
    <button
      class="hub-sidebar-floating-item ${ativo ? 'active' : ''}"
      type="button"
      role="menuitem"
      data-level="${nivel}"
      ${planejado ? 'disabled' : `onclick="navegarMenuSidebarHub('${escapeAttr(caminho)}')"` }
      aria-current="${ativo ? 'page' : 'false'}"
    >
      <span>${escapeHtml(item.label || '')}</span>
      ${planejado ? '<small>Em breve</small>' : ''}
    </button>
  `;
}

function renderHubSidebarFloatingItem(item, nivel = 0) {
  if (item.type !== 'group') {
    return renderHubSidebarFloatingRoute(item, nivel);
  }

  return `
    <div class="hub-sidebar-floating-group" data-level="${nivel}">
      <span class="hub-sidebar-floating-group-label">${escapeHtml(item.label || '')}</span>
      <div class="hub-sidebar-floating-group-items">
        ${(item.children || []).map(child => renderHubSidebarFloatingItem(child, nivel + 1)).join('')}
      </div>
    </div>
  `;
}

function renderHubSidebarFloatingPanel(item = {}) {
  if (!state.sidebar.collapsed || state.sidebar.floatingGroupId !== item.id) return '';

  return `
    <div class="hub-sidebar-floating-panel" role="menu" aria-label="${escapeAttr(item.label || '')}">
      <strong class="hub-sidebar-floating-title">${escapeHtml(item.label || '')}</strong>
      <div class="hub-sidebar-floating-items">
        ${(item.children || []).map(child => renderHubSidebarFloatingItem(child)).join('')}
      </div>
    </div>
  `;
}

function renderHubSidebarGroup(item, nivel = 0) {
  const aberto = grupoMenuAbertoHub(item);
  const floatingAberto = state.sidebar.collapsed && state.sidebar.floatingGroupId === item.id;
  const ativo = itemMenuTemAtivoHub(item);
  const children = item.children || [];
  const toggleClass = nivel > 0
    ? 'hub-sidebar-menu-button hub-sidebar-menu-button--subgroup hub-sidebar-subgroup-toggle'
    : 'hub-sidebar-menu-button hub-sidebar-menu-button--group hub-sidebar-group-toggle';
  const bodyClass = nivel > 0 ? 'hub-sidebar-subitems' : 'hub-sidebar-submenu';

  return `
    <div class="${nivel > 0 ? 'hub-sidebar-subgroup' : 'hub-sidebar-group'} ${floatingAberto ? 'is-floating-open' : ''}">
      <button
        class="${toggleClass} ${ativo ? 'active' : ''}"
        type="button"
        onclick="alternarGrupoSidebarHub('${escapeAttr(item.id)}')"
        aria-expanded="${aberto || floatingAberto ? 'true' : 'false'}"
        title="${escapeAttr(item.label || '')}"
        ${state.sidebar.collapsed ? `aria-label="${escapeAttr(item.label || '')}"` : ''}
      >
        ${nivel === 0 ? `<span class="hub-sidebar-icon" aria-hidden="true"><i data-lucide="${obterIconeMenuHub(item)}"></i></span>` : ''}
        <span class="hub-sidebar-label">${escapeHtml(item.label || '')}</span>
        <span class="hub-sidebar-group-caret" aria-hidden="true">${aberto ? 'v' : '>'}</span>
      </button>
      <div class="${bodyClass} ${aberto ? '' : 'is-collapsed'}">
        ${children.map(child => renderHubSidebarItem(child, nivel + 1)).join('')}
      </div>
      ${nivel === 0 ? renderHubSidebarFloatingPanel(item) : ''}
    </div>
  `;
}

function renderHubSidebarItem(item, nivel = 0) {
  if (item.type === 'group') {
    return renderHubSidebarGroup(item, nivel);
  }

  return renderHubSidebarRoute(item, nivel);
}

function normalizarTextoBuscaHub(valor = '') {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function filtrarItensMenuPorBuscaHub(items = [], consulta = '') {
  const termo = normalizarTextoBuscaHub(consulta);
  if (!termo) return items;

  return items.reduce((resultado, item) => {
    const filhos = filtrarItensMenuPorBuscaHub(item.children || [], consulta);
    const corresponde = normalizarTextoBuscaHub(item.label).includes(termo);

    if (corresponde || filhos.length) {
      resultado.push({
        ...item,
        children: corresponde ? (item.children || []) : filhos
      });
    }

    return resultado;
  }, []);
}

function renderHubSidebar() {
  const items = filtrarItensMenuPorBuscaHub(filtrarMenuHub(), state.sidebar.searchQuery);
  const collapsed = state.sidebar.collapsed;

  return `
    <aside id="hub-sidebar" class="hub-sidebar ${collapsed ? 'is-collapsed' : ''}" aria-label="Menu lateral do Hub">
      <div class="hub-sidebar-header">
        <div class="hub-sidebar-search">
          ${collapsed
            ? `<button class="hub-sidebar-search-icon" type="button" onclick="abrirBuscaSidebarHub()" aria-label="Buscar no menu" title="Buscar no menu"><i data-lucide="search" aria-hidden="true"></i></button>`
            : `<input class="hub-sidebar-search-input" type="search" value="${escapeAttr(state.sidebar.searchQuery)}" placeholder="Buscar no menu" aria-label="Buscar no menu" oninput="alterarBuscaSidebarHub(this.value)" autocomplete="off">`}
        </div>
        ${collapsed || sidebarMobileHub() ? '' : `
          <button
            class="hub-sidebar-pin-btn ${state.sidebar.pinned ? 'is-active' : ''}"
            type="button"
            onclick="alternarFixacaoSidebarHub()"
            aria-label="${state.sidebar.pinned ? 'Desafixar menu lateral' : 'Fixar menu lateral'}"
            aria-pressed="${state.sidebar.pinned ? 'true' : 'false'}"
            title="${state.sidebar.pinned ? 'Desafixar menu' : 'Fixar menu'}"
          >
            <i data-lucide="pin" aria-hidden="true"></i>
          </button>
        `}
      </div>
      <nav class="hub-sidebar-nav" aria-label="M&oacute;dulos do Hub">
        ${items.map(item => renderHubSidebarItem(item)).join('')}
      </nav>
    </aside>
  `;
}

function atualizarSidebarHub() {
  const sidebar = document.querySelector('#app > main.hub-layout .hub-sidebar');
  if (!sidebar) return;

  sidebar.outerHTML = renderHubSidebar();
}

function alterarBuscaSidebarHub(valor = '') {
  state.sidebar.searchQuery = valor;
  atualizarSidebarHub();

  window.requestAnimationFrame(() => {
    const campo = document.querySelector('.hub-sidebar-search-input');
    if (!campo) return;
    campo.focus();
    campo.setSelectionRange(campo.value.length, campo.value.length);
  });
}

function abrirBuscaSidebarHub() {
  state.sidebar.collapsed = false;
  state.sidebar.floatingGroupId = '';
  renderizarRotaAtual();

  window.requestAnimationFrame(() => document.querySelector('.hub-sidebar-search-input')?.focus());
}

function alternarMenuSidebarHub() {
  if (sidebarMobileHub() && state.sidebar.pinned) {
    state.sidebar.pinned = false;
    try {
      window.localStorage.setItem(SIDEBAR_PINNED_STORAGE_KEY, 'false');
    } catch {
      // A preferência móvel permanece apenas na sessão.
    }
  }

  if (state.sidebar.pinned) {
    state.sidebar.collapsed = false;
    state.sidebar.floatingGroupId = '';
    renderizarRotaAtual();
    return;
  }

  state.sidebar.collapsed = !state.sidebar.collapsed;
  state.sidebar.floatingGroupId = '';

  if (!state.sidebar.collapsed) {
    filtrarMenuHub().forEach(item => {
      if (itemMenuTemAtivoHub(item)) {
        state.sidebar.openGroups[item.id] = true;
      }
    });
  }

  renderizarRotaAtual();
}

function alternarFixacaoSidebarHub() {
  if (sidebarMobileHub()) return;

  state.sidebar.pinned = !state.sidebar.pinned;
  state.sidebar.collapsed = false;
  state.sidebar.floatingGroupId = '';

  try {
    window.localStorage.setItem(SIDEBAR_PINNED_STORAGE_KEY, String(state.sidebar.pinned));
  } catch {
    // A preferência permanece apenas na sessão quando o armazenamento não está disponível.
  }

  renderizarRotaAtual();
}

function encontrarIrmaosMenuHub(id, items = filtrarMenuHub()) {
  for (const item of items) {
    if ((item.children || []).some(child => child.id === id)) {
      return item.children || [];
    }

    const irmaos = encontrarIrmaosMenuHub(id, item.children || []);
    if (irmaos) return irmaos;
  }

  return null;
}

function alternarGrupoSidebarHub(id) {
  if (state.sidebar.collapsed) {
    state.sidebar.floatingGroupId = state.sidebar.floatingGroupId === id ? '' : id;
    renderizarRotaAtual();
    return;
  }

  const item = encontrarItemMenuHub(id);
  const proximoAberto = !grupoMenuAbertoHub(item || { id });

  if (proximoAberto) {
    (encontrarIrmaosMenuHub(id) || []).forEach(irmao => {
      if (irmao.type === 'group' && irmao.id !== id) {
        state.sidebar.openGroups[irmao.id] = false;
      }
    });
  }

  state.sidebar.openGroups[id] = proximoAberto;
  renderizarRotaAtual();
}

function fecharPainelFlutuanteSidebarHub() {
  if (!state.sidebar.floatingGroupId) return;

  state.sidebar.floatingGroupId = '';
  renderizarRotaAtual();
}


// O Hub não usa tooltips: o title sai do elemento e, quando era o único nome, vira aria-label.
function normalizarTooltipsGlobais(root = document) {
  const elementos = [
    ...(root.matches?.('[title]') ? [root] : []),
    ...(root.querySelectorAll?.('[title]') || [])
  ];

  elementos.forEach(elemento => {
    if (elemento.tagName === 'IFRAME') return;
    const texto = elemento.getAttribute('title')?.trim();
    const ehCampo = elemento.matches('input, select, textarea');
    const semNome = ehCampo ? !elemento.labels?.length : !elemento.textContent.trim();
    const nomeVeioDoTitle = elemento.hasAttribute('data-nome-do-title');

    if (texto && !elemento.hasAttribute('aria-labelledby') && (nomeVeioDoTitle || (semNome && !elemento.hasAttribute('aria-label')))) {
      elemento.setAttribute('aria-label', texto);
      elemento.setAttribute('data-nome-do-title', '');
    }

    elemento.removeAttribute('title');
  });
}

function aplicarIconesLucideHub(root = document) {
  if (!root) return;
  aplicarIconesDataHub(root);
  createIcons({
    root,
    attrs: {
      'stroke-width': 1.9
    }
  });
}

function aplicarIconesDataHub(root = document) {
  const campos = [
    ...(root.matches?.('input[type="date"]') ? [root] : []),
    ...(root.querySelectorAll?.('input[type="date"]') || [])
  ];

  campos.forEach(campo => {
    if (campo.classList.contains('crm2-opp-next-action-native-date') || campo.classList.contains('crm2-opp-filter-native-date')) return;
    if (campo.closest('.hub-date-input')) return;

    const wrapper = document.createElement('span');
    wrapper.className = 'hub-date-input';
    campo.parentNode?.insertBefore(wrapper, campo);
    wrapper.appendChild(campo);

    const icone = document.createElement('i');
    icone.setAttribute('data-lucide', 'calendar');
    icone.setAttribute('aria-hidden', 'true');
    wrapper.insertBefore(icone, campo);
  });
}

function iniciarIconesLucideHub() {
  aplicarIconesLucideHub();

  const observer = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          aplicarIconesLucideHub(node);
          mostrarModuloAtivoNaCapsula(node);
        }
      });
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

function iniciarTooltipsGlobais() {
  normalizarTooltipsGlobais();

  const observer = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          normalizarTooltipsGlobais(node);
        }
      });

      if (mutation.type === 'attributes' && mutation.target instanceof Element) {
        normalizarTooltipsGlobais(mutation.target.parentElement || document);
      }
    });
  });

  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ['title'],
    childList: true,
    subtree: true
  });
}

function fecharMenusAoClicarForaHub(event) {
  const alvo = event.target;
  const dentroDoSidebar = alvo?.closest?.('.hub-sidebar');
  const acionadorDoSidebar = alvo?.closest?.('.hub-mobile-menu-toggle');

  if (!state.sidebar.collapsed && !state.sidebar.pinned && !dentroDoSidebar && !acionadorDoSidebar && document.querySelector('#hub-sidebar')) {
    state.sidebar.collapsed = true;
    state.sidebar.floatingGroupId = '';
    renderizarRotaAtual();
  }

  document.querySelectorAll('details.fin-section-more[open]').forEach(menu => {
    if (!menu.contains(alvo)) menu.open = false;
  });
}

function navegarMenuSidebarHub(caminho) {
  state.sidebar.floatingGroupId = '';
  if (sidebarMobileHub()) {
    state.sidebar.collapsed = true;
  }
  navegarParaRota(caminho);
}

function renderHubShell({ tituloPagina, descricaoPagina, conteudo, classeConteudo = '' }) {
  return `
    <main class="dashboard hub-layout hub-ds hub-vidro-operacional hub-vidro-layout">
      ${renderHubTopbar()}
      <div class="hub-shell">
        <section class="hub-page-content ${escapeAttr(classeConteudo)}">
          ${conteudo}
        </section>
      </div>
    </main>
  `;
}

function atualizarLayoutHubEspecial() {
  const navegacao = document.querySelector('#app > .hub-vidro-layout > .hub-vidro-navegacao');
  if (!navegacao) return false;
  navegacao.outerHTML = renderHubTopbar();
  return true;
}

const renderizarRotaAtualHubPhase2 = async function() {
  limparMenusAcoesGlobais();
  hubLimparDropdowns({ remover: true });
  window.hubRemoveFormFooterPortals?.();

  const aliasCanonico = obterAliasCanonicoRotaHub();
  if (aliasCanonico) {
    window.history.replaceState({}, '', aliasCanonico);
    return renderizarRotaAtualHubPhase2();
  }

  const rotaRelativa = obterRotaRelativaAtualHub().split('#')[0].replace(/^\/+|\/+$/g, '');
  if (['admin/modulos', 'configuracoes/modulos'].includes(rotaRelativa)) {
    await abrirPaginaConfiguracaoModulosHome();
    return;
  }

  if (rotaRelativa === 'painel-ar' && !window.location.hash) {
    const abaAtual = obterSubmoduloArPorAba(state.ar.aba);
    if (!abaAtual || !submoduloHomeEstaAtivo(abaAtual) || !podeAcessarAbaAr(state.ar.aba)) {
      state.ar.aba = obterPrimeiraAbaDisponivelAr();
    }
  }
  if (rotaRelativa === 'central-senhas' && !normalizarAbaCentralSenhasPorStatus()) {
    renderModuloIndisponivel('central-senhas');
    return;
  }

  if (rotaRelativa === 'operacoes/cartas') {
    await mountCartasPage({ renderShell: renderHubShell, pode, navegarParaRota, usuario: state.usuario });
    return;
  }

  const submoduloSolicitado = obterSubmoduloHomePelaRota(`${rotaRelativa}${window.location.hash || ''}`)
    || (rotaRelativa === 'painel-ar' && !window.location.hash
      ? obterSubmoduloArPorAba(state.ar.aba)
      : null);

  if (submoduloSolicitado && !submoduloHomeEstaAtivo(submoduloSolicitado)) {
    renderModuloIndisponivel(submoduloSolicitado.parent);
    return;
  }

  if (rotaRelativa === CONSULTORIA360_ROUTE) {
    await mountConsultoria360Page({
      renderShell: renderHubShell,
      pode,
      navegarParaRota
    });
    return;
  }

  if (rotaRelativa === SIMULADOR_SAUDE_ROUTE) {
    await mountSimuladorSaudeHomePage({
      renderShell: renderHubShell,
      pode,
      navegarParaRota
    });
    return;
  }

  if (rotaRelativa === SIMULADOR_SAUDE_COTACAO_ROUTE) {
    await mountSimuladorSaudeQuotePage({
      renderShell: renderHubShell,
      pode,
      navegarParaRota
    });
    return;
  }

  if (rotaRelativa === SIMULADOR_SAUDE_CATALOGO_ROUTE || rotaRelativa.startsWith(`${SIMULADOR_SAUDE_CATALOGO_ROUTE}/`)) {
    await mountSimuladorSaudeCatalogPage({
      renderShell: renderHubShell,
      pode,
      navegarParaRota
    });
    return;
  }

  if (rotaRelativa === 'operacoes/corretora') {
    document.getElementById('app').innerHTML = renderCorretoraOperationalPage({
      renderShell: renderHubShell,
      navegarParaRota
    });
    return;
  }

  if (rotaRelativa === 'operacoes/cobranca') {
    const controller = await obterCobrancaController();
    await controller.abrir();
    return;
  }

  if (rotaRelativa === 'notificacoes') {
    await renderizarPaginaNotificacoesHub();
    return;
  }

  if (rotaRelativa === 'perfil') {
    const app = document.getElementById('app');
    const perfilAberto = app?.querySelector(':scope > main.hub-profile-page');

    if (perfilAberto && typeof window.hubAtualizarLayoutEspecial === 'function') {
      window.hubAtualizarLayoutEspecial();
      return;
    }

    await window.hubRenderizarPerfil?.();
    return;
  }

  const idModulo = normalizarIdModuloRota(obterModuloDaRotaAtual());

  if (idModulo === 'sidebar-teste') {
    atualizarHashHub('', { replace: true });
    await navegarHome();
    return;
  }

  sincronizarContextoHubPelaRota();

  if (!idModulo) {
    renderDashboard();
    return;
  }

  if (idModulo === 'configuracoes-corretora') {
    const app = document.getElementById('app');
    const paginaCorretoraRenderizada = app.dataset.companySettingsPage === 'true'
      && Boolean(app.querySelector(':scope > main.company-settings-page'));

    if (paginaCorretoraRenderizada && typeof window.hubAtualizarLayoutEspecial === 'function') {
      window.hubAtualizarLayoutEspecial();
      return;
    }

    if (!paginaCorretoraRenderizada) {
      app.dataset.companySettingsPage = 'loading';
      app.innerHTML = renderHubShell({
        tituloPagina: 'Configurações da Corretora',
        descricaoPagina: 'Carregando dados e validando seu acesso.',
        conteudo: `
          <section class="admin-panel" aria-busy="true" aria-live="polite">
            <div class="admin-panel-header">
              <div>
                <h2>Carregando configurações</h2>
                <p>Aguarde enquanto os dados da corretora são carregados.</p>
              </div>
            </div>
            ${renderHubLoading('Carregando configurações da corretora...')}
          </section>
        `
      });
    }

    await window.hubRenderizarPaginaCorretora?.();
    return;
  }

  await abrirModuloDireto(idModulo);
};

const navegarParaModuloHubPhase2 = function(idModulo, hash = '') {
  const caminho = montarCaminhoHub(idModulo);
  const url = new URL(window.location.href);
  url.pathname = caminho;
  url.hash = normalizarHashHub(hash) ? `#${normalizarHashHub(hash)}` : '';

  if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== `${url.pathname}${url.search}${url.hash}`) {
    window.history.pushState({}, '', url);
  }

  return renderizarRotaAtual();
};

const renderModuloIndisponivelHubPhase1 = function(idModulo) {
  document.getElementById('app').innerHTML = renderHubShell({
    tituloPagina: 'Modulo indisponivel',
    descricaoPagina: 'A rota existe, mas o modulo esta inativo ou seu perfil nao possui acesso liberado.',
    conteudo: `
      <section class="admin-panel">
        <div class="admin-panel-header">
          <div>
            <h2>Módulo indisponível</h2>
            <p>Este módulo está inativo, indisponível ou seu usuário não possui acesso.</p>
          </div>
        </div>

        <p class="quick-link-empty">Rota solicitada: ${escapeHtml(idModulo || '-')}</p>
        <button class="save-btn" type="button" onclick="navegarHome()">Voltar para a Home</button>
      </section>
    `
  });
};

const renderAdministracaoHubPhase1 = function() {
  const perfis = state.admin.aba === 'perfis';
  const usuarios = state.admin.aba === 'usuarios';
  if ((perfis || usuarios || state.admin.aba === 'parceiros-indicacao') && podeAcessarAbaAdmin(state.admin.aba)) {
    const grupos = encontrarItemMenuHub('administracao')?.children || [];
    const modo = state.admin.parceiroModal?.aberto && state.admin.parceiroModal.modo;
    const cadastro = { label: usuarios ? 'Usuários' : perfis ? 'Perfis de Acesso' : 'Parceiros de indicação', path: montarCaminhoHub('administracao') + '/cadastros/' + state.admin.aba };
    const breadcrumb = [{ label: 'HUB', path: montarCaminhoHub() }, { label: 'Administração', path: montarCaminhoHub('administracao') }, cadastro];
    if (perfis && state.admin.modalNovo === 'perfis') {
      breadcrumb.push({ label: state.admin.perfilModalEtapa === 'permissoes' ? 'Permissões' : state.admin.editando.perfis ? 'Dados do perfil' : 'Adicionar perfil' });
    } else if (usuarios && state.admin.modalNovo === 'usuarios') {
      breadcrumb.push({ label: state.admin.usuarioModalEtapa === 'permissoes' ? 'Permissões adicionais' : state.admin.editando.usuarios ? 'Dados do usuário' : 'Adicionar usuário' });
    } else if (!perfis && !usuarios && modo) {
      breadcrumb.push({ label: modo === 'view' ? 'Visualizar parceiro' : modo === 'edit' ? 'Editar parceiro' : 'Adicionar parceiro' });
    }
    montarTelaOperacionalVidro({
      classe: 'hub-vidro-admin',
      breadcrumb,
      menu: `<nav class="hub-ds-nav" aria-label="Administração">
        ${grupos.map(grupo => `<button type="button" data-hub-nav-grupo="${escapeAttr(grupo.id)}" aria-haspopup="menu" aria-expanded="false" ${grupo.id === 'administracao-cadastros' ? 'aria-current="true"' : ''}>${escapeHtml(grupo.label)}</button>`).join('')}
      </nav>`,
      conteudo: usuarios ? renderUsuariosAdmin() : perfis ? renderPerfisAdmin() : renderParceirosIndicacaoAdmin()
    });
    if ((perfis || usuarios) && document.querySelector('.profile-permissions')) {
      filtrarMatrizPermissoesAdmin(state.admin.permissionModal.searchTerm || '', true);
    }
    // Após uma validação, o foco vai para o primeiro campo com erro.
    document.querySelector('.profile-editor .profile-form [aria-invalid="true"]')?.focus();
    return;
  }
  document.getElementById('app').innerHTML = renderHubShell({
    tituloPagina: 'Administracao',
    descricaoPagina: 'Configuracoes, cadastros e governanca do Hub em uma estrutura mais consistente com o restante do sistema.',
    conteudo: `
      <section class="admin-shell admin-shell-single">
        ${renderAdminPanel()}
      </section>
    `
  });
};

const renderLinksUteisHubPhase1 = function() {
  if (obterContextoRotaHub().modulo === 'central-senhas') {
    renderCentralSenhas();
    return;
  }
  const gestor = state.usuario?.perfil === 'gestor';

  document.getElementById('app').innerHTML = renderHubShell({
    tituloPagina: state.links.titulo || 'Links Uteis',
    descricaoPagina: gestor ? 'Listagem e cadastro de links operacionais por escopo.' : 'Consulte os links disponiveis para seu perfil.',
    conteudo: `
      <section class="admin-panel">
        <div class="admin-panel-header">
          <div>
            <h2>${escapeHtml(state.links.titulo || 'Links Úteis')}</h2>
            <p>${gestor ? 'Listagem e cadastro de links.' : 'Consulte os links disponíveis.'}</p>
          </div>
        </div>

        <div class="links-toolbar">
          <select class="config-input" onchange="alterarFiltroLinks('categoria', this.value)" aria-label="Categoria">
            <option value="">Todas as categorias</option>
            ${state.links.categorias.map(item => `<option value="${escapeAttr(item.nome)}" ${state.links.filtros.categoria === item.nome ? 'selected' : ''}>${escapeHtml(item.nome)}</option>`).join('')}
          </select>

          <select class="config-input" onchange="alterarFiltroLinks('grupo', this.value)" aria-label="Grupo">
            <option value="">Todos os grupos</option>
            ${state.links.grupos.map(item => `<option value="${escapeAttr(item.nome)}" ${state.links.filtros.grupo === item.nome ? 'selected' : ''}>${escapeHtml(item.nome)}</option>`).join('')}
          </select>

          ${gestor ? `
            <select class="config-input" onchange="alterarFiltroLinks('status', this.value)" aria-label="Status">
              <option value="">Todos os status</option>
              <option value="ativo" ${state.links.filtros.status === 'ativo' ? 'selected' : ''}>ativos</option>
              <option value="inativo" ${state.links.filtros.status === 'inativo' ? 'selected' : ''}>inativos</option>
            </select>
            <button class="add-small-btn" type="button" onclick="abrirModalNovoLink()">+ Adicionar</button>
          ` : ''}
        </div>

        <p class="quick-link-empty">Favoritos: ${contarFavoritosLinks()} de ${state.links.limiteFavoritos}</p>
        ${state.links.message ? `<p class="admin-message">${escapeHtml(state.links.message)}</p>` : ''}
        ${state.links.loading ? renderHubLoading('Carregando links...') : renderListaLinksUteis(gestor)}
        ${renderModalNovoLink()}
      </section>
    `
  });
};

const renderCentralSenhasHubPhase1 = function() {
  const podeGerenciar = pode('central_senhas', 'create') || pode('central_senhas', 'update') || pode('central_senhas', 'delete');
  const podeCriarLink = pode('central_senhas', 'create');
  const podeEditarLink = pode('central_senhas', 'update');
  const podeVerSenha = pode('central_senhas', 'view_secret');
  const podeAcessos = (pode('central_senhas', 'view') || podeGerenciar)
    && submoduloHomeEstaAtivo(HOME_SUBMODULES.find(item => item.key === 'central_senhas.acessos'));
  const podeLinks = (pode('central_senhas', 'view') || podeAcessarGerenciamentoLinks())
    && submoduloHomeEstaAtivo(HOME_SUBMODULES.find(item => item.key === 'central_senhas.links'));
  const titulo = state.passwords.aba === 'links'
    ? (state.links.titulo || 'Central de Links')
    : 'Central de Senhas';

  document.getElementById('app').innerHTML = renderHubShell({
    tituloPagina: titulo,
    descricaoPagina: state.passwords.aba === 'links'
      ? 'Links úteis por área, com acesso conforme as permissões do seu perfil.'
      : (podeGerenciar ? 'Gestao de acessos e historico operacional.' : 'Consulta dos acessos liberados ao seu perfil.'),
    conteudo: `
      <section class="admin-panel password-manager central-vidro">
        <div class="admin-panel-header">
          <div class="central-title"><i data-lucide="key-round" aria-hidden="true"></i><h2>${escapeHtml(titulo)}</h2>
          </div>
          ${podeAcessos || podeLinks ? `
            <div class="module-tabs" role="group" aria-label="Visualização da Central de Senhas">
              ${podeAcessos ? `<button class="${state.passwords.aba !== 'links' ? 'active' : ''}" type="button" onclick="selecionarAbaSenhas('acessos')">Senhas Salvas</button>` : ''}
              ${podeLinks ? `<button class="${state.passwords.aba === 'links' ? 'active' : ''}" type="button" onclick="selecionarAbaSenhas('links')">Links Úteis</button>` : ''}
            </div>
          ` : ''}
      ${state.passwords.aba === 'acessos' && pode('central_senhas', 'create') ? '<button class="add-small-btn password-manager-add" type="button" onclick="abrirCadastroSeguradora(\'\')"><i data-lucide="plus" aria-hidden="true"></i> Adicionar acesso</button>' : ''}
        </div>

        ${state.passwords.aba === 'links' ? renderToolbarLinks(podeGerenciar, podeCriarLink) : ''}
        ${state.passwords.aba === 'acessos' ? renderToolbarSenhas(podeGerenciar) : ''}

        ${state.passwords.message ? `<p class="admin-message">${escapeHtml(state.passwords.message)}</p>` : ''}
        ${state.passwords.aba === 'links'
          ? (state.links.loading ? renderHubLoading('Carregando links...') : renderListaLinksUteis(podeGerenciar, podeEditarLink))
          : (state.passwords.loading ? renderHubLoading('Carregando acessos...') : renderConteudoSenhas(podeGerenciar, podeVerSenha))}
        ${state.passwords.aba === 'links' ? renderModalNovoLink() : ''}
        ${state.passwords.aba === 'acessos' ? `${renderModalSenha()}${renderModalCadastroSeguradora()}` : ''}
      </section>
    `
  });
};

const renderPainelArHubPhase1 = function() {
  if (state.ar.aba === 'produtos') {
    document.querySelectorAll('#ar_produtos_lista_resultado .ar-products-group[data-group]').forEach(registrarEstadoGrupoProdutosAr);
  }
  const crm2CadastroRoute = obterContextoRotaHub().principal;
  window.crm2PfArActive = state.ar.aba === 'crm2-pf' || (state.ar.aba === 'crm2-cadastro' && crm2CadastroRoute === '201');
  window.hubRemoveFormFooterPortals?.();
  const podeGerenciarParceiros = pode('admin', 'view') && pode('admin.parceiros_indicacao', 'view');

  const produtos = state.ar.aba === 'produtos';
  const validacoes = state.ar.aba === 'validacoes';
  if ((produtos || validacoes || state.ar.aba === 'gerar') && podeAcessarAbaAr(state.ar.aba) && submoduloHomeEstaAtivo(obterSubmoduloArPorAba(state.ar.aba))) {
    montarTelaOperacionalVidro({
      classe: validacoes ? 'hub-vidro-validacoes' : produtos ? 'hub-vidro-produtos' : 'hub-vidro-ar',
      breadcrumb: [
        { label: 'HUB', path: montarCaminhoHub() },
        { label: 'Painel AR', path: montarCaminhoHub('painel-ar') },
        { label: validacoes ? 'Validações' : produtos ? 'Lista de produtos' : 'Gerar links' }
      ],
      menuPrincipal: true,
      conteudo: produtos || validacoes ? `
        ${state.ar.message ? `<p class="admin-message" role="status">${escapeHtml(state.ar.message)}</p>` : ''}
        ${state.ar.loading ? renderHubLoading('Carregando...') : validacoes ? renderValidacoesAr() : renderListaProdutosAr()}
        ${podeGerenciarParceiros ? `<button class="hub-ds-button produtos-parceiros" type="button" onclick="navegarParaModulo('administracao', 'parceiros-indicacao')">Gerenciar parceiros</button>` : ''}
      ` : `
        <header class="hub-vidro-intro">
          <div>
            <h1 class="hub-ds-title">Gerar links</h1>
            <p class="hub-ds-muted">Selecione um certificado digital e o parceiro responsável pelo atendimento.</p>
          </div>
          ${podeGerenciarParceiros ? `<button class="hub-ds-button" type="button" onclick="navegarParaModulo('administracao', 'parceiros-indicacao')">Gerenciar parceiros</button>` : ''}
        </header>
        ${state.ar.loading ? renderHubLoading('Carregando produtos e parceiros...') : renderGeradorLinksAr()}
      `
    });
    // O estado parcial de "Selecionar todos" só pode ser aplicado depois do HTML montado.
    if (produtos && document.getElementById('produtos-selecao')) atualizarSelecaoProdutosAr();
    return;
  }

  if (ABAS_CRM2_AR.includes(state.ar.aba) && podeAcessarAbaAr(state.ar.aba)) {
    montarTelaOperacionalVidro({
      classe: 'hub-vidro-crm2',
      breadcrumb: obterBreadcrumbHub(),
      menuPrincipal: true,
      conteudo: `
        ${state.ar.message ? `<p class="hub-ds-message" role="status">${escapeHtml(state.ar.message)}</p>` : ''}
        ${state.ar.loading ? renderHubLoading('Carregando...') : renderConteudoAr()}
      `
    });
    return;
  }

  document.getElementById('app').innerHTML = renderHubShell({
    tituloPagina: 'Painel AR',
    descricaoPagina: 'Produtos, parceiros, geracao de links e validacoes em uma navegacao mais consistente com o Hub.',
    conteudo: `
      <section class="admin-panel">
        <div class="admin-panel-header ar-panel-header">
          <div class="ar-panel-title">
            <h2>Painel AR Transmares</h2>
            <p>Consulte produtos, selecione o parceiro e gere links comerciais.</p>
          </div>
          <div class="ar-panel-actions">
            ${podeGerenciarParceiros ? `<button class="secondary-btn ar-manage-partners-btn" type="button" onclick="navegarParaModulo('administracao', 'parceiros-indicacao')">Gerenciar parceiros</button>` : ''}
          </div>
        </div>

        ${state.ar.message ? `<p class="admin-message">${escapeHtml(state.ar.message)}</p>` : ''}
    ${state.ar.loading ? renderHubLoading('Carregando produtos e parceiros...') : renderConteudoAr()}
      </section>
    `
  });
};

const selecionarAbaAdminHubPhase2 = async function(aba) {
  if (!podeAcessarAbaAdmin(aba)) {
    state.admin.message = 'Seu usuário não possui acesso a esta área.';
    renderAdministracao();
    return;
  }

  atualizarRotaAdminHub(aba, { replace: true });
  resetarFluxoModalUsuarioAdmin(false);
  state.admin.aba = aba;
  state.admin.message = '';

  if (aba === 'categorias' || aba === 'grupos') {
    await carregarRegistrosAdmin(aba);
    return;
  }

  if (aba === 'parceiros-indicacao') {
    await carregarParceirosIndicacaoAdmin();
    return;
  }

  if (aba === 'usuarios') {
    await carregarUsuariosAdmin();
    return;
  }

  if (aba === 'perfis') {
    await carregarPerfisAdmin();
    return;
  }

  if (aba === 'logs-integracoes') {
    await carregarLogsIntegracoesAdmin();
    return;
  }

  renderAdministracao();
};

const selecionarAbaSenhasHubPhase2 = function(aba) {
  if (aba === 'historico') aba = 'acessos';

  const submoduloKey = aba === 'links' ? 'central_senhas.links' : 'central_senhas.acessos';
  const submodulo = HOME_SUBMODULES.find(item => item.key === submoduloKey);
  if (submodulo && !submoduloHomeEstaAtivo(submodulo)) {
    state.passwords.message = 'Esta área da Central de Senhas está inativa.';
    renderCentralSenhas();
    return;
  }

  const podeAcessos = pode('central_senhas', 'view')
    || pode('central_senhas', 'create')
    || pode('central_senhas', 'update')
    || pode('central_senhas', 'delete');
  const podeLinks = pode('central_senhas', 'view') || podeAcessarGerenciamentoLinks();
  if ((aba === 'acessos' && !podeAcessos) || (aba === 'links' && !podeLinks)) {
    return;
  }

  const caminho = `${montarCaminhoHub('central-senhas').replace(/\/+$/g, '')}/${aba}`;
  const url = new URL(window.location.href);
  url.pathname = caminho;
  url.hash = '';
  window.history.replaceState({}, '', url);
  state.passwords.aba = aba;
  state.passwords.modalAberto = false;
  renderCentralSenhas();

  if (aba === 'links') {
    state.links.escopo = 'todos';
    state.links.titulo = 'Gerenciamento de Links';
    carregarLinksUteis();
  }
};

const selecionarAbaArHubPhase2 = function(aba) {
  const submodulo = obterSubmoduloArPorAba(aba);
  if (!podeAcessarAbaAr(aba) || (submodulo && !submoduloHomeEstaAtivo(submodulo))) {
    state.ar.message = 'Seu usuário não possui acesso a esta área do Painel AR.';
    renderPainelAr();
    return;
  }

  if (['crm2', 'crm2-cadastro', 'crm2-pf', 'crm2-pj', 'crm2-vinculos'].includes(state.ar.aba) && aba !== state.ar.aba) {
    if (!protegerNavegacaoFormularioPfHub(() => selecionarAbaArHubPhase2(aba))) return;
  }

  if (state.ar.aba === 'gerar' && aba !== 'gerar') {
    resetarEstadoGerarLinksAr();
  }

  if (aba === 'crm2') {
    const caminho = `${montarCaminhoHub('painel-ar').replace(/\/+$/g, '')}/200`;
    const url = new URL(window.location.href);
    url.pathname = caminho;
    url.hash = '';
    window.history.pushState({}, '', url);
    state.ar.aba = 'crm2';
    renderPainelAr();
    return;
  }

  if (aba === 'crm2-cadastro') {
    navegarParaCrm2Cadastro('pf');
    return;
  }

  if (aba === 'crm2-pf' || aba === 'crm2-pj' || aba === 'crm2-vinculos') {
    navegarParaCrm2Cadastro(aba === 'crm2-pj' ? 'pj' : aba === 'crm2-vinculos' ? 'vinculos' : 'pf');
    return;
  }

  const hash = aba === 'validacoes'
    ? `validacoes/${state.ar.validacoes.aba || 'consultar'}`
    : aba;

  const destino = new URL(window.location.href);
  destino.pathname = montarCaminhoHub('painel-ar');
  destino.hash = hash;
  window.history.replaceState({}, '', destino);
  state.ar.aba = aba;
  renderPainelAr();

  if (aba === 'validacoes' && !state.ar.validacoes.loading) {
    carregarValidacoesAr();
  }

  if (aba === 'crm' && !state.ar.crm.loading && !state.ar.crm.carregado) {
    carregarCrmAr();
  }
};

const selecionarSubabaValidacoesArHubPhase2 = function(aba) {
  if (aba === 'emitir' && !pode('painel_ar.validacoes', 'emitir_recibo')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para emitir recibos.';
    renderPainelAr();
    return;
  }

  if (aba === 'importacao' && !pode('painel_ar.validacoes', 'importar')) {
    state.ar.validacoes.message = 'Seu usuário não possui permissão para importar repasses.';
    renderPainelAr();
    return;
  }

  atualizarHashHub(`validacoes/${aba}`, { replace: true });
  state.ar.aba = 'validacoes';
  state.ar.validacoes.aba = aba;
  state.ar.validacoes.message = '';
  renderPainelAr();

  if (!state.ar.validacoes.loading && (aba === 'emitir' || aba === 'consultar')) {
    carregarValidacoesAr();
  }
};

const abrirAdministracaoHubPhase2 = async function(preservarMensagem = false) {
  sincronizarContextoAdminPelaRota();
  const partes = obterPartesDaRotaAtual();
  const rotaParceiros = partes[0] === 'admin' && partes[1] === 'cadastros' && partes[2] === 'parceiros-indicacao';
  if (rotaParceiros || state.admin.aba === 'parceiros-indicacao') {
    if (!pode('admin', 'view') || !podeAcessarAbaAdmin('parceiros-indicacao')) {
      return renderModuloIndisponivel('administracao');
    }
    state.admin.aba = 'parceiros-indicacao';
    const modal = state.admin.parceiroModal;
    const [idRota, acaoRota] = rotaParceiros ? partes.slice(3) : [];
    if (idRota === 'novo' && !acaoRota && pode('admin.parceiros_indicacao', 'create')) {
      if (modal?.aberto && modal.modo === 'create') return renderAdministracao();
      if (modal?.aberto) modal.aberto = false;
      await carregarParceirosIndicacaoAdmin(preservarMensagem);
      if (obterPartesDaRotaAtual().join('/') === partes.join('/')) abrirModalParceiroIndicacaoAdmin({ manterRota: true });
      return;
    }
    if (idRota && partes.length === 5 && ['visualizar', 'editar'].includes(acaoRota)) {
      let id;
      try { id = decodeURIComponent(idRota); } catch { return renderModuloIndisponivel('administracao'); }
      const modo = acaoRota === 'editar' ? 'edit' : 'view';
      if (modo === 'edit' && !pode('admin.parceiros_indicacao', 'update')) return renderModuloIndisponivel('administracao');
      if (modal?.aberto && modal.id === id && modal.modo === modo) return renderAdministracao();
      if (modal?.aberto) modal.aberto = false;
      await carregarParceirosIndicacaoAdmin(preservarMensagem);
      if (obterPartesDaRotaAtual().join('/') === partes.join('/')) await abrirModalParceiroIndicacaoExistenteAdmin(id, modo, { manterRota: true });
      return;
    }
    if (idRota) return renderModuloIndisponivel('administracao');
    if (modal?.aberto) modal.aberto = false;
    return carregarParceirosIndicacaoAdmin(preservarMensagem);
  }
  return abrirAdministracaoOriginal(preservarMensagem);
};

const abrirCentralSenhasHubPhase2 = async function() {
  sincronizarContextoSenhasPelaRota();
  return abrirCentralSenhasOriginal();
};

const abrirPainelArHubPhase2 = async function() {
  const contextoRota = obterContextoRotaHub();
  sincronizarContextoArPelaRota();
  const abaDaRota = contextoRota.modulo === 'painel-ar'
    && ['gerar', 'produtos', 'validacoes', 'crm', 'crm2', 'crm2-pf', 'crm2-pj', 'crm2-vinculos', 'crm2-pedidos', 'crm2-oportunidades', 'crm2-comunicacao', 'crm2-automacoes', '200', '201', '202', '203', '204', '205', '206', '207'].includes(contextoRota.principal)
    ? state.ar.aba
    : obterPrimeiraAbaDisponivelAr();

  resetarEstadoGerarLinksAr();
  state.ar.aba = abaDaRota;
  await carregarPainelAr();
  if (state.ar.aba === 'validacoes' && podeAcessarAbaAr('validacoes')
      && submoduloHomeEstaAtivo(obterSubmoduloArPorAba('validacoes'))
      && state.ar.validacoes.aba !== 'importacao' && !state.ar.validacoes.loading) {
    await carregarValidacoesAr();
  }

  if (state.ar.aba === 'crm' && !state.ar.crm.carregado) {
    await carregarCrmAr();
  }
};

const abrirAdministracaoOriginal = abrirAdministracao;
const abrirCentralSenhasOriginal = abrirCentralSenhas;
const abrirPainelArOriginal = abrirPainelAr;

renderModuloIndisponivel = renderModuloIndisponivelHubPhase1;
renderAdministracao = renderAdministracaoHubPhase1;
renderLinksUteis = renderLinksUteisHubPhase1;
renderCentralSenhas = renderCentralSenhasHubPhase1;
renderPainelAr = renderPainelArHubPhase1;
renderizarRotaAtual = renderizarRotaAtualHubPhase2;
navegarParaModulo = navegarParaModuloHubPhase2;
selecionarAbaAdmin = selecionarAbaAdminHubPhase2;
selecionarAbaSenhas = selecionarAbaSenhasHubPhase2;
selecionarAbaAr = selecionarAbaArHubPhase2;
selecionarSubabaValidacoesAr = selecionarSubabaValidacoesArHubPhase2;
abrirAdministracao = abrirAdministracaoHubPhase2;
abrirCentralSenhas = abrirCentralSenhasHubPhase2;
abrirPainelAr = abrirPainelArHubPhase2;

function escapeHtml(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(texto) {
  return escapeHtml(texto).replace(/`/g, '&#096;');
}

function renderCentralAvisosMock() {
  const naoLidos = MOCK_CENTRAL_AVISOS.filter(aviso => !aviso.lido).length;

  return `
    <section class="hub-internal-notices" aria-labelledby="hub-internal-notices-title">
      <div class="hub-internal-notices-header">
        <div class="hub-internal-notices-heading">
          <span class="hub-internal-notices-icon" aria-hidden="true">📣</span>
          <div>
            <span class="hub-page-kicker">Central de comunicação</span>
            <h2 id="hub-internal-notices-title">Avisos internos</h2>
            <p>Comunicados importantes para a equipe.</p>
          </div>
        </div>
        <span class="hub-internal-notices-counter">${naoLidos} não lido${naoLidos === 1 ? '' : 's'}</span>
      </div>

      <div class="hub-internal-notices-filters" role="tablist" aria-label="Filtros de avisos internos">
        <span class="is-active" role="tab" aria-selected="true">Todos</span>
        <span role="tab" aria-selected="false">Não lidos</span>
        <span role="tab" aria-selected="false">Comunicados</span>
      </div>

      <div class="hub-internal-notices-list">
        ${MOCK_CENTRAL_AVISOS.map(aviso => `
          <article class="hub-internal-notice ${aviso.lido ? 'is-read' : 'is-unread'}" data-notice-id="${escapeAttr(aviso.id)}">
            <span class="hub-internal-notice-marker" aria-hidden="true"></span>
            <div class="hub-internal-notice-copy">
              <div class="hub-internal-notice-meta">
                <span>${escapeHtml(aviso.categoria)}</span>
                <span>${escapeHtml(aviso.quando)}</span>
              </div>
              <strong>${escapeHtml(aviso.titulo)}</strong>
              <p>${escapeHtml(aviso.descricao)}</p>
            </div>
            <span class="hub-internal-notice-priority is-${aviso.prioridade === 'Alta' ? 'high' : 'normal'}">${escapeHtml(aviso.prioridade)}</span>
          </article>
        `).join('')}
      </div>

      <div class="hub-internal-notices-footer">
        <span>Prévia demonstrativa</span>
        <button type="button" class="text-btn" disabled>Ver todos os avisos</button>
      </div>
    </section>
  `;
}

function renderPainelAvisosInternosMock() {
  return `
    <div class="hub-notification-backdrop hub-internal-notices-backdrop" id="hub-internal-notices-backdrop" onclick="fecharPainelAvisosInternosHub()"></div>
    <aside class="hub-notifications-popover hub-internal-notices-popover" id="hub-internal-notices-popover" role="dialog" aria-modal="false" aria-labelledby="hub-internal-notices-title">
      <div class="hub-notifications-popover-head">
        <div><strong id="hub-internal-notices-title">Avisos internos</strong></div>
        <button type="button" class="hub-notification-close" onclick="fecharPainelAvisosInternosHub()" aria-label="Fechar avisos internos">×</button>
      </div>
      <div class="hub-notification-tabs" role="tablist" aria-label="Filtro de avisos internos">
        <button type="button" role="tab" aria-selected="true" class="is-active">Todos</button>
        <button type="button" role="tab" aria-selected="false">Não lidos</button>
        <button type="button" role="tab" aria-selected="false">Comunicados</button>
      </div>
      <div class="hub-notifications-popover-list hub-internal-notices-popover-list">
        ${MOCK_CENTRAL_AVISOS.map(aviso => `
          <article class="hub-internal-notice ${aviso.lido ? 'is-read' : 'is-unread'}">
            <span class="hub-internal-notice-marker" aria-hidden="true"></span>
            <div class="hub-internal-notice-copy">
              <div class="hub-internal-notice-meta"><span>${escapeHtml(aviso.categoria)}</span><span>${escapeHtml(aviso.quando)}</span></div>
              <strong>${escapeHtml(aviso.titulo)}</strong>
              <p>${escapeHtml(aviso.descricao)}</p>
            </div>
          </article>
        `).join('')}
      </div>
      <div class="hub-notifications-popover-footer"><span class="hub-internal-notices-mock-label">Prévia demonstrativa</span></div>
    </aside>
  `;
}

function posicionarPainelAvisosInternosHub() {
  const botao = document.querySelector('.hub-internal-notices-bell');
  const painel = document.getElementById('hub-internal-notices-popover');
  if (!painel) return;

  if (!botao) {
    painel.style.setProperty('--hub-notification-panel-top', '76px');
    painel.style.setProperty('--hub-notification-panel-left', 'auto');
    painel.style.setProperty('--hub-notification-panel-width', 'min(340px, calc(100vw - 24px))');
    painel.style.right = '12px';
    return;
  }

  if (window.innerWidth <= 800) {
    painel.style.setProperty('--hub-notification-panel-top', '68px');
    painel.style.setProperty('--hub-notification-panel-left', '12px');
    painel.style.setProperty('--hub-notification-panel-width', 'auto');
    painel.style.right = '12px';
    return;
  }

  const margem = 12;
  const rect = botao.getBoundingClientRect();
  const largura = Math.min(340, window.innerWidth - margem * 2);
  const esquerda = Math.min(Math.max(margem, rect.right - largura), window.innerWidth - largura - margem);
  painel.style.setProperty('--hub-notification-panel-top', `${rect.bottom + 10}px`);
  painel.style.setProperty('--hub-notification-panel-left', `${esquerda}px`);
  painel.style.setProperty('--hub-notification-panel-width', `${largura}px`);
  painel.style.right = 'auto';
}

function tratarTecladoPainelAvisosInternosHub(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    fecharPainelAvisosInternosHub();
  }
}

function abrirPainelAvisosInternosHub() {
  if (document.getElementById('hub-internal-notices-popover')) return;
  document.body.insertAdjacentHTML('beforeend', renderPainelAvisosInternosMock());
  posicionarPainelAvisosInternosHub();
  window.addEventListener('resize', posicionarPainelAvisosInternosHub);
  window.addEventListener('keydown', tratarTecladoPainelAvisosInternosHub);
}

function fecharPainelAvisosInternosHub() {
  document.getElementById('hub-internal-notices-backdrop')?.remove();
  document.getElementById('hub-internal-notices-popover')?.remove();
  window.removeEventListener('resize', posicionarPainelAvisosInternosHub);
  window.removeEventListener('keydown', tratarTecladoPainelAvisosInternosHub);
}

function hubAtualizarBuscaAoDigitar(input, atualizarValor, rerenderizar, localizarInput) {
  if (!input || typeof atualizarValor !== 'function' || typeof rerenderizar !== 'function') return;
  atualizarValor(String(input.value || ''));
  window.clearTimeout(input.__hubSearchTimer);
  const cursor = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
  input.__hubSearchTimer = window.setTimeout(() => {
    rerenderizar();
    window.requestAnimationFrame(() => {
      const campo = typeof localizarInput === 'function' ? localizarInput() : input;
      if (!campo) return;
      campo.focus({ preventScroll: true });
      campo.setSelectionRange(cursor, cursor);
    });
  }, 180);
}

function hubLimparDropdowns({ remover = false } = {}) {
  document.querySelectorAll('body > .hub-filter-dropdown-menu[data-dropdown-input-id]').forEach((menu) => {
    const trigger = document.getElementById(menu.dataset.dropdownInputId || '');
    const combo = trigger?.closest('.crm2-pf-select');
    menu.hidden = true;
    trigger?.setAttribute('aria-expanded', 'false');
    if (remover || !trigger || !combo) menu.remove();
    else combo.appendChild(menu);
  });
}

function obterMensagemApi(response, fallback) {
  const code = response?.error?.code;
  const mensagens = {
    USER_EMAIL_NOT_AVAILABLE: 'Não foi possível identificar sua Conta Google.',
    USER_NOT_REGISTERED: 'Seu usuário não está cadastrado no painel.',
    USER_INACTIVE: 'Seu usuário está inativo.',
    GESTOR_REQUIRED: 'Acesso permitido apenas para gestor.',
    INVALID_SHEET_HEADERS: 'A planilha está com cabeçalhos obrigatórios ausentes.',
    ACTION_NOT_FOUND: 'Ação não reconhecida pela API publicada.',
    CONFIG_NOT_ALLOWED: 'Esta configuração não pode ser alterada manualmente.',
    INVALID_RECORD: 'Informe os dados obrigatórios.',
    INVALID_STATUS: 'Status inválido.',
    INVALID_LINK: 'Informe os dados obrigatórios do link.',
    INVALID_URL: 'Informe uma URL começando com http:// ou https://.',
    FAVORITE_LIMIT_REACHED: 'Limite de favoritos atingido.',
    LINK_NOT_FOUND: 'Link não encontrado.',
    INVALID_PASSWORD_ITEM: 'Informe o título do acesso.',
    INVALID_LOGIN: 'Informe o usuário/login.',
    INVALID_PASSWORD: 'Informe a senha.',
    AR_PRODUCT_REQUIRED: 'Selecione um produto válido.',
    AR_PARTNER_REQUIRED: 'Selecione um parceiro válido.',
    AR_PRODUCT_WITHOUT_ID: 'Produto sem Product ID. O link não será gerado.',
    AR_PARTNER_WITHOUT_CODE: 'Parceiro sem código revendedor. O link não será gerado.',
    AR_PARTNER_INACTIVE: 'Parceiro inativo. O link não será gerado.',
    AR_TEMPLATE_MISSING: 'Templates de link AR não configurados.'
  };

  return mensagens[code] || response?.message || response?.error?.message || fallback;
}


// Funções usadas por handlers inline gerados pelo template do painel.
Object.assign(window, {
  hubRenderizarTopbarPadrao: renderHubTopbar,
  hubRenderizarSidebarPadrao: renderHubSidebar,
  hubRenderizarBreadcrumbPadrao: renderHubBreadcrumb,
  hubRenderLoading: renderHubLoading,
  navegarLogoParaHomeHub,
  hubAtualizarLayoutEspecial: atualizarLayoutHubEspecial,
  hubInicializarTabelasRedimensionaveis: initializeHubResizableTables,
  hubObterClassesLayoutPadrao: () => `${state.sidebar.collapsed ? 'is-sidebar-collapsed' : ''} ${state.sidebar.pinned ? 'is-sidebar-pinned' : ''}`.trim(),
  hubObterParceirosIndicacao: () => state.admin.parceirosIndicacao || [],
  hubCarregarParceirosIndicacao: carregarParceirosIndicacaoCompartilhado,
  hubPodeVerConfiguracoes: () => pode('admin', 'view') || pode('admin.modulos', 'view'),
  hubAtualizarContextoAcesso: atualizarContextoAcessoHub,
  hubPode: pode,
  hubAtualizarBuscaAoDigitar,
  hubLimparDropdowns,
  abrirPainelAvisosInternosHub,
  fecharPainelAvisosInternosHub,
  iniciarApp,
  abrirLink,
  abrirModalNovoLink,
  abrirModalNovoRegistro,
  abrirModalParceiroIndicacaoAdmin,
  abrirModalUsuarioAdmin,
  abrirModalSenha,
  abrirCadastroSeguradora,
  alterarStatusSeguradoraUI,
  adicionarLinhaAcessoSeguradora,
  alternarNovaSeguradora,
  alternarVisibilidadeSenhaCadastro,
  atualizarIndicadorStatusAcesso,
  digitarNomeNovaSeguradora,
  excluirSeguradoraUI,
  abrirModulo,
  abrirModalConfigurarModulosHome,
  navegarParaConfiguracaoModulosHome,
  voltarDaPaginaConfiguracaoModulosHome,
  guardarDadosUsuarioAdmin,
  abrirPermissoesUsuarioAdmin,
  abrirPermissoesPerfilAdmin,
  avancarPermissoesNovoPerfilAdmin,
  fecharPermissoesPerfilAdmin,
  fecharModalConfigurarModulosHome,
  alternarModuloMatrizAdmin,
  filtrarMatrizPermissoesAdmin,
  limparBuscaMatrizPermissoesAdmin,
  alternarCheckboxPermissaoPerfil,
  aplicarLoteModuloPermissoesPerfil,
  acionarCardModulo,
  alterarBuscaAr,
  alterarBuscaUsuariosAdmin,
  alterarBuscaPerfisAdmin,
  alterarBuscaParceirosIndicacaoAdmin,
  aplicarMascaraParceiroIndicacao,
  alternarParceiroIndicacaoSelecionadoAdmin,
  alterarStatusModuloHome,
  alterarExibicaoModuloHome,
  alterarVistaModulosHome,
  alterarPermissaoPerfilModulo,
  alterarBuscaModuloHome,
  aplicarAcaoLoteModulosHome,
  navegarParaSubmoduloHome,
  alternarColunaParceirosIndicacaoAdmin,
  alternarSeletorColunasParceirosIndicacaoAdmin,
  alternarTodosParceirosIndicacaoAdmin,
  cancelarColunasParceirosIndicacaoAdmin,
  cancelarLoteParceirosIndicacaoAdmin,
  selecionarFiltroPerfisAdmin,
  selecionarFiltroParceirosIndicacaoAdmin,
  selecionarPerfilModulosHome,
  selecionarPaginaPerfisAdmin,
  alternarTodosModulosMatrizAdmin,
  aplicarLoteGlobalPermissoesPerfil,
  salvarPermissoesPerfilAdmin,
  alterarFiltroListaProdutosAr,
  alternarFiltroGrupoListaProdutosAr,
  alterarStatusListaProdutosAr,
  alterarStatusProdutosSelecionadosAr,
  alterarRascunhoProdutoGrupoAr,
  iniciarNovoProdutoGrupoAr,
  alterarRascunhoNovoProdutoGrupoAr,
  cancelarNovoProdutoGrupoAr,
  salvarNovoProdutoGrupoAr,
  executarAcaoParceirosIndicacaoAdmin,
  alterarBuscaParceiroAr,
  alterarBuscaProdutoAr,
  alterarFiltroLinks,
  alterarBuscaSenha,
  alternarCartaoSenhas,
  filtrarGrupoSenhas,
  alternarVisibilidadeSenhaAcesso,
  copiarSenhaAcesso,
  alterarFiltroValidacoesAr,
  alterarFiltroDataValidacoesAr,
  abrirFiltrosValidacoesAr,
  fecharFiltrosValidacoesAr,
  aplicarFiltrosAvancadosValidacoesAr,
  limparFiltrosValidacoesAr,
  abrirModalLancamentoManualValidacoesAr,
  fecharModalLancamentoManualValidacoesAr,
  mascararDataDigitadaValidacoesAr,
  mascararEntradaMesBaseRepasseAr,
  alterarMapeamentoRepasseAr,
  alterarTipoColunaRepasseAr,
  adicionarCampoExtraRepasseAr,
  renomearCampoExtraRepasseAr,
  alterarPersistenciaCampoExtraRepasseAr,
  alterarFiltroProdutoAr,
  alterarFiltroSenha,
  alternarFiltrosSenhas,
  limparFiltrosSenhas,
  alternarFiltrosListaProdutosAr,
  aplicarFiltrosListaProdutosAr,
  aplicarBuscaParceirosIndicacaoAdmin,
  navegarMenuSidebarHub,
  alternarFavoritoLink,
  alternarGrupoSidebarHub,
  alternarFixacaoSidebarHub,
  alternarMenuSidebarHub,
  alterarBuscaSidebarHub,
  abrirBuscaSidebarHub,
  alternarStatusModuloAdmin,
  alternarTodasValidacoesVisiveisAr,
  ordenarPendentesValidacoesAr,
  alternarValidacaoSelecionadaAr,
  alternarProdutoListaSelecionadoAr,
  alternarChipGrupoProdutosAr,
  iniciarEdicaoMatrizProdutosAr,
  iniciarNovoGrupoMatrizProdutosAr,
  cancelarEdicaoMatrizProdutosAr,
  salvarEdicaoMatrizProdutosAr,
  alterarCampoMatrizProdutosAr,
  renomearValidadeMatrizProdutosAr,
  adicionarProdutoMatrizAr,
  removerProdutoMatrizAr,
  adicionarModeloMatrizAr,
  adicionarValidadeMatrizAr,
  removerLinhaMatrizAr,
  removerValidadeMatrizAr,
  alternarTema,
  alternarTodosGruposProdutosAr,
  atualizarBotaoToggleTodosProdutosAr,
  registrarEstadoGrupoProdutosAr,
  definirOrdenacaoGruposProdutosAr,
  abrirVisualizacaoProdutosClienteAr,
  alternarCheckboxPermissaoUsuarioGrupo,
  descartarAlteracoesPermissoesUsuarioAdmin,
  descartarAlteracoesPermissoesPerfilAdmin,
  arquivarParceiroIndicacaoAdmin,
  cancelarReciboValidacoesAr,
  marcarReciboQuitadoValidacoesAr,
  abrirConfiguracaoImpostosValidacoesAr,
  fecharConfiguracaoImpostosValidacoesAr,
  novoImpostoValidacoesAr,
  editarImpostoValidacoesAr,
  alterarCampoImpostoValidacoesAr,
  salvarImpostoValidacoesAr,
  excluirImpostoValidacoesAr,
  carregarValidacoesAr,
  alterarMesBaseRepasseAr,
  copiarLink,
  copiarEmailParceiroAr,
  copiarLinkResultadoAr,
  copiarOrcamentoAr,
  copiarSenhaTemporariaUsuarioAdmin,
  copiarVisualizacaoProdutosClienteAr,
  criarLancamentoManualValidacoesAr,
  alterarBuscaParceiroLancamentoManualValidacoesAr,
  filtrarParceirosLancamentoManualValidacoesAr,
  navegarSugestoesParceiroLancamentoManualAr,
  selecionarParceiroLancamentoManualValidacoesAr,
  fecharSugestoesParceiroLancamentoManualAr,
  editarLinkItem,
  editarParceiroIndicacaoAdmin,
  definirParceiroIndicacaoPrincipalAdmin,
  editarPerfilAdmin,
  excluirPerfilAdmin,
  excluirUsuarioAdmin,
  editarRegistroAdmin,
  editarUsuarioAdmin,
  emitirReciboValidacoesAr,
  excluirMesBaseRepasseAr,
  excluirSenhaItem,
  fecharVisualizacaoProdutosClienteAr,
  fecharModalNovoLink,
  fecharModalNovoRegistro,
  fecharModalParceiroIndicacaoAdmin,
  fecharModalSenha,
  fecharCadastroSeguradora,
  fecharPermissoesUsuarioAdmin,
  fecharReciboValidacoesAr,
  filtrarAdmin,
  entrarNoHub,
  concluirTrocaSenhaObrigatoria,
  iniciarEdicaoGrupoProdutosAr,
  gerarSenhaTemporariaUsuarioAdmin,
  gerarLinksAr,
  importarRepasseValidacoesAr,
  limparImportacaoRepasseAr,
  limparFiltrosListaProdutosAr,
  limparSelecaoValidacoesAr,
  limparProdutosListaSelecionadosAr,
  cancelarEdicaoGrupoProdutosAr,
  executarLoteArquivarParceirosIndicacaoAdmin,
  executarLoteStatusParceirosIndicacaoAdmin,
  navegarHome,
  navegarParaModulo,
  navegarParaRota,
  arrastarArquivoRepasseAr,
  sairArrasteArquivoRepasseAr,
  soltarArquivoRepasseAr,
  processarArquivoRepasseAr,
  renderDashboard,
  restaurarCoresPadrao,
  restaurarColunasParceirosIndicacaoAdmin,
  moverColunaParceirosIndicacaoAdmin,
  sair,
  salvarConfigAdmin,
  salvarConfigModulosHome,
  descartarAlteracoesModulosHome,
  salvarLinkItem,
  excluirLinkItem,
  salvarParceiroIndicacaoAdmin,
  salvarRascunhoColunasParceirosIndicacaoAdmin,
  salvarPermissoesUsuarioAdmin,
  salvarPerfilAdmin,
  salvarEdicaoGrupoProdutosAr,
  salvarNovoPerfilComPermissoesAdmin,
  salvarRegistroAdmin,
  salvarSenhaItem,
  salvarCadastroSeguradora,
  removerLinhaAcessoSeguradora,
  renomearSeguradoraUI,
  salvarUsuarioAdmin,
  carregarLogsIntegracoesAdmin,
  alterarFiltroLogsIntegracoesAdmin,
  abrirDropdownLogsAdmin,
  selecionarDropdownLogsAdmin,
  selecionarPaginaLogsIntegracoesAdmin,
  abrirDetalheLogIntegracaoAdmin,
  fecharDetalheLogIntegracaoAdmin,
  abrirCadastroClienteCrmAr,
  aplicarFiltrosCrmAr,
  cancelarCadastroClienteCrmAr,
  limparFiltrosCrmAr,
  atualizarFiltroCrmAr,
  salvarCadastroClienteCrmAr,
  selecionarFiltroUsuariosAdmin,
  selecionarPaginaUsuariosAdmin,
  selecionarAbaAdmin,
  selecionarAbaAr,
  navegarParaCrm2Cadastro,
  selecionarPaginaCrmAr,
  sincronizarCrmAr,
  sincronizarCadastroCrmAr,
  abrirPedidosRelacionadosCrmAr,
  fecharPedidosRelacionadosCrmAr,
  criarComentarioDetalheCrmAr,
  aoDigitarComentarioCrmAr,
  selecionarMencaoComentarioCrmAr,
  formatarTextoComentarioCrmAr,
  acionarAtalhoComentarioCrmAr,
  iniciarRedimensionamentoComentarioCrmAr,
  responderComentarioDetalheCrmAr,
  enviarRespostaComentarioCrmAr,
  reenviarComentarioPendenteCrmAr,
  cancelarRespostaComentarioCrmAr,
  alternarMenuReacoesCrmAr,
  alternarReacaoComentarioCrmAr,
  editarComentarioDetalheCrmAr,
  excluirComentarioDetalheCrmAr,
  adicionarAnexoDetalheCrmAr,
  alternarVisualizacaoAnexosCrmAr,
  editarCamposCrmAr,
  marcarAlteracaoCamposCrmAr,
  avancarStatusCrmAr,
  abrirDropdownCrmAr,
  filtrarDropdownCrmAr,
  selecionarDropdownCrmAr,
  cancelarEdicaoCamposCrmAr,
  salvarCamposCrmAr,
  visualizarCrmAr,
  fecharVisualizacaoCrmAr,
  selecionarAbaSenhas,
  selecionarSubabaValidacoesAr,
  alterarFiltroRecibosValidacoesAr,
  aplicarFiltrosRecibosValidacoesAr,
  limparFiltrosRecibosValidacoesAr,
  alterarStatusFiltroRecibosValidacoesAr,
  selecionarParceiroAr,
  selecionarProdutoAr,
  selecionarProdutoCompletoAr,
  selecionarSugestaoProdutoAr,
  aplicarLoteGlobalPermissoesUsuario,
  aplicarLoteModuloPermissoesUsuario,
  visualizarParceiroIndicacaoAdmin,
  voltarEtapaModalUsuarioAdmin,
  voltarEtapaModalPerfilAdmin,
  visualizarReciboValidacoesAr
});

document.addEventListener('click', event => {
  if (!state.sidebar.floatingGroupId) return;
  if (event.target?.closest?.('.hub-sidebar')) return;

  fecharPainelFlutuanteSidebarHub();
}, true);

document.addEventListener('click', fecharMenusAoClicarForaHub);

function focarModalParceiroIndicacaoAdmin() {
  window.requestAnimationFrame(() => {
    const modal = document.querySelector('[data-partner-modal]');
    modal?.querySelector('.partner-modal-tab, input:not([disabled]), select:not([disabled]):not(.hub-native-select-native), textarea:not([disabled]), button:not([disabled])')?.focus();
  });
}

function obterElementosFocaveisModalParceiro(modal) {
  return Array.from(modal?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]):not(.hub-native-select-native), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') || [])
    .filter(item => item.offsetParent !== null);
}

document.addEventListener('click', event => {
  const tab = event.target?.closest?.('[data-partner-tab]');
  if (!tab) return;

  const modal = tab.closest('[data-partner-modal]');
  if (!modal) return;

  const aba = tab.dataset.partnerTab || '';
  modal.querySelectorAll('[data-partner-tab]').forEach(item => {
    const ativo = item === tab;
    item.classList.toggle('is-active', ativo);
    item.setAttribute('aria-selected', ativo ? 'true' : 'false');
    item.tabIndex = ativo ? 0 : -1;
  });
  modal.querySelectorAll('[data-partner-tab-panel]').forEach(panel => {
    panel.hidden = panel.dataset.partnerTabPanel !== aba;
  });
  if (state.admin.parceiroModal?.aberto) {
    state.admin.parceiroModal.aba = aba;
  }
});

document.addEventListener('keydown', event => {
  const modal = document.querySelector('[data-partner-modal]');
  if (!modal || event.defaultPrevented || document.querySelector('.hub-vidro-operacional .tm-panel')) return;

  const tab = event.target?.closest?.('[data-partner-tab]');
  if (tab && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    const tabs = Array.from(modal.querySelectorAll('[data-partner-tab]'));
    const indice = tabs.indexOf(tab);
    let proximo = indice;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') proximo = (indice + 1) % tabs.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') proximo = (indice - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') proximo = 0;
    if (event.key === 'End') proximo = tabs.length - 1;
    event.preventDefault();
    tabs[proximo]?.focus();
    tabs[proximo]?.click();
    return;
  }

  if (event.key === 'Escape') {
    event.preventDefault();
    fecharModalParceiroIndicacaoAdmin();
    return;
  }

  if (event.key !== 'Tab') return;

  const focaveis = obterElementosFocaveisModalParceiro(modal);
  if (!focaveis.length) {
    event.preventDefault();
    modal.focus();
    return;
  }

  const primeiro = focaveis[0];
  const ultimo = focaveis[focaveis.length - 1];
  if (event.shiftKey && document.activeElement === primeiro) {
    event.preventDefault();
    ultimo.focus();
  } else if (!event.shiftKey && document.activeElement === ultimo) {
    event.preventDefault();
    primeiro.focus();
  }
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;

  event.preventDefault();
  if (state.sidebar.floatingGroupId) {
    fecharPainelFlutuanteSidebarHub();
  }

  if (!state.sidebar.collapsed && !state.sidebar.pinned) {
    state.sidebar.collapsed = true;
    state.sidebar.floatingGroupId = '';
    renderizarRotaAtual();
    window.requestAnimationFrame(() => document.querySelector('.hub-mobile-menu-toggle')?.focus());
  }
});

document.addEventListener('keydown', event => {
  if (!event.ctrlKey || event.altKey || event.metaKey) return;
  const match = window.location.pathname.match(/\/painel-ar\/(201|202|203|204|205|206)(?:\/|$)/);
  if (!match) return;
  const target = event.target;
  const isTextEntry = target?.matches?.('input, textarea, select, [contenteditable="true"]');
  const key = String(event.key || '').toLowerCase();
  if (key === 'e') {
    if (isTextEntry) return;
    const editButtons = Array.from(document.querySelectorAll('button:not([disabled])')).filter((button) => {
      if (button.offsetParent === null) return false;
      const label = String(button.textContent || '').trim().toLowerCase();
      return ['editar', 'editar cadastro', 'nova versão'].includes(label);
    });
    if (editButtons.length !== 1) return;
    event.preventDefault();
    editButtons[0].click();
    return;
  }
  if (key !== 's') return;
  const saveButtons = Array.from(document.querySelectorAll('button[type="submit"]:not([disabled]), button.save-btn:not([disabled])')).filter((button) => {
    if (button.offsetParent === null) return false;
    return String(button.textContent || '').trim().toLowerCase().startsWith('salvar');
  });
  if (saveButtons.length !== 1) return;
  event.preventDefault();
  saveButtons[0].click();
});

