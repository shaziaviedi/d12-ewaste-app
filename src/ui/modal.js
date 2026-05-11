import { iconClose } from './icons.js';
import { dismissModal, revealModal, scheduleModalFocus } from './modal-mount.js';

/**
 * @param {object} opts
 * @param {string} opts.title
 * @param {HTMLElement | string} opts.body
 * @param {(close: () => void) => { label: string, variant?: 'ghost'|'primary'|'danger'|'success', onClick?: (close: () => void) => void }[]} opts.actions
 * @param {string} [opts.dialogClass] Extra class(es) on `.modal__dialog` (e.g. width modifiers).
 */
export function openModal({ title, body, actions, dialogClass } = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return () => {};

  const prevActive = document.activeElement;

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'modal-title');

  const backdrop = document.createElement('div');
  backdrop.className = 'modal__backdrop';

  const dialog = document.createElement('div');
  dialog.className = dialogClass ? `modal__dialog ${dialogClass}`.trim() : 'modal__dialog';

  const header = document.createElement('div');
  header.className = 'modal__header';

  const h2 = document.createElement('h2');
  h2.className = 'modal__title';
  h2.id = 'modal-title';
  h2.textContent = title;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'modal__close';
  closeBtn.setAttribute('aria-label', 'Close');
  closeBtn.appendChild(iconClose(22));

  header.append(h2, closeBtn);

  const bodyEl = document.createElement('div');
  bodyEl.className = 'modal__body';
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else bodyEl.appendChild(body);

  const footer = document.createElement('div');
  footer.className = 'modal__footer';

  const close = () => {
    document.removeEventListener('keydown', onKeydown);
    dismissModal(modal, () => {
      if (prevActive instanceof HTMLElement) prevActive.focus();
    });
  };

  const onKeydown = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKeydown);

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);

  const actionDefs = actions(close);
  actionDefs.forEach((action) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = action.label;
    btn.className =
      action.variant === 'primary'
        ? 'btn btn--primary'
        : action.variant === 'danger'
          ? 'btn btn--danger'
          : action.variant === 'success'
            ? 'btn btn--success'
            : 'btn btn--ghost';
    btn.addEventListener('click', () => {
      action.onClick?.(close);
    });
    footer.appendChild(btn);
  });

  dialog.append(header, bodyEl, footer);
  modal.append(backdrop, dialog);
  root.appendChild(modal);
  revealModal(modal);

  const bodyFocusable = bodyEl.querySelector(
    'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])',
  );
  const footerBtn = footer.querySelector('button:not([disabled])');
  const focusable =
    bodyFocusable instanceof HTMLElement
      ? bodyFocusable
      : footerBtn instanceof HTMLElement
        ? footerBtn
        : closeBtn;

  scheduleModalFocus(focusable instanceof HTMLElement ? focusable : closeBtn);

  return close;
}

function buildTransactionFields() {
  const wrap = document.createElement('div');

  const fields = [
    { id: 'tx-item', label: 'Item', type: 'text', placeholder: 'Name or catalog ID' },
    { id: 'tx-name', label: 'Your name', type: 'text', placeholder: '' },
    { id: 'tx-notes', label: 'Notes', type: 'textarea', placeholder: 'Optional details' },
  ];

  fields.forEach((f) => {
    const field = document.createElement('div');
    field.className = 'field';

    const lab = document.createElement('label');
    lab.className = 'field__label';
    lab.htmlFor = f.id;
    lab.textContent = f.label;

    let input;
    if (f.type === 'textarea') {
      input = document.createElement('textarea');
      input.className = 'field__textarea';
      input.rows = 4;
    } else {
      input = document.createElement('input');
      input.type = f.type;
      input.className = 'field__input';
    }
    input.id = f.id;
    input.placeholder = f.placeholder;

    field.append(lab, input);
    wrap.appendChild(field);
  });

  return wrap;
}

function readTransactionPayload(body) {
  const item = /** @type {HTMLInputElement} */ (body.querySelector('#tx-item')).value.trim();
  const name = /** @type {HTMLInputElement} */ (body.querySelector('#tx-name')).value.trim();
  const notes = /** @type {HTMLTextAreaElement} */ (body.querySelector('#tx-notes')).value.trim();
  return { item, name, notes };
}

/**
 * @param {(payload: { item: string, name: string, notes: string }) => void} [onConfirm]
 */
export function openCheckoutModal(onConfirm) {
  const body = buildTransactionFields();
  return openModal({
    title: 'Check out',
    body,
    actions: (close) => [
      { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
      {
        label: 'Confirm checkout',
        variant: 'primary',
        onClick: (c) => {
          onConfirm?.(readTransactionPayload(body));
          c();
        },
      },
    ],
  });
}

/**
 * @param {(payload: { item: string, name: string, notes: string }) => void} [onConfirm]
 */
export function openReturnModal(onConfirm) {
  const body = buildTransactionFields();
  return openModal({
    title: 'Return',
    body,
    actions: (close) => [
      { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
      {
        label: 'Confirm return',
        variant: 'primary',
        onClick: (c) => {
          onConfirm?.(readTransactionPayload(body));
          c();
        },
      },
    ],
  });
}

/**
 * @param {(payload: { item: string, name: string, notes: string }) => void} [onConfirm]
 */
export function openDonationModal(onConfirm) {
  const body = buildTransactionFields();
  return openModal({
    title: 'Donation',
    body,
    actions: (close) => [
      { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
      {
        label: 'Submit donation',
        variant: 'primary',
        onClick: (c) => {
          onConfirm?.(readTransactionPayload(body));
          c();
        },
      },
    ],
  });
}
