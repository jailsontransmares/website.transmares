import { exigirSupabaseConfigurado } from '../supabaseClient.js';
import { resumirPrecos } from '../arPrecos.js';

function normalizarStatus(status) {
  return String(status || '').trim().toLowerCase();
}

function montarLinkProduto({ produto, parceiro, grupo }) {
  const urlBase = produto.url_base || 'https://pagamento.certisign.com.br/productRedirect';
  const params = new URLSearchParams();

  if (produto.product_id) params.set('produto', produto.product_id);
  if (grupo) params.set('grupo', grupo);
  if (parceiro.codigo_revendedor) params.set('cod_rev', parceiro.codigo_revendedor);

  return `${urlBase}?${params.toString()}`;
}

export async function carregarProdutosAR(opcoes) {
  return carregarProdutosARPorStatus('ativo', opcoes);
}

// Com `estrito`, a falha de leitura é lançada em vez de virar lista vazia.
export async function carregarProdutosARPorStatus(status, { estrito = false } = {}) {
  if (!['ativo', 'inativo'].includes(status)) {
    throw new Error('Status de produto inválido.');
  }

  const supabase = exigirSupabaseConfigurado();
  const { data, error } = await supabase
    .from('produtos_ar')
    .select('*')
    .eq('status', status)
    .order('descricao_comercial', { ascending: true });

  if (error) {
    console.error('Erro ao carregar produtos AR:', error);
    if (estrito || status === 'inativo') throw new Error(error.message || 'Não foi possível carregar os produtos.');
    return [];
  }

  return data || [];
}

export async function atualizarStatusProdutosAR(produtoIds, status) {
  if (!Array.isArray(produtoIds) || !produtoIds.length || !['ativo', 'inativo'].includes(status)) {
    throw new Error('Selecione produtos e informe um status válido.');
  }

  const supabase = exigirSupabaseConfigurado();
  const { data, error } = await supabase.rpc('ar_atualizar_status_produtos', {
    p_produto_ids: produtoIds,
    p_status_atual: status === 'inativo' ? 'ativo' : 'inativo',
    p_status: status
  });

  if (error) {
    throw new Error(error.message || 'Não foi possível alterar o status dos produtos.');
  }

  return data || { status, total: 0, produtos: [] };
}

export async function carregarParceirosAtivos() {
  const supabase = exigirSupabaseConfigurado();
  const { data, error } = await supabase
    .from('parceiros')
    .select('*')
    .eq('status', 'ativo')
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao carregar parceiros:', error);
    return [];
  }

  return data || [];
}

// null = ordem indisponível (tabela ainda não criada ou erro de leitura).
async function carregarOrdemGruposAR() {
  const supabase = exigirSupabaseConfigurado();
  const { data, error } = await supabase.from('ar_produtos_grupos_ordem').select('grupos').maybeSingle();
  return error ? null : (data?.grupos || []);
}

export async function salvarOrdemGruposAR({ grupos }) {
  const supabase = exigirSupabaseConfigurado();
  const { error } = await supabase
    .from('ar_produtos_grupos_ordem')
    .upsert({ id: true, grupos, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message || 'Não foi possível salvar a ordem dos grupos.');
  return { grupos };
}

export async function carregarDadosAR(opcoes) {
  const [produtos, parceiros, ordemGrupos] = await Promise.all([
    carregarProdutosAR(opcoes),
    carregarParceirosAtivos(),
    carregarOrdemGruposAR()
  ]);

  return { produtos, parceiros, ordemGrupos };
}

export async function salvarGrupoProdutosAR({ grupo, novo, atualizar = [], criar = [] }) {
  const supabase = exigirSupabaseConfigurado();
  const { data, error } = await supabase.rpc('ar_salvar_grupo_produtos', {
    p_grupo: grupo,
    p_novo: Boolean(novo),
    p_atualizar: atualizar,
    p_criar: criar
  });

  if (error) {
    throw new Error(error.message || 'Não foi possível salvar o grupo de produtos.');
  }

  return data || { grupo, total: 0, produtos: [] };
}

export async function gerarLinksAR({ produto_id, parceiro_id }) {
  const supabase = exigirSupabaseConfigurado();
  const [{ data: produto, error: erroProduto }, { data: parceiro, error: erroParceiro }] = await Promise.all([
    supabase.from('produtos_ar').select('*').eq('id', produto_id).single(),
    supabase.from('parceiros').select('*').eq('id', parceiro_id).single()
  ]);

  if (erroProduto || !produto) {
    throw new Error('Produto AR não encontrado no Supabase.');
  }

  if (normalizarStatus(produto.status) !== 'ativo') {
    throw new Error('Este produto está inativo e não pode ser usado para gerar links.');
  }

  if (erroParceiro || !parceiro) {
    throw new Error('Parceiro não encontrado no Supabase.');
  }

  if (normalizarStatus(parceiro.status) !== 'ativo') {
    throw new Error('Este parceiro não está ativo para geração de links.');
  }

  const grupoComDesconto = produto.grupo_com_desconto || produto.codigo_grupo || produto.grupo;
  const grupoSemDesconto = produto.grupo_sem_desconto || produto.grupo || grupoComDesconto;
  const linkComDesconto = montarLinkProduto({ produto, parceiro, grupo: grupoComDesconto });
  const linkSemDesconto = montarLinkProduto({ produto, parceiro, grupo: grupoSemDesconto });

  const resultado = {
    produto_id: produto.id,
    parceiro_id: parceiro.id,
    product_id: produto.product_id,
    descricao_produto: produto.descricao_comercial,
    parceiro: parceiro.nome_completo || parceiro.nome,
    codigo_revendedor: parceiro.codigo_revendedor,
    link_com_desconto: linkComDesconto,
    link_sem_desconto: linkSemDesconto,
    ...resumirPrecos(produto),
    alertas: []
  };

  const { error: erroHistorico } = await supabase.from('historico_links').insert({
    parceiro_id: parceiro.id,
    produto: produto.product_id || produto.descricao_comercial,
    midia: produto.midia || null,
    modelo: produto.modelo || null,
    validade: produto.validade || null,
    url_gerada: linkComDesconto,
    dados: resultado
  });

  if (erroHistorico) {
    console.warn('Link gerado, mas histórico não foi salvo:', erroHistorico);
  }

  return resultado;
}
