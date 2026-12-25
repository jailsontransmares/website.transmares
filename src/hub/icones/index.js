import formas from './formas.js';
import './animacoes.css';

// Aceita as mesmas grafias de antes: 'trash-2', 'trash2' ou 'Trash2'.
const chave = nome => nome.replace(/[-_ ]/g, '').toLowerCase();
const canonicos = new Map(Object.keys(formas).map(nome => [chave(nome), nome]));

const NS = 'http://www.w3.org/2000/svg';
const PADRAO = {
  xmlns: NS,
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round'
};

function criarElemento(tag, atributos) {
  const elemento = document.createElementNS(NS, tag);
  Object.entries(atributos).forEach(([nome, valor]) => elemento.setAttribute(nome, String(valor)));
  return elemento;
}

function substituir(elemento, attrs) {
  const nome = elemento.getAttribute('data-lucide');
  const canonico = canonicos.get(chave(nome || ''));
  const forma = formas[canonico];
  if (!forma) {
    console.warn(`Ícone não encontrado: ${nome}`);
    return;
  }

  const originais = Object.fromEntries(Array.from(elemento.attributes, a => [a.name, a.value]));
  const classes = new Set([
    'lucide',
    `lucide-${nome}`,
    `a-${canonico}`,
    ...(originais.class || '').split(/\s+/).filter(c => c && !/^(lucide|a)-/.test(c))
  ]);
  const svg = criarElemento('svg', {
    ...PADRAO,
    'aria-hidden': 'true',
    ...attrs,
    ...originais,
    class: [...classes].join(' ')
  });

  forma.forEach(([tag, atributos], indice) => {
    svg.appendChild(criarElemento(tag, { ...atributos, class: `e${indice + 1}`, pathLength: 1 }));
  });
  elemento.replaceWith(svg);
}

export function createIcons({ root = document, attrs = {} } = {}) {
  root.querySelectorAll('[data-lucide]').forEach(elemento => substituir(elemento, attrs));
}
