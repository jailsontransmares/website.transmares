/* Ordem dos grupos da lista de produtos, definida arrastando os botões de grupo. */
import { ordenarPorChaves } from './homeOrdem.js';

// Grupo que não está na ordem salva vai para o fim, em ordem alfabética.
export function ordenarGrupos(nomes, ordem = []) {
  const alfabeticos = [...new Set(nomes)].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
  return ordenarPorChaves(alfabeticos, ordem, nome => nome);
}

export function moverGrupo(ordem, arrastado, alvo) {
  const destino = ordem.indexOf(alvo);
  if (arrastado === alvo || destino < 0 || !ordem.includes(arrastado)) return [...ordem];
  const nova = ordem.filter(nome => nome !== arrastado);
  nova.splice(destino, 0, arrastado);
  return nova;
}

export function ativarArrasteGrupos(raiz, aoMover) {
  const botao = evento => evento.target.closest?.('.ar-matriz-chips button[draggable="true"]');
  let arrastado = '';
  const limpar = () => raiz.querySelectorAll('.ar-matriz-chips .is-arrastando, .ar-matriz-chips .is-alvo')
    .forEach(item => item.classList.remove('is-arrastando', 'is-alvo'));

  raiz.addEventListener('dragstart', evento => {
    const origem = botao(evento);
    if (!origem) return;
    arrastado = origem.dataset.group;
    evento.dataTransfer.effectAllowed = 'move';
    evento.dataTransfer.setData('text/plain', arrastado);
    origem.classList.add('is-arrastando');
  });

  raiz.addEventListener('dragover', evento => {
    const alvo = botao(evento);
    if (!arrastado || !alvo) return;
    evento.preventDefault();
    raiz.querySelectorAll('.ar-matriz-chips .is-alvo').forEach(item => item.classList.remove('is-alvo'));
    if (alvo.dataset.group !== arrastado) alvo.classList.add('is-alvo');
  });

  raiz.addEventListener('drop', evento => {
    const alvo = botao(evento);
    if (!arrastado || !alvo) return;
    evento.preventDefault();
    const origem = arrastado;
    arrastado = '';
    limpar();
    if (alvo.dataset.group !== origem) aoMover(origem, alvo.dataset.group);
  });

  // Esc ou soltar fora dos botões não muda a ordem.
  raiz.addEventListener('dragend', () => { arrastado = ''; limpar(); });
}
