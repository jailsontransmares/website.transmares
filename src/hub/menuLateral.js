import './menuLateral.css';

// Menu lateral do Hub. Vive fora do #app para não ser recriado a cada troca de tela:
// recolher, expandir e rolar não perdem estado.
const CHAVE_RECOLHIDO = 'hub-menu-recolhido';
const estreito = window.matchMedia('(max-width: 900px)');
const grupos = new Map();
let menu = null;
let dados = { itens: [], navegar: () => {} };
let assinatura = '';
let busca = '';
let flutuante = null;
const compacto = window.matchMedia('(max-width: 1365px)');

const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const semAcento = valor => String(valor || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Sem escolha salva, telas menores que 1366px começam recolhidas.
function lerRecolhido() {
  let salvo = null;
  try { salvo = localStorage.getItem(CHAVE_RECOLHIDO); } catch { /* segue a largura da tela */ }
  return salvo === null ? compacto.matches : salvo === 'true';
}

function marcarBotao() {
  const aberto = estreito.matches
    ? document.body.classList.contains('hub-menu-aberto')
    : !document.body.classList.contains('hub-menu-recolhido');
  document.querySelectorAll('[data-menu-alternar]').forEach(botao => botao.setAttribute('aria-expanded', String(aberto)));
}

function aplicarRecolhido(valor) {
  fecharFlutuante();
  document.body.classList.toggle('hub-menu-recolhido', valor);
  marcarBotao();
}

function definirRecolhido(valor) {
  try { localStorage.setItem(CHAVE_RECOLHIDO, String(valor)); } catch { /* vale só na sessão */ }
  aplicarRecolhido(valor);
}

function fecharFlutuante() {
  if (!flutuante) return;
  flutuante.ancora.setAttribute('aria-expanded', 'false');
  flutuante.el.remove();
  flutuante = null;
}

function abrirFlutuante(ancora) {
  const item = dados.itens.find(i => i.id === ancora.dataset.grupo);
  fecharFlutuante();
  if (!item) return;
  const el = document.createElement('div');
  el.className = 'hub-menu-flutuante hub-ds no-print';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', item.label);
  flutuante = { el, ancora, item };
  document.body.append(el);
  renderFlutuante();
  ancora.setAttribute('aria-expanded', 'true');
  el.querySelector('a, button')?.focus({ preventScroll: true });
  el.addEventListener('click', event => {
    const grupo = event.target.closest('[data-grupo]');
    if (grupo) {
      grupos.set(grupo.dataset.grupo, grupo.getAttribute('aria-expanded') !== 'true');
      renderFlutuante();
      el.querySelector(`[data-grupo="${CSS.escape(grupo.dataset.grupo)}"]`)?.focus();
      return;
    }
    seguirLink(event);
  });
}

// Ancora no ícone, sem passar por trás do cabeçalho nem sair da tela. Refeito a cada
// render, porque abrir um subgrupo aumenta a altura do painel.
function posicionarFlutuante() {
  const { el, ancora } = flutuante;
  const lateral = menu.getBoundingClientRect();
  const topo = lateral.top + 8;
  el.style.maxHeight = `${window.innerHeight - topo - 8}px`;
  el.style.left = `${Math.min(lateral.right + 8, window.innerWidth - el.offsetWidth - 8)}px`;
  el.style.top = `${Math.max(topo, Math.min(ancora.getBoundingClientRect().top, window.innerHeight - el.offsetHeight - 8))}px`;
}

function renderFlutuante() {
  const { el, item } = flutuante;
  el.innerHTML = `<strong>${escapar(item.label)}</strong>${item.filhos.map(filho => renderItem(filho, 1)).join('')}`;
  posicionarFlutuante();
}

function seguirLink(event) {
  const link = event.target.closest('a[href]');
  if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  fecharFlutuante();
  abrirGaveta(false);
  dados.navegar(link.getAttribute('href'));
}

const recolhido = () => !estreito.matches && document.body.classList.contains('hub-menu-recolhido');

function abrirGaveta(aberta) {
  document.body.classList.toggle('hub-menu-aberto', aberta);
  marcarBotao();
}

function filtrar(itens, termo) {
  if (!termo) return itens;
  return itens.flatMap(item => {
    if (semAcento(item.label).includes(termo)) return [item];
    const filhos = filtrar(item.filhos || [], termo);
    return filhos.length ? [{ ...item, filhos }] : [];
  });
}

function renderItem(item, nivel) {
  const icone = nivel === 0 ? `<i data-lucide="${escapar(item.icone)}" aria-hidden="true"></i>` : '';
  const rotulo = `<span class="hub-menu-rotulo">${escapar(item.label)}</span>`;
  const dica = nivel === 0 ? `title="${escapar(item.label)}"` : '';
  if (!item.filhos) {
    if (!item.href) return `<span class="hub-menu-item is-planejado">${icone}${rotulo}<small>Em breve</small></span>`;
    return `<a class="hub-menu-item" href="${escapar(item.href)}" ${dica} ${item.ativo ? 'aria-current="page"' : ''}>${icone}${rotulo}</a>`;
  }
  const aberto = busca ? true : (grupos.get(item.id) ?? item.ativo);
  return `
    <div class="hub-menu-grupo">
      <button class="hub-menu-item ${item.ativo ? 'is-ativo' : ''}" type="button" data-grupo="${escapar(item.id)}" aria-expanded="${aberto}" ${dica}>
        ${icone}${rotulo}<i class="hub-menu-seta" data-lucide="chevron-down" aria-hidden="true"></i>
      </button>
      <div class="hub-menu-filhos" ${aberto ? '' : 'hidden'}>${item.filhos.map(filho => renderItem(filho, nivel + 1)).join('')}</div>
    </div>`;
}

function renderLista() {
  const lista = menu.querySelector('.hub-menu-lista');
  const rolagem = lista.scrollTop;
  const foco = lista.contains(document.activeElement) ? document.activeElement : null;
  const chave = foco && (foco.dataset.grupo ? `[data-grupo="${CSS.escape(foco.dataset.grupo)}"]` : `[href="${CSS.escape(foco.getAttribute('href'))}"]`);
  lista.innerHTML = filtrar(dados.itens, semAcento(busca)).map(item => renderItem(item, 0)).join('')
    || '<p class="hub-menu-vazio" role="status">Nenhum item encontrado.</p>';
  lista.scrollTop = rolagem;
  if (chave) lista.querySelector(chave)?.focus({ preventScroll: true });
}

function montar() {
  menu = document.createElement('aside');
  menu.id = 'hub-menu';
  menu.className = 'hub-menu hub-ds no-print';
  menu.innerHTML = `
    <div class="hub-menu-topo">
      <label class="hub-menu-busca">
        <i data-lucide="search" aria-hidden="true"></i>
        <input type="search" placeholder="Buscar no menu" aria-label="Buscar no menu" autocomplete="off">
      </label>
    </div>
    <nav class="hub-menu-lista" aria-label="Navegação principal do HUB"></nav>`;

  const fundo = document.createElement('div');
  fundo.className = 'hub-menu-fundo no-print';
  document.body.append(menu, fundo);

  const campo = menu.querySelector('input');
  campo.addEventListener('input', () => { busca = campo.value; renderLista(); });
  // O botão fica no cabeçalho, que é recriado a cada tela: por isso a delegação.
  document.addEventListener('click', event => {
    if (event.target.closest('[data-menu-alternar]')) {
      if (estreito.matches) abrirGaveta(!document.body.classList.contains('hub-menu-aberto'));
      else definirRecolhido(!recolhido());
    }
  });
  document.addEventListener('pointerdown', event => {
    if (flutuante && !flutuante.el.contains(event.target) && !flutuante.ancora.contains(event.target)) fecharFlutuante();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const ancora = flutuante?.ancora;
    fecharFlutuante();
    ancora?.focus();
    abrirGaveta(false);
  });
  window.addEventListener('resize', () => { fecharFlutuante(); marcarBotao(); });
  window.addEventListener('popstate', fecharFlutuante);
  window.addEventListener('scroll', fecharFlutuante, { passive: true });
  const marcarRolagem = () => document.body.classList.toggle('hub-rolado', window.scrollY > 4);
  window.addEventListener('scroll', marcarRolagem, { passive: true });
  marcarRolagem();
  compacto.addEventListener('change', () => aplicarRecolhido(lerRecolhido()));
  fundo.addEventListener('click', () => abrirGaveta(false));
  menu.addEventListener('click', event => {
    if (event.target.closest('.hub-menu-busca') && recolhido()) {
      definirRecolhido(false);
      campo.focus();
      return;
    }
    const grupo = event.target.closest('[data-grupo]');
    if (grupo) {
      if (recolhido()) {
        if (flutuante?.ancora === grupo) fecharFlutuante();
        else abrirFlutuante(grupo);
        return;
      }
      grupos.set(grupo.dataset.grupo, grupo.getAttribute('aria-expanded') !== 'true');
      renderLista();
      return;
    }
    seguirLink(event);
  });
  aplicarRecolhido(lerRecolhido());
}

/**
 * @param {Array<{id:string,label:string,icone:string,href?:string,ativo:boolean,filhos?:Array}>} itens
 * @param {(caminho:string)=>void} navegar
 */
export function atualizarMenuLateral(itens, navegar) {
  if (!menu) montar();
  dados = { itens, navegar };
  const nova = JSON.stringify(itens);
  requestAnimationFrame(marcarBotao);
  if (nova === assinatura) return;
  fecharFlutuante();
  assinatura = nova;
  renderLista();
}
