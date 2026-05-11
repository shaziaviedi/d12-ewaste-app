import * as storage from './storage.js';

const listeners = new Set();

/** @type {string} hash route e.g. `/tools` */
let currentPage = '/tools';

/** @type {string} */
let searchQuery = '';

/** @type {string | null} category id from categories.seed, or null for all */
let activeCategory = null;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* ignore subscriber errors */
    }
  });
}

export function getCurrentPage() {
  return currentPage;
}

export function setCurrentPage(page) {
  if (currentPage === page) return;
  currentPage = page;
  notify();
}

export function getSearchQuery() {
  return searchQuery;
}

export function setSearchQuery(query) {
  const next = query == null ? '' : String(query);
  if (searchQuery === next) return;
  searchQuery = next;
  notify();
}

export function getActiveCategory() {
  return activeCategory;
}

export function setActiveCategory(categoryId) {
  const next =
    categoryId != null && categoryId !== '' ? String(categoryId) : null;
  if (activeCategory === next) return;
  activeCategory = next;
  notify();
}

/** Clear category without notifying (route change; `paint` runs next). */
export function resetActiveCategorySilent() {
  activeCategory = null;
}

/** Clear category filter and notify subscribers. */
export function resetActiveCategory() {
  setActiveCategory(null);
}

export function getTools() {
  return storage.getTools();
}

export function getMaterials() {
  return storage.getMaterials();
}

export function getCategories() {
  return storage.getCategories();
}

export function updateTool(patch) {
  storage.updateTool(patch);
  notify();
}

export function updateMaterial(patch) {
  storage.updateMaterial(patch);
  notify();
}

export function addMaterialRow(material) {
  storage.addMaterial(material);
  notify();
}

export function addToolRow(tool) {
  storage.addTool(tool);
  notify();
}

export function removeToolRow(id) {
  const removed = storage.removeTool(id);
  if (removed) notify();
}

/** Read persisted activity log (same store as appendLog). */
export function getEvents() {
  return storage.getEvents();
}

/** Append-only log; storage layer persists. */
export function appendLog(event) {
  storage.logEvent(event);
}
