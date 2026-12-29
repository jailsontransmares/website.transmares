import { montarMatriz } from './arProdutosMatriz.js';

const VALIDADES_PARA_CARTAO_LARGO = 4;

// HTML do cartão de um grupo na consulta em matriz (modelo e mídia x validade).
export function renderCartaoGrupo({ nome, produtos, selecionados, podeEditar, bloqueado }, { escapeHtml, escapeAttr, moeda }) {
  const { validades, linhas, semClassificacao } = montarMatriz(produtos);
  const preco = valor => (valor === null || valor === undefined || valor === '' ? '--' : moeda(valor));

  const opcao = (produto, comDescricao = false) => {
    const descricao = produto.descricao_comercial || produto.produto || 'Produto';
    const sku = produto.product_id || '-';
    const padrao = preco(produto.preco_sem_desconto);
    const comDesconto = preco(produto.preco_com_desconto);

    return `
      <label class="ar-matriz-opcao" title="${escapeAttr(`${descricao} · SKU ${sku}`)}">
        <input type="checkbox" data-produto-id="${escapeAttr(produto.id)}" aria-label="${escapeAttr(`Selecionar ${descricao}, SKU ${sku}, padrão ${padrao}, com desconto ${comDesconto}`)}" onchange="alternarProdutoListaSelecionadoAr(this.dataset.produtoId)"${selecionados.has(produto.id) ? ' checked' : ''}>
        ${comDescricao ? `<span class="ar-matriz-descricao">${escapeHtml(descricao)}</span>` : ''}
        <span class="ar-matriz-precos">
          <span class="ar-matriz-preco"><small>Padrão</small><span>${escapeHtml(padrao)}</span></span>
          <span class="ar-matriz-preco ar-matriz-preco-desconto"><small>Com desconto</small><strong>${escapeHtml(comDesconto)}</strong></span>
        </span>
      </label>
    `;
  };

  const celula = itens => (itens
    ? `<td>${itens.map(produto => opcao(produto)).join('')}</td>`
    : '<td><span class="ar-matriz-vazia" aria-label="Sem produto">—</span></td>');

  const tabela = linhas.length ? `
    <div class="ar-matriz-rolagem">
      <table class="ar-matriz-tabela" aria-label="${escapeAttr(`Produtos ${nome}`)}">
        <thead>
          <tr><th scope="col">Modelo</th>${validades.map(validade => `<th scope="col">${escapeHtml(validade)}</th>`).join('')}</tr>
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
