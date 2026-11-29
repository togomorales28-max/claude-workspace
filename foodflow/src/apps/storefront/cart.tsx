import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readJSON, writeJSON } from '@/lib/storage';

export interface CartLine {
  key: string;
  product_id: string;
  quantity: number;
  option_value_ids: string[];
  notes: string;
}

interface CartState {
  lines: CartLine[];
  count: number;
  add: (line: Omit<CartLine, 'key'>) => void;
  replace: (key: string, line: Omit<CartLine, 'key'>) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartState | null>(null);

/** Misma selección = misma línea: agregar dos veces suma cantidades. */
export function lineKey(l: Omit<CartLine, 'key'>): string {
  return [l.product_id, [...l.option_value_ids].sort().join('.'), l.notes.trim().toLowerCase()].join('|');
}

export function CartProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const storageKey = `ff:cart:${slug}`;
  const [lines, setLines] = useState<CartLine[]>(() => readJSON<CartLine[]>(storageKey, []));

  useEffect(() => writeJSON(storageKey, lines), [storageKey, lines]);

  const merge = useCallback((list: CartLine[], line: Omit<CartLine, 'key'>): CartLine[] => {
    const key = lineKey(line);
    const existing = list.find((l) => l.key === key);
    if (existing) return list.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, l.quantity + line.quantity) } : l));
    return [...list, { ...line, key }];
  }, []);

  const value = useMemo<CartState>(() => ({
    lines,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    add: (line) => setLines((list) => merge(list, line)),
    replace: (key, line) => setLines((list) => merge(list.filter((l) => l.key !== key), line)),
    setQuantity: (key, quantity) =>
      setLines((list) => (quantity <= 0 ? list.filter((l) => l.key !== key) : list.map((l) => (l.key === key ? { ...l, quantity } : l)))),
    remove: (key) => setLines((list) => list.filter((l) => l.key !== key)),
    clear: () => setLines([]),
  }), [lines, merge]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart fuera de CartProvider');
  return ctx;
}
