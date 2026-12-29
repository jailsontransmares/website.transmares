// Barra superior de grupos: a mesma árvore do menu lateral, com as abas internas na cascata.
// Funções puras; quem sabe de permissão, rota e base do Hub é o app.

const DISPONIVEIS = ['active', 'alias-required'];

const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function montarBarra(menu, { rota, href, normalizar, permitido = () => true }) {
  let melhor = { pontos: 0, caminho: [] };

  const montar = (item, pais) => {
    const no = {
      id: item.id,
      label: item.label,
      href: DISPONIVEIS.includes(item.status || 'active') && item.route ? href(item) : '',
      atual: false,
      filhos: []
    };
    const caminho = [...pais, no];

    for (const destino of [item.route, item.legacyRoute].filter(Boolean).map(normalizar)) {
      // ">=": no empate vence o filho, visitado depois do pai.
      if (destino && (rota === destino || rota.startsWith(`${destino}/`)) && destino.length >= melhor.pontos) {
        melhor = { pontos: destino.length, caminho };
      }
    }

    no.filhos = [...(item.children || []), ...(item.abas || [])]
      .filter(permitido)
      .map(filho => montar(filho, caminho));
    return no;
  };

  // Grupo com um único filho de mesmo nome vira link direto, como no menu lateral.
  const enxugar = no => {
    if (no.filhos.length === 1 && no.filhos[0].label === no.label) return enxugar(no.filhos[0]);
    return { ...no, filhos: no.filhos.map(enxugar) };
  };

  const raizes = menu.filter(permitido).map(item => ({ item, no: montar(item, []) }));
  melhor.caminho.forEach(no => { no.atual = true; });

  const raiz = raizes.find(({ no }) => no.atual);
  if (!raiz || !raiz.no.filhos.length) return [];
  // Área sem grupo (Central de Senhas, Financeiro, RH): um botão com as abas na cascata.
  return (raiz.item.type === 'group' ? raiz.no.filhos : [raiz.no]).map(enxugar);
}

export function encontrarNoBarra(nos, id) {
  for (const no of nos) {
    if (no.id === id) return no;
    const achado = encontrarNoBarra(no.filhos, id);
    if (achado) return achado;
  }
  return null;
}

export function renderItensBarra(nos = [], { menuitem = false } = {}) {
  const papel = menuitem ? ' role="menuitem"' : '';
  return nos.map(no => {
    const rotulo = escapar(no.label);
    if (no.filhos.length) {
      return `<button type="button"${papel} data-hub-nav-grupo="${escapar(no.id)}" aria-haspopup="menu" aria-expanded="false"${no.atual ? ' aria-current="true"' : ''}>${rotulo}</button>`;
    }
    if (!no.href) return `<button type="button"${papel} disabled>${rotulo} · Em breve</button>`;
    return `<a${papel} data-hub-nav-rota href="${escapar(no.href)}"${no.atual ? ' aria-current="page"' : ''}>${rotulo}</a>`;
  }).join('');
}
