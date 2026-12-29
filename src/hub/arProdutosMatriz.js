const LIMITE_DESCRICAO = 300;
const LIMITE_SKU = 100;
const LIMITE_PRODUTOS_POR_GRAVACAO = 200;

const limpar = valor => String(valor ?? '').trim();
// Comparações ignoram caixa e acentos.
const normalizar = valor => limpar(valor).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');
const comparar = (a, b) => limpar(a).localeCompare(limpar(b), 'pt-BR', { numeric: true, sensitivity: 'base' });

export function parseValor(valor) {
  const original = String(valor ?? '').trim();

  if (!original) return null;

  let texto = original
    .replace(/\s/g, '')
    .replace(/R\$/gi, '');

  const negativo = texto.startsWith('-');
  if (negativo) texto = texto.slice(1);

  // Qualquer outro caractere é erro de digitação e não pode virar outro preço.
  if (!/^[\d.,]*\d[\d.,]*$/.test(texto)) return Number.NaN;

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

  if (!Number.isFinite(numero) || Number(numero.toFixed(2)) !== numero) return Number.NaN;

  return negativo ? -numero : numero;
}

export function mesesDaValidade(texto) {
  const partes = normalizar(texto).match(/^(\d+)\s*(ano|mes)/);

  if (!partes) return null;

  return Number(partes[1]) * (partes[2] === 'ano' ? 12 : 1);
}

export function montarMatriz(produtos) {
  const validades = new Map();
  const linhas = new Map();
  const semClassificacao = [];

  produtos.forEach(produto => {
    const modelo = limpar(produto.modelo);
    const midia = limpar(produto.midia);
    const validade = limpar(produto.validade);

    if (!modelo || !validade) {
      semClassificacao.push(produto);
      return;
    }

    const chaveValidade = normalizar(validade);
    const chave = `${normalizar(modelo)}|${normalizar(midia)}`;

    if (!validades.has(chaveValidade)) validades.set(chaveValidade, validade);
    if (!linhas.has(chave)) linhas.set(chave, { chave, modelo, midia, celulas: {} });

    (linhas.get(chave).celulas[validades.get(chaveValidade)] ||= []).push(produto);
  });

  return {
    validades: [...validades.values()].sort((a, b) => (
      (mesesDaValidade(a) ?? Infinity) - (mesesDaValidade(b) ?? Infinity) || comparar(a, b)
    )),
    linhas: [...linhas.values()].sort((a, b) => comparar(a.modelo, b.modelo) || comparar(a.midia, b.midia)),
    semClassificacao
  };
}

const formatarValor = valor => (
  valor === null || valor === undefined || valor === ''
    ? ''
    : Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
);

const criarItem = produto => ({
  id: produto.id,
  descricao_comercial: limpar(produto.descricao_comercial),
  product_id: limpar(produto.product_id),
  preco_com_desconto: formatarValor(produto.preco_com_desconto),
  preco_sem_desconto: formatarValor(produto.preco_sem_desconto)
});

const valoresDistintos = (produtos, campo) => [...new Set(produtos.map(produto => limpar(produto[campo])).filter(Boolean))];
const valorUnico = valores => (valores.length === 1 ? valores[0] : '');

export function criarRascunho({ nome, produtos = [], novo = false }) {
  const { validades, linhas, semClassificacao } = montarMatriz(produtos);

  return {
    nome: limpar(nome),
    novo,
    ac: valoresDistintos(produtos, 'ac').sort(comparar)[0] || '',
    grupoComDesconto: valorUnico(valoresDistintos(produtos, 'grupo_com_desconto')),
    grupoSemDesconto: valorUnico(valoresDistintos(produtos, 'grupo_sem_desconto')),
    validades,
    linhas: linhas.map(linha => ({
      ...linha,
      celulas: Object.fromEntries(
        Object.entries(linha.celulas).map(([validade, itens]) => [validade, itens.map(criarItem)])
      )
    })),
    semClassificacao: semClassificacao.map(produto => ({
      ...criarItem(produto),
      modelo: limpar(produto.modelo),
      midia: limpar(produto.midia),
      validade: limpar(produto.validade)
    }))
  };
}

// Dá nome a uma coluna de validade, movendo os produtos sem recriar as linhas.
export function renomearValidade(rascunho, indice, nome, conhecidas = []) {
  const atual = rascunho.validades[indice];
  const digitado = limpar(nome);
  const novo = conhecidas.find(validade => normalizar(validade) === normalizar(digitado)) || digitado;

  if (rascunho.validades.some((validade, i) => i !== indice && normalizar(validade) === normalizar(novo))) {
    return novo ? `A validade ${novo} já existe no grupo.` : 'Já há uma validade sem nome.';
  }

  if (novo !== atual) {
    rascunho.linhas.forEach(({ celulas }) => {
      if (!celulas[atual]) return;
      celulas[novo] = celulas[atual];
      delete celulas[atual];
    });
    rascunho.validades[indice] = novo;
  }

  return '';
}

const itemEmBranco = item => !item.id && [
  item.descricao_comercial, item.product_id, item.preco_com_desconto, item.preco_sem_desconto
].every(valor => !limpar(valor));

// Cada produto do rascunho com o modelo, a mídia e a validade da posição que ocupa.
function listarItens(rascunho) {
  const itens = [];
  const incluir = (item, posicao, linha, alvo) => {
    if (itemEmBranco(item)) return;

    itens.push({
      id: item.id || null,
      descricao_comercial: limpar(item.descricao_comercial),
      product_id: limpar(item.product_id),
      preco_com_desconto: limpar(item.preco_com_desconto),
      preco_sem_desconto: limpar(item.preco_sem_desconto),
      modelo: limpar(posicao.modelo),
      midia: limpar(posicao.midia),
      validade: limpar(posicao.validade),
      linha,
      alvo
    });
  };

  rascunho.linhas.forEach((linha, i) => {
    Object.entries(linha.celulas).forEach(([validade, celula]) => {
      const coluna = rascunho.validades.indexOf(validade);
      celula.forEach((item, k) => incluir(item, { ...linha, validade }, linha, { tipo: 'item', linha: i, coluna, item: k }));
    });
  });
  rascunho.semClassificacao.forEach((item, k) => incluir(item, item, null, { tipo: 'solto', solto: k }));

  return itens;
}

const porId = itens => new Map(itens.filter(item => item.id).map(item => [item.id, item]));

const mesmoPreco = (a, b) => a === b || Object.is(parseValor(a), parseValor(b));

function camposAlterados(antes, depois) {
  return [
    ...['descricao_comercial', 'product_id', 'modelo', 'midia', 'validade'].filter(campo => antes[campo] !== depois[campo]),
    ...['preco_com_desconto', 'preco_sem_desconto'].filter(campo => !mesmoPreco(antes[campo], depois[campo]))
  ];
}

// Troca de SKU em produto já cadastrado muda os próximos links gerados.
export function alterouSku(original, atual) {
  const antes = porId(listarItens(original));

  return listarItens(atual).some(item => antes.has(item.id) && antes.get(item.id).product_id !== item.product_id);
}

export function contarAlteracoes(original, atual) {
  const antes = porId(listarItens(original));
  const linhasRenomeadas = new Set();
  let total = 0;

  listarItens(atual).forEach(item => {
    const anterior = antes.get(item.id);

    if (!anterior) {
      total += 1;
      return;
    }

    camposAlterados(anterior, item).forEach(campo => {
      // Renomear a linha conta uma vez só, qualquer que seja o número de produtos.
      if (item.linha && (campo === 'modelo' || campo === 'midia')) {
        linhasRenomeadas.add(item.linha);
      } else {
        total += 1;
      }
    });
  });

  return total + linhasRenomeadas.size;
}

// Conteúdo de um rascunho sem depender da ordem dos produtos nem da grafia que nomeia linha e coluna.
function retratar(rascunho) {
  const itens = listarItens(rascunho)
    .map(({ linha, alvo, modelo, midia, validade, ...item }) => ({
      ...item, modelo: normalizar(modelo), midia: normalizar(midia), validade: normalizar(validade)
    }))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));

  return JSON.stringify([rascunho.ac, rascunho.grupoComDesconto, rascunho.grupoSemDesconto, itens]);
}

// Indica se o grupo mudou no cadastro desde que o rascunho `original` foi criado.
export function grupoDesatualizado(original, produtos) {
  return retratar(original) !== retratar(criarRascunho({ nome: original.nome, produtos }));
}

const temProduto = celula => Boolean(celula?.some(item => !itemEmBranco(item)));

function validarCampos(item, precoComDesconto, precoSemDesconto) {
  const { descricao_comercial: descricao, product_id: sku } = item;
  const erros = [];

  if (!descricao) {
    erros.push(['Todos os produtos precisam ter uma descrição.', 'descricao_comercial']);
  } else if (descricao.length > LIMITE_DESCRICAO) {
    erros.push([`A descrição do SKU ${sku || '-'} ultrapassa 300 caracteres.`, 'descricao_comercial']);
  }

  if (!sku) {
    erros.push(['Todos os produtos precisam ter um SKU.', 'product_id']);
  } else if (sku.length > LIMITE_SKU) {
    erros.push([`O SKU ${sku} ultrapassa 100 caracteres.`, 'product_id']);
  }

  if (Number.isNaN(precoComDesconto) || Number.isNaN(precoSemDesconto)) {
    erros.push([`Há valor inválido no produto ${sku || descricao || '-'}.`, Number.isNaN(precoComDesconto) ? 'preco_com_desconto' : 'preco_sem_desconto']);
    return erros;
  }

  if (precoComDesconto !== null && precoComDesconto < 0) {
    erros.push([`O valor com desconto de ${sku || descricao} não pode ser negativo.`, 'preco_com_desconto']);
  }

  if (precoSemDesconto !== null && precoSemDesconto < 0) {
    erros.push([`O valor padrão de ${sku || descricao} não pode ser negativo.`, 'preco_sem_desconto']);
  }

  if (precoComDesconto !== null && precoSemDesconto !== null && precoComDesconto > precoSemDesconto) {
    erros.push([`O valor com desconto de ${sku || descricao} não pode superar o valor padrão.`, 'preco_com_desconto']);
  }

  return erros;
}

function validarGrupoNovo(atual, grupos, itens) {
  const nome = normalizar(atual.nome);

  const campo = nomeCampo => ({ tipo: 'grupo', campo: nomeCampo });

  if (!nome) return ['Informe o nome do grupo.', campo('nome')];
  if (grupos.some(grupo => normalizar(grupo) === nome)) return [`O grupo ${limpar(atual.nome)} já existe.`, campo('nome')];
  if (!limpar(atual.ac)) return ['Informe a AC do grupo.', campo('ac')];
  if (!itens.length) return ['Inclua ao menos um produto no grupo.', null];

  return null;
}

export function montarPayload(original, atual, { produtos = [], grupos = [] } = {}) {
  const itens = listarItens(atual);
  const antes = porId(listarItens(original));
  const cadastrados = new Map(produtos.map(produto => [produto.id, produto]));
  const idsRascunho = new Set(itens.map(item => item.id).filter(Boolean));
  const skusDeFora = new Set(
    produtos.filter(produto => !idsRascunho.has(produto.id)).map(produto => normalizar(produto.product_id)).filter(Boolean)
  );
  const skus = new Set();
  const linhas = new Map();
  const combinacoes = new Set();
  const erros = [];
  const atualizar = [];
  const criar = [];

  if (atual.novo) {
    const erro = validarGrupoNovo(atual, grupos, itens);

    if (erro) erros.push(erro);
  }

  const linhaVazia = atual.linhas.findIndex(linha => !Object.values(linha.celulas).some(temProduto));
  if (linhaVazia >= 0) {
    erros.push(['Há um modelo sem produto. Preencha a linha ou remova-a.', { tipo: 'linha', linha: linhaVazia, campo: 'modelo' }]);
  }

  const colunaVazia = atual.validades.findIndex(validade => !atual.linhas.some(linha => temProduto(linha.celulas[validade])));
  if (colunaVazia >= 0) {
    erros.push(['Há uma validade sem produto. Preencha a coluna ou remova-a.', { tipo: 'validade', coluna: colunaVazia }]);
  }

  itens.forEach(item => {
    const { id, descricao_comercial, product_id, modelo, midia, validade, linha, alvo } = item;
    const noCampo = campo => ({ ...alvo, campo });
    // Modelo e mídia ficam no rótulo da linha; a validade, no cabeçalho da coluna.
    const naPosicao = campo => {
      if (alvo.tipo === 'solto') return noCampo(campo);
      return campo === 'validade' ? { tipo: 'validade', coluna: alvo.coluna } : { tipo: 'linha', linha: alvo.linha, campo };
    };
    const anterior = antes.get(id);
    const preco_com_desconto = parseValor(item.preco_com_desconto);
    const preco_sem_desconto = parseValor(item.preco_sem_desconto);
    const ac = limpar(id ? cadastrados.get(id)?.ac : atual.ac);
    const nomeProduto = product_id || descricao_comercial || '-';

    erros.push(...validarCampos(item, preco_com_desconto, preco_sem_desconto).map(([mensagem, campo]) => [mensagem, noCampo(campo)]));

    // Produto novo precisa da posição completa; o já cadastrado não pode perdê-la.
    [['o modelo', 'modelo'], ['a mídia', 'midia'], ['a validade', 'validade']].forEach(([rotulo, campo]) => {
      if (!item[campo] && (!anterior || anterior[campo])) {
        erros.push([`Informe ${rotulo} do produto ${nomeProduto}.`, naPosicao(campo)]);
      }
    });

    const sku = normalizar(product_id);

    if (sku && skus.has(sku)) {
      erros.push([`O SKU ${product_id} está repetido no grupo.`, noCampo('product_id')]);
    } else if (sku && skusDeFora.has(sku)) {
      erros.push([`O SKU ${product_id} já está vinculado a outro produto.`, noCampo('product_id')]);
    }
    skus.add(sku);

    if (linha && modelo && midia) {
      const chave = `${normalizar(modelo)}|${normalizar(midia)}`;

      if (linhas.has(chave) && linhas.get(chave) !== linha) {
        erros.push([`Há duas linhas com o mesmo modelo e mídia: ${modelo} ${midia}.`, naPosicao('modelo')]);
      }
      linhas.set(chave, linha);
    }

    if (modelo && midia && validade) {
      const combinacao = [modelo, midia, validade, ac].map(normalizar).join('|');

      if (combinacoes.has(combinacao)) {
        erros.push([`Há dois produtos com a mesma combinação: ${modelo} ${midia}, ${validade}.`, noCampo(alvo.tipo === 'solto' ? 'validade' : 'descricao_comercial')]);
      }
      combinacoes.add(combinacao);
    }

    const dados = { descricao_comercial, product_id, preco_com_desconto, preco_sem_desconto };

    if (!id) {
      criar.push({
        ...dados,
        ac,
        modelo,
        midia,
        validade,
        grupo_com_desconto: limpar(atual.grupoComDesconto),
        grupo_sem_desconto: limpar(atual.grupoSemDesconto)
      });
    } else {
      const alterados = anterior ? camposAlterados(anterior, item) : ['modelo', 'midia', 'validade'];

      if (!anterior || alterados.length) {
        // Posição só vai se o usuário a mudou: outra grafia agrupada na mesma linha ou coluna fica como está.
        const posicao = ['modelo', 'midia', 'validade'].filter(campo => alterados.includes(campo));
        atualizar.push({ id, ...dados, ...Object.fromEntries(posicao.map(campo => [campo, item[campo]])) });
      }
    }
  });

  if (atualizar.length + criar.length > LIMITE_PRODUTOS_POR_GRAVACAO) {
    erros.push([`Grave no máximo ${LIMITE_PRODUTOS_POR_GRAVACAO} produtos por vez.`, null]);
  }

  const [erro = '', alvo = null] = erros[0] || [];

  return { erro, alvo, grupo: limpar(atual.nome), novo: Boolean(atual.novo), atualizar, criar };
}

// Para onde vai o foco depois de remover uma linha ou coluna: o vizinho ou o botão de incluir.
export function focoAposRemover(rascunho, tipo, indice) {
  const linha = tipo === 'linha';
  const restantes = (linha ? rascunho.linhas : rascunho.validades).length;

  if (!restantes) return `[data-incluir="${linha ? 'modelo' : 'validade'}"]`;

  const vizinho = Math.min(indice, restantes - 1);
  return linha ? `[data-tipo="linha"][data-linha="${vizinho}"]` : `input[data-coluna="${vizinho}"]:not([data-tipo])`;
}
