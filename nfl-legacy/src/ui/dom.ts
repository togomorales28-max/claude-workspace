// Tiny DOM helpers (no framework: keeps the bundle small and the frame loop free of reconciliation).

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | number | boolean | undefined> = {}, ...children: (Node | string | null | undefined | false)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

export function clear(el: HTMLElement) { while (el.firstChild) el.removeChild(el.firstChild); }

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function fmtClock(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Keyboard navigation for a list of focusable buttons inside a container. */
export function navList(container: HTMLElement, opts: { cols?: number; onBack?: () => void } = {}) {
  const handler = (e: KeyboardEvent) => {
    if (!container.isConnected) { window.removeEventListener('keydown', handler); return; }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return; // typing in a form field
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-nav]:not([disabled])'));
    if (!items.length) return;
    const i = Math.max(0, items.indexOf(document.activeElement as HTMLElement));
    const cols = opts.cols ?? 1;
    let n = -1;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') n = Math.min(items.length - 1, i + cols);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') n = Math.max(0, i - cols);
    else if (cols > 1 && (e.code === 'ArrowRight' || e.code === 'KeyD')) n = Math.min(items.length - 1, i + 1);
    else if (cols > 1 && (e.code === 'ArrowLeft' || e.code === 'KeyA')) n = Math.max(0, i - 1);
    else if ((e.code === 'Escape' || e.code === 'Backspace') && opts.onBack) { e.preventDefault(); opts.onBack(); return; }
    else if (e.code === 'Enter' || e.code === 'Space') {
      if (document.activeElement && items.includes(document.activeElement as HTMLElement)) { e.preventDefault(); (document.activeElement as HTMLElement).click(); }
      return;
    }
    if (n >= 0) { e.preventDefault(); items[n].focus(); }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
