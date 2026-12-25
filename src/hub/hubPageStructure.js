// Ajustes de estrutura que valem para todas as telas: título da aba, título principal e atalho para o conteúdo.
let nomeSistema = 'Hub Transmares';
let agendado = false;

export function atualizarTituloPagina(nome) {
  if (nome) nomeSistema = nome;
  const tela = document.querySelector('.hub-breadcrumb [aria-current="page"]')?.textContent.trim();
  const titulo = tela ? `${tela} · ${nomeSistema}` : nomeSistema;
  if (document.title !== titulo) document.title = titulo;
}

function obterConteudo() {
  // Nas telas internas o main envolve o cabeçalho, por isso o conteúdo tem prioridade.
  return document.querySelector('.hub-page-content') || document.querySelector('main');
}

// Telas que começam em h2 passam a anunciá-lo como título principal, sem mudar o visual.
function garantirTituloPrincipal() {
  const conteudo = obterConteudo();
  if (!conteudo || document.querySelector('#app h1, #app [aria-level="1"]')) return;
  conteudo.querySelector('h2')?.setAttribute('aria-level', '1');
}

function criarAtalho() {
  const atalho = document.createElement('button');
  atalho.type = 'button';
  atalho.className = 'hub-skip-link';
  atalho.textContent = 'Pular para o conteúdo';
  // Botão em vez de âncora: as rotas do Hub usam o hash do endereço.
  atalho.addEventListener('click', () => {
    const conteudo = obterConteudo();
    if (!conteudo) return;
    if (!conteudo.hasAttribute('tabindex')) conteudo.setAttribute('tabindex', '-1');
    conteudo.focus();
  });
  document.body.prepend(atalho);
}

function atualizar() {
  agendado = false;
  atualizarTituloPagina();
  garantirTituloPrincipal();
}

criarAtalho();
new MutationObserver(() => {
  if (agendado) return;
  agendado = true;
  window.requestAnimationFrame(atualizar);
}).observe(document.getElementById('app'), { childList: true, subtree: true });
atualizar();
