/** Inline SVG for HTML templates only — static markup, no user content. */
export const ICON_PLUS_HTML = `<svg class="tool-tile__add-svg icon-stroke" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>`;

const NS = 'http://www.w3.org/2000/svg';

function strokeSvg(viewBox, width, height) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon-stroke');
  return svg;
}

export function iconMenu() {
  const svg = strokeSvg('0 0 24 24', 22, 22);
  for (const d of ['M5 7h14', 'M5 12h14', 'M5 17h14']) {
    const line = document.createElementNS(NS, 'path');
    line.setAttribute('d', d);
    svg.appendChild(line);
  }
  return svg;
}

export function iconSearch() {
  const svg = strokeSvg('0 0 24 24', 22, 22);
  const circle = document.createElementNS(NS, 'circle');
  circle.setAttribute('cx', '11');
  circle.setAttribute('cy', '11');
  circle.setAttribute('r', '6');
  svg.appendChild(circle);
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M16 16l4 4');
  svg.appendChild(path);
  return svg;
}

export function iconClose(size = 20) {
  const svg = strokeSvg('0 0 24 24', size, size);
  const p1 = document.createElementNS(NS, 'path');
  p1.setAttribute('d', 'M6 6l12 12');
  const p2 = document.createElementNS(NS, 'path');
  p2.setAttribute('d', 'M18 6L6 18');
  svg.append(p1, p2);
  return svg;
}

export function iconMinus(size = 22) {
  const svg = strokeSvg('0 0 24 24', size, size);
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M7 12h10');
  svg.appendChild(p);
  return svg;
}

export function iconPlus(size = 22) {
  const svg = strokeSvg('0 0 24 24', size, size);
  const v = document.createElementNS(NS, 'path');
  v.setAttribute('d', 'M12 7v10');
  const h = document.createElementNS(NS, 'path');
  h.setAttribute('d', 'M7 12h10');
  svg.append(v, h);
  return svg;
}
