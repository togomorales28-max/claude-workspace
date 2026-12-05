import { moneyFixed } from './money';
import { isValidClabe } from './banks';

/** CLABE real (válida y que no sea la de demostración 999…). */
export const isRealClabe = (clabe) => isValidClabe(clabe) && !String(clabe).replace(/\D/g, '').startsWith('999');

export const PAYMENT_METHODS = {
  cash: { label: 'Efectivo', short: 'Efectivo', hint: 'Pagas al recibir tu arreglo o al recogerlo.' },
  transfer: { label: 'Transferencia', short: 'Transferencia', hint: 'Transfiere y sube tu comprobante: lo verificamos con Banxico.' },
};

export const FULFILLMENT = {
  delivery: { label: 'A domicilio', emoji: '🚚' },
  pickup: { label: 'Recoger en tienda', emoji: '🏪' },
};

export function acceptedMethods(restaurant, bank) {
  const list = restaurant?.payment_methods?.length ? restaurant.payment_methods : ['cash', 'transfer'];
  // La transferencia solo se ofrece con una CLABE real (válida y no de demostración): así se verifica con Banxico.
  return list.filter((m) => PAYMENT_METHODS[m] && (m !== 'transfer' || isRealClabe(bank?.clabe)));
}

export function changeFor(total, paysWith) {
  if (!paysWith || paysWith < total) return null;
  return paysWith - total;
}

/** "Efectivo (Paga con $600.00 - Cambio: $90.00)" */
export function paymentSummary(order) {
  const method = PAYMENT_METHODS[order.payment_method]?.label ?? order.payment_method;
  if (order.payment_method === 'cash') {
    if (order.cash_tendered && order.cash_tendered > order.total) {
      return `${method} (Paga con ${moneyFixed(order.cash_tendered)} - Cambio: ${moneyFixed(order.cash_tendered - order.total)})`;
    }
    return `${method} (Paga exacto)`;
  }
  return method;
}

export const PAYMENT_STATUS = {
  pending: { label: 'Pago pendiente', tone: 'warning' },
  approved: { label: 'Pagado', tone: 'success' },
  rejected: { label: 'Pago rechazado', tone: 'danger' },
  cancelled: { label: 'Cancelado', tone: 'neutral' },
  refunded: { label: 'Reembolsado', tone: 'neutral' },
};

/** "0123 4567 8901 2345 67" para leer CLABE / tarjeta. */
export function groupDigits(value, size = 4) {
  return String(value ?? '')
    .replace(/\D/g, '')
    .replace(new RegExp(`(\\d{${size}})(?=\\d)`, 'g'), '$1 ');
}
