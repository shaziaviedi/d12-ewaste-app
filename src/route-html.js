import {
  getActiveCategory,
  getCategories,
  getEvents,
  getMaterials,
  getSearchQuery,
  getTools,
} from './state.js';
import { getStockTotal } from './tool-inventory.js';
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

function categoryLabel(categories, categoryId) {
  const id = String(categoryId ?? '');
  const row = categories.find((c) => String(c.id ?? c.slug ?? '') === id);
  if (row && (row.label != null || row.name != null)) {
    return String(row.label ?? row.name ?? '').trim();
  }
  return id || '';
}

function formatConditionLabel(cond) {
  const s = String(cond ?? '').toLowerCase();
  if (s === 'reusable') return 'Reusable';
  if (s === 'repairable') return 'Repairable';
  if (s === 'unknown') return 'Unknown';
  return String(cond ?? '').trim();
}

/**
 * @param {object} item
 * @param {ReturnType<typeof getCategories>} categories
 */
function toolHoverMetaLine(item, categories) {
  const cat = categoryLabel(categories, item.category);
  const loc = String(item.homeLocation ?? '').trim();
  const qtyTotal = getStockTotal(item);
  const parts = [];
  if (cat) parts.push(cat);
  if (loc) parts.push(loc);
  parts.push(`Qty ${qtyTotal}`);
  return parts.map((p) => esc(p)).join(' · ');
}

/**
 * @param {object} item
 * @param {ReturnType<typeof getCategories>} categories
 */
function materialHoverMetaLine(item, categories) {
  const cat = categoryLabel(categories, item.category);
  const cond = formatConditionLabel(item.condition);
  const qtyRaw = item.quantity != null ? String(item.quantity) : '';
  const qtyEsc = qtyRaw ? esc(qtyRaw) : '';
  const parts = [];
  if (cat) parts.push(esc(cat));
  if (cond) parts.push(esc(cond));
  if (qtyEsc) parts.push(`Qty ${qtyEsc}`);
  return parts.join(' · ');
}

function toolTile(item, categories) {
  const id = esc(item.id);
  const name = esc(item.name ?? 'Untitled');
  const imgUrl = safeToolImageUrl(item.image);
  const metaLine = toolHoverMetaLine(item, categories);
  const nameSpan = `<span class="inventory-tile__hover-title">${name}</span>`;
  const metaSpan = metaLine
    ? `<span class="inventory-tile__meta">${metaLine}</span>`
    : '';

  if (imgUrl) {
    const safeAttr = imgUrl.replace(/"/g, '&quot;');
    return `<button type="button" class="tool-tile tool-tile--photo" data-tool-id="${id}" aria-label="Open details for ${name}">
      <span class="tool-tile__frame tool-tile__frame--photo-bg">
        <img class="tool-tile__bg-img" src="${safeAttr}" alt="" loading="lazy" decoding="async" />
        <span class="tool-tile__hover-name">${nameSpan}${metaSpan}</span>
      </span>
    </button>`;
  }

  return `<button type="button" class="tool-tile tool-tile--placeholder" data-tool-id="${id}" aria-label="Open details for ${name}">
    <span class="tool-tile__frame tool-tile__frame--blank">
      <span class="tool-tile__hover-name">${nameSpan}${metaSpan}</span>
    </span>
  </button>`;
}

function addToolTile() {
  return `<button type="button" class="tool-tile tool-tile--add" data-action="add-tool" aria-label="Add tool">
    <span class="tool-tile__frame tool-tile__frame--add">
      <span class="tool-tile__add-plus" aria-hidden="true">${ICON_PLUS_HTML}</span>
      <span class="tool-tile__add-text">Add Tool</span>
    </span>
  </button>`;
}

function emptyToolsHint() {
  return `<div class="tool-tile tool-tile--hint empty-state" role="status" aria-live="polite">
    <p class="tool-tile__hint-title">No results</p>
    <p class="tool-tile__hint-text">Nothing matches your search or category. Try clearing filters.</p>
  </div>`;
}

function materialStockTile(item, categories) {
  const id = esc(item.id);
  const name = esc(item.name ?? 'Untitled');
  const imgUrl = safeToolImageUrl(item.image);
  const metaLine = materialHoverMetaLine(item, categories);
  const nameSpan = `<span class="inventory-tile__hover-title">${name}</span>`;
  const metaSpan = metaLine
    ? `<span class="inventory-tile__meta">${metaLine}</span>`
    : '';

  if (imgUrl) {
    const safeAttr = imgUrl.replace(/"/g, '&quot;');
    return `<button type="button" class="tool-tile tool-tile--photo" data-material-id="${id}" aria-label="Materials info for ${name}">
      <span class="tool-tile__frame tool-tile__frame--photo-bg">
        <img class="tool-tile__bg-img" src="${safeAttr}" alt="" loading="lazy" decoding="async" />
        <span class="tool-tile__hover-name">${nameSpan}${metaSpan}</span>
      </span>
    </button>`;
  }

  return `<button type="button" class="tool-tile tool-tile--placeholder" data-material-id="${id}" aria-label="Materials info for ${name}">
    <span class="tool-tile__frame tool-tile__frame--blank">
      <span class="tool-tile__hover-name">${nameSpan}${metaSpan}</span>
    </span>
  </button>`;
}

function addDonationTile() {
  return `<button type="button" class="tool-tile tool-tile--donate-add" data-action="add-donation" aria-label="Add donation">
    <span class="tool-tile__frame tool-tile__frame--donate">
      <span class="tool-tile__add-plus" aria-hidden="true">${ICON_PLUS_HTML}</span>
      <span class="tool-tile__add-text">Add Donation</span>
    </span>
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
  const categories = getCategories().filter((c) => (c.scope ?? 'tools') === 'tools');
  let tools = getTools().filter((item) => {
    if (cat == null || cat === '') return true;
    return (item.category ?? '') === cat;
  });
  tools = tools.filter((item) => matchesSearch(item, q));

  const tiles = [addToolTile()];
  tools.forEach((item) => tiles.push(toolTile(item, categories)));

  if (!tools.length) {
    tiles.push(emptyToolsHint());
  }

  return `
    <p class="tools-layout-hint">Hover a photo tile for category, location, and quantity. Open a tile for full inventory (on shelf and with borrower).</p>
    <div class="card-grid">${tiles.join('')}</div>
  `;
}

export function htmlMaterialsRoute() {
  const cat = getActiveCategory();
  const q = getSearchQuery();
  const categories = getCategories().filter((c) => (c.scope ?? 'tools') === 'materials');
  let materials = getMaterials().filter((item) => {
    if (cat == null || cat === '') return true;
    return (item.category ?? '') === cat;
  });
  materials = materials.filter((item) => matchesSearchMaterial(item, q));

  const tiles = [addDonationTile()];
  materials.forEach((item) => tiles.push(materialStockTile(item, categories)));

  if (!materials.length) {
    tiles.push(emptyMaterialsHint());
  }

  return `
    <p class="tools-layout-hint">Hover a photo tile for category, condition, and quantity. Tiles without a photo show that on the card. Tap a material for Materials Info, or use Add Donation to log incoming hardware.</p>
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
      <section class="about-impact about-impact--lead" aria-labelledby="about-impact-heading">
        <h2 id="about-impact-heading" class="about-impact__heading">Live impact</h2>
        <p class="about-impact__note">D12 tool reserve and materials desk totals: today from local midnight; weekly from the past seven days.</p>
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
            <span class="about-impact__label">Donated units (7 days)</span>
          </div>
          <div class="about-impact__stat">
            <span class="about-impact__value">${esc(String(takenWeek))}</span>
            <span class="about-impact__label">Material taken (7 days)</span>
          </div>
        </div>
      </section>

      <section class="about-hero" aria-labelledby="about-hero-heading">
        <h2 id="about-hero-heading" class="about-hero__title">Small actions compound in shared spaces</h2>
        <p class="about-hero__lede">Shared shops run smoother with simple habits: return items to their place, log what moved, and close the loop.</p>
      </section>

      <div class="about-pillars">
        <article class="about-pillar">
          <h3 class="about-pillar__title">Lightweight habits scale</h3>
          <ul class="about-pillar__list">
            <li>Quick returns keep benches usable.</li>
            <li>Less hunting, fewer rushed grabs.</li>
            <li>Minutes saved per person add up fast.</li>
          </ul>
        </article>
        <article class="about-pillar">
          <h3 class="about-pillar__title">Sorting protects reuse</h3>
          <ul class="about-pillar__list">
            <li>Sorted parts skip needless scrap.</li>
            <li>Labeled bins beat mystery buckets.</li>
            <li>What you route shapes what gets rescued.</li>
          </ul>
        </article>
        <article class="about-pillar">
          <h3 class="about-pillar__title">Borrow and return</h3>
          <ul class="about-pillar__list">
            <li>Gear goes back when you're done.</li>
            <li>Returns keep kits ready for others.</li>
            <li>Moving stock beats shelf hoarding.</li>
          </ul>
        </article>
      </div>

      <section class="about-section about-how" aria-labelledby="about-how-heading">
        <h3 id="about-how-heading" class="about-section__heading">How this tool helps</h3>
        <ul class="about-how__list">
          <li><strong>Makes locations visible</strong>: home bins and labels cut mystery piles.</li>
          <li><strong>Adds a brief pause</strong>: checkout and return surface what moved.</li>
          <li><strong>Supports circulation</strong>: donate and take put surplus back in play.</li>
        </ul>
      </section>

      <aside class="about-safety" role="note">
        <h3 class="about-safety__title">Safety note</h3>
        <p class="about-safety__body">Batteries, swollen packs, punctured cells, and unknown liquids belong in designated hazardous streams, not mixed scrap. If something is powered, leaking, or unfamiliar, pause and ask staff before it hits a bin.</p>
      </aside>

      <p class="about-footnote">Prototype: runs locally in your browser with hash routes. Nothing syncs to the cloud unless you move data yourself.</p>
    </div>
  `;
}
