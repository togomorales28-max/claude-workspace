/**
 * Motor de precios. Es la ÚNICA fuente de verdad para calcular un pedido.
 *
 * - En el navegador se usa para mostrar totales mientras el cliente arma su carrito.
 * - En la Edge Function `create-order` se ejecuta otra vez con datos leídos de la
 *   base de datos; ese resultado es el que se guarda y se cobra. Lo que envía el
 *   navegador (precios, totales) nunca se usa.
 */
import type {
  Cents,
  Coupon,
  FulfillmentType,
  MenuProduct,
  OptionGroup,
  OrderSettings,
} from './types.ts';
import { formatMoney } from './money.ts';

export const MAX_LINES = 50;
export const MAX_QUANTITY_PER_LINE = 50;

export interface CartItemInput {
  product_id: string;
  quantity: number;
  option_value_ids: string[];
  notes?: string | null;
}

export interface PricedOption {
  group_id: string;
  group_name: string;
  value_id: string;
  value_name: string;
  price_delta: Cents;
}

export interface PricedLine {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_base_price: Cents;
  unit_options_price: Cents;
  unit_price: Cents;
  /** Descuento por promoción de volumen aplicado a esta línea. */
  promo_discount: Cents;
  /** "3 × $250" cuando la promoción aplicó. */
  promo_label: string | null;
  /** unit_price × quantity − promo_discount */
  line_total: Cents;
  options: PricedOption[];
  /** Ingredientes incluidos de fábrica que el cliente quitó ("Sin cebolla"). */
  removed_ingredients: string[];
  notes: string | null;
}

export interface PricedOrder {
  lines: PricedLine[];
  item_count: number;
  /** Ahorro total por promociones (ya descontado del subtotal). */
  promo_savings: Cents;
  subtotal: Cents;
  discount: Cents;
  delivery_fee: Cents;
  total: Cents;
  coupon_code: string | null;
}

export type PricingErrorCode =
  | 'EMPTY_CART'
  | 'TOO_MANY_LINES'
  | 'INVALID_QUANTITY'
  | 'PRODUCT_NOT_FOUND'
  | 'PRODUCT_UNAVAILABLE'
  | 'OPTION_NOT_FOUND'
  | 'OPTION_UNAVAILABLE'
  | 'OPTION_DUPLICATED'
  | 'OPTION_MIN'
  | 'OPTION_MAX'
  | 'FULFILLMENT_UNAVAILABLE'
  | 'MIN_ORDER'
  | CouponErrorCode;

export type CouponErrorCode =
  | 'COUPON_INACTIVE'
  | 'COUPON_NOT_STARTED'
  | 'COUPON_EXPIRED'
  | 'COUPON_EXHAUSTED'
  | 'COUPON_MIN_SUBTOTAL'
  | 'COUPON_NOT_APPLICABLE';

export interface PricingError {
  code: PricingErrorCode;
  message: string;
  product_id?: string;
  group_id?: string;
}

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
const fail = (error: PricingError): Result<never, PricingError> => ({ ok: false, error });

// ─── Línea ───────────────────────────────────────────────────────────────

/** Valida y calcula una línea del carrito contra el producto real. */
export function priceLine(
  product: MenuProduct | undefined,
  item: CartItemInput,
): Result<PricedLine, PricingError> {
  if (!product) {
    return fail({ code: 'PRODUCT_NOT_FOUND', message: 'Un producto ya no existe en el menú.', product_id: item.product_id });
  }
  if (!product.is_active || !product.is_available) {
    return fail({ code: 'PRODUCT_UNAVAILABLE', message: `${product.name} no está disponible por ahora.`, product_id: product.id });
  }
  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY_PER_LINE) {
    return fail({ code: 'INVALID_QUANTITY', message: `La cantidad de ${product.name} debe estar entre 1 y ${MAX_QUANTITY_PER_LINE}.`, product_id: product.id });
  }

  const selected = new Set<string>();
  for (const id of item.option_value_ids) {
    if (selected.has(id)) {
      return fail({ code: 'OPTION_DUPLICATED', message: 'Una opción está repetida.', product_id: product.id });
    }
    selected.add(id);
  }

  // Cada id seleccionado debe pertenecer a algún grupo de ESTE producto.
  const owner = new Map<string, OptionGroup>();
  for (const g of product.options) for (const v of g.values) owner.set(v.id, g);
  for (const id of selected) {
    if (!owner.has(id)) {
      return fail({ code: 'OPTION_NOT_FOUND', message: `Una opción de ${product.name} ya no existe. Vuelve a elegirlas.`, product_id: product.id });
    }
  }

  const options: PricedOption[] = [];
  const removed: string[] = [];
  const groups = [...product.options].sort((a, b) => a.sort_order - b.sort_order);

  for (const group of groups) {
    const values = [...group.values].sort((a, b) => a.sort_order - b.sort_order);
    const chosen = values.filter((v) => selected.has(v.id));

    for (const v of chosen) {
      if (!v.is_available) {
        return fail({ code: 'OPTION_UNAVAILABLE', message: `${v.name} se agotó. Elige otra opción.`, product_id: product.id, group_id: group.id });
      }
    }
    if (chosen.length < group.min_select) {
      const msg = group.min_select === 1 ? `Elige ${group.name.toLowerCase()}.` : `Elige al menos ${group.min_select} en ${group.name}.`;
      return fail({ code: 'OPTION_MIN', message: msg, product_id: product.id, group_id: group.id });
    }
    if (chosen.length > group.max_select) {
      return fail({ code: 'OPTION_MAX', message: `Puedes elegir hasta ${group.max_select} en ${group.name}.`, product_id: product.id, group_id: group.id });
    }

    for (const v of chosen) {
      options.push({ group_id: group.id, group_name: group.name, value_id: v.id, value_name: v.name, price_delta: v.price_delta });
    }
    if (group.kind === 'ingredients') {
      for (const v of values) if (v.is_default && !selected.has(v.id)) removed.push(v.name);
    }
  }

  const unit_options_price = options.reduce((s, o) => s + o.price_delta, 0);
  const unit_price = Math.max(0, product.base_price + unit_options_price);
  const notes = item.notes?.trim() ? item.notes.trim().slice(0, 300) : null;

  return ok({
    product_id: product.id,
    product_name: product.name,
    quantity: item.quantity,
    unit_base_price: product.base_price,
    unit_options_price,
    unit_price,
    promo_discount: 0,
    promo_label: null,
    line_total: unit_price * item.quantity,
    options,
    removed_ingredients: removed,
    notes,
  });
}

/** Selección inicial al abrir un producto: valores por defecto disponibles. */
export function defaultSelection(product: MenuProduct): string[] {
  const ids: string[] = [];
  for (const g of product.options) {
    const defaults = g.values.filter((v) => v.is_default && v.is_available);
    if (defaults.length) {
      ids.push(...defaults.slice(0, g.max_select).map((v) => v.id));
    } else if (g.min_select === 1 && g.max_select === 1) {
      // Grupo obligatorio de una opción (p. ej. tamaño): preselecciona la primera disponible.
      const first = [...g.values].sort((a, b) => a.sort_order - b.sort_order).find((v) => v.is_available);
      if (first) ids.push(first.id);
    }
  }
  return ids;
}

// ─── Promociones por volumen ─────────────────────────────────────────────

/**
 * Aplica promociones "N por $X" sumando TODAS las líneas del mismo producto
 * (3 hamburguesas con distintas indicaciones siguen contando como 3).
 * Por cada paquete completo se descuenta (N × precio base − precio promo).
 * Las opciones con costo se cobran aparte. El descuento se reparte entre las
 * líneas en enteros y suma exactamente paquetes × ahorro por paquete.
 */
export function applyBundlePromos(lines: PricedLine[], products: Map<string, MenuProduct>): PricedLine[] {
  const out = lines.map((l) => ({ ...l }));
  const seen = new Set<string>();
  for (const line of out) {
    if (seen.has(line.product_id)) continue;
    seen.add(line.product_id);
    const promo = products.get(line.product_id)?.promo;
    if (!promo || promo.quantity < 2) continue;

    const group = out.filter((l) => l.product_id === line.product_id);
    const units = group.reduce((s, l) => s + l.quantity, 0);
    const bundles = Math.floor(units / promo.quantity);
    const perBundle = promo.quantity * line.unit_base_price - promo.price;
    if (bundles === 0 || perBundle <= 0) continue;

    const covered = bundles * promo.quantity;
    const share = (u: number) => Math.round((u * perBundle) / promo.quantity);
    let cum = 0;
    for (const l of group) {
      const take = Math.min(l.quantity, covered - cum);
      if (take <= 0) break;
      const discount = share(cum + take) - share(cum);
      cum += take;
      l.promo_discount += discount;
      l.line_total -= discount;
      l.promo_label = `${promo.quantity} × ${formatMoney(promo.price)}`;
    }
  }
  return out;
}

// ─── Cupón ───────────────────────────────────────────────────────────────

export function evaluateCoupon(
  coupon: Coupon,
  ctx: { subtotal: Cents; delivery_fee: Cents; fulfillment: FulfillmentType; now: Date },
): Result<Cents, PricingError> {
  const err = (code: CouponErrorCode, message: string) => fail({ code, message });
  const t = ctx.now.getTime();

  if (!coupon.is_active) return err('COUPON_INACTIVE', 'Este cupón no está activo.');
  if (coupon.starts_at && Date.parse(coupon.starts_at) > t) return err('COUPON_NOT_STARTED', 'Este cupón todavía no es válido.');
  if (coupon.ends_at && Date.parse(coupon.ends_at) < t) return err('COUPON_EXPIRED', 'Este cupón ya venció.');
  if (coupon.max_uses !== null && coupon.uses_count >= coupon.max_uses) return err('COUPON_EXHAUSTED', 'Este cupón ya se agotó.');
  if (ctx.subtotal < coupon.min_subtotal) {
    return err('COUPON_MIN_SUBTOTAL', `Este cupón aplica en compras desde ${formatMoney(coupon.min_subtotal)}.`);
  }

  switch (coupon.type) {
    case 'percent': {
      const pct = Math.min(100, Math.max(0, coupon.value));
      let d = Math.round((ctx.subtotal * pct) / 100);
      if (coupon.max_discount !== null) d = Math.min(d, coupon.max_discount);
      return ok(d);
    }
    case 'fixed':
      return ok(Math.min(Math.max(0, Math.round(coupon.value)), ctx.subtotal));
    case 'free_delivery':
      if (ctx.fulfillment !== 'delivery' || ctx.delivery_fee === 0) {
        return err('COUPON_NOT_APPLICABLE', 'Este cupón solo aplica en pedidos con envío.');
      }
      return ok(ctx.delivery_fee);
  }
}

// ─── Pedido ──────────────────────────────────────────────────────────────

export function deliveryFeeFor(settings: OrderSettings, fulfillment: FulfillmentType, subtotal: Cents): Cents {
  if (fulfillment !== 'delivery') return 0;
  if (settings.free_delivery_from !== null && subtotal >= settings.free_delivery_from) return 0;
  return settings.delivery_fee;
}

export interface ComputeOrderInput {
  products: MenuProduct[];
  items: CartItemInput[];
  settings: OrderSettings;
  fulfillment: FulfillmentType;
  coupon?: Coupon | null;
  now?: Date;
}

export function computeOrder(input: ComputeOrderInput): Result<PricedOrder, PricingError> {
  const { settings, fulfillment } = input;
  if (input.items.length === 0) return fail({ code: 'EMPTY_CART', message: 'Tu carrito está vacío.' });
  if (input.items.length > MAX_LINES) return fail({ code: 'TOO_MANY_LINES', message: `Un pedido admite hasta ${MAX_LINES} productos distintos.` });

  const enabled = fulfillment === 'delivery' ? settings.delivery_enabled : settings.pickup_enabled;
  if (!enabled) {
    return fail({
      code: 'FULFILLMENT_UNAVAILABLE',
      message: fulfillment === 'delivery' ? 'Este restaurante no tiene envío a domicilio por ahora.' : 'Este restaurante no acepta pedidos para recoger por ahora.',
    });
  }

  const byId = new Map(input.products.map((p) => [p.id, p]));
  const raw: PricedLine[] = [];
  for (const item of input.items) {
    const r = priceLine(byId.get(item.product_id), item);
    if (!r.ok) return r;
    raw.push(r.value);
  }
  const lines = applyBundlePromos(raw, byId);

  const subtotal = lines.reduce((s, l) => s + l.line_total, 0);
  if (subtotal < settings.min_order_amount) {
    return fail({ code: 'MIN_ORDER', message: `El pedido mínimo es de ${formatMoney(settings.min_order_amount)}.` });
  }

  const delivery_fee = deliveryFeeFor(settings, fulfillment, subtotal);
  let discount = 0;
  if (input.coupon) {
    const r = evaluateCoupon(input.coupon, { subtotal, delivery_fee, fulfillment, now: input.now ?? new Date() });
    if (!r.ok) return r;
    discount = Math.min(r.value, subtotal + delivery_fee);
  }

  return ok({
    lines,
    item_count: lines.reduce((s, l) => s + l.quantity, 0),
    promo_savings: lines.reduce((s, l) => s + l.promo_discount, 0),
    subtotal,
    discount,
    delivery_fee,
    total: subtotal + delivery_fee - discount,
    coupon_code: input.coupon ? input.coupon.code : null,
  });
}
