/**
 * Add donation modal — same chrome as Add tool (`openModal`: header accent + footer actions).
 */

import { iconMinus, iconPlus } from './icons.js';
import { createFieldLabelWithImageUrlHelp } from './field-image-url-help.js';
import { openModal } from './modal.js';
import { appendRequiredAsterisk } from './field-required.js';

/**
 * @param {Array<{ id?: string, label?: string, name?: string }>} materialCategories
 * @param {(payload: {
 *   itemName: string,
 *   firstName: string,
 *   lastName: string,
 *   studentId: string,
 *   category: string,
 *   condition: string,
 *   quantity: number,
 *   image: string,
 * }) => void} onSubmit
 */
export function openAddDonationModal(materialCategories, onSubmit) {
  const wrap = document.createElement('div');
  wrap.className = 'add-donation-body';

  const lede = document.createElement('p');
  lede.className = 'add-donation-body__lede';
  lede.textContent =
    'Log donated hardware components. Duplicates merge quantity when item name, category, and condition match.';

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

  const inp = (ph, type = 'text') => {
    const el = document.createElement('input');
    el.type = type;
    el.className = 'checkout-form__input';
    el.placeholder = ph;
    return el;
  };

  const itemNameIn = inp('Item name');
  itemNameIn.autocomplete = 'off';

  const firstNameIn = inp('', 'text');
  firstNameIn.autocomplete = 'given-name';
  const lastNameIn = inp('', 'text');
  lastNameIn.autocomplete = 'family-name';
  const donorBlock = mkSplitField(
    'Student full name',
    firstNameIn,
    lastNameIn,
    'First name',
    'Last name',
  );

  const studentIdIn = inp('', 'text');
  studentIdIn.autocomplete = 'off';
  const idBlock = mkFullField('Student ID number', studentIdIn);

  const catSel = document.createElement('select');
  catSel.className = 'checkout-form__input checkout-form__select';
  catSel.required = true;
  const catOpt0 = document.createElement('option');
  catOpt0.value = '';
  catOpt0.textContent = 'Select category…';
  catSel.appendChild(catOpt0);
  materialCategories.forEach((cat) => {
    const id = cat.id ?? cat.slug ?? '';
    if (!id) return;
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cat.label ?? cat.name ?? id;
    catSel.appendChild(opt);
  });
  const catBlock = mkFullField('Category', catSel);

  const condSel = document.createElement('select');
  condSel.className = 'checkout-form__input checkout-form__select';
  condSel.required = true;
  const condOpts = [
    { value: '', label: 'Select condition…' },
    { value: 'reusable', label: 'Reusable' },
    { value: 'repairable', label: 'Repairable' },
    { value: 'unknown', label: 'Unknown' },
  ];
  condOpts.forEach((o) => {
    const opt = document.createElement('option');
    opt.value = o.value;
    opt.textContent = o.label;
    condSel.appendChild(opt);
  });
  const condBlock = mkFullField('Condition', condSel);

  let qty = 1;
  const qtyInput = document.createElement('input');
  qtyInput.type = 'number';
  qtyInput.id = 'add-donation-qty-input';
  qtyInput.className = 'checkout-form__qty-input';
  qtyInput.min = '1';
  qtyInput.max = '99999';
  qtyInput.value = '1';
  qtyInput.inputMode = 'numeric';
  qtyInput.setAttribute('aria-label', 'Quantity');

  function syncQtyDisplay() {
    const n = Math.min(99999, Math.max(1, parseInt(qtyInput.value, 10) || 1));
    qty = n;
    qtyInput.value = String(n);
  }

  qtyInput.addEventListener('change', syncQtyDisplay);
  qtyInput.addEventListener('blur', syncQtyDisplay);
  qtyInput.addEventListener('input', () => {
    const raw = qtyInput.value.trim();
    if (raw === '') return;
    const v = parseInt(raw, 10);
    if (!Number.isFinite(v)) return;
    if (v < 1) qtyInput.value = '1';
    else if (v > 99999) qtyInput.value = '99999';
  });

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
    qtyInput.value = String(Math.min(99999, (parseInt(qtyInput.value, 10) || 1) + 1));
    syncQtyDisplay();
  });

  const qtySection = document.createElement('div');
  qtySection.className = 'field add-donation-qty';
  const qtyLab = document.createElement('label');
  qtyLab.className = 'field__label';
  qtyLab.htmlFor = 'add-donation-qty-input';
  qtyLab.textContent = 'Quantity';
  const qtyRow = document.createElement('div');
  qtyRow.className = 'add-donation-qty__controls';
  qtyRow.append(btnMinus, qtyInput, btnPlus);
  qtySection.append(qtyLab, qtyRow);

  const imgInput = document.createElement('input');
  imgInput.id = 'add-donation-image-url';
  imgInput.type = 'url';
  imgInput.className = 'field__input';
  imgInput.placeholder = 'Image URL https://… (optional)';
  imgInput.autocomplete = 'off';
  const imgField = document.createElement('div');
  imgField.className = 'field add-donation-image';
  imgField.append(
    createFieldLabelWithImageUrlHelp({ inputId: 'add-donation-image-url' }),
    imgInput,
  );

  wrap.append(
    lede,
    mkFullField('Item name', itemNameIn),
    donorBlock,
    idBlock,
    catBlock,
    condBlock,
    qtySection,
    imgField,
  );

  function validateDonationForm() {
    const itemName = itemNameIn.value.trim();
    const firstName = firstNameIn.value.trim();
    const lastName = lastNameIn.value.trim();
    const studentId = studentIdIn.value.trim();
    const category = catSel.value;
    const condition = condSel.value;

    if (!itemName) {
      itemNameIn.focus();
      return false;
    }
    if (!firstName) {
      firstNameIn.focus();
      return false;
    }
    if (!lastName) {
      lastNameIn.focus();
      return false;
    }
    if (!studentId) {
      studentIdIn.focus();
      return false;
    }
    if (!category) {
      catSel.focus();
      return false;
    }
    if (!condition) {
      condSel.focus();
      return false;
    }
    return true;
  }

  openModal({
    title: 'Add donation',
    dialogClass: 'modal__dialog--checkout',
    body: wrap,
    actions: (close) => [
      { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
      {
        label: 'Save donation',
        variant: 'primary',
        onClick: (c) => {
          if (!validateDonationForm()) return;
          syncQtyDisplay();
          onSubmit({
            itemName: itemNameIn.value.trim(),
            firstName: firstNameIn.value.trim(),
            lastName: lastNameIn.value.trim(),
            studentId: studentIdIn.value.trim(),
            category: catSel.value,
            condition: condSel.value,
            quantity: qty,
            image: imgInput.value.trim(),
          });
          c();
        },
      },
    ],
  });
}

function resolveMaterialCategoryLabel(categoriesList, categoryId) {
  const id = String(categoryId ?? '');
  const row = categoriesList.find((c) => String(c.id ?? c.slug ?? '') === id);
  if (row && (row.label != null || row.name != null)) {
    return String(row.label ?? row.name ?? '');
  }
  return id || '-';
}

function formatMaterialCondition(cond) {
  const s = String(cond ?? '').toLowerCase();
  if (s === 'reusable') return 'Reusable';
  if (s === 'repairable') return 'Repairable';
  if (s === 'unknown') return 'Unknown';
  return String(cond ?? '').trim() || '-';
}

/**
 * Materials Info — read-only listing + take form (subtracts inventory).
 *
 * @param {object} material
 * @param {Array<{ id?: string, slug?: string, label?: string, name?: string }>} categoriesList
 * @param {(payload: {
 *   firstName: string,
 *   lastName: string,
 *   studentId: string,
 *   quantity: number,
 * }) => void} onTakeConfirm
 */
export function openMaterialInfoModal(material, categoriesList, onTakeConfirm) {
  const availCap = Math.max(0, Math.floor(Number(material.quantity ?? 0)));
  const canTake = availCap >= 1;

  const wrap = document.createElement('div');
  wrap.className = 'add-donation-body material-info';

  const lede = document.createElement('p');
  lede.className = 'add-donation-body__lede';
  lede.textContent =
    'Listing details below are read-only. Enter student info and how many units to remove from inventory.';

  const pillsRow = document.createElement('div');
  pillsRow.className = 'checkout-form__pills';
  const pillLab = document.createElement('span');
  pillLab.className = 'checkout-pill';
  pillLab.textContent = 'Available';
  const pillVal = document.createElement('span');
  pillVal.className = 'checkout-pill checkout-pill--value';
  pillVal.textContent = String(availCap);
  pillsRow.append(pillLab, pillVal);

  const mkReadonly = (blockLabel, valueText) => {
    const block = document.createElement('div');
    block.className = 'checkout-form__field-block';
    const lab = document.createElement('p');
    lab.className = 'checkout-form__block-label';
    lab.textContent = blockLabel;
    const val = document.createElement('p');
    val.className = 'material-info__readonly-value';
    val.textContent = valueText;
    block.append(lab, val);
    return block;
  };

  const mkSplitField = (
    topLabel,
    leftInput,
    rightInput,
    leftHint,
    rightHint,
    { required = false } = {},
  ) => {
    const block = document.createElement('div');
    block.className = 'checkout-form__field-block';
    const lab = document.createElement('p');
    lab.className = 'checkout-form__block-label';
    if (required) appendRequiredAsterisk(lab, topLabel);
    else lab.textContent = topLabel;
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

  const inp = (ph, type = 'text') => {
    const el = document.createElement('input');
    el.type = type;
    el.className = 'checkout-form__input';
    el.placeholder = ph;
    return el;
  };

  const itemBlock = mkReadonly(
    'Item Name',
    String(material.name ?? 'Untitled').trim() || '-',
  );
  const catBlock = mkReadonly(
    'Category',
    resolveMaterialCategoryLabel(categoriesList, material.category),
  );
  const condBlock = mkReadonly(
    'Condition',
    formatMaterialCondition(material.condition),
  );

  const divider = document.createElement('hr');
  divider.className = 'material-info__divider';

  const hintNone = document.createElement('p');
  hintNone.className = 'material-info__hint';
  hintNone.hidden = canTake;
  hintNone.textContent = 'Nothing available to take for this listing.';

  const firstNameIn = inp('', 'text');
  firstNameIn.autocomplete = 'given-name';
  const lastNameIn = inp('', 'text');
  lastNameIn.autocomplete = 'family-name';
  const donorBlock = mkSplitField(
    'Student full name',
    firstNameIn,
    lastNameIn,
    'First name',
    'Last name',
    { required: canTake },
  );

  const studentIdIn = inp('', 'text');
  studentIdIn.autocomplete = 'off';
  const idBlock = document.createElement('div');
  idBlock.className = 'checkout-form__field-block';
  const idLab = document.createElement('p');
  idLab.className = 'checkout-form__block-label';
  if (canTake) appendRequiredAsterisk(idLab, 'Student ID number');
  else idLab.textContent = 'Student ID number';
  idBlock.append(idLab, studentIdIn);

  if (canTake) {
    firstNameIn.setAttribute('aria-required', 'true');
    lastNameIn.setAttribute('aria-required', 'true');
    studentIdIn.setAttribute('aria-required', 'true');
  }

  if (!canTake) {
    firstNameIn.disabled = true;
    lastNameIn.disabled = true;
    studentIdIn.disabled = true;
  }

  let qty = canTake ? Math.min(1, availCap) : 0;
  const qtyInput = document.createElement('input');
  qtyInput.type = 'number';
  qtyInput.id = 'material-info-qty-input';
  qtyInput.className = 'checkout-form__qty-input';
  qtyInput.min = canTake ? '1' : '0';
  qtyInput.max = String(availCap);
  qtyInput.value = String(qty);
  qtyInput.disabled = !canTake;
  qtyInput.inputMode = 'numeric';
  qtyInput.setAttribute('aria-label', 'Units to take');
  if (canTake) qtyInput.setAttribute('aria-required', 'true');

  function syncQtyDisplay() {
    if (!canTake) {
      qty = 0;
      qtyInput.value = '0';
      return;
    }
    const n = Math.min(availCap, Math.max(1, parseInt(qtyInput.value, 10) || 1));
    qty = n;
    qtyInput.value = String(n);
  }

  qtyInput.addEventListener('change', syncQtyDisplay);
  qtyInput.addEventListener('blur', syncQtyDisplay);
  qtyInput.addEventListener('input', () => {
    if (!canTake) return;
    const raw = qtyInput.value.trim();
    if (raw === '') return;
    const v = parseInt(raw, 10);
    if (!Number.isFinite(v)) return;
    if (v < 1) qtyInput.value = '1';
    else if (v > availCap) qtyInput.value = String(availCap);
  });

  const btnMinus = document.createElement('button');
  btnMinus.type = 'button';
  btnMinus.className = 'checkout-form__qty-btn';
  btnMinus.setAttribute('aria-label', 'Decrease quantity');
  btnMinus.appendChild(iconMinus(22));
  btnMinus.disabled = !canTake;
  btnMinus.addEventListener('click', () => {
    qtyInput.value = String(Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1));
    syncQtyDisplay();
  });

  const btnPlus = document.createElement('button');
  btnPlus.type = 'button';
  btnPlus.className = 'checkout-form__qty-btn';
  btnPlus.setAttribute('aria-label', 'Increase quantity');
  btnPlus.appendChild(iconPlus(22));
  btnPlus.disabled = !canTake;
  btnPlus.addEventListener('click', () => {
    qtyInput.value = String(Math.min(availCap, (parseInt(qtyInput.value, 10) || 1) + 1));
    syncQtyDisplay();
  });

  const qtySection = document.createElement('div');
  qtySection.className = 'field add-donation-qty';
  const qtyLab = document.createElement('label');
  qtyLab.className = 'field__label';
  qtyLab.htmlFor = 'material-info-qty-input';
  if (canTake) appendRequiredAsterisk(qtyLab, 'Quantity to take');
  else qtyLab.textContent = 'Quantity to take';
  const qtyRow = document.createElement('div');
  qtyRow.className = 'add-donation-qty__controls';
  qtyRow.append(btnMinus, qtyInput, btnPlus);
  qtySection.append(qtyLab, qtyRow);

  wrap.append(
    lede,
    pillsRow,
    itemBlock,
    catBlock,
    condBlock,
    divider,
    hintNone,
    donorBlock,
    idBlock,
    qtySection,
  );

  function tryTake(close) {
    if (!canTake) return;

    const firstName = firstNameIn.value.trim();
    const lastName = lastNameIn.value.trim();
    const studentId = studentIdIn.value.trim();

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

    syncQtyDisplay();
    if (qty < 1 || qty > availCap) {
      qtyInput.focus();
      return;
    }

    onTakeConfirm({
      firstName,
      lastName,
      studentId,
      quantity: qty,
    });
    close();
  }

  openModal({
    title: 'Materials info',
    dialogClass: 'modal__dialog--checkout',
    body: wrap,
    actions: (close) =>
      canTake
        ? [
            { label: 'Cancel', variant: 'ghost', onClick: (c) => c() },
            {
              label: 'Take',
              variant: 'primary',
              onClick: (c) => tryTake(c),
            },
          ]
        : [{ label: 'Close', variant: 'ghost', onClick: (c) => c() }],
  });
}
