// Confirmação no lugar do window.confirm: <dialog> nativo, que já prende o foco,
// fecha com Esc e devolve o foco a quem o abriu.
export function confirmarHub({ titulo, mensagem, confirmar = 'Confirmar', cancelar = 'Cancelar', perigo = false }) {
  // Uma pergunta por vez: um segundo clique não empilha diálogos.
  if (document.querySelector('.hub-confirm-dialog')) return Promise.resolve(false);

  const dialog = document.createElement('dialog');
  dialog.className = 'hub-ds hub-ds-dialog hub-confirm-dialog';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-labelledby', 'hub-confirm-titulo');
  dialog.setAttribute('aria-describedby', 'hub-confirm-mensagem');
  dialog.innerHTML = `
    <h2 id="hub-confirm-titulo"></h2>
    <p id="hub-confirm-mensagem"></p>
    <form method="dialog" class="hub-confirm-acoes">
      <button class="hub-ds-button" value="cancelar" autofocus></button>
      <button class="hub-ds-button ${perigo ? 'hub-ds-button--danger' : 'hub-ds-button--primary'}" value="confirmar"></button>
    </form>
  `;
  dialog.querySelector('h2').textContent = titulo;
  dialog.querySelector('p').textContent = mensagem;
  const [botaoCancelar, botaoConfirmar] = dialog.querySelectorAll('button');
  botaoCancelar.textContent = cancelar;
  botaoConfirmar.textContent = confirmar;

  // Cliques e Esc daqui não chegam aos ouvintes da tela (filtros e menu lateral).
  dialog.addEventListener('click', event => event.stopPropagation());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.stopPropagation();
  });

  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'confirmar');
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
