/**
 * Label row for optional image URL fields: title + ? control with hover/focus tip.
 *
 * @param {{ inputId: string, labelText?: string }} opts
 * @returns {HTMLDivElement}
 */
export function createFieldLabelWithImageUrlHelp({
  inputId,
  labelText = 'Image URL',
}) {
  const row = document.createElement('div');
  row.className = 'field__label-row';

  const lab = document.createElement('label');
  lab.className = 'field__label';
  lab.htmlFor = inputId;
  lab.textContent = labelText;

  const help = document.createElement('span');
  help.className = 'field__help';
  help.tabIndex = 0;
  help.setAttribute('role', 'button');
  help.setAttribute(
    'aria-label',
    'Help: copy the image address from the browser and paste it here',
  );

  const tipId = `${inputId}-help-tip`;
  help.setAttribute('aria-describedby', tipId);

  const icon = document.createElement('span');
  icon.className = 'field__help-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '?';

  const tip = document.createElement('span');
  tip.className = 'field__help-tip';
  tip.id = tipId;
  tip.setAttribute('role', 'tooltip');
  tip.textContent =
    'Copy the image address (right-click the image → Copy image address), then paste it here. It must be an https:// link.';

  help.append(icon, tip);
  row.append(lab, help);
  return row;
}
