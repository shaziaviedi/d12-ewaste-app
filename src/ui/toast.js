/**
 * @param {string} message
 * @param {'default'|'success'|'error'|'info'} [variant]
 */
export function showToast(message, variant = 'default') {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;

  if (variant === 'success') toast.classList.add('toast--success');
  if (variant === 'error') toast.classList.add('toast--error');
  if (variant === 'info') toast.classList.add('toast--info');

  root.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 220ms ease, transform 220ms ease';
  }, 2800);

  window.setTimeout(() => toast.remove(), 3100);
}
