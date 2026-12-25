const MODAL_SELECTOR = '.modal-backdrop, .fin-modal-backdrop, .cartas-overlay';
const DIALOG_SELECTOR = '[role="dialog"], .small-modal, .fin-modal';
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled]):not(.hub-native-select-native)',
  'textarea:not([disabled])',
  'iframe',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

// Um item por nível de modal aberto. Sobrevive a renderizações que recriam a tela.
const returnStack = [];
const knownModals = new WeakSet();
let lastFocus = null;
let activeModal = null;

const DESCRIPTOR_ATTRIBUTES = ['onclick', 'aria-label', 'title', 'href', 'name', 'type', 'class'];

function describe(element) {
  if (!element || element === document.body) return null;
  const attributes = Array.from(element.attributes)
    .filter(({ name }) => name.startsWith('data-') || DESCRIPTOR_ATTRIBUTES.includes(name))
    .map(({ name, value }) => [name, value]);
  const descriptor = { element, id: element.id, tag: element.tagName, attributes, text: element.textContent.trim(), index: 0 };
  descriptor.index = Math.max(0, findMatches(descriptor).indexOf(element));
  return descriptor;
}

function findMatches({ tag, attributes, text }) {
  return Array.from(document.getElementsByTagName(tag)).filter(element =>
    element.textContent.trim() === text
    && attributes.every(([name, value]) => element.getAttribute(name) === value));
}

function restoreFocus(descriptor) {
  let target = descriptor && (document.contains(descriptor.element)
    ? descriptor.element
    : (descriptor.id && document.getElementById(descriptor.id)) || findMatches(descriptor)[descriptor.index]);
  if (!target || !isVisible(target)) {
    target = document.querySelector('.hub-page-content') || document.querySelector('main');
    if (target && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  }
  target?.focus({ preventScroll: true });
}

function rememberFocus(element) {
  const modal = element?.closest(MODAL_SELECTOR);
  if (element && (!modal || knownModals.has(modal))) lastFocus = describe(element);
}

document.addEventListener('focusin', event => rememberFocus(event.target.closest?.('*')), true);
// Nem todo navegador foca o botão no clique.
document.addEventListener('click', event => rememberFocus(event.target.closest?.('button, a[href], input, [tabindex]')), true);

function isVisible(element) {
  return Boolean(element && (element.offsetWidth || element.offsetHeight || element.getClientRects().length));
}

function getDialog(backdrop) {
  return backdrop.querySelector(DIALOG_SELECTOR) || backdrop;
}

function getOpenModals() {
  return Array.from(document.querySelectorAll(MODAL_SELECTOR)).filter(isVisible);
}

function isContainedModal(modal) {
  return modal.classList.contains('hub-modal-backdrop--contained')
    || Boolean(modal.closest('.hub-modal-scope'));
}

function ensureHeadingId(dialog) {
  const heading = dialog.querySelector('h1, h2, h3, h4, h5, h6');
  if (!heading) return;

  if (!heading.id) {
    heading.id = `modal-title-${Math.random().toString(36).slice(2, 10)}`;
  }

  dialog.setAttribute('aria-labelledby', heading.id);
  dialog.removeAttribute('aria-label');
}

function enhanceModal(backdrop) {
  const dialog = getDialog(backdrop);
  if (!dialog) return;

  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
  ensureHeadingId(dialog);
  knownModals.add(backdrop);
}

function updateScrollLock() {
  const hasViewportModal = getOpenModals().some(
    (modal) => !isContainedModal(modal)
  );
  document.body.classList.toggle('modal-is-open', hasViewportModal);
}

function focusInitialElement(dialog) {
  const target = dialog.querySelector('[autofocus], input:not([type="hidden"]):not([disabled]), select:not([disabled]):not(.hub-native-select-native), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])') || dialog;
  target.focus({ preventScroll: true });
}

function focusTrap(event) {
  if (event.key !== 'Tab' || !activeModal) return;

  const dialog = getDialog(activeModal);
  const focusable = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isVisible);
  if (!focusable.length) {
    event.preventDefault();
    dialog.focus({ preventScroll: true });
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (document.activeElement === document.body || document.activeElement === dialog) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function closeWithEscape() {
  if (!activeModal) return;

  const dialog = getDialog(activeModal);
  const closeButton = dialog.querySelector(
    '[data-modal-close], [data-rh-action^="close"], [data-fin-action*="close"], button[aria-label*="Fechar" i], button[title*="Fechar" i], .modal-close, .icon-btn'
  );

  if (closeButton && !closeButton.disabled) {
    closeButton.click();
    return;
  }

  activeModal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

function syncModals() {
  const openModals = getOpenModals();
  openModals.forEach((modal) => {
    if (isContainedModal(modal)) modal.classList.add('hub-modal-backdrop--contained');
    enhanceModal(modal);
  });
  const nextModal = openModals[openModals.length - 1] || null;
  let closed = null;
  while (returnStack.length > openModals.length) closed = { to: returnStack.pop() };
  while (returnStack.length < openModals.length) returnStack.push(lastFocus);

  if (nextModal !== activeModal) {
    activeModal = nextModal;
    if (activeModal && !closed) {
      focusInitialElement(getDialog(activeModal));
    }
  }

  updateScrollLock();
  if (closed) restoreFocus(closed.to);
}

const observer = new MutationObserver(syncModals);

// Em window para rodar antes dos ouvintes do documento e ver a lista ainda aberta.
window.addEventListener('keydown', event => {
  if (!activeModal) return;
  if (event.key === 'Escape') {
    if (document.querySelector('[role="combobox"][aria-expanded="true"]')) return;
    event.preventDefault();
    closeWithEscape();
    return;
  }
  focusTrap(event);
}, true);

observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
syncModals();
