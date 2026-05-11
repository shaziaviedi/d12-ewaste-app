import {
  getActiveCategory,
  getEvents,
  getMaterials,
  getSearchQuery,
  getTools,
} from './state.js';
import { ICON_PLUS_HTML } from './ui/icons.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeToolImageUrl(raw) {
  const u = String(raw ?? '').trim();
  if (!u) return '';
  try {
    const parsed = new URL(u);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
  } catch {
    return '';
  }
  return '';
}

function matchesSearch(item, q) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = `${item.name ?? ''} ${item.category ?? ''} ${item.homeLocation ?? ''}`.toLowerCase();
  return hay.includes(needle);
}

function matchesSearchMaterial(item, q) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = `${item.name ?? ''} ${item.category ?? ''} ${item.condition ?? ''}`.toLowerCase();
  return hay.includes(needle);
}

function toolTile(item) {
  const id = esc(item.id);
  const name = esc(item.name ?? 'Untitled');
  const imgUrl = safeToolImageUrl(item.image);

  if (imgUrl) {
    const safeAttr = imgUrl.replace(/"/g, '&quot;');
    return `<button type="button" class="tool-tile tool-tile--photo" data-tool-id="${id}" aria-label="Open details for ${name}">
      <span class="tool-tile__frame">
        <img class="tool-tile__img" src="${safeAttr}" alt="" loading="lazy" decoding="async" />
        <span class="tool-tile__hover-name">${name}</span>
      </span>
    </button>`;
  }

  return `<button type="button" class="tool-tile tool-tile--placeholder" data-tool-id="${id}" aria-label="Open details for ${name}">
    <span class="tool-tile__placeholder-inner">${name}</span>
  </button>`;
}

function addToolTile() {
  return `<button type="button" class="tool-tile tool-tile--add" data-action="add-tool" aria-label="Add tool">
    <span class="tool-tile__add-plus" aria-hidden="true">${ICON_PLUS_HTML}</span>
    <span class="tool-tile__add-text">Add Tool</span>
  </button>`;
}

function emptyToolsHint() {
  return `<div class="tool-tile tool-tile--hint empty-state" role="status" aria-live="polite">
    <p class="tool-tile__hint-title">No results</p>
    <p class="tool-tile__hint-text">Nothing matches your search or category. Try clearing filters.</p>
  </div>`;
}

function materialStockTile(item) {
  const id = esc(item.id);
  const name = esc(item.name ?? 'Untitled');
  const imgUrl = safeToolImageUrl(item.image);
  const qtyRaw = item.quantity != null ? String(item.quantity) : '';
  const qtyEsc = qtyRaw ? esc(qtyRaw) : '';
  const condEsc = esc(item.condition ?? '');
  const metaBits = [condEsc, qtyEsc ? `Qty ${qtyEsc}` : ''].filter(Boolean).join(' · ');

  if (imgUrl) {
    const safeAttr = imgUrl.replace(/"/g, '&quot;');
    return `<button type="button" class="tool-tile tool-tile--photo" data-material-id="${id}" aria-label="Materials info for ${name}">
      <span class="tool-tile__frame">
        <img class="tool-tile__img" src="${safeAttr}" alt="" loading="lazy" decoding="async" />
        <span class="tool-tile__hover-name"><span class="material-tile__hover-title">${name}</span>${
          metaBits ? `<span class="material-tile__meta">${metaBits}</span>` : ''
        }</span>
      </span>
    </button>`;
  }

  return `<button type="button" class="tool-tile tool-tile--placeholder" data-material-id="${id}" aria-label="Materials info for ${name}">
    <span class="tool-tile__placeholder-inner"><span class="material-tile__placeholder-title">${name}</span>${
      metaBits
        ? `<span class="material-tile__placeholder-meta">${metaBits}</span>`
        : ''
    }</span>
  </button>`;
}

function addDonationTile() {
  return `<button type="button" class="tool-tile tool-tile--donate-add" data-action="add-donation" aria-label="Add donation">
    <span class="tool-tile__add-plus" aria-hidden="true">${ICON_PLUS_HTML}</span>
    <span class="tool-tile__add-text">Add Donation</span>
  </button>`;
}

function emptyMaterialsHint() {
  return `<div class="tool-tile tool-tile--hint empty-state" role="status" aria-live="polite">
    <p class="tool-tile__hint-title">No results</p>
    <p class="tool-tile__hint-text">Nothing matches your search or category. Try clearing filters.</p>
  </div>`;
}

export function htmlToolsRoute() {
  const cat = getActiveCategory();
  const q = getSearchQuery();
  let tools = getTools().filter((item) => {
    if (cat == null || cat === '') return true;
    return (item.category ?? '') === cat;
  });
  tools = tools.filter((item) => matchesSearch(item, q));

  const tiles = [addToolTile()];
  tools.forEach((item) => tiles.push(toolTile(item)));

  if (!tools.length) {
    tiles.push(emptyToolsHint());
  }

  return `
    <p class="tools-layout-hint">Hover a photo tile to see the tool name.</p>
    <div class="card-grid">${tiles.join('')}</div>
  `;
}

export function htmlMaterialsRoute() {
  const cat = getActiveCategory();
  const q = getSearchQuery();
  let materials = getMaterials().filter((item) => {
    if (cat == null || cat === '') return true;
    return (item.category ?? '') === cat;
  });
  materials = materials.filter((item) => matchesSearchMaterial(item, q));

  const tiles = [addDonationTile()];
  materials.forEach((item) => tiles.push(materialStockTile(item)));

  if (!materials.length) {
    tiles.push(emptyMaterialsHint());
  }

  return `
    <p class="tools-layout-hint">Hover photo tiles for condition and quantity. Tap a material for Materials Info, or use Add Donation to log incoming hardware.</p>
    <div class="card-grid">${tiles.join('')}</div>
  `;
}

function startOfLocalDay(now = Date.now()) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function endOfLocalDay(now = Date.now()) {
  return startOfLocalDay(now) + 86400000;
}

/** Rolling window from now (ms). */
function rollingSinceMs(days, now = Date.now()) {
  return now - days * 86400000;
}

/**
 * @param {unknown[]} events
 */
function computeAboutImpact(events) {
  const list = Array.isArray(events) ? events : [];
  const dayStart = startOfLocalDay();
  const dayEnd = endOfLocalDay();
  const weekStart = rollingSinceMs(7);

  let checkoutToday = 0;
  let returnedToday = 0;
  let donatedWeek = 0;
  let takenWeek = 0;

  for (const e of list) {
    if (!e || typeof e !== 'object') continue;
    const ts = typeof e.ts === 'number' ? e.ts : 0;
    const type = String(e.type ?? '');

    if (ts >= dayStart && ts < dayEnd) {
      if (type === 'tool_checked_out') checkoutToday += 1;
      if (type === 'tool_returned' || type === 'return') returnedToday += 1;
    }

    if (ts >= weekStart) {
      if (type === 'material_donated') {
        const q = Math.floor(Number(e.quantityAdded));
        donatedWeek += Number.isFinite(q) && q >= 1 ? q : 1;
      }
      if (type === 'material_taken') {
        const q = Math.floor(Number(e.quantityTaken));
        takenWeek += Number.isFinite(q) && q >= 1 ? q : 1;
      }
    }
  }

  return { checkoutToday, returnedToday, donatedWeek, takenWeek };
}

export function htmlAboutRoute() {
  const { checkoutToday, returnedToday, donatedWeek, takenWeek } = computeAboutImpact(getEvents());

  return `
    <div class="about-page">
      <section class="about-hero" aria-labelledby="about-hero-heading">
        <h2 id="about-hero-heading" class="about-hero__title">Small actions compound in shared spaces</h2>
        <p class="about-hero__lede">Shared shops stay calmer when habits stay lightweight: put things where they belong, name what moves, and close the loop.</p>
      </section>

      <div class="about-pillars">
        <article class="about-pillar">
          <h3 class="about-pillar__title">Convenience becomes a system</h3>
          <ul class="about-pillar__list">
            <li>When putting gear back feels fast, benches stay usable, not buried.</li>
            <li>Less hunting means fewer rushed grabs and damaged tools in piles.</li>
            <li>Tiny time saved per person compounds across every class block.</li>
          </ul>
        </article>
        <article class="about-pillar">
          <h3 class="about-pillar__title">Sorting is care</h3>
          <ul class="about-pillar__list">
            <li>Separating reusable parts slows needless scrap and mixed junk drawers.</li>
            <li>Clear bins reduce “unknown buckets” nobody trusts for the next build.</li>
            <li>What you route at the cart shapes what gets rescued downstream.</li>
          </ul>
        </article>
        <article class="about-pillar">
          <h3 class="about-pillar__title">Return is part of making</h3>
          <ul class="about-pillar__list">
            <li>Finished work still owes the room what it borrowed.</li>
            <li>Prompt returns keep kits ready for the next deadline, not ghost shortages.</li>
            <li>Circulation beats hoarding; inventory only helps when it keeps moving.</li>
          </ul>
        </article>
      </div>

      <section class="about-section about-how" aria-labelledby="about-how-heading">
        <h3 id="about-how-heading" class="about-section__heading">How this tool helps</h3>
        <ul class="about-how__list">
          <li><strong>Makes locations visible</strong>: home bins and labels cut mystery piles and misplacement.</li>
          <li><strong>Adds a moment of reflection</strong>: checkout and return slow you just enough to notice what moved.</li>
          <li><strong>Supports circulation</strong>: donate and take routes surplus parts back into use.</li>
        </ul>
      </section>

      <aside class="about-safety" role="note">
        <h3 class="about-safety__title">Safety note</h3>
        <p class="about-safety__body">Batteries, swollen packs, punctured cells, and unknown liquids belong in designated hazardous streams, not mixed scrap. If something is powered, leaking, or unfamiliar, pause and ask staff before it hits a bin.</p>
      </aside>

      <section class="about-impact" aria-labelledby="about-impact-heading">
        <h3 id="about-impact-heading" class="about-section__heading">Live impact</h3>
        <p class="about-impact__note">Pulled from activity logged in <strong>this browser</strong> (today = local midnight).</p>
        <div class="about-impact__grid">
          <div class="about-impact__stat">
            <span class="about-impact__value">${esc(String(checkoutToday))}</span>
            <span class="about-impact__label">Tool checkouts today</span>
          </div>
          <div class="about-impact__stat">
            <span class="about-impact__value">${esc(String(returnedToday))}</span>
            <span class="about-impact__label">Tool returns today</span>
          </div>
          <div class="about-impact__stat">
            <span class="about-impact__value">${esc(String(donatedWeek))}</span>
            <span class="about-impact__label">Donation units logged (7 days)</span>
          </div>
          <div class="about-impact__stat">
            <span class="about-impact__value">${esc(String(takenWeek))}</span>
            <span class="about-impact__label">Material units taken (7 days)</span>
          </div>
        </div>
      </section>

      <p class="about-footnote">Prototype: runs locally in your browser with hash routes. Nothing syncs to the cloud unless you move data yourself.</p>
    </div>
  `;
}
