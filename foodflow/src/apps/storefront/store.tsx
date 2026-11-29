import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { openStatus, type OpenStatus } from '@shared/hours.ts';
import { applyBundlePromos, computeOrder, priceLine, type PricedLine, type PricingError } from '@shared/pricing.ts';
import type { Coupon, FulfillmentType } from '@shared/types.ts';
import type { StoreData, StoreProduct } from './data';
import { useCart } from './cart';

interface StoreCtx extends StoreData {
  byId: Map<string, StoreProduct>;
  status: OpenStatus;
  canOrder: boolean;
}

const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ data, children }: { data: StoreData; children: ReactNode }) {
  const value = useMemo<StoreCtx>(() => {
    const status = openStatus(data.hours, data.restaurant.timezone);
    return {
      ...data,
      byId: new Map(data.products.map((p) => [p.id, p])),
      status,
      canOrder: status.open && data.restaurant.accepting_orders,
    };
  }, [data]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore fuera de StoreProvider');
  return ctx;
}

export interface CartView {
  lines: Array<{ key: string; priced: PricedLine | null; error: PricingError | null; product?: StoreProduct }>;
  subtotal: number;
  promoSavings: number;
  hasErrors: boolean;
}

/** Vista del carrito con precios calculados por el mismo motor que usa el servidor. */
export function useCartView(): CartView {
  const { byId } = useStore();
  const { lines } = useCart();
  return useMemo(() => {
    const rows = lines.map((l) => {
      const r = priceLine(byId.get(l.product_id), l);
      return { key: l.key, priced: r.ok ? r.value : null, error: r.ok ? null : r.error, product: byId.get(l.product_id) };
    });
    const valid = rows.filter((r) => r.priced).map((r) => r.priced!);
    const promoted = applyBundlePromos(valid, byId);
    let i = 0;
    const withPromos = rows.map((r) => (r.priced ? { ...r, priced: promoted[i++]! } : r));
    return {
      lines: withPromos,
      subtotal: promoted.reduce((s, l) => s + l.line_total, 0),
      promoSavings: promoted.reduce((s, l) => s + l.promo_discount, 0),
      hasErrors: rows.some((r) => r.error),
    };
  }, [lines, byId]);
}

export function useOrderQuote(fulfillment: FulfillmentType, coupon: Coupon | null) {
  const { products, restaurant } = useStore();
  const { lines } = useCart();
  return useMemo(
    () => computeOrder({ products, items: lines, settings: restaurant, fulfillment, coupon }),
    [products, lines, restaurant, fulfillment, coupon],
  );
}

/** Texto legible para botones sobre el color de la marca. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return lum > 0.45 ? '#1c1a17' : '#ffffff';
}
