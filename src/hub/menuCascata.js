const trigger = '[data-hub-nav-grupo]';
const panel = '.hub-cascata';
const compact = () => matchMedia('(max-width: 760px), (max-height: 540px)').matches;

export function instalarCascataHub(renderItens) {
  const app = document.getElementById('app');
  let raiz;
  let atraso;

  function fechar(botao = raiz) {
    clearTimeout(atraso);
    if (!botao) return;
    const lista = botao.nextElementSibling;
    if (lista?.matches(panel)) lista.remove();
    botao.setAttribute('aria-expanded', 'false');
    botao.removeAttribute('aria-controls');
    if (botao === raiz) raiz = null;
  }

  function abrir(botao) {
    clearTimeout(atraso);
    if (botao.ariaExpanded === 'true') return botao.nextElementSibling;
    const pai = botao.closest(panel);
    if (!pai) fechar();
    else fecharIrmao(pai, botao);
    const itens = renderItens(botao.dataset.hubNavGrupo);
    if (!itens) return;
    const lista = document.createElement('div');
    lista.className = 'hub-cascata';
    lista.id = 'hub-cascata-' + botao.dataset.hubNavGrupo;
    lista.setAttribute('role', 'menu');
    lista.setAttribute('aria-label', botao.textContent.trim());
    lista.innerHTML = itens;
    botao.after(lista);
    botao.setAttribute('aria-controls', lista.id);
    botao.setAttribute('aria-expanded', 'true');

    // A camada superior evita o recorte pela cápsula com rolagem horizontal.
    const rect = botao.getBoundingClientRect();
    if (!pai) {
      raiz = botao;
      lista.popover = 'manual';
      lista.showPopover();
      const topo = Math.min(rect.bottom + 13, Math.max(8, innerHeight - lista.offsetHeight - 12));
      lista.style.top = topo + 'px';
      const inicio = botao.matches(':last-of-type') ? rect.right - lista.offsetWidth : rect.left;
      lista.style.left = Math.max(12, Math.min(inicio, innerWidth - lista.offsetWidth - 12)) + 'px';
      lista.style.maxHeight = (innerHeight - topo - 10) + 'px';
    } else if (!compact()) {
      const caixa = pai.getBoundingClientRect();
      if (caixa.right + lista.offsetWidth + 8 > innerWidth) {
        lista.classList.add('hub-cascata-esquerda');
        botao.classList.add('hub-seta-esquerda');
      } else botao.classList.remove('hub-seta-esquerda');
      lista.style.top = Math.min(rect.top - 8, innerHeight - lista.offsetHeight - 10) - caixa.top + 'px';
    }
    return lista;
  }

  function fecharIrmao(lista, item) {
    const aberto = lista.querySelector(':scope > [aria-expanded="true"]');
    if (aberto && aberto !== item) fechar(aberto);
  }

  function dentro(alvo) {
    return raiz && (raiz.contains(alvo) || raiz.nextElementSibling?.contains(alvo));
  }

  app.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || compact()) return;
    const item = event.target.closest('.hub-ds-nav button, .hub-ds-nav a');
    if (dentro(event.target)) clearTimeout(atraso);
    if (!item || item.contains(event.relatedTarget)) return;
    clearTimeout(atraso);
    atraso = setTimeout(() => {
      if (!item.isConnected) return;
      if (item.matches(trigger)) abrir(item);
      else if (item.closest(panel)) fecharIrmao(item.closest(panel), item);
      else fechar();
    }, 120);
  });
  app.addEventListener('pointerout', event => {
    if (event.pointerType !== 'mouse' || compact()) return;
    if (event.target.closest('.hub-ds-nav') && !event.relatedTarget?.closest?.('.hub-ds-nav')) {
      clearTimeout(atraso);
      atraso = setTimeout(() => fechar(), 350);
    }
  });
  app.addEventListener('click', event => {
    const botao = event.target.closest(trigger);
    if (!botao) {
      if (event.target.closest(panel + ' a')) fechar();
      return;
    }
    if (botao.ariaExpanded === 'true' && (compact() || event.pointerType === 'touch')) fechar(botao);
    else {
      const lista = abrir(botao);
      if (!event.detail) lista?.firstElementChild?.focus();
    }
  });
  document.addEventListener('pointerdown', event => { if (!dentro(event.target)) fechar(); }, true);
  document.addEventListener('focusin', event => { if (!dentro(event.target)) fechar(); });
  window.addEventListener('resize', () => fechar());
  document.addEventListener('scroll', event => {
    if (raiz && !event.target.closest?.(panel)) fechar();
  }, true);
  document.addEventListener('keydown', event => {
    const item = event.target;
    const lista = item.closest(panel);
    if (event.key === 'Escape' && raiz) {
      const origem = lista?.previousElementSibling || raiz;
      fechar(origem);
      origem.focus({ preventScroll: true });
    } else if (item.matches(trigger) && (event.key === 'ArrowRight' || (!lista && event.key === 'ArrowDown'))) {
      abrir(item)?.firstElementChild?.focus();
    } else if (lista && event.key === 'ArrowLeft') {
      const origem = lista.previousElementSibling;
      fechar(origem);
      origem.focus({ preventScroll: true });
    } else if (lista && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      const itens = [...lista.querySelectorAll(':scope > [role="menuitem"]:not(:disabled)')];
      const indice = itens.indexOf(item) + (event.key === 'ArrowUp' ? -1 : 1);
      const destino = event.key === 'Home' ? itens[0] : event.key === 'End' ? itens.at(-1) : itens[(indice + itens.length) % itens.length];
      fecharIrmao(lista, destino);
      destino?.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}
