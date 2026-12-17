import { exigirSupabaseConfigurado } from '../supabaseClient.js';
import { HOME_SUBMODULES, obterSubmodulosHomeConfigurados } from '../homeSubmodules.js';
import {
  canAccessModule,
  montarPermissoesLegadas,
  normalizarPermissoes
} from './permissionService.js';

const DEFAULT_CONFIG = {
  nome_sistema: 'PAINEL TRANSMARES',
  subtitulo_sistema: 'Central operacional da Transmares Corretora de Seguros',
  cor_principal: '#294895',
  cor_secundaria: '#1F3676',
  cor_destaque: '#16A34A',
  modo_visual_padrao: 'claro',
  limite_favoritos: 5,
  limite_avisos: 3,
  janela_aniversarios_dias: 30,
  limite_aniversariantes: 25,
  retencao_historico_meses: 6
};

const DEFAULT_CARDS = [
  { id: 'links-corretora', titulo: 'Links Corretora' },
  { id: 'links-ar', titulo: 'Links AR' },
  { id: 'links-gestao', titulo: 'Links Gestão' },
  { id: 'central-senhas', titulo: 'Central de Senhas' },
  { id: 'painel-ar', titulo: 'Painel AR' },
  { id: 'administracao', titulo: 'Administração' }
];

function normalizarStatus(status) {
  return String(status || '').trim().toLowerCase();
}

function ordenarPorCampo(lista, campo) {
  return [...lista].sort((a, b) => {
    const valorA = a?.[campo] ?? '';
    const valorB = b?.[campo] ?? '';
    return String(valorA).localeCompare(String(valorB), 'pt-BR');
  });
}

async function selecionarTabelaOpcional(nomeTabela, consulta) {
  const supabase = exigirSupabaseConfigurado();
  let query = supabase.from(nomeTabela).select('*');

  if (consulta) {
    query = consulta(query);
  }

  const { data, error } = await query;

  if (error) {
    const tabelaNaoExiste = error.code === 'PGRST205' || /Could not find the table/i.test(error.message || '');

    if (tabelaNaoExiste) {
      console.warn(`Tabela opcional não encontrada no Supabase: ${nomeTabela}`);
      return [];
    }

    console.warn(`Dados não carregados da tabela ${nomeTabela}:`, error);
    return [];
  }

  return data || [];
}

async function selecionarTabelaObrigatoria(nomeTabela, consulta) {
  const supabase = exigirSupabaseConfigurado();
  let query = supabase.from(nomeTabela).select('*');

  if (consulta) {
    query = consulta(query);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message || `Não foi possível carregar a tabela ${nomeTabela}.`);
  }

  return data || [];
}

function normalizarConfiguracoes(registros) {
  if (!Array.isArray(registros) || !registros.length) {
    return { ...DEFAULT_CONFIG };
  }

  const config = { ...DEFAULT_CONFIG };

  registros.forEach(item => {
    const chave = item.chave || item.key || item.nome;

    if (!chave) return;

    config[chave] = item.valor ?? item.value ?? item.conteudo ?? '';
  });

  return config;
}

function normalizarPerfil(usuarioEncontrado, perfis) {
  const perfil = perfis.find(item => item.id === usuarioEncontrado.perfil_id) || {};
  const nomePerfil = String(perfil.nome || usuarioEncontrado.perfil || usuarioEncontrado.role || 'usuario').toLowerCase();
  const nivelPerfil = Number(perfil.nivel || usuarioEncontrado.perfil_nivel || 0);

  if (nomePerfil === 'admin' || nomePerfil === 'gestor' || nivelPerfil >= 100) {
    return 'gestor';
  }

  return nomePerfil || 'usuario';
}

function normalizarUsuario(registros, authUser, perfis = [], grupos = []) {
  const emailAuth = authUser?.email || '';
  const authUserId = authUser?.id || '';

  if (!authUser || !emailAuth) {
    throw new Error('Sessão inválida. Entre novamente.');
  }

  const usuarioEncontrado = registros.find(item => {
    if (authUserId && item.auth_user_id === authUserId) {
      return true;
    }

    const email = item.email || item.e_mail || item.login || '';
    return emailAuth && String(email).toLowerCase() === emailAuth.toLowerCase();
  });

  if (!usuarioEncontrado) {
    throw new Error('Seu usuário não está cadastrado no painel.');
  }

  if (normalizarStatus(usuarioEncontrado.status || 'ativo') !== 'ativo') {
    throw new Error('Seu usuário está inativo.');
  }

  const grupo = grupos.find(item => item.id === usuarioEncontrado.grupo_id) || {};

  return {
    id: usuarioEncontrado.id || authUser.id,
    nome: usuarioEncontrado.nome || usuarioEncontrado.nome_completo || authUser.user_metadata?.name || emailAuth,
    email: usuarioEncontrado.email || emailAuth,
    perfil: normalizarPerfil(usuarioEncontrado, perfis),
    perfil_nome: perfis.find(item => item.id === usuarioEncontrado.perfil_id)?.nome || '',
    grupo: grupo.nome || '',
    status: usuarioEncontrado.status || 'ativo',
    trocar_senha_proximo_acesso: usuarioEncontrado.trocar_senha_proximo_acesso === true,
    telefone: usuarioEncontrado.telefone || '',
    preferencia_modo_visual: usuarioEncontrado.preferencia_modo_visual || usuarioEncontrado.modo_visual || ''
  };
}

function obterDadosItem(item) {
  return item?.dados && typeof item.dados === 'object' ? item.dados : {};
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

function deveExibirModuloNaHome(item) {
  const dados = obterDadosItem(item);
  const visibilidade = dados.exibir_home;
  const ocultoNaHome = visibilidade === false || String(visibilidade).trim().toLowerCase() === 'false';

  return normalizarStatus(item.status || 'ativo') !== 'inativo' && !ocultoNaHome;
}

function normalizarCards(registros, usuario, permissoes, incluir = deveExibirModuloNaHome) {
  const idsLinksLegados = new Set(['links-corretora', 'links-ar', 'links-gestao']);
  const ativos = registros
    .filter(incluir)
    .filter(item => !idsLinksLegados.has(normalizarSlugModulo(item.slug || item.modulo_id || item.id_modulo || item.titulo || item.id)));
  const cards = ativos
    .map(item => {
      const dados = obterDadosItem(item);
      const ordem = Number(dados.ordem);
      const slugFonte = dados.slug || dados.modulo_id || item.slug || item.id_modulo || item.modulo_id || item.titulo || item.nome || item.label || item.id;

      return {
        id: normalizarSlugModulo(slugFonte),
        titulo: item.titulo || item.nome || item.label,
        ordem: Number.isFinite(ordem) ? ordem : 9999
      };
    })
    .filter(item => item.id && item.titulo);
  cards.sort((a, b) => {
    if (a.ordem !== b.ordem) {
      return a.ordem - b.ordem;
    }

    return String(a.titulo || '').localeCompare(String(b.titulo || ''), 'pt-BR');
  });

  const lista = registros.length ? cards : DEFAULT_CARDS;

  if (usuario?.perfil === 'gestor') {
    return lista
      .map(({ ordem, ...card }) => card)
      .filter(card => canAccessModule(permissoes, card.id));
  }

  return lista
    .filter(card => card.id !== 'administracao')
    .filter(card => canAccessModule(permissoes, card.id))
    .map(({ ordem, ...card }) => card);
}

function normalizarConfiguracaoModulosHome(registros = []) {
  const modulos = registros
    .filter(item => obterTipoItem(item) === 'modulo')
    .map(item => {
      const dados = obterDadosItem(item);
      const slugFonte = dados.slug || dados.modulo_id || item.slug || item.id_modulo || item.modulo_id || item.titulo || item.nome || item.label || item.id;
      const slug = normalizarSlugModulo(slugFonte);
      const visibilidade = dados.exibir_home;

      return {
        id: item.id,
        slug,
        status: normalizarStatus(item.status || 'ativo') === 'inativo' ? 'inativo' : 'ativo',
        exibir_home: !(visibilidade === false || String(visibilidade).toLowerCase() === 'false')
      };
    })
    .filter(item => item.slug);

  if (!modulos.length) {
    return DEFAULT_CARDS.map(item => ({ id: item.id, slug: item.id, status: 'ativo', exibir_home: true }));
  }

  return modulos;
}

function normalizarAvisos(registros, limite) {
  return ordenarPorCampo(registros, 'titulo')
    .filter(item => normalizarStatus(item.status || 'ativo') !== 'inativo')
    .slice(0, Number(limite) || DEFAULT_CONFIG.limite_avisos)
    .map(item => ({
      id: item.id,
      titulo: item.titulo || item.nome || 'Aviso',
      mensagem: item.mensagem || item.descricao || item.texto || ''
    }));
}

function calcularDiasAteAniversario(dataNascimento) {
  if (!dataNascimento) return null;

  const data = new Date(`${dataNascimento}T00:00:00`);

  if (Number.isNaN(data.getTime())) return null;

  const hoje = new Date();
  const aniversario = new Date(hoje.getFullYear(), data.getMonth(), data.getDate());
  aniversario.setHours(0, 0, 0, 0);

  const hojeInicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  if (aniversario < hojeInicio) {
    aniversario.setFullYear(hoje.getFullYear() + 1);
  }

  return Math.round((aniversario - hojeInicio) / 86400000);
}

function normalizarAniversariantes(registros, { limite, janelaDias } = {}) {
  const limiteNumerico = Number(limite) || DEFAULT_CONFIG.limite_aniversariantes;
  const janelaNumerica = Number(janelaDias) || DEFAULT_CONFIG.janela_aniversarios_dias;

  return registros
    .filter(item => !['inativo', 'arquivado'].includes(normalizarStatus(item.status || 'ativo')))
    .map(item => {
      const dataAniversario = item.data_aniversario || item.data_nascimento || '';

      return {
        id: item.id,
        nome: item.nome_completo || item.nome || '',
        data: dataAniversario,
        dias_ate: calcularDiasAteAniversario(dataAniversario),
        origem: item.origem_cadastro || (item.data_aniversario ? 'parceiros_indicacao' : 'aniversarios')
      };
    })
    .filter(item => item.nome && item.dias_ate !== null && item.dias_ate <= janelaNumerica)
    .sort((a, b) => a.dias_ate - b.dias_ate)
    .slice(0, limiteNumerico);
}

function normalizarFavoritos(registros, limite) {
  return registros
    .filter(item => normalizarStatus(item.status || 'ativo') !== 'inativo')
    .slice(0, Number(limite) || DEFAULT_CONFIG.limite_favoritos)
    .map(item => ({
      id: item.id,
      titulo: item.titulo || item.nome || 'Link',
      url: item.url || item.link || ''
    }))
    .filter(item => item.url);
}

function obterTipoItem(item) {
  const dados = obterDadosItem(item);
  return normalizarStatus(item.tipo || item.categoria_tipo || dados.tipo);
}

async function carregarPermissoesEfetivas(supabase, usuario) {
  const { data, error } = await supabase.rpc('app_permissoes_efetivas');

  if (error) {
    const rpcNaoExiste = error.code === 'PGRST202' || /app_permissoes_efetivas/i.test(error.message || '');

    if (rpcNaoExiste) {
      return normalizarPermissoes(montarPermissoesLegadas(usuario));
    }

    throw new Error(error.message || 'Não foi possível carregar suas permissões.');
  }

  return normalizarPermissoes(data || []);
}

// null = preferências indisponíveis (tabela ainda não criada ou erro de leitura).
async function carregarPreferenciasHome(supabase, authUserId) {
  if (!authUserId) return null;
  const { data, error } = await supabase
    .from('hub_home_preferencias')
    .select('escolhas')
    .eq('auth_user_id', authUserId)
    .maybeSingle();
  return error ? null : (data?.escolhas || {});
}

export async function salvarPreferenciasHome({ escolhas = {} } = {}) {
  const supabase = exigirSupabaseConfigurado();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user?.id) throw new Error('Sessão expirada. Entre novamente.');
  const { error } = await supabase
    .from('hub_home_preferencias')
    .upsert({ auth_user_id: authData.user.id, escolhas, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message || 'Não foi possível salvar sua Home.');
  return { escolhas };
}

export async function carregarDadosIniciaisSupabase() {
  const supabase = exigirSupabaseConfigurado();
  const { data: authData } = await supabase.auth.getUser();
  const usuarios = await selecionarTabelaObrigatoria('usuarios');
  const usuarioAutenticado = normalizarUsuario(usuarios, authData?.user);

  if (usuarioAutenticado.trocar_senha_proximo_acesso) {
    return {
      usuario: usuarioAutenticado,
      config: { ...DEFAULT_CONFIG },
      permissions: [],
      cards: [],
      avisos: [],
      aniversariantes: [],
      favoritos: [],
      meta: { modo_visual_efetivo: DEFAULT_CONFIG.modo_visual_padrao, fonte_dados: 'supabase' }
    };
  }

  const [perfis, grupos, configuracoes, itens, avisosInternos, aniversarios, parceirosIndicacao, colaboradoresRhDp, dependentesRhDp, recursosSubmodulos, configuracoesCorretora] = await Promise.all([
    selecionarTabelaOpcional('perfis'),
    selecionarTabelaOpcional('grupos'),
    selecionarTabelaOpcional('configuracoes'),
    selecionarTabelaOpcional('itens'),
    selecionarTabelaOpcional('avisos_internos'),
    selecionarTabelaOpcional('aniversarios'),
    selecionarTabelaOpcional('parceiros', query => query
      .select('id, nome, nome_completo, data_aniversario, status')
      .eq('status', 'ativo')),
    selecionarTabelaOpcional('rh_colaboradores', query => query
      .select('id, nome_completo, data_nascimento, status')
      .eq('status', 'ativo')),
    selecionarTabelaOpcional('rh_dependentes', query => query
      .select('id, nome_completo, data_nascimento, ativo, rh_colaboradores!inner(status)')
      .eq('ativo', true)
      .eq('rh_colaboradores.status', 'ativo')),
    selecionarTabelaOpcional('recursos_acesso', query => query
      .select('chave, nome, tipo, recurso_pai, rota, ordem, status, exibir_home')
      .in('chave', HOME_SUBMODULES.map(item => item.key))),
    selecionarTabelaOpcional('corretora_configuracoes', query => query
      .select('socios')
      .eq('status', 'ativo')
      .order('updated_at', { ascending: false, nullsFirst: false })
      .limit(1))
  ]);

  const config = normalizarConfiguracoes(configuracoes);
  const usuario = normalizarUsuario(usuarios, authData?.user, perfis, grupos);
  const permissions = await carregarPermissoesEfetivas(supabase, usuario);
  const modulosCadastrados = itens.filter(item => obterTipoItem(item) === 'modulo');
  const moduloItens = modulosCadastrados.length
    ? modulosCadastrados
    : itens.filter(item => obterTipoItem(item) === 'card');
  const linkItens = itens.filter(item => {
    const dados = item.dados && typeof item.dados === 'object' ? item.dados : {};
    const favoritos = Array.isArray(dados.favoritos) ? dados.favoritos : [];
    return ['link', 'links'].includes(obterTipoItem(item)) && favoritos.includes(usuario.id);
  });
  const aniversariantesCadastros = [
    ...parceirosIndicacao.map(item => ({ ...item, origem_cadastro: 'parceiros_indicacao' })),
    ...colaboradoresRhDp.map(item => ({ ...item, origem_cadastro: 'rh_colaboradores' })),
    ...dependentesRhDp.map(item => ({ ...item, origem_cadastro: 'rh_dependentes' })),
    ...configuracoesCorretora.flatMap(configuracao => Array.isArray(configuracao.socios)
      ? configuracao.socios.map((socio, indice) => ({
        id: socio.id || `corretora-socio-${indice}`,
        nome: socio.nome || '',
        data_nascimento: socio.nascimento || '',
        origem_cadastro: 'corretora_socios'
      }))
      : [])
  ];

  return {
    usuario,
    config,
    permissions,
    cards: normalizarCards(moduloItens, usuario, permissions),
    homeModulos: normalizarCards(moduloItens, usuario, permissions, item => normalizarStatus(item.status || 'ativo') !== 'inativo'),
    homePreferencias: await carregarPreferenciasHome(supabase, authData?.user?.id),
    homeModuleSettings: {
      modules: normalizarConfiguracaoModulosHome(itens),
      submodules: obterSubmodulosHomeConfigurados(recursosSubmodulos)
        .filter(item => recursosSubmodulos.some(recurso => recurso.chave === item.key))
    },
    avisos: normalizarAvisos(avisosInternos, config.limite_avisos),
    aniversariantes: normalizarAniversariantes(
      aniversariantesCadastros.length ? aniversariantesCadastros : aniversarios,
      {
        limite: config.limite_aniversariantes,
        janelaDias: config.janela_aniversarios_dias
      }
    ),
    favoritos: normalizarFavoritos(linkItens, config.limite_favoritos),
    meta: {
      modo_visual_efetivo: usuario.preferencia_modo_visual || config.modo_visual_padrao || 'claro',
      fonte_dados: 'supabase'
    }
  };
}
