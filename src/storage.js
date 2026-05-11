const PREFIX = 'd12ew';

export const KEYS = {
  tools: `${PREFIX}:tools`,
  materials: `${PREFIX}:materials`,
  categories: `${PREFIX}:categories`,
  events: `${PREFIX}:events`,
  /** Set after first successful seed load (or migrated from legacy hydrated flag). */
  initialized: `${PREFIX}:initialized`,
  /** @deprecated Legacy flag — migrated in initStorageIfEmpty */
  hydrated: `${PREFIX}:hydrated`,
};

export function getJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function setJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getTools() {
  return getJSON(KEYS.tools, []);
}

function setTools(items) {
  setJSON(KEYS.tools, items);
}

export function getMaterials() {
  return getJSON(KEYS.materials, []);
}

function setMaterials(items) {
  setJSON(KEYS.materials, items);
}

export function getCategories() {
  return getJSON(KEYS.categories, []);
}

function setCategories(items) {
  setJSON(KEYS.categories, items);
}

export function getEvents() {
  return getJSON(KEYS.events, []);
}

async function loadSeed(file) {
  const url = new URL(`../data/${file}`, import.meta.url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load seed: ${file}`);
  return res.json();
}

async function loadSeedSafe(file) {
  try {
    const data = await loadSeed(file);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** Mirrors `categories.seed.json` — used when `fetch(seed)` fails (e.g. file://). */
const CATEGORIES_SEED_FALLBACK = [
  { id: 'hand_tools', label: 'Hand tools', scope: 'tools' },
  {
    id: 'cutting_tools',
    label: 'Scissors, cutters & hobby knives',
    scope: 'tools',
  },
  { id: 'rulers_measuring', label: 'Rulers & measuring tape', scope: 'tools' },
  {
    id: 'measurement',
    label: 'Meters, calipers & test gear',
    scope: 'tools',
  },
  { id: 'soldering', label: 'Soldering & rework', scope: 'tools' },
  { id: 'other', label: 'Other tools', scope: 'tools' },
  { id: 'wires', label: 'Wires', scope: 'materials' },
  { id: 'speakers', label: 'Speakers', scope: 'materials' },
  { id: 'sensors', label: 'Sensors', scope: 'materials' },
  { id: 'other_parts', label: 'Other parts', scope: 'materials' },
];

async function resolveCategoriesSeed() {
  const fetched = await loadSeedSafe('categories.seed.json');
  return fetched.length ? fetched : CATEGORIES_SEED_FALLBACK;
}

/**
 * Loads seed JSON into localStorage once per browser profile.
 * Migrates legacy `${PREFIX}:hydrated` installs without overwriting existing rows.
 */
export async function initStorageIfEmpty() {
  if (localStorage.getItem(KEYS.initialized) === '1') return;

  if (localStorage.getItem(KEYS.hydrated) === '1') {
    const cats = getCategories();
    const needsScope = cats.some((c) => c && typeof c === 'object' && !('scope' in c));
    if (needsScope) {
      setCategories(await resolveCategoriesSeed());
    }
    localStorage.setItem(KEYS.initialized, '1');
    if (!localStorage.getItem(KEYS.events)) {
      setJSON(KEYS.events, []);
    }
    return;
  }

  const [tools, materials] = await Promise.all([
    loadSeedSafe('tools.seed.json'),
    loadSeedSafe('materials.seed.json'),
  ]);
  const categories = await resolveCategoriesSeed();

  setTools(tools);
  setMaterials(materials);
  setCategories(categories);
  setJSON(KEYS.events, []);

  localStorage.setItem(KEYS.initialized, '1');
}

function selectableToolCategories(categories) {
  const list = Array.isArray(categories) ? categories : [];
  return list.filter(
    (c) =>
      c &&
      typeof c === 'object' &&
      (c.scope ?? 'tools') === 'tools' &&
      String(c.id ?? c.slug ?? '').trim(),
  );
}

/**
 * Ensures tool categories exist for Add Tool / filters: replaces broken storage,
 * or merges any new seed categories (by id) into existing lists.
 */
export async function repairCategoriesIfNeeded() {
  const seeded = await resolveCategoriesSeed();

  let cats = getCategories();
  if (!Array.isArray(cats)) cats = [];

  if (selectableToolCategories(cats).length === 0) {
    setCategories(seeded);
    return;
  }

  const seen = new Set(cats.map((c) => c?.id).filter(Boolean));
  let changed = false;
  for (const row of seeded) {
    if (!row?.id || seen.has(row.id)) continue;
    cats.push(row);
    seen.add(row.id);
    changed = true;
  }
  if (changed) setCategories(cats);
}

/**
 * Merge partial fields onto an existing tool by `id`.
 * @returns {object | null} updated row or null if not found
 */
export function updateTool(tool) {
  if (!tool || tool.id == null) return null;
  const list = getTools();
  const idx = list.findIndex((t) => t.id === tool.id);
  if (idx < 0) return null;
  list[idx] = mergeToolRecord(list[idx], tool);
  setTools(list);
  return list[idx];
}

function mergeToolRecord(prev, patch) {
  const next = { ...prev, ...patch };
  if (Object.prototype.hasOwnProperty.call(patch, 'checkedOutMeta')) {
    if (patch.checkedOutMeta == null) delete next.checkedOutMeta;
    else next.checkedOutMeta = { ...patch.checkedOutMeta };
  }
  return next;
}

/**
 * Append a new tool (e.g. from Add Tool flow).
 * @returns {object | null}
 */
export function addTool(tool) {
  if (!tool || tool.id == null) return null;
  const list = getTools();
  if (list.some((t) => t.id === tool.id)) return null;
  list.push(tool);
  setTools(list);
  return tool;
}

/**
 * Delete a tool record by `id`.
 * @returns {object | null} removed row or null if not found
 */
export function removeTool(id) {
  if (id == null || id === '') return null;
  const list = getTools();
  const idx = list.findIndex((t) => t.id === id);
  if (idx < 0) return null;
  const [removed] = list.splice(idx, 1);
  setTools(list);
  return removed ?? null;
}

/**
 * Merge partial fields onto an existing material by `id`.
 * @returns {object | null}
 */
export function updateMaterial(item) {
  if (!item || item.id == null) return null;
  const list = getMaterials();
  const idx = list.findIndex((m) => m.id === item.id);
  if (idx < 0) return null;
  list[idx] = { ...list[idx], ...item };
  setMaterials(list);
  return list[idx];
}

/**
 * Append a new materials inventory row.
 * @returns {object | null}
 */
export function addMaterial(item) {
  if (!item || item.id == null) return null;
  const list = getMaterials();
  if (list.some((m) => m.id === item.id)) return null;
  list.push(item);
  setMaterials(list);
  return item;
}

/**
 * Append an entry to the persisted event log (checkout, return, errors, etc.).
 * @param {Record<string, unknown>} event
 */
export function logEvent(event) {
  const log = getEvents();
  const entry = {
    ...event,
    ts: typeof event.ts === 'number' ? event.ts : Date.now(),
  };
  log.push(entry);
  setJSON(KEYS.events, log);
}
