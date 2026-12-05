import { api, TEST_ORDER_MARK, uuid } from '../lib/api';
import { acceptedMethods } from '../lib/payments';
import { addDays, firstAvailable, localNow } from '../lib/delivery';

const NAMES = ['Ana (prueba)', 'Luis (prueba)', 'María (prueba)', 'Jorge (prueba)', 'Sofía (prueba)'];
const RECIPIENTS = ['Mamá (prueba)', 'Daniela (prueba)', 'Abuela Rosa (prueba)', 'Karla (prueba)'];
const MESSAGES = ['¡Feliz cumpleaños! Que este día esté lleno de flores y alegría. Te quiero mucho.', 'Gracias por todo, mamá. Eres la mejor del mundo.', 'Feliz aniversario, mi amor. Por muchos años más juntos.', ''];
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
 * El teléfono del cliente es el WhatsApp de la florería: los avisos de estatus te llegan a ti.
 * Se programa para el primer horario en que abre la florería (sin anticipación mínima).
 */
export async function createTestOrder(restaurant, rid, { hours = [], bank = null } = {}) {
  const menu = await api.listMenu(rid);
  const products = menu.products.filter((p) => p.is_active && p.is_available);
  if (!products.length) throw new Error('No hay arreglos disponibles para armar el pedido de prueba.');
  const count = Math.min(products.length, 1 + Math.floor(Math.random() * 2));
  const chosen = [...products].sort(() => Math.random() - 0.5).slice(0, count);
  const delivery = restaurant.delivery_enabled && (!restaurant.pickup_enabled || Math.random() < 0.7);
  const methods = acceptedMethods(restaurant, bank);
  // Si aceptas transferencia (con CLABE real), la prueba es por transferencia (el servidor la marca como verificada).
  const method = methods.includes('transfer') ? 'transfer' : methods.includes('cash') ? 'cash' : methods[0] ?? 'cash';
  const when = firstAvailable({ hours, timezone: restaurant.timezone, min_lead_hours: 0 }) ?? { date: addDays(localNow(restaurant.timezone).date, 0), slot: 'tarde' };
  const phone = String(restaurant.whatsapp || restaurant.phone || '6310000000').replace(/\D/g, '').slice(-10);
  return (api.placeTestOrder ?? api.placeOrder)({
    restaurant_slug: restaurant.slug,
    idempotency_key: uuid(),
    items: chosen.map((p) => ({ product_id: p.id, quantity: 1, option_value_ids: validOptions(p), notes: null })),
    fulfillment: delivery ? 'delivery' : 'pickup',
    payment_method: method,
    cash_tendered: null,
    customer: { name: pick(NAMES), phone },
    address: delivery ? { street: 'Calle de prueba 123', neighborhood: 'Centro', city: restaurant.city ?? '', references: 'Pedido de prueba' } : null,
    notes: `${TEST_ORDER_MARK} · se puede borrar`,
    recipient: { name: pick(RECIPIENTS), phone },
    card_message: pick(MESSAGES) || null,
    delivery_date: when.date,
    delivery_slot: when.slot,
    is_surprise: delivery && Math.random() < 0.5,
    test_mode: true,
  });
}
