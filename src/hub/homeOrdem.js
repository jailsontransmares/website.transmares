/* Ordem dos cartões e atalhos da Home, escolhida arrastando. */

// Quem não está na ordem salva vai para o fim, na ordem original.
export function ordenarPorChaves(itens, ordem = [], chave = item => item.chave) {
  const posicao = item => {
    const indice = ordem.indexOf(chave(item));
    return indice < 0 ? ordem.length : indice;
  };
  return [...itens].sort((a, b) => posicao(a) - posicao(b));
}

// Itens ocultos agora (sem acesso, desmarcados) continuam na ordem salva.
export function juntarOrdem(visiveis, anterior = []) {
  return [...visiveis, ...anterior.filter(chave => !visiveis.includes(chave))];
}

// Um atalho só muda de lugar dentro do próprio cartão; o cartão, dentro da grade.
export function ativarArrasteHome(grade, { aoSoltar, aoCancelar }) {
  let arrastado = null;
  let inicio = '';
  const retrato = () => JSON.stringify(lerOrdemHome(grade));

  grade.addEventListener('dragstart', event => {
    arrastado = event.target.closest?.('[draggable="true"]');
    if (!arrastado) return;
    inicio = retrato();
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', '');
    arrastado.classList.add('is-arrastando');
  });

  grade.addEventListener('dragover', event => {
    if (!arrastado) return;
    event.preventDefault();
    const seletor = arrastado.matches('li') ? 'li' : '.tm-modulo';
    const alvo = event.target.closest?.(seletor);
    if (!alvo || alvo === arrastado || alvo.parentElement !== arrastado.parentElement) return;
    const vemAntes = arrastado.compareDocumentPosition(alvo) & Node.DOCUMENT_POSITION_FOLLOWING;
    alvo[vemAntes ? 'after' : 'before'](arrastado);
  });

  grade.addEventListener('drop', event => event.preventDefault());

  grade.addEventListener('dragend', event => {
    if (!arrastado) return;
    arrastado.classList.remove('is-arrastando');
    arrastado = null;
    if (retrato() === inicio) return;
    // Esc ou soltar fora da grade desfaz.
    if (event.dataTransfer.dropEffect === 'none') aoCancelar();
    else aoSoltar(lerOrdemHome(grade));
  });
}

export function lerOrdemHome(grade) {
  return {
    modulos: [...grade.querySelectorAll('[data-grupo]')].map(cartao => cartao.dataset.grupo),
    atalhos: [...grade.querySelectorAll('li [data-submodulo]')].map(link => link.dataset.submodulo)
  };
}
