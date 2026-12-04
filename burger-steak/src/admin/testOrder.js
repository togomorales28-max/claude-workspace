import { api, TEST_ORDER_MARK, uuid } from '../lib/api';

const NAMES = ['Ana (prueba)', 'Luis (prueba)', 'María (prueba)', 'Jorge (prueba)', 'Sofía (prueba)'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Opciones mínimas válidas: valores por defecto y, en grupos obligatorios sin defecto, el primero. */
function validOptions(product) {
  const ids = [];
  for (const g of product.options) {
    const available = g.values.filter((v) => v.is_available);
    const defaults = available.filter((v) => v.is_default).map((v) => v.id);
    if (g.kind === 'ingredients') {
      ids.push(...defaults);
      continue;
    }
    const chosen = defaults.slice(0, g.max_select || 1);
    if (chosen.length < g.min_select) for (const v of available) if (chosen.length < g.min_select && !chosen.includes(v.id)) chosen.push(v.id);
    ids.push(...chosen);
  }
  return ids;
}

/**
 * Crea un pedido de prueba por el MISMO camino que un cliente real (función create-order),
 * así se prueba todo: alerta, notificación, tablero y avance de estatus.
 * El teléfono del cliente es el WhatsApp del restaurante: los avisos de estatus te llegan a ti.
 */
export async function createTestOrder(restaurant, rid) {
  const menu = await api.listMenu(rid);
  const products = menu.products.filter((p) => p.is_active && p.is_available);
  if (!products.length) throw new Error('No hay platillos disponibles para armar el pedido de prueba.');
  const count = Math.min(products.length, 1 + Math.floor(Math.random() * 3));
  const chosen = [...products].sort(() => Math.random() - 0.5).slice(0, count);
  const delivery = !restaurant.pickup_enabled && restaurant.delivery_enabled;
  const methods = restaurant.payment_methods?.length ? restaurant.payment_methods : ['cash'];
  // Si aceptas transferencia, la prueba es por transferencia (el servidor la marca como verificada).
  const method = methods.includes('transfer') ? 'transfer' : methods.includes('cash') ? 'cash' : methods[0];
  const phone = String(restaurant.whatsapp || restaurant.phone || '6310000000').replace(/\D/g, '').slice(-10);
  return (api.placeTestOrder ?? api.placeOrder)({
    restaurant_slug: restaurant.slug,
    idempotency_key: uuid(),
    items: chosen.map((p) => ({ product_id: p.id, quantity: 1 + Math.floor(Math.random() * 2), option_value_ids: validOptions(p), notes: null })),
    fulfillment: delivery ? 'delivery' : 'pickup',
    payment_method: method,
    cash_tendered: null,
    customer: { name: pick(NAMES), phone },
    address: delivery ? { street: 'Calle de prueba 123', neighborhood: 'Centro', city: restaurant.city ?? '', references: 'Pedido de prueba' } : null,
    notes: `${TEST_ORDER_MARK} · se puede borrar`,
    test_mode: true,
  });
}
