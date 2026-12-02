import { useCallback, useEffect, useMemo, useState } from 'react';

const key = (slug) => `bs.cart.${slug}`;
const lineKey = (productId, optionIds, notes) => `${productId}|${[...optionIds].sort().join(',')}|${(notes ?? '').trim().toLowerCase()}`;

function load(slug) {
  try {
    const raw = localStorage.getItem(key(slug));
    const parsed = raw ? JSON.parse(raw) : null;
    // El carrito caduca a las 12 horas para no revivir pedidos de ayer.
    if (parsed && Date.now() - parsed.savedAt < 12 * 3600 * 1000 && Array.isArray(parsed.lines)) return parsed.lines;
  } catch {
    /* sin almacenamiento */
  }
  return [];
}

/** Carrito persistente por restaurante. Las líneas iguales (mismo producto, opciones y nota) se suman. */
export function useCart(slug) {
  const [lines, setLines] = useState(() => load(slug));

  useEffect(() => setLines(load(slug)), [slug]);
  useEffect(() => {
    try {
      localStorage.setItem(key(slug), JSON.stringify({ savedAt: Date.now(), lines }));
    } catch {
      /* sin almacenamiento */
    }
  }, [slug, lines]);

  const add = useCallback((productId, quantity, optionIds = [], notes = '') => {
    const k = lineKey(productId, optionIds, notes);
    setLines((prev) => {
      const found = prev.find((l) => l.key === k);
      if (found) return prev.map((l) => (l.key === k ? { ...l, quantity: Math.min(50, l.quantity + quantity) } : l));
      return [...prev, { key: k, product_id: productId, quantity, option_value_ids: optionIds, notes: notes.trim() }];
    });
  }, []);

  const replace = useCallback((oldKey, productId, quantity, optionIds, notes) => {
    const k = lineKey(productId, optionIds, notes);
    setLines((prev) => {
      const without = prev.filter((l) => l.key !== oldKey && l.key !== k);
      const idx = prev.findIndex((l) => l.key === oldKey);
      const line = { key: k, product_id: productId, quantity, option_value_ids: optionIds, notes: notes.trim() };
      without.splice(Math.max(0, Math.min(idx, without.length)), 0, line);
      return without;
    });
  }, []);

  const setQty = useCallback((k, quantity) => {
    setLines((prev) => (quantity <= 0 ? prev.filter((l) => l.key !== k) : prev.map((l) => (l.key === k ? { ...l, quantity: Math.min(50, quantity) } : l))));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const count = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines]);
  const qtyByProduct = useMemo(() => {
    const m = new Map();
    for (const l of lines) m.set(l.product_id, (m.get(l.product_id) ?? 0) + l.quantity);
    return m;
  }, [lines]);

  return { lines, add, replace, setQty, clear, count, qtyByProduct };
}
