import { atualizarProdutosGrupoAR, atualizarStatusProdutosAR, carregarDadosAR, carregarProdutosARPorStatus, criarProdutoAR, gerarLinksAR, salvarGrupoProdutosAR } from './services/arService.js';
import { adicionarAnexoCrmAr, alternarReacaoComentarioCrmAr, atualizarComentarioCrmAr, atualizarTarefaCrmAr, carregarAtividadeCrmAr, carregarDadosCrmAr, carregarOpcoesCadastroCrmAr, carregarPedidosRelacionadosCrmAr, criarClienteCrmAr, criarComentarioCrmAr, excluirComentarioCrmAr, responderComentarioCrmAr, sincronizarCrmAr, sincronizarPendenciaCrmAr } from './services/arCrmService.js';
import {
  cancelarReciboAR,
  carregarDadosValidacoesAR,
  criarValidacaoManual,
  emitirReciboAR,
  excluirImportacaoRepasseAR,
  excluirImpostoReciboAR,
  importarRepasseAR,
  marcarReciboQuitadoAR,
  listarParceirosLancamentoManualAR,
  listarImpostosReciboAR,
  salvarImpostoReciboAR,
  verificarImportacaoRepasseAR
} from './services/arValidacoesService.js';
import {
  carregarAdminData,
  listarPerfisAdmin,
  listarModulosAdmin,
  listarConfiguracaoModulosHomeAdmin,
  obterParceiroIndicacaoAdmin,
  obterDadosPagamentoParceiroPorCodigoAdmin,
  listarPermissoesAdmin,
  listarPermissoesUsuarioAdmin,
  listarParceirosIndicacaoAdmin,
  listarRegistrosAdmin,
  listarLogsIntegracoesAdmin,
  salvarParceiroIndicacaoAdmin,
  definirParceiroIndicacaoPrincipalAdmin,
  arquivarParceiroIndicacaoAdmin,
  atualizarStatusParceirosIndicacaoAdmin,
  arquivarParceirosIndicacaoAdminLote,
  excluirPerfilAdmin,
  listarUsuariosAdmin,
  excluirUsuarioAdmin,
  salvarSenhaTemporariaUsuarioAdmin,
  restaurarCoresPadrao,
  salvarConfig,
  salvarPerfilAdmin,
  salvarPermissaoPerfilAdmin,
  salvarPermissoesPerfilAdminLote,
  salvarPermissaoUsuarioAdmin,
  salvarPermissoesUsuarioAdminLote,
  salvarRegistroAdmin,
  salvarUsuarioAdmin,
  salvarStatusModuloAdmin,
  salvarTemaUsuario,
  salvarVisibilidadeModulosHomeAdmin,
  salvarConfiguracaoSubmodulosHomeAdmin
} from './services/adminService.js';
import { carregarDadosIniciaisSupabase, salvarPreferenciasHome } from './services/hubService.js';
import {
  alternarFavoritoLink,
  carregarLinksData,
  salvarLinkItem,
  excluirLinkItem
} from './services/linksService.js';
import {
  carregarPasswordsData,
  alterarStatusSeguradora,
  criarAcessosSeguradora,
  excluirSeguradora,
  excluirPasswordItem,
  renomearSeguradora,
  salvarPasswordItem
} from './services/passwordService.js';
import { isSupabaseConfigured } from './supabaseClient.js';
import { reconhecerPrecosPlanoComOpenAI } from './services/openaiPlanPriceOcrService.js';
import {
  createConsultoria360Atendimento,
  addConsultoria360Event,
  deleteConsultoria360Atendimento,
  getConsultoria360Atendimento,
  getConsultoria360Dashboard,
  listConsultoria360Clients,
  listConsultoria360Companies,
  saveConsultoria360Dimensioning,
  saveConsultoria360Opportunity,
  saveConsultoria360Proposal,
  saveConsultoria360Responses,
  updateConsultoria360Atendimento
} from './services/consultoria360Service.js';
import {
  getSimuladorSaudeCatalog,
  getLatestSimuladorSaudeQuote,
  getRecentSimuladorSaudeQuotes,
  getSimuladorSaudeQuoteById,
  getSimuladorSaudeBrokerBranding,
  saveSimuladorSaudeQuote,
  setSimuladorSaudeQuoteStatus,
  deleteSimuladorSaudeQuote,
  saveSimuladorSaudeOperator,
  saveSimuladorSaudePlan,
  deleteSimuladorSaudePlan,
  setSimuladorSaudePlanStatus,
  saveSimuladorSaudeTable,
  deleteSimuladorSaudeTable,
  setSimuladorSaudeTableStatus
} from './services/simuladorSaudeService.js';

const ACOES_QUE_INVALIDAM_ACESSO = new Set([
  'saveAdminUser',
  'deleteAdminUser',
  'saveAdminProfile',
  'deleteAdminProfile',
  'saveAdminProfilePermission',
  'saveAdminProfilePermissionsBatch',
  'saveAdminUserPermission',
  'saveAdminUserPermissionsBatch'
]);

function solicitarAtualizacaoContextoAcesso(action, payload) {
  if (!ACOES_QUE_INVALIDAM_ACESSO.has(action) || typeof window === 'undefined') return;

  window.dispatchEvent(new CustomEvent('hubAccessContextRefreshRequested', {
    detail: {
      motivo: action,
      alvoId: payload?.usuario_id || payload?.perfil_id || payload?.id || ''
    }
  }));
}

async function testarConexaoSupabase() {
  try {
    const dados = await carregarDadosAR();
    console.info('Teste Supabase produtos_ar:', dados.produtos.slice(0, 5));
  } catch (erro) {
    console.error('Erro no teste inicial do Supabase:', erro);
  }
}

if (isSupabaseConfigured) {
  testarConexaoSupabase();
}

export async function chamarApi(action, payload = {}) {
  try {
    if (action === 'getInitialData') {
      const dados = await carregarDadosIniciaisSupabase();
      return { ok: true, data: dados };
    }

    if (action === 'getArData') {
      const dados = await carregarDadosAR();
      return { ok: true, data: dados };
    }

    if (action === 'getArProductsByStatus') {
      const produtos = await carregarProdutosARPorStatus(payload.status);
      return { ok: true, data: { produtos } };
    }

    if (action === 'getArCrmData') {
      const dados = await carregarDadosCrmAr(payload.pagina, payload.limite);
      return { ok: true, data: dados };
    }

    if (action === 'getConsultoria360Dashboard') return { ok: true, data: await getConsultoria360Dashboard(payload.empresaId) };
    if (action === 'getConsultoria360Atendimento') return { ok: true, data: await getConsultoria360Atendimento(payload.id, payload.empresaId) };
    if (action === 'listConsultoria360Clients') return { ok: true, data: await listConsultoria360Clients(payload.empresaId, payload.search) };
    if (action === 'listConsultoria360Companies') return { ok: true, data: await listConsultoria360Companies() };
    if (action === 'createConsultoria360Atendimento') return { ok: true, data: await createConsultoria360Atendimento(payload) };
    if (action === 'updateConsultoria360Atendimento') return { ok: true, data: await updateConsultoria360Atendimento(payload) };
    if (action === 'saveConsultoria360Responses') return { ok: true, data: await saveConsultoria360Responses(payload) };
    if (action === 'saveConsultoria360Dimensioning') return { ok: true, data: await saveConsultoria360Dimensioning(payload) };
    if (action === 'saveConsultoria360Proposal') return { ok: true, data: await saveConsultoria360Proposal(payload) };
    if (action === 'saveConsultoria360Opportunity') return { ok: true, data: await saveConsultoria360Opportunity(payload) };
    if (action === 'addConsultoria360Event') return { ok: true, data: await addConsultoria360Event(payload) };
    if (action === 'deleteConsultoria360Atendimento') return { ok: true, data: await deleteConsultoria360Atendimento(payload.id, payload.empresaId) };
    if (action === 'getSimuladorSaudeCatalog') return { ok: true, data: await getSimuladorSaudeCatalog() };
    if (action === 'getLatestSimuladorSaudeQuote') return { ok: true, data: await getLatestSimuladorSaudeQuote() };
    if (action === 'getRecentSimuladorSaudeQuotes') return { ok: true, data: await getRecentSimuladorSaudeQuotes(payload.limit) };
    if (action === 'getSimuladorSaudeQuoteById') return { ok: true, data: await getSimuladorSaudeQuoteById(payload.id) };
    if (action === 'saveSimuladorSaudeQuote') return { ok: true, data: await saveSimuladorSaudeQuote(payload) };
    if (action === 'setSimuladorSaudeQuoteStatus') return { ok: true, data: await setSimuladorSaudeQuoteStatus(payload.id, payload.status) };
    if (action === 'deleteSimuladorSaudeQuote') return { ok: true, data: await deleteSimuladorSaudeQuote(payload.id) };
    if (action === 'saveSimuladorSaudeOperator') return { ok: true, data: await saveSimuladorSaudeOperator(payload) };
    if (action === 'saveSimuladorSaudePlan') return { ok: true, data: await saveSimuladorSaudePlan(payload) };
    if (action === 'deleteSimuladorSaudePlan') return { ok: true, data: await deleteSimuladorSaudePlan(payload.id) };
    if (action === 'setSimuladorSaudePlanStatus') return { ok: true, data: await setSimuladorSaudePlanStatus(payload.id, payload.status) };
    if (action === 'getSimuladorSaudeBrokerBranding') return { ok: true, data: await getSimuladorSaudeBrokerBranding() };
    if (action === 'recognizeManualPlanPrices') return { ok: true, data: await reconhecerPrecosPlanoComOpenAI(payload) };
    if (action === 'saveSimuladorSaudeTable') return { ok: true, data: await saveSimuladorSaudeTable(payload) };
    if (action === 'deleteSimuladorSaudeTable') return { ok: true, data: await deleteSimuladorSaudeTable(payload.id) };
    if (action === 'setSimuladorSaudeTableStatus') return { ok: true, data: await setSimuladorSaudeTableStatus(payload.id, payload.status) };

    if (action === 'getArCrmFormOptions') {
      const dados = await carregarOpcoesCadastroCrmAr();
      return { ok: true, data: dados };
    }

    if (action === 'syncArCrm') {
      const dados = await sincronizarCrmAr();
      return { ok: true, data: dados };
    }

    if (action === 'syncPendingArCrm') {
      const dados = await sincronizarPendenciaCrmAr(payload.itemId);
      return { ok: true, data: dados };
    }

    if (action === 'createArCrmClient') {
      const dados = await criarClienteCrmAr(payload.cliente || payload);
      return { ok: true, data: dados };
    }

    if (action === 'updateArCrmTask') {
      const dados = await atualizarTarefaCrmAr(payload.taskId, payload.itemId, payload.changes);
      return { ok: true, data: dados };
    }

    if (action === 'getArCrmRelated') {
      const dados = await carregarPedidosRelacionadosCrmAr(payload.cpf);
      return { ok: true, data: dados };
    }

    if (action === 'getArCrmActivity') return { ok: true, data: await carregarAtividadeCrmAr(payload.taskId, payload.itemId) };
    if (action === 'createArCrmComment') return { ok: true, data: await criarComentarioCrmAr(payload.taskId, payload.commentText, payload.mentions) };
    if (action === 'replyArCrmComment') return { ok: true, data: await responderComentarioCrmAr(payload.taskId, payload.commentId, payload.commentText, payload.mentions) };
    if (action === 'toggleArCrmReaction') return { ok: true, data: await alternarReacaoComentarioCrmAr(payload.taskId, payload.commentId, payload.emoji) };
    if (action === 'updateArCrmComment') return { ok: true, data: await atualizarComentarioCrmAr(payload.taskId, payload.commentId, payload.commentText) };
    if (action === 'deleteArCrmComment') return { ok: true, data: await excluirComentarioCrmAr(payload.taskId, payload.commentId) };
    if (action === 'addArCrmAttachment') return { ok: true, data: await adicionarAnexoCrmAr(payload.taskId, payload.file) };

    if (action === 'generateArLinks') {
      const resultado = await gerarLinksAR(payload);
      return { ok: true, data: resultado };
    }

    if (action === 'updateArProductsGroup') {
      const resultado = await atualizarProdutosGrupoAR(payload);
      return { ok: true, data: resultado };
    }

    if (action === 'saveArProductGroup') {
      const resultado = await salvarGrupoProdutosAR(payload);
      return { ok: true, data: resultado };
    }

    if (action === 'updateArProductsStatus') {
      const resultado = await atualizarStatusProdutosAR(payload.produtoIds, payload.status);
      return { ok: true, data: resultado };
    }

    if (action === 'createArProduct') {
      const resultado = await criarProdutoAR(payload);
      return { ok: true, data: resultado };
    }

    if (action === 'getArValidacoesData') {
      const dados = await carregarDadosValidacoesAR(payload);
      return { ok: true, data: dados };
    }

    if (action === 'getArManualPartners') {
      return { ok: true, data: await listarParceirosLancamentoManualAR() };
    }

    if (action === 'getArImpostosRecibo') {
      return { ok: true, data: await listarImpostosReciboAR() };
    }

    if (action === 'saveArImpostoRecibo') {
      return { ok: true, data: await salvarImpostoReciboAR(payload) };
    }

    if (action === 'deleteArImpostoRecibo') {
      return { ok: true, data: await excluirImpostoReciboAR(payload) };
    }

    if (action === 'createArValidacaoManual') {
      const dados = await criarValidacaoManual(payload);
      return { ok: true, data: dados };
    }

    if (action === 'checkArRepasseImportado') {
      const dados = await verificarImportacaoRepasseAR(payload);
      return { ok: true, data: dados };
    }

    if (action === 'importArRepasse') {
      const dados = await importarRepasseAR(payload);
      return { ok: true, data: dados };
    }

    if (action === 'deleteArRepasseImportado') {
      const dados = await excluirImportacaoRepasseAR(payload);
      return { ok: true, data: dados };
    }

    if (action === 'emitirArRecibo') {
      const dados = await emitirReciboAR(payload);
      return { ok: true, data: dados };
    }

    if (action === 'cancelarArRecibo') {
      const dados = await cancelarReciboAR(payload);
      return { ok: true, data: dados };
    }

    if (action === 'markArReceiptPaid') {
      const dados = await marcarReciboQuitadoAR(payload);
      return { ok: true, data: dados };
    }

    const acoes = {
      getAdminData: () => carregarAdminData(),
      listAdminModules: () => listarModulosAdmin(),
      listHomeModuleSettings: () => listarConfiguracaoModulosHomeAdmin(),
      listAdminUsers: () => listarUsuariosAdmin(),
      listAdminProfiles: () => listarPerfisAdmin(),
      listAdminPartners: () => listarParceirosIndicacaoAdmin(),
      getAdminPartner: () => obterParceiroIndicacaoAdmin(payload),
      getAdminPartnerPaymentDetailsByCode: () => obterDadosPagamentoParceiroPorCodigoAdmin(payload),
      saveAdminPartner: () => salvarParceiroIndicacaoAdmin(payload),
      setAdminPartnerCodePrincipal: () => definirParceiroIndicacaoPrincipalAdmin(payload),
      archiveAdminPartner: () => arquivarParceiroIndicacaoAdmin(payload),
      updateAdminPartnersStatusBatch: () => atualizarStatusParceirosIndicacaoAdmin(payload),
      archiveAdminPartnersBatch: () => arquivarParceirosIndicacaoAdminLote(payload),
      listAdminPermissions: () => listarPermissoesAdmin(),
      listAdminUserPermissions: () => listarPermissoesUsuarioAdmin(payload),
      saveHomeModuleProfilePermissionsBatch: () => salvarPermissoesPerfilAdminLote(payload),
      listAdminRecords: () => listarRegistrosAdmin(payload),
      listAdminIntegrationLogs: () => listarLogsIntegracoesAdmin(payload),
      saveAdminUser: () => salvarUsuarioAdmin(payload),
      deleteAdminUser: () => excluirUsuarioAdmin(payload),
      setAdminUserPassword: () => salvarSenhaTemporariaUsuarioAdmin(payload),
      saveAdminProfile: () => salvarPerfilAdmin(payload),
      deleteAdminProfile: () => excluirPerfilAdmin(payload),
      saveAdminProfilePermission: () => salvarPermissaoPerfilAdmin(payload),
      saveAdminProfilePermissionsBatch: () => salvarPermissoesPerfilAdminLote(payload),
      saveAdminUserPermission: () => salvarPermissaoUsuarioAdmin(payload),
      saveAdminUserPermissionsBatch: () => salvarPermissoesUsuarioAdminLote(payload),
      saveAdminRecord: () => salvarRegistroAdmin(payload),
      updateAdminModuleStatus: () => salvarStatusModuloAdmin(payload),
      saveAdminModuleHomeVisibilityBatch: () => salvarVisibilidadeModulosHomeAdmin(payload),
      saveHomeSubmodulesBatch: () => salvarConfiguracaoSubmodulosHomeAdmin(payload),
      saveConfig: () => salvarConfig(payload),
      restoreDefaultColors: () => restaurarCoresPadrao(),
      saveUserTheme: () => salvarTemaUsuario(payload),
      saveHomePreferences: () => salvarPreferenciasHome(payload),
      getLinksData: () => carregarLinksData(payload),
      saveLinkItem: () => salvarLinkItem(payload),
      deleteLinkItem: () => excluirLinkItem(payload),
      toggleFavoriteLink: () => alternarFavoritoLink(payload),
      getPasswordsData: () => carregarPasswordsData(payload),
      deletePasswordItem: () => excluirPasswordItem(payload),
      savePasswordItem: () => salvarPasswordItem(payload),
      createInsurerAccesses: () => criarAcessosSeguradora(payload),
      setInsurerStatus: () => alterarStatusSeguradora(payload),
      renameInsurer: () => renomearSeguradora(payload),
      deleteInsurer: () => excluirSeguradora(payload)
    };

    if (!acoes[action]) {
      return {
        ok: false,
        message: `Ação ${action} não foi implementada no Supabase.`
      };
    }

    const dados = await acoes[action]();
    solicitarAtualizacaoContextoAcesso(action, payload);
    return { ok: true, data: dados };
  } catch (erro) {
    console.error(`Erro ao executar ação ${action}:`, erro);
    return {
      ok: false,
      message: erro.message || `Erro ao executar ação ${action}.`
    };
  }
}
