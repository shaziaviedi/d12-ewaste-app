import { openModal } from './modal.js';
import { iconMinus, iconPlus } from './icons.js';
import { dismissModal, revealModal, scheduleModalFocus } from './modal-mount.js';
import {
  getStockTotal,
  getOutQuantity,
  getShelfQuantity,
  isFullyAvailable,
  verifyReturnIdentity,
} from '../tool-inventory.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * @param {object} tool
 * @param {{
 *   onCheckout: (tool: object) => void,
 *   onReturn: (tool: object) => void,
 *   onRemove: (tool: object) => void,
 * }} handlers
 */
export function openToolDetailModal(tool, { onCheckout, onReturn, onRemove }) {
  const wrap = document.createElement('div');
  wrap.className = 'tool-detail';

  const stock = getStockTotal(tool);
  const out = getOutQuantity(tool);
  const shelf = getShelfQuantity(tool);
  const fullyAvail = isFullyAvailable(tool);

  const badge = document.createElement('span');
  if (fullyAvail) {
    badge.className = 'tool-detail__badge tool-detail__badge--ok';
    badge.textContent = 'Available';
  } else if (shelf === 0) {
    badge.className = 'tool-detail__badge tool-detail__badge--out';
    badge.textContent = 'Checked out';
  } else {
    badge.className = 'tool-detail__badge tool-detail__badge--partial';
    badge.textContent = `Partially out · ${shelf} shelf · ${out} out`;
  }

  const locLab = document.createElement('p');
  locLab.className = 'field__label';
  locLab.textContent = 'Shop storage location';

  const locVal = document.createElement('p');
  locVal.className = 'tool-detail__value';
  locVal.textContent = tool.homeLocation ?? '-';

  wrap.append(badge, locLab, locVal);

  if (stock > 1 || out > 0) {
    const inv = document.createElement('p');
    inv.className = 'tool-detail__inventory';
    inv.textContent = `Inventory · Pool ${stock} · On shelf ${shelf} · With borrower ${out}`;
    wrap.appendChild(inv);
  }

  if (!fullyAvail && tool.checkedOutMeta && typeof tool.checkedOutMeta === 'object') {
    const meta = tool.checkedOutMeta;
    const metaBlock = document.createElement('div');
    metaBlock.className = 'tool-detail__meta';

    if (meta.studentId != null || meta.firstName != null || meta.lastName != null) {
      const fullName = `${meta.firstName ?? ''} ${meta.lastName ?? ''}`.trim();
      metaBlock.innerHTML = `
        <p class="field__label">Student</p>
        <p class="tool-detail__value">${esc(fullName || '-')}</p>
        <p class="field__label">Student ID</p>
        <p class="tool-detail__value">${esc(meta.studentId ?? '-')}</p>
        <p class="field__label">Check-out date</p>
        <p class="tool-detail__value">${esc(meta.date ?? '-')}</p>
        <p class="field__label">Contact</p>
        <p class="tool-detail__value">${esc(meta.phone ?? '-')}</p>
        <p class="field__label">Quantity</p>
        <p class="tool-detail__value">${esc(meta.quantity != null ? String(meta.quantity) : '-')}</p>
      `;
    } else {
      const borrower = meta.borrower ?? '';
      const due = meta.dueDate ?? '';
      metaBlock.innerHTML = `
        <p class="field__label">Borrowed by</p>
        <p class="tool-detail__value">${esc(borrower)}</p>
        <p class="field__label">Due</p>
        <p class="tool-detail__value">${esc(due)}</p>
      `;
    }
    wrap.appendChild(metaBlock);
  }

  openModal({
    title: tool.name ?? 'Tool',
    body: wrap,
    actions: (close) => {
      const row = [{ label: 'Close', variant: 'ghost', onClick: (c) => c() }];
      row.push({
        label: 'Remove tool',
        variant: 'danger',
        onClick: (c) => {
          c();
          onRemove(tool);
        },
      });
      if (fullyAvail) {
        row.push({
          label: 'Check out',
          variant: 'primary',
          onClick: (c) => {
            c();
            onCheckout(tool);
          },
        });
      } else {
        row.push({
          label: 'Return',
          variant: 'primary',
          onClick: (c) => {
            c();
            onReturn(tool);
          },
        });
      }
      return row;
    },
  });
}

function normalizePhoneDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function isPhoneValid(value) {
  return normalizePhoneDigits(value).length >= 10;
}

/**
 * @param {object} tool
 * @param {(payload: {
 *   firstName: string,
 *   lastName: string,
 *   studentId: string,
 *   date: string,
 *   phone: string,
 *   quantity: number
 * }) => void} onConfirm
 */
export function openStudentCheckoutModal(tool, onConfirm) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  const prevActive = document.activeElement;

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'checkout-modal-title');

  const backdrop = document.createElement('div');
  backdrop.className = 'modal__backdrop';

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog modal__dialog--checkout';

  const shell = document.createElement('div');
  shell.className = 'checkout-form';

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

  backdrop.addEventListener('click', close);

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'checkout-form__back btn';
  backBtn.textContent = 'Back';
  backBtn.addEventListener('click', close);

  const title = document.createElement('h2');
  title.className = 'checkout-form__title';
  title.id = 'checkout-modal-title';
  title.textContent = 'Student Check-out Form';

  const subtitle = document.createElement('p');
  subtitle.className = 'checkout-form__subtitle';
  subtitle.textContent =
    'Please fill out this form to complete the student checkout process';

  const stockCap = getStockTotal(tool);

  const pillsRow = document.createElement('div');
  pillsRow.className = 'checkout-form__pills';
  const pillQty = document.createElement('span');
  pillQty.className = 'checkout-pill';
  pillQty.textContent = 'Quantity';
  const pillQtyVal = document.createElement('span');
  pillQtyVal.className = 'checkout-pill checkout-pill--value';
  pillQtyVal.textContent = '1';
  pillsRow.append(pillQty, pillQtyVal);

  const mkSplitField = (topLabel, leftInput, rightInput, leftHint, rightHint) => {
    const block = document.createElement('div');
    block.className = 'checkout-form__field-block';
    const lab = document.createElement('p');
    lab.className = 'checkout-form__block-label';
    lab.textContent = topLabel;
    const row = document.createElement('div');
    row.className = 'checkout-form__split';
    const wrapL = document.createElement('div');
    wrapL.className = 'checkout-form__split-cell';
    wrapL.appendChild(leftInput);
    const hintL = document.createElement('span');
    hintL.className = 'checkout-form__sub-label';
    hintL.textContent = leftHint;
    wrapL.appendChild(hintL);
    const wrapR = document.createElement('div');
    wrapR.className = 'checkout-form__split-cell';
    wrapR.appendChild(rightInput);
    const hintR = document.createElement('span');
    hintR.className = 'checkout-form__sub-label';
    hintR.textContent = rightHint;
    wrapR.appendChild(hintR);
    row.append(wrapL, wrapR);
    block.append(lab, row);
    return block;
  };

  const mkFullField = (labelText, input, subLabel = '') => {
    const block = document.createElement('div');
    block.className = 'checkout-form__field-block';
    const lab = document.createElement('p');
    lab.className = 'checkout-form__block-label';
    lab.textContent = labelText;
    block.appendChild(lab);
    block.appendChild(input);
    if (subLabel) {
      const sub = document.createElement('span');
      sub.className = 'checkout-form__sub-label';
      sub.textContent = subLabel;
      block.appendChild(sub);
    }
    return block;
  };

  const inp = (cls, ph, type = 'text') => {
    const el = document.createElement('input');
    el.type = type;
    el.className = cls;
    el.placeholder = ph;
    return el;
  };

  const firstNameIn = inp('checkout-form__input', '', 'text');
  firstNameIn.autocomplete = 'given-name';
  const lastNameIn = inp('checkout-form__input', '', 'text');
  lastNameIn.autocomplete = 'family-name';
  const nameBlock = mkSplitField(
    'Student Full Name',
    firstNameIn,
    lastNameIn,
    'First Name',
    'Last Name',
  );

  const studentIdIn = inp('checkout-form__input', '', 'text');
  studentIdIn.autocomplete = 'off';
  const idBlock = mkFullField('Student ID Number', studentIdIn);

  const dateIn = inp('checkout-form__input checkout-form__input--date', '', 'date');
  const dateBlock = mkFullField('Date of Check-out', dateIn, 'Date');

  const phoneIn = inp('checkout-form__input', '(000) 000-0000', 'tel');
  phoneIn.autocomplete = 'tel';
  const phoneBlock = document.createElement('div');
  phoneBlock.className = 'checkout-form__field-block';
  const phoneLab = document.createElement('p');
  phoneLab.className = 'checkout-form__block-label';
  phoneLab.textContent = 'Contact Number';
  phoneBlock.appendChild(phoneLab);
  phoneBlock.appendChild(phoneIn);
  const phoneHint = document.createElement('p');
  phoneHint.className = 'checkout-form__phone-hint';
  phoneHint.textContent = 'Please enter a valid phone number.';
  phoneBlock.appendChild(phoneHint);

  let qty = 1;
  const qtyInput = document.createElement('input');
  qtyInput.type = 'number';
  qtyInput.className = 'checkout-form__qty-input';
  qtyInput.min = '1';
  qtyInput.max = String(Math.min(999, stockCap));
  qtyInput.value = '1';
  qtyInput.setAttribute('aria-label', 'Quantity');

  function syncQtyDisplay() {
    const n = Math.min(
      stockCap,
      Math.max(1, parseInt(qtyInput.value, 10) || 1),
    );
    qty = n;
    qtyInput.value = String(n);
    pillQtyVal.textContent = String(n);
  }

  qtyInput.addEventListener('change', syncQtyDisplay);
  qtyInput.addEventListener('input', () => {
    const raw = parseInt(qtyInput.value, 10);
    if (Number.isFinite(raw) && raw > stockCap) {
      qtyInput.value = String(stockCap);
    }
    pillQtyVal.textContent = qtyInput.value || '1';
  });

  const toolbar = document.createElement('div');
  toolbar.className = 'checkout-form__toolbar';

  const btnMinus = document.createElement('button');
  btnMinus.type = 'button';
  btnMinus.className = 'checkout-form__qty-btn';
  btnMinus.setAttribute('aria-label', 'Decrease quantity');
  btnMinus.appendChild(iconMinus(22));
  btnMinus.addEventListener('click', () => {
    qtyInput.value = String(Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1));
    syncQtyDisplay();
  });

  const btnPlus = document.createElement('button');
  btnPlus.type = 'button';
  btnPlus.className = 'checkout-form__qty-btn';
  btnPlus.setAttribute('aria-label', 'Increase quantity');
  btnPlus.appendChild(iconPlus(22));
  btnPlus.addEventListener('click', () => {
    qtyInput.value = String(
      Math.min(stockCap, (parseInt(qtyInput.value, 10) || 1) + 1),
    );
    syncQtyDisplay();
  });

  const btnCheckout = document.createElement('button');
  btnCheckout.type = 'button';
  btnCheckout.className = 'btn checkout-form__submit';
  btnCheckout.textContent = 'CHECKOUT';

  toolbar.append(btnMinus, qtyInput, btnPlus, btnCheckout);

  shell.append(
    backBtn,
    title,
    subtitle,
    pillsRow,
    nameBlock,
    idBlock,
    dateBlock,
    phoneBlock,
    toolbar,
  );

  dialog.appendChild(shell);
  modal.append(backdrop, dialog);
  root.appendChild(modal);
  revealModal(modal);
  scheduleModalFocus(firstNameIn);

  function validateAndSubmit() {
    const firstName = firstNameIn.value.trim();
    const lastName = lastNameIn.value.trim();
    const studentId = studentIdIn.value.trim();
    const date = dateIn.value.trim();
    const phoneRaw = phoneIn.value.trim();

    phoneHint.classList.toggle('is-visible', !isPhoneValid(phoneRaw));

    if (!firstName) {
      firstNameIn.focus();
      return;
    }
    if (!lastName) {
      lastNameIn.focus();
      return;
    }
    if (!studentId) {
      studentIdIn.focus();
      return;
    }
    if (!date) {
      dateIn.focus();
      return;
    }
    if (!isPhoneValid(phoneRaw)) {
      phoneIn.focus();
      return;
    }

    syncQtyDisplay();

    onConfirm({
      firstName,
      lastName,
      studentId,
      date,
      phone: normalizePhoneDigits(phoneRaw),
      quantity: qty,
    });
    close();
  }

  btnCheckout.addEventListener('click', validateAndSubmit);

  phoneIn.addEventListener('blur', () => {
    if (!phoneIn.value.trim()) {
      phoneHint.classList.remove('is-visible');
      return;
    }
    phoneHint.classList.toggle('is-visible', !isPhoneValid(phoneIn.value));
  });
}

function openBlockingConfirm({
  title,
  message,
  confirmLabel,
  variant = 'primary',
  onConfirm,
}) {
  const p = document.createElement('p');
  p.className = 'modal-lede';
  p.textContent = message;
  openModal({
    title,
    body: p,
    actions: (close) => [
      { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
      {
        label: confirmLabel,
        variant,
        onClick: (c) => {
          onConfirm();
          c();
        },
      },
    ],
  });
}

/**
 * Return / entry submission flow with verifier fields, quantity, and confirmations.
 *
 * @param {object} tool
 * @param {{
 *   onReturnProcessed: (d: { quantityReturned: number, verifierType: string }) => void,
 *   onEntrySubmitted: (d: {
 *     quantityRecorded: number,
 *     verifierType: string,
 *     notes: string,
 *   }) => void,
 * }} handlers
 */
export function openItemReturnSubmissionModal(tool, handlers) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  const outCap = getOutQuantity(tool);
  if (outCap < 1) return;

  const prevActive = document.activeElement;
  const stock = getStockTotal(tool);
  const shelf = getShelfQuantity(tool);

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'return-entry-modal-title');

  const backdrop = document.createElement('div');
  backdrop.className = 'modal__backdrop';

  const dialog = document.createElement('div');
  dialog.className = 'modal__dialog modal__dialog--checkout';

  const shell = document.createElement('div');
  shell.className = 'checkout-form return-form';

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

  backdrop.addEventListener('click', close);

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'checkout-form__back btn';
  backBtn.textContent = 'Back';
  backBtn.addEventListener('click', close);

  const title = document.createElement('h2');
  title.className = 'checkout-form__title';
  title.id = 'return-entry-modal-title';
  title.textContent = 'Item Return/Entry Submission';

  const subtitle = document.createElement('p');
  subtitle.className = 'checkout-form__subtitle';
  subtitle.textContent =
    'Verify the borrower with school ID or phone on file, adjust quantity, then Return items or Submit a desk entry without changing checkout.';

  const pillsRow = document.createElement('div');
  pillsRow.className = 'checkout-form__pills';
  const mkPill = (lab, val) => {
    const a = document.createElement('span');
    a.className = 'checkout-pill';
    a.textContent = lab;
    const b = document.createElement('span');
    b.className = 'checkout-pill checkout-pill--value';
    b.textContent = val;
    pillsRow.append(a, b);
  };
  mkPill('Out (borrower)', String(outCap));
  mkPill('On shelf', String(shelf));
  mkPill('Pool', String(stock));

  const pillReturning = document.createElement('span');
  pillReturning.className = 'checkout-pill';
  pillReturning.textContent = 'Returning';
  const pillReturningVal = document.createElement('span');
  pillReturningVal.className = 'checkout-pill checkout-pill--value';
  pillReturningVal.textContent = String(outCap);
  pillsRow.append(pillReturning, pillReturningVal);

  const sidBlock = document.createElement('div');
  sidBlock.className = 'checkout-form__field-block';
  const sidLab = document.createElement('p');
  sidLab.className = 'checkout-form__block-label';
  sidLab.textContent = 'Verifier · School ID';
  const sidIn = document.createElement('input');
  sidIn.type = 'text';
  sidIn.className = 'checkout-form__input';
  sidIn.autocomplete = 'off';
  sidIn.placeholder = 'Match ID on checkout';
  sidBlock.append(sidLab, sidIn);

  const phoneBlock = document.createElement('div');
  phoneBlock.className = 'checkout-form__field-block';
  const phoneLab = document.createElement('p');
  phoneLab.className = 'checkout-form__block-label';
  phoneLab.textContent = 'Verifier · Phone';
  const phoneIn = document.createElement('input');
  phoneIn.type = 'tel';
  phoneIn.className = 'checkout-form__input';
  phoneIn.placeholder = '(000) 000-0000';
  phoneIn.autocomplete = 'tel';
  phoneBlock.appendChild(phoneLab);
  phoneBlock.appendChild(phoneIn);

  const verifierHint = document.createElement('p');
  verifierHint.className = 'checkout-form__phone-hint';
  verifierHint.textContent = '';

  const notesBlock = document.createElement('div');
  notesBlock.className = 'checkout-form__field-block';
  const notesLab = document.createElement('p');
  notesLab.className = 'checkout-form__block-label';
  notesLab.textContent = 'Notes (optional · used for Submit)';
  const notesTa = document.createElement('textarea');
  notesTa.className = 'checkout-form__textarea';
  notesTa.rows = 3;
  notesTa.placeholder = 'Damage, condition, desk notes…';
  notesBlock.append(notesLab, notesTa);

  let qty = outCap;
  const qtyInput = document.createElement('input');
  qtyInput.type = 'number';
  qtyInput.className = 'checkout-form__qty-input';
  qtyInput.min = '1';
  qtyInput.max = String(outCap);
  qtyInput.value = String(outCap);
  qtyInput.setAttribute('aria-label', 'Units to return or record');

  function syncQtyDisplay() {
    const n = Math.min(outCap, Math.max(1, parseInt(qtyInput.value, 10) || 1));
    qty = n;
    qtyInput.value = String(n);
    pillReturningVal.textContent = String(n);
  }

  qtyInput.addEventListener('change', syncQtyDisplay);
  qtyInput.addEventListener('input', () => {
    pillReturningVal.textContent = qtyInput.value || '1';
  });

  const toolbar = document.createElement('div');
  toolbar.className = 'checkout-form__toolbar return-form__toolbar';

  const btnMinus = document.createElement('button');
  btnMinus.type = 'button';
  btnMinus.className = 'checkout-form__qty-btn';
  btnMinus.setAttribute('aria-label', 'Decrease quantity');
  btnMinus.appendChild(iconMinus(22));
  btnMinus.addEventListener('click', () => {
    qtyInput.value = String(Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1));
    syncQtyDisplay();
  });

  const btnPlus = document.createElement('button');
  btnPlus.type = 'button';
  btnPlus.className = 'checkout-form__qty-btn';
  btnPlus.setAttribute('aria-label', 'Increase quantity');
  btnPlus.appendChild(iconPlus(22));
  btnPlus.addEventListener('click', () => {
    qtyInput.value = String(Math.min(outCap, (parseInt(qtyInput.value, 10) || 1) + 1));
    syncQtyDisplay();
  });

  toolbar.append(btnMinus, qtyInput, btnPlus);

  const dualRow = document.createElement('div');
  dualRow.className = 'return-form__dual-actions';

  const btnReturn = document.createElement('button');
  btnReturn.type = 'button';
  btnReturn.className = 'btn btn--success return-form__action-btn';
  btnReturn.textContent = 'Return';

  const btnSubmit = document.createElement('button');
  btnSubmit.type = 'button';
  btnSubmit.className = 'btn btn--danger return-form__action-btn';
  btnSubmit.textContent = 'Submit';

  dualRow.append(btnReturn, btnSubmit);

  shell.append(
    backBtn,
    title,
    subtitle,
    pillsRow,
    sidBlock,
    phoneBlock,
    verifierHint,
    notesBlock,
    toolbar,
    dualRow,
  );

  dialog.appendChild(shell);
  modal.append(backdrop, dialog);
  root.appendChild(modal);
  revealModal(modal);
  scheduleModalFocus(sidIn);

  function clearVerifierHint() {
    verifierHint.textContent = '';
    verifierHint.classList.remove('is-visible');
  }

  function showVerifierHint(msg) {
    verifierHint.textContent = msg;
    verifierHint.classList.add('is-visible');
  }

  sidIn.addEventListener('input', clearVerifierHint);
  phoneIn.addEventListener('input', clearVerifierHint);

  function validateVerifierOptionalPhoneFormat() {
    const raw = phoneIn.value.trim();
    if (!raw) return true;
    return isPhoneValid(raw);
  }

  /**
   * @param {{ ok: boolean, weak?: boolean, verifierType?: string, message?: string }} vr
   * @param {() => void} proceed
   */
  function runWithStaffGate(vr, proceed) {
    if (!vr.ok) return;
    if (vr.weak) {
      openBlockingConfirm({
        title: 'Staff verification',
        message:
          'No school ID or phone is stored on this checkout. Confirm a staff member witnessed this transaction.',
        confirmLabel: 'Staff confirms',
        variant: 'success',
        onConfirm: proceed,
      });
      return;
    }
    proceed();
  }

  btnReturn.addEventListener('click', () => {
    clearVerifierHint();
    if (!validateVerifierOptionalPhoneFormat()) {
      showVerifierHint('Enter a valid 10-digit phone, or leave phone blank.');
      phoneIn.focus();
      return;
    }
    syncQtyDisplay();
    const ret = qty;
    const vr = verifyReturnIdentity(tool, sidIn.value, phoneIn.value);
    if (!vr.ok) {
      showVerifierHint(vr.message ?? 'Verification failed.');
      return;
    }
    runWithStaffGate(vr, () => {
      openBlockingConfirm({
        title: 'Confirm return',
        message: `Return ${ret} unit(s) for “${tool.name ?? 'tool'}”? Shelf goes to ${shelf + ret}; borrower holds ${outCap - ret}.`,
        confirmLabel: 'Confirm return',
        variant: 'success',
        onConfirm: () => {
          handlers.onReturnProcessed({
            quantityReturned: ret,
            verifierType: vr.verifierType ?? 'unknown',
          });
          close();
        },
      });
    });
  });

  btnSubmit.addEventListener('click', () => {
    clearVerifierHint();
    if (!validateVerifierOptionalPhoneFormat()) {
      showVerifierHint('Enter a valid 10-digit phone, or leave phone blank.');
      phoneIn.focus();
      return;
    }
    syncQtyDisplay();
    const ret = qty;
    const vr = verifyReturnIdentity(tool, sidIn.value, phoneIn.value);
    if (!vr.ok) {
      showVerifierHint(vr.message ?? 'Verification failed.');
      return;
    }
    runWithStaffGate(vr, () => {
      openBlockingConfirm({
        title: 'Confirm submission',
        message: `Submit desk entry for ${ret} unit(s) only? Checkout records stay as they are until you use Return.`,
        confirmLabel: 'Submit entry',
        variant: 'danger',
        onConfirm: () => {
          handlers.onEntrySubmitted({
            quantityRecorded: ret,
            verifierType: vr.verifierType ?? 'unknown',
            notes: notesTa.value.trim(),
          });
          close();
        },
      });
    });
  });
}

/**
 * @param {object} tool
 * @param {() => void} onConfirm
 */
export function openRemoveToolConfirmModal(tool, onConfirm) {
  const wrap = document.createElement('div');
  const lede = document.createElement('p');
  lede.className = 'modal-lede';
  lede.innerHTML = `Remove <strong>${esc(tool.name ?? 'this tool')}</strong> from inventory? This cannot be undone.`;
  wrap.appendChild(lede);
  if (getOutQuantity(tool) > 0) {
    const note = document.createElement('p');
    note.className = 'modal-note modal-note--warn';
    note.textContent =
      'This tool is checked out. Removing it deletes this record and checkout details.';
    wrap.appendChild(note);
  }

  openModal({
    title: 'Remove tool',
    body: wrap,
    actions: (close) => [
      { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
      {
        label: 'Remove',
        variant: 'danger',
        onClick: (c) => {
          onConfirm();
          c();
        },
      },
    ],
  });
}

/**
 * @param {Array<{ id?: string, label?: string, name?: string }>} toolCategories
 * @param {(payload: {
 *   name: string,
 *   category: string,
 *   homeLocation: string,
 *   image: string,
 *   stockQuantity: number,
 * }) => void} onSubmit
 */
export function openAddToolModal(toolCategories, onSubmit) {
  const wrap = document.createElement('div');

  const mkField = (label, child) => {
    const f = document.createElement('div');
    f.className = 'field';
    const lab = document.createElement('label');
    lab.className = 'field__label';
    lab.textContent = label;
    f.append(lab, child);
    return f;
  };

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'field__input';
  nameInput.required = true;
  nameInput.placeholder = 'Tool name';

  const catFieldset = document.createElement('fieldset');
  catFieldset.className = 'field category-field';
  const catLegend = document.createElement('legend');
  catLegend.className = 'field__label category-field__legend';
  catLegend.textContent = 'Category';

  const radioGroup = document.createElement('div');
  radioGroup.className = 'category-radio-list';
  radioGroup.setAttribute('role', 'radiogroup');
  radioGroup.setAttribute('aria-labelledby', 'add-tool-category-legend');

  catLegend.id = 'add-tool-category-legend';

  const radioName = 'add-tool-category';

  if (!toolCategories.length) {
    const empty = document.createElement('p');
    empty.className = 'category-radio-list__empty';
    empty.textContent =
      'No categories available. Try refreshing the page or clearing site data for this origin.';
    radioGroup.appendChild(empty);
  }

  toolCategories.forEach((cat) => {
    const id = cat.id ?? cat.slug ?? '';
    if (!id) return;
    const label = document.createElement('label');
    label.className = 'category-radio-list__item';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = radioName;
    input.value = id;
    input.required = false;
    const span = document.createElement('span');
    span.className = 'category-radio-list__text';
    span.textContent = cat.label ?? cat.name ?? id;
    label.append(input, span);
    radioGroup.appendChild(label);
  });

  const firstRadio = radioGroup.querySelector('input[type="radio"]');
  if (firstRadio instanceof HTMLInputElement) firstRadio.checked = true;

  catFieldset.append(catLegend, radioGroup);

  const stockInput = document.createElement('input');
  stockInput.type = 'number';
  stockInput.className = 'field__input';
  stockInput.min = '1';
  stockInput.max = '9999';
  stockInput.value = '1';
  stockInput.setAttribute('aria-label', 'Identical units in pool');

  const locInput = document.createElement('input');
  locInput.type = 'text';
  locInput.className = 'field__input';
  locInput.placeholder = 'e.g. Cabinet A · Bin 3 (optional)';

  const imgInput = document.createElement('input');
  imgInput.type = 'url';
  imgInput.className = 'field__input';
  imgInput.placeholder = 'Image URL https://… (optional)';

  wrap.append(
    mkField('Name', nameInput),
    catFieldset,
    mkField('Identical units in pool', stockInput),
    mkField('Shop storage location', locInput),
    mkField('Image URL', imgInput),
  );

  openModal({
    title: 'Add tool',
    body: wrap,
    actions: (close) => [
      { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
      {
        label: 'Save tool',
        variant: 'primary',
        onClick: (c) => {
          const name = nameInput.value.trim();
          const checked = wrap.querySelector(
            `input[name="${radioName}"]:checked`,
          );
          const category = checked?.value ?? '';
          if (!name || !category) {
            if (!name) nameInput.focus();
            else {
              const first = wrap.querySelector(`input[name="${radioName}"]`);
              if (first instanceof HTMLElement) first.focus();
            }
            return;
          }
          const stockRaw = parseInt(stockInput.value, 10);
          const stockQuantity = Number.isFinite(stockRaw)
            ? Math.min(9999, Math.max(1, stockRaw))
            : 1;
          onSubmit({
            name,
            category,
            homeLocation: locInput.value.trim(),
            image: imgInput.value.trim(),
            stockQuantity,
          });
          c();
        },
      },
    ],
  });
}
