export function emitSfx(name) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('let-sfx', { detail: { name } }));
}
