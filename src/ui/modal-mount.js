/** Matches `.modal` / `.modal__dialog` transition duration in components.css */
const CLOSE_MS = 300;

/**
 * Mount modal without `.is-open`, then reveal on the next frames so enter
 * transitions run.
 * @param {HTMLElement} modal
 */
export function revealModal(modal) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
    });
  });
}

/**
 * @param {HTMLElement} modal
 * @param {() => void} afterRemoved
 */
export function dismissModal(modal, afterRemoved) {
  modal.classList.remove('is-open');
  window.setTimeout(() => {
    modal.remove();
    afterRemoved();
  }, CLOSE_MS);
}

/**
 * Focus after open animation has started (paired with {@link revealModal}).
 * @param {HTMLElement | null | undefined} el
 */
export function scheduleModalFocus(el) {
  if (!(el instanceof HTMLElement)) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.focus();
    });
  });
}
