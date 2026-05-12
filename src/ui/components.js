import {
  getActiveCategory,
  getCategories,
  getSearchQuery,
  resetActiveCategorySilent,
  setActiveCategory,
  setSearchQuery,
} from '../state.js';
import { iconMenu, iconSearch } from './icons.js';

const HEADER_TITLES = {
  '/tools': 'D12 Tool Reserve',
  '/materials': 'Materials donation',
  '/about': 'About',
};

function focusableSelector() {
  return [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
}

/**
 * @param {HTMLElement} container
 */
function getFocusableElements(container) {
  return Array.from(container.querySelectorAll(focusableSelector())).filter(
    (el) =>
      el instanceof HTMLElement &&
      !(el.hasAttribute('disabled') || el.closest('[inert]')),
  );
}

/**
 * @param {HTMLElement} root
 */
export function mountApp(root) {
  root.innerHTML = '';
  root.classList.remove('app--boot');

  const shell = document.createElement('div');
  shell.className = 'app';

  const topBar = document.createElement('header');
  topBar.className = 'top-bar';

  const menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.className = 'top-bar__btn';
  menuBtn.id = 'menu-toggle';
  menuBtn.setAttribute('aria-label', 'Open menu');
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.setAttribute('aria-controls', 'site-drawer');
  menuBtn.appendChild(iconMenu());

  const logo = document.createElement('img');
  logo.className = 'top-bar__logo';
  logo.src = './assets/images/tns-logo-ko.png';
  logo.alt = 'The New School';
  logo.decoding = 'async';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'top-bar__title-wrap';

  const title = document.createElement('h1');
  title.className = 'top-bar__title';
  title.textContent = HEADER_TITLES['/tools'];
  title.id = 'app-header-title';

  titleWrap.appendChild(title);

  const searchBtn = document.createElement('button');
  searchBtn.type = 'button';
  searchBtn.className = 'top-bar__btn';
  searchBtn.setAttribute('aria-label', 'Open search');
  searchBtn.setAttribute('aria-expanded', 'false');
  searchBtn.appendChild(iconSearch());

  topBar.append(menuBtn, logo, titleWrap, searchBtn);

  const searchStrip = document.createElement('div');
  searchStrip.className = 'search-strip';
  searchStrip.setAttribute('aria-hidden', 'true');

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'search-strip__input';
  searchInput.placeholder = 'Search tools and materials…';
  searchInput.autocomplete = 'off';
  searchStrip.appendChild(searchInput);

  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  backdrop.setAttribute('aria-hidden', 'true');

  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.id = 'site-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.setAttribute('aria-labelledby', 'drawer-heading');
  drawer.inert = true;

  const drawerHeading = document.createElement('h2');
  drawerHeading.className = 'drawer__heading';
  drawerHeading.id = 'drawer-heading';
  drawerHeading.textContent = 'Menu';

  const nav = document.createElement('nav');
  nav.className = 'drawer__nav';
  nav.setAttribute('aria-label', 'Primary');

  const links = [
    { path: '/tools', label: 'Tools' },
    { path: '/materials', label: 'Materials donation' },
    { path: '/about', label: 'About' },
  ].map(({ path, label }) => {
    const a = document.createElement('a');
    a.className = 'drawer__link';
    a.href = `#${path}`;
    a.dataset.route = path;
    a.textContent = label;
    return a;
  });

  nav.append(...links);

  const filterSection = document.createElement('div');
  filterSection.className = 'drawer__filters';
  filterSection.hidden = true;
  filterSection.setAttribute('role', 'group');
  filterSection.setAttribute('aria-labelledby', 'drawer-filters-label');

  const filterLabel = document.createElement('p');
  filterLabel.className = 'drawer__label drawer__label--spaced';
  filterLabel.id = 'drawer-filters-label';
  filterLabel.textContent = 'Categories';

  const filterList = document.createElement('div');
  filterList.className = 'drawer__filter-list';

  filterSection.append(filterLabel, filterList);

  drawer.append(drawerHeading, nav, filterSection);

  const main = document.createElement('div');
  main.className = 'main-scroll';
  main.setAttribute('role', 'main');

  const outlet = document.createElement('div');
  outlet.className = 'page-outlet';
  outlet.id = 'page-outlet';
  main.appendChild(outlet);

  shell.append(topBar, searchStrip, main);
  document.body.append(backdrop, drawer);
  root.appendChild(shell);

  /** @type {'tools' | 'materials' | null} */
  let filterContext = null;

  /** @type {HTMLButtonElement[]} */
  const filterButtons = [];

  function buildCategoryFilters() {
    filterList.replaceChildren();
    filterButtons.length = 0;

    const mkBtn = (labelText, categoryId) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drawer__filter-btn';
      btn.textContent = labelText;
      btn.dataset.categoryId = categoryId;
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', () => {
        setActiveCategory(categoryId || null);
        closeDrawer();
      });
      filterButtons.push(btn);
      filterList.appendChild(btn);
    };

    mkBtn('All', '');
    getCategories()
      .filter((cat) => (cat.scope ?? 'tools') === filterContext)
      .forEach((cat) => {
        const id = cat.id ?? cat.slug ?? '';
        const label = cat.label ?? cat.name ?? id;
        if (!id) return;
        mkBtn(label, id);
      });
  }

  function syncFilterPressedState() {
    const selKey = getActiveCategory() ?? '';

    filterButtons.forEach((btn) => {
      const key = btn.dataset.categoryId ?? '';
      btn.setAttribute('aria-pressed', key === selKey ? 'true' : 'false');
    });
  }

  let drawerOpen = false;
  /** @type {HTMLElement | null} */
  let focusBeforeDrawer = null;

  function closeDrawer() {
    if (!drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-visible');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-label', 'Open menu');
    menuBtn.setAttribute('aria-expanded', 'false');
    drawer.inert = true;
    document.removeEventListener('keydown', onDrawerKeydown);

    if (focusBeforeDrawer instanceof HTMLElement) {
      focusBeforeDrawer.focus();
      focusBeforeDrawer = null;
    }
  }

  function openDrawer() {
    if (drawerOpen) return;
    drawerOpen = true;
    focusBeforeDrawer =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    drawer.classList.add('is-open');
    backdrop.classList.add('is-visible');
    drawer.setAttribute('aria-hidden', 'false');
    backdrop.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-label', 'Close menu');
    menuBtn.setAttribute('aria-expanded', 'true');
    drawer.inert = false;
    document.addEventListener('keydown', onDrawerKeydown);

    requestAnimationFrame(() => {
      const nodes = getFocusableElements(drawer);
      const target = nodes[0];
      if (target) target.focus();
      else drawer.focus();
    });
  }

  /**
   * @param {KeyboardEvent} e
   */
  function onDrawerKeydown(e) {
    if (!drawerOpen) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrawer();
      return;
    }

    if (e.key !== 'Tab') return;

    const nodes = getFocusableElements(drawer);
    if (!nodes.length) return;

    const first = nodes[0];
    const last = nodes[nodes.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  menuBtn.addEventListener('click', () => {
    if (drawerOpen) closeDrawer();
    else openDrawer();
  });

  backdrop.addEventListener('click', closeDrawer);

  drawer.addEventListener('click', (e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    if (target.closest('a[data-route]')) closeDrawer();
  });

  let searchOpen = false;

  function setSearchOpen(next) {
    searchOpen = next;
    searchStrip.classList.toggle('is-open', searchOpen);
    searchBtn.setAttribute('aria-expanded', searchOpen ? 'true' : 'false');
    searchBtn.setAttribute('aria-label', searchOpen ? 'Close search' : 'Open search');
    searchStrip.setAttribute('aria-hidden', searchOpen ? 'false' : 'true');
    if (searchOpen) {
      searchInput.value = getSearchQuery();
      searchInput.focus();
    }
  }

  searchBtn.addEventListener('click', () => {
    setSearchOpen(!searchOpen);
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setSearchOpen(false);
      searchBtn.focus();
    }
  });

  searchInput.addEventListener('input', () => {
    setSearchQuery(searchInput.value);
  });

  let prevChromePath = '';
  /** Avoid rebuilding drawer category chips on every search keystroke. */
  let prevFilterRebuildPath = /** @type {string | null} */ (null);

  /**
   * @param {string} path
   */
  function setRouteChrome(path) {
    title.textContent = HEADER_TITLES[path] ?? HEADER_TITLES['/tools'];

    links.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.route === path);
    });

    const showFilters = path === '/tools' || path === '/materials';
    filterSection.hidden = !showFilters;

    const hideSearch = path === '/about';
    searchBtn.hidden = hideSearch;
    searchStrip.hidden = hideSearch;
    if (hideSearch && searchOpen) setSearchOpen(false);

    if (prevChromePath !== path) {
      resetActiveCategorySilent();
      prevChromePath = path;
    }

    filterContext = path === '/tools' ? 'tools' : path === '/materials' ? 'materials' : null;

    if (showFilters) {
      if (prevFilterRebuildPath !== path) {
        buildCategoryFilters();
        prevFilterRebuildPath = path;
      }
      syncFilterPressedState();
    } else {
      prevFilterRebuildPath = null;
    }
  }

  return {
    outlet,
    setRouteChrome,
    /** Rebuild category buttons after categories load (e.g. migration). */
    refreshCategoryFilters() {
      buildCategoryFilters();
      syncFilterPressedState();
    },
    closeDrawer,
    getSearchInput: () => searchInput,
  };
}
