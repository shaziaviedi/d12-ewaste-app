import {
  htmlAboutRoute,
  htmlMaterialsRoute,
  htmlToolsRoute,
} from './route-html.js';

const ROUTES = ['/tools', '/materials', '/about'];

function normalizeHash(hash) {
  const raw = String(hash ?? '').replace(/^#/, '');
  if (raw === '') return '/tools';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export function getRoutePath() {
  return normalizeHash(window.location.hash);
}

export function isKnownRoute(path) {
  return ROUTES.includes(path);
}

/**
 * @param {(path: string) => void} onChange
 */
export function startRouter(onChange) {
  const emit = () => {
    let path = getRoutePath();
    if (!isKnownRoute(path)) path = '/tools';
    if (path !== getRoutePath()) {
      window.location.hash = `#${path}`;
      return;
    }
    onChange(path);
  };

  window.addEventListener('hashchange', emit);

  if (!window.location.hash || !isKnownRoute(normalizeHash(window.location.hash))) {
    window.location.hash = '#/tools';
    return;
  }

  emit();

  return () => window.removeEventListener('hashchange', emit);
}

export function navigate(path) {
  const next = path.startsWith('/') ? path : `/${path}`;
  window.location.hash = `#${next}`;
}

/** Route markup for the page outlet (HTML strings). */
export function getRouteHtml(path) {
  switch (path) {
    case '/materials':
      return htmlMaterialsRoute();
    case '/about':
      return htmlAboutRoute();
    case '/tools':
    default:
      return htmlToolsRoute();
  }
}
