import { money } from './money';

/**
 * Cálculo de un pedido. Es la misma lógica que corre en el servidor (edge function
 * `create-order`), de modo que el total que ve el cliente es el que se cobra.
 */
export const MAX_LINES = 50;
export const MAX_QTY = 50;

const fail = (code, message, extra = {}) => ({ ok: false, error: { code, message, ...extra } });
const ok = (value) => ({ ok: true, value });

export function priceLine(product, item) {
  if (!product) return fail('PRODUCT_NOT_FOUND', 'Un arreglo ya no existe en el catálogo.');
  if (product.is_active === false || !product.is_available)
    return fail('PRODUCT_UNAVAILABLE', `${product.name} no está disponible por ahora.`, { product_id: product.id });
  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QTY)
    return fail('INVALID_QUANTITY', `La cantidad de ${product.name} debe estar entre 1 y ${MAX_QTY}.`);

  const chosen = new Set(item.option_value_ids ?? []);
  const options = [];
  const removed = [];
  let optionsPrice = 0;
  const groups = [...(product.options ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const known = new Set(groups.flatMap((g) => g.values.map((v) => v.id)));
  for (const id of chosen) if (!known.has(id)) return fail('OPTION_NOT_FOUND', `Una opción de ${product.name} ya no existe.`);

  for (const g of groups) {
    const values = [...g.values].sort((a, b) => a.sort_order - b.sort_order);
    const picked = values.filter((v) => chosen.has(v.id));
    for (const v of picked) if (!v.is_available) return fail('OPTION_UNAVAILABLE', `${v.name} se agotó. Elige otra opción.`);
    if (picked.length < g.min_select)
      return fail('OPTION_MIN', g.min_select === 1 ? `Elige ${g.name.toLowerCase()}.` : `Elige al menos ${g.min_select} en ${g.name}.`, { group_id: g.id });
    if (picked.length > g.max_select) return fail('OPTION_MAX', `Puedes elegir hasta ${g.max_select} en ${g.name}.`, { group_id: g.id });
    for (const v of picked) {
      optionsPrice += v.price_delta;
      // Los ingredientes que ya vienen incluidos no se listan: solo se anotan los que se quitan.
      if (g.kind === 'ingredients' && v.is_default) continue;
      options.push({ group_id: g.id, group_name: g.name, value_id: v.id, value_name: v.name, price_delta: v.price_delta });
    }
    if (g.kind === 'ingredients') for (const v of values) if (v.is_default && !chosen.has(v.id)) removed.push(v.name);
  }

  const unit = Math.max(0, product.base_price + optionsPrice);
  const notes = item.notes?.trim() ? item.notes.trim().slice(0, 300) : null;
  return ok({
    product_id: product.id,
    product_name: product.name,
    quantity: item.quantity,
    unit_base_price: product.base_price,
    unit_options_price: optionsPrice,
    unit_price: unit,
    promo_discount: 0,
    promo_label: null,
    line_total: unit * item.quantity,
    options,
    removed_ingredients: removed,
    notes,
  });
}

/** Promociones "N por $X" (ej. 2 × $250) repartidas entre las líneas del mismo producto. */
function applyPromos(lines, productsById) {
  const out = lines.map((l) => ({ ...l }));
  const seen = new Set();
  for (const line of out) {
    if (seen.has(line.product_id)) continue;
    seen.add(line.product_id);
    const promo = productsById.get(line.product_id)?.promo;
    if (!promo || promo.quantity < 2) continue;
    const same = out.filter((l) => l.product_id === line.product_id);
    const units = same.reduce((s, l) => s + l.quantity, 0);
    const bundles = Math.floor(units / promo.quantity);
    const savingPerBundle = promo.quantity * line.unit_base_price - promo.price;
    if (bundles === 0 || savingPerBundle <= 0) continue;
    const promoUnits = bundles * promo.quantity;
    const share = (n) => Math.round((n * savingPerBundle) / promo.quantity);
    let used = 0;
    for (const l of same) {
      const take = Math.min(l.quantity, promoUnits - used);
      if (take <= 0) break;
      const discount = share(used + take) - share(used);
      used += take;
      l.promo_discount += discount;
      l.line_total -= discount;
      l.promo_label = `${promo.quantity} × ${money(promo.price)}`;
    }
  }
  return out;
}

export function deliveryFeeFor(settings, fulfillment, subtotal) {
  if (fulfillment !== 'delivery') return 0;
  if (settings.free_delivery_from !== null && settings.free_delivery_from !== undefined && subtotal >= settings.free_delivery_from) return 0;
  return settings.delivery_fee ?? 0;
}

/**
 * @param {{products: object[], items: {product_id, quantity, option_value_ids, notes}[], settings: object, fulfillment: 'pickup'|'delivery'}} input
 */
export function computeOrder({ products, items, settings, fulfillment }) {
  if (!items.length) return fail('EMPTY_CART', 'Tu carrito está vacío.');
  if (items.length > MAX_LINES) return fail('TOO_MANY_LINES', `Un pedido admite hasta ${MAX_LINES} productos distintos.`);
  const enabled = fulfillment === 'delivery' ? settings.delivery_enabled : settings.pickup_enabled;
  if (!enabled)
    return fail(
      'FULFILLMENT_UNAVAILABLE',
      fulfillment === 'delivery' ? 'Por ahora no tenemos envío a domicilio.' : 'Por ahora no aceptamos pedidos para recoger.',
    );
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = [];
  for (const item of items) {
    const r = priceLine(byId.get(item.product_id), item);
    if (!r.ok) return r;
    lines.push(r.value);
  }
  const priced = applyPromos(lines, byId);
  const subtotal = priced.reduce((s, l) => s + l.line_total, 0);
  if (subtotal < (settings.min_order_amount ?? 0)) return fail('MIN_ORDER', `El pedido mínimo es de ${money(settings.min_order_amount)}.`);
  const delivery_fee = deliveryFeeFor(settings, fulfillment, subtotal);
  return ok({
    lines: priced,
    item_count: priced.reduce((s, l) => s + l.quantity, 0),
    promo_savings: priced.reduce((s, l) => s + l.promo_discount, 0),
    subtotal,
    discount: 0,
    delivery_fee,
    total: subtotal + delivery_fee,
  });
}

/** Valores preseleccionados de un producto (los marcados como "default"). */
export function defaultSelection(product) {
  const ids = [];
  for (const g of product.options ?? []) {
    const defaults = g.values.filter((v) => v.is_default && v.is_available);
    if (defaults.length) ids.push(...defaults.slice(0, g.max_select).map((v) => v.id));
    else if (g.min_select > 0 && g.kind !== 'ingredients') {
      const first = g.values.find((v) => v.is_available);
      if (first && g.max_select === 1 && g.min_select === 1) ids.push(first.id);
    }
  }
  return ids;
}
