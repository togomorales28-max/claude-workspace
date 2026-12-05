import { moneyFixed } from './money';
import { formatDateTime } from './dates';
import { FULFILLMENT, paymentSummary } from './payments';
import { deliveryText } from './delivery';

/** Deja solo dígitos y antepone 52 (México) a números de 10 dígitos. */
export function toWhatsAppNumber(phone, defaultCountry = '52') {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `${defaultCountry}${digits}`;
  return digits;
}

export function isValidWhatsApp(phone) {
  const d = String(phone ?? '').replace(/\D/g, '');
  return d.length >= 10 && d.length <= 15;
}

export function waLink(phone, text) {
  const number = toWhatsAppNumber(phone);
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function mapsLink(lat, lng) {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

const isNative = () => typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();

/**
 * Abre un enlace externo (WhatsApp, Maps). En el APK (Capacitor) navegar a un dominio
 * externo lo abre en la app correspondiente; en web se abre en otra pestaña.
 * `preopened` es una ventana abierta de forma síncrona en el clic (evita bloqueadores de pop-ups).
 */
export function openExternal(url, preopened = null) {
  if (isNative()) {
    preopened?.close?.();
    window.location.href = url;
    return;
  }
  if (preopened && !preopened.closed) {
    preopened.location.href = url;
    return;
  }
  const w = window.open(url, '_blank', 'noopener');
  if (!w) window.location.href = url;
}

/** Abre una pestaña vacía en el mismo tick del clic, para poder redirigirla tras un `await`. */
export function preopenWindow() {
  if (isNative()) return null;
  try {
    const w = window.open('', '_blank');
    if (w) w.document.title = 'Abriendo WhatsApp…';
    return w;
  } catch {
    return null;
  }
}

/** Nota corta de una línea: opciones elegidas, ingredientes quitados y notas del cliente. */
export function lineNote(item) {
  const parts = [];
  for (const o of item.options ?? []) parts.push(o.price_delta ? `${o.value_name} (+${moneyFixed(o.price_delta)})` : o.value_name);
  for (const r of item.removed_ingredients ?? []) parts.push(`Sin ${r.toLowerCase()}`);
  if (item.notes) parts.push(item.notes);
  return parts.join(', ');
}

export function addressText(address) {
  if (!address) return '';
  return [address.street, address.neighborhood && `Col. ${address.neighborhood.replace(/^col(onia)?\.?\s*/i, '')}`, address.city, address.postal_code && `CP ${address.postal_code}`]
    .filter(Boolean)
    .join(', ');
}

/** Resumen del pedido en texto (formato acordado). */
export function buildOrderMessage(order, restaurant) {
  const L = [];
  L.push(`💐 *NUEVO PEDIDO #${order.order_number} - ${restaurant.name.toUpperCase()}*`);
  L.push(`📅 Fecha: ${formatDateTime(order.created_at ?? new Date(), restaurant.timezone)}`);
  L.push('');
  L.push(`👤 *Cliente:* ${order.customer_name}`);
  L.push(`📞 *Tel:* ${order.customer_phone}`);
  L.push(`${FULFILLMENT[order.fulfillment].emoji} *Entrega:* ${FULFILLMENT[order.fulfillment].label}`);
  if (order.fulfillment === 'delivery' && order.address) {
    L.push(`📍 *Dirección:* ${addressText(order.address)}`);
    if (order.address.references) L.push(`🏠 *Referencias:* ${order.address.references}`);
    if (order.address.maps_url) L.push(`🗺️ *Mapa:* ${order.address.maps_url}`);
  }
  L.push('');
  L.push('*DETALLE DEL PEDIDO:*');
  for (const item of order.items) {
    L.push(`▪ ${item.quantity}x ${item.product_name} (${moneyFixed(item.line_total)})`);
    const note = lineNote(item);
    if (note) L.push(`   _Notas: ${note}_`);
    if (item.promo_label) L.push(`   _Promo ${item.promo_label}_`);
  }
  if (order.notes) {
    L.push('');
    L.push(`📝 *Notas:* ${order.notes}`);
  }
  L.push('');
  L.push(`💵 *Subtotal:* ${moneyFixed(order.subtotal)}`);
  if (order.discount) L.push(`🏷️ *Descuento:* -${moneyFixed(order.discount)}`);
  if (order.fulfillment === 'delivery') L.push(`🚚 *Envío:* ${order.delivery_fee ? moneyFixed(order.delivery_fee) : 'Gratis'}`);
  L.push(`💰 *TOTAL A PAGAR:* ${moneyFixed(order.total)}`);
  L.push(`💳 *Pago:* ${paymentSummary(order)}`);
  if (order.payment_method === 'transfer') {
    L.push('');
    if (order.payment_verified) {
      L.push('✅ *Transferencia verificada con Banxico*');
      if (typeof order.payment_verified === 'string') L.push(`🔑 Clave de rastreo: ${order.payment_verified}`);
    } else {
      L.push('_Te envío el comprobante de la transferencia por este chat._');
    }
  }
  if (order.tracking_url) {
    L.push('');
    L.push(`🔎 Seguimiento: ${order.tracking_url}`);
  }
  return L.join('\n');
}

const firstName = (name) => String(name ?? '').trim().split(/\s+/)[0] || '';

/** Mensajes de estatus para el cliente (el panel los abre en WhatsApp; el cliente nunca pide por WhatsApp). */
export function buildStatusMessage(order, restaurant, status = order.status) {
  const hi = `¡Hola ${firstName(order.customer_name)}!`;
  const n = `#${order.order_number}`;
  const place = restaurant.name;
  const when = order.delivery_date ? deliveryText(order, restaurant) : '';
  const forWho = order.recipient_name ? ` para ${order.recipient_name}` : '';
  switch (status) {
    case 'received':
      return `${hi} Recibimos tu pedido ${n}${forWho} en ${place} 💐${when ? ` Entrega: ${when}.` : ''}`;
    case 'accepted':
      return `${hi} Confirmamos tu pedido ${n}${forWho} en ${place} ✅ Total: ${moneyFixed(order.total)}.${when ? ` Entrega: ${when}.` : ''}`;
    case 'preparing':
      return `${hi} Ya estamos preparando tu arreglo ${n}${forWho} 🌸${when ? ` Entrega: ${when}.` : ''}`;
    case 'ready':
      return order.fulfillment === 'pickup'
        ? `${hi} Tu arreglo ${n} ya está listo para recoger 🏪${restaurant.address_line ? ` en ${restaurant.address_line}` : ''}.`
        : `${hi} Tu arreglo ${n} está listo y sale en unos minutos 🚚`;
    case 'on_the_way':
      return `${hi} Tu arreglo ${n}${forWho} ya va en camino 🚚${order.payment_method === 'cash' ? ` Total a pagar: ${moneyFixed(order.total)}.` : ''}`;
    case 'delivered':
      return order.fulfillment === 'pickup'
        ? `¡Gracias por tu compra, ${firstName(order.customer_name)}! Esperamos que disfruten mucho el arreglo ${n} 💐 — ${place}`
        : `¡Hola ${firstName(order.customer_name)}! Tu arreglo ${n} ya fue entregado${forWho} 💐 ¡Gracias por tu compra! — ${place}`;
    case 'cancelled':
      return `Hola ${firstName(order.customer_name)}, lamentamos avisarte que tu pedido ${n} fue cancelado.${
        order.cancel_reason ? ` Motivo: ${order.cancel_reason}.` : ''
      } Cualquier duda, responde a este mensaje.`;
    case 'payment_pending':
      return `${hi} Para preparar tu pedido ${n} nos falta confirmar tu transferencia por ${moneyFixed(order.total)}. ¿Nos ayudas con tu comprobante? 🙏`;
    default:
      return `${hi} Te escribimos de ${place} sobre tu pedido ${n}.`;
  }
}
