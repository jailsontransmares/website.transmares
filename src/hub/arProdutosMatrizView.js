import { montarMatriz, parseValor } from './arProdutosMatriz.js';

const VALIDADES_PARA_CARTAO_LARGO = 4;

// HTML do cartão de um grupo na consulta em matriz (modelo e mídia x validade).
export function renderCartaoGrupo({ nome, produtos, selecionados, podeEditar, bloqueado }, { escapeHtml, escapeAttr, moeda }) {
  const { validades, linhas, semClassificacao } = montarMatriz(produtos);
  const preco = valor => (valor === null || valor === undefined || valor === '' ? '--' : moeda(valor));

  const opcao = (produto, comDescricao = false) => {
    const descricao = produto.descricao_comercial || produto.produto || 'Produto';
    const padrao = preco(produto.preco_sem_desconto);
    const comDesconto = preco(produto.preco_com_desconto);

    return `
      <label class="ar-matriz-opcao" title="${escapeAttr(descricao)}">
        <input type="checkbox" data-produto-id="${escapeAttr(produto.id)}" aria-label="${escapeAttr(`Selecionar ${descricao}, padrão ${padrao}, com desconto ${comDesconto}`)}" onchange="alternarProdutoListaSelecionadoAr(this.dataset.produtoId)"${selecionados.has(produto.id) ? ' checked' : ''}>
        ${comDescricao ? `<span class="ar-matriz-descricao">${escapeHtml(descricao)}</span>` : ''}
        <span class="ar-matriz-precos">
          <span class="ar-matriz-preco ar-matriz-preco-desconto"><small>Com desconto</small><strong>${escapeHtml(comDesconto)}</strong></span>
          <span class="ar-matriz-preco"><small>Padrão</small><span>${escapeHtml(padrao)}</span></span>
        </span>
      </label>
    `;
  };

  const celula = itens => (itens
    ? `<td>${itens.map(produto => opcao(produto)).join('')}</td>`
    : '<td><span class="ar-matriz-vazia" aria-hidden="true">—</span><span class="ar-matriz-sr">Sem produto</span></td>');

  const tabela = linhas.length ? `
    <div class="ar-matriz-rolagem">
      <table class="ar-matriz-tabela" aria-label="${escapeAttr(`Produtos ${nome}`)}">
        <thead>
          <tr><th scope="col">Modelo</th>${validades.map(validade => `<th scope="col" class="ar-matriz-validade"><span class="ar-matriz-faixa">${escapeHtml(validade)}</span></th>`).join('')}</tr>
        </thead>
        <tbody>
          ${linhas.map(linha => `
            <tr><th scope="row">${escapeHtml([linha.modelo, linha.midia].filter(Boolean).join(' · '))}</th>${validades.map(validade => celula(linha.celulas[validade])).join('')}</tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  ` : '';

  const soltos = semClassificacao.length ? `
    <div class="ar-matriz-soltos">
      <h3>Sem classificação</h3>
      <div class="ar-matriz-soltos-lista">${semClassificacao.map(produto => opcao(produto, true)).join('')}</div>
    </div>
  ` : '';

  return `
    <article class="ar-matriz-card${validades.length >= VALIDADES_PARA_CARTAO_LARGO ? ' ar-matriz-card-larga' : ''}">
      <header class="ar-matriz-cabecalho">
        <h2>${escapeHtml(nome)}</h2>
        <span class="hub-ds-count">${produtos.length}</span>
        ${podeEditar ? `<button class="hub-ds-button hub-ds-button--sm ar-matriz-editar" type="button" data-group="${escapeAttr(nome)}" aria-label="${escapeAttr(`Editar produtos do grupo ${nome}`)}" onclick="iniciarEdicaoMatrizProdutosAr(this.dataset.group)"${bloqueado ? ' disabled' : ''}>Editar</button>` : ''}
      </header>
      ${tabela}
      ${soltos}
    </article>
  `;
}

export function valorAlterado(campo, antes, depois) {
  const [a, b] = [antes, depois].map(valor => String(valor ?? '').trim());

  if (a === b) return false;

  return !(campo.startsWith('preco_') && Object.is(parseValor(a), parseValor(b)));
}

export const textoAlteracoes = total => (total === 1 ? '1 alteração não salva' : `${total} alterações não salvas`);

// HTML do cartão de um grupo em edição. Os campos apontam para o rascunho por índice.
export function renderCartaoEdicao(rascunho, { original, alteracoes, salvando, opcoes, erro = '', alvo = null }, { escapeHtml, escapeAttr }) {
  const { validades, linhas, semClassificacao, novo } = rascunho;
  const originais = new Map([
    ...original.linhas.flatMap(linha => Object.values(linha.celulas).flat()),
    ...original.semClassificacao
  ].map(item => [item.id, item]));
  const linhasOriginais = new Map(original.linhas.map(linha => [linha.chave, linha]));

  const atributos = dados => Object.entries(dados)
    .map(([nome, valor]) => `data-${nome}="${escapeAttr(String(valor))}"`).join(' ');

  // O erro que aponta um campo aparece junto dele.
  const noAlvo = dados => Boolean(erro && alvo) && Object.entries(alvo).every(([chave, valor]) => String(dados[chave]) === String(valor));
  const marcaErro = ' aria-invalid="true" aria-describedby="ar-matriz-erro-campo"';
  const mensagemErro = `<p class="ar-matriz-erro-campo" id="ar-matriz-erro-campo" role="alert">${escapeHtml(erro)}</p>`;

  const entrada = ({ campo, valor, antes, dados, extra = '' }) => {
    const invalido = noAlvo({ ...dados, campo });
    const alterado = antes !== undefined && valorAlterado(campo, antes, valor);
    const anterior = antes === undefined ? '' : ` data-original="${escapeAttr(antes)}"`;

    return `<input class="hub-ds-input ar-matriz-campo${alterado ? ' ar-matriz-alterado' : ''}" type="text" autocomplete="off" ${extra} value="${escapeAttr(valor || '')}" ${atributos({ ...dados, campo })}${anterior}${invalido ? marcaErro : ''} oninput="alterarCampoMatrizProdutosAr(this)">${invalido ? mensagemErro : ''}`;
  };

  const rotulado = (rotulo, opcoesEntrada, classe = '') => {
    // A mensagem sai do rótulo para não entrar no nome acessível do campo.
    const [campo, mensagem] = entrada(opcoesEntrada).split(/(?=<p class="ar-matriz-erro-campo")/);
    const rotuloCampo = `<label class="ar-matriz-rotulo${mensagem ? '' : classe}"><span>${rotulo}</span>${campo}</label>`;

    return mensagem ? `<div class="ar-matriz-com-erro${classe}">${rotuloCampo}${mensagem}</div>` : rotuloCampo;
  };

  const lista = (id, valores) => `<datalist id="ar-matriz-lista-${id}">${valores.map(valor => `<option value="${escapeAttr(valor)}">`).join('')}</datalist>`;

  const camposItem = (item, dados) => {
    const antes = originais.get(item.id);
    const campo = (rotulo, nome, extra, classe) => rotulado(rotulo, {
      campo: nome, valor: item[nome], antes: antes?.[nome], dados, extra
    }, classe);

    return `
      ${campo('Descrição', 'descricao_comercial', 'maxlength="300"', ' ar-matriz-rotulo-largo')}
      ${campo('Com desconto', 'preco_com_desconto', 'inputmode="decimal"')}
      ${campo('Padrão', 'preco_sem_desconto', 'inputmode="decimal"')}
      ${campo('SKU', 'product_id', 'maxlength="100"')}
    `;
  };

  const celula = (linha, i, validade, j) => {
    const itens = linha.celulas[validade] || [];
    // Visível só no layout empilhado, onde o cabeçalho da coluna fica longe.
    const titulo = `<span class="ar-matriz-celula-validade" data-celula-coluna="${j}">${escapeHtml(validade)}</span>`;

    if (!itens.length) {
      return `<td>${titulo}<button class="ar-matriz-adicionar" type="button" data-adicionar="${i}-${j}" onclick="adicionarProdutoMatrizAr(${i}, ${j})">+ Adicionar produto</button></td>`;
    }

    return `<td>${titulo}${itens.map((item, k) => `
      <div class="ar-matriz-item">
        ${camposItem(item, { tipo: 'item', linha: i, coluna: j, item: k })}
        ${item.id ? '' : `<button class="ar-matriz-remover" type="button" onclick="removerProdutoMatrizAr(${i}, ${j}, ${k})">Remover</button>`}
      </div>
    `).join('')}</td>`;
  };

  // Coluna com produto já cadastrado pode ser renomeada, mas não removida.
  const cabecalhoValidade = (validade, j) => {
    const invalido = noAlvo({ tipo: 'validade', coluna: j });
    const temSalvo = linhas.some(linha => linha.celulas[validade]?.some(item => item.id));
    const alterada = temSalvo && !original.validades.includes(validade);
    const remover = temSalvo ? '' : `<button class="ar-matriz-remover" type="button" data-remover-validade="${j}" onclick="removerValidadeMatrizAr(${j})">Remover coluna</button>`;

    return `<th scope="col"><input class="hub-ds-input ar-matriz-campo${alterada ? ' ar-matriz-alterado' : ''}" type="text" autocomplete="off" list="ar-matriz-lista-validades" placeholder="Validade, ex.: 1 ano" aria-label="Nome da validade" value="${escapeAttr(validade)}" data-coluna="${j}"${invalido ? marcaErro : ''} onchange="renomearValidadeMatrizProdutosAr(this)">${invalido ? mensagemErro : ''}${remover}</th>`;
  };

  const linhaTabela = (linha, i) => {
    const antes = linhasOriginais.get(linha.chave);
    const campo = (nome, rotulo, datalist) => entrada({
      campo: nome,
      valor: linha[nome],
      antes: antes?.[nome],
      dados: { tipo: 'linha', linha: i },
      extra: `list="ar-matriz-lista-${datalist}" placeholder="${rotulo}" aria-label="${rotulo}"`
    });

    return `
      <tr>
        <th scope="row"><div class="ar-matriz-modelo">${campo('modelo', 'Modelo', 'modelos')}${campo('midia', 'Mídia', 'midias')}${linha.chave ? '' : `<button class="ar-matriz-remover" type="button" data-remover-linha="${i}" onclick="removerLinhaMatrizAr(${i})">Remover linha</button>`}</div></th>
        ${validades.map((validade, j) => celula(linha, i, validade, j)).join('')}
      </tr>
    `;
  };

  const soltos = semClassificacao.length ? `
    <div class="ar-matriz-soltos">
      <h3>Sem classificação</h3>
      <div class="ar-matriz-soltos-edicao">
        ${semClassificacao.map((item, k) => {
          const dados = { tipo: 'solto', solto: k };
          const posicao = (rotulo, nome, datalist) => rotulado(rotulo, {
            campo: nome, valor: item[nome], antes: originais.get(item.id)?.[nome], dados, extra: `list="ar-matriz-lista-${datalist}"`
          });

          return `
            <div class="ar-matriz-item">
              ${posicao('Modelo', 'modelo', 'modelos')}
              ${posicao('Mídia', 'midia', 'midias')}
              ${posicao('Validade', 'validade', 'validades')}
              ${camposItem(item, dados)}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  ` : '';

  const campoGrupo = (rotulo, campo, extra = '') => rotulado(rotulo, {
    campo, valor: rascunho[campo], dados: { tipo: 'grupo' }, extra
  });

  let ac;
  if (opcoes.acs.length > 1 && !novo) {
    ac = `<label class="ar-matriz-ac">AC para novos produtos <select class="hub-ds-input ar-matriz-campo" data-tipo="grupo" data-campo="ac" onchange="alterarCampoMatrizProdutosAr(this)">${opcoes.acs.map(valor => `<option value="${escapeAttr(valor)}"${valor === rascunho.ac ? ' selected' : ''}>${escapeHtml(valor)}</option>`).join('')}</select></label>`;
  } else if (!novo && original.ac) {
    ac = `<span class="ar-matriz-ac">AC: ${escapeHtml(original.ac)}</span>`;
  } else {
    ac = '';
  }

  const dadosGrupo = novo || (!original.ac && opcoes.acs.length <= 1) ? `
    <div class="ar-matriz-grupo-dados">
      ${novo ? campoGrupo('Nome do grupo', 'nome') : ''}
      ${campoGrupo('AC', 'ac', 'list="ar-matriz-lista-acs"')}
      ${novo ? campoGrupo('Código do grupo com desconto (opcional)', 'grupoComDesconto') : ''}
      ${novo ? campoGrupo('Código do grupo sem desconto (opcional)', 'grupoSemDesconto') : ''}
    </div>
  ` : '';

  const titulo = novo ? 'Novo grupo' : `Editando ${rascunho.nome}`;

  return `
    <article class="ar-matriz-card ar-matriz-card-larga ar-matriz-card-edicao">
      <fieldset class="ar-matriz-formulario" aria-label="${escapeAttr(titulo)}"${salvando ? ' disabled' : ''}>
        <header class="ar-matriz-cabecalho ar-matriz-cabecalho-edicao">
          <h2>${escapeHtml(titulo)}</h2>
          ${ac}
          <span class="ar-matriz-contador" role="status" data-alteracoes${alteracoes ? '' : ' hidden'}>${textoAlteracoes(alteracoes)}</span>
          <span class="ar-matriz-acoes">
            <button class="hub-ds-button" type="button" onclick="cancelarEdicaoMatrizProdutosAr()">Cancelar</button>
            <button class="hub-ds-button hub-ds-button--primary" type="button" data-salvar${salvando ? ' aria-busy="true"' : ''} onclick="salvarEdicaoMatrizProdutosAr()"${!alteracoes || salvando ? ' disabled' : ''}>${salvando ? 'Salvando...' : 'Salvar alterações'}</button>
          </span>
        </header>
        ${erro && !alvo ? `<p class="ar-matriz-erro" role="alert">${escapeHtml(erro)}</p>` : ''}
        ${dadosGrupo}
        <div class="ar-matriz-rolagem">
          <table class="ar-matriz-tabela ar-matriz-tabela-edicao" aria-label="${escapeAttr(titulo)}">
            <thead><tr><th scope="col">Modelo</th>${validades.map(cabecalhoValidade).join('')}</tr></thead>
            <tbody>${linhas.map(linhaTabela).join('')}</tbody>
          </table>
        </div>
        <div class="ar-matriz-incluir">
          <button class="hub-ds-button hub-ds-button--sm" type="button" data-incluir="modelo" onclick="adicionarModeloMatrizAr()">+ Adicionar modelo</button>
          <button class="hub-ds-button hub-ds-button--sm" type="button" data-incluir="validade" onclick="adicionarValidadeMatrizAr()">+ Adicionar validade</button>
        </div>
        ${soltos}
      </fieldset>
      ${lista('modelos', opcoes.modelos)}${lista('midias', opcoes.midias)}${lista('validades', opcoes.validades)}${lista('acs', opcoes.acs)}
    </article>
  `;
}
