/**
 * Append label text plus a red asterisk (shared by Add tool, checkout, materials take).
 *
 * @param {HTMLElement} labEl
 * @param {string} textBefore
 */
export function appendRequiredAsterisk(labEl, textBefore) {
  labEl.replaceChildren();
  labEl.append(document.createTextNode(`${textBefore} `));
  const req = document.createElement('abbr');
  req.className = 'field__required-mark';
  req.textContent = '*';
  req.title = 'Required';
  req.setAttribute('aria-label', 'required');
  labEl.appendChild(req);
}
