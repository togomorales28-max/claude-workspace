import type { PaymentMethod, PaymentStatus } from './types.ts';

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'Pendiente',
  approved: 'Aprobado',
  rejected: 'Rechazado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  mercado_pago: 'Tarjeta (Mercado Pago)',
  cash: 'Efectivo al entregar',
  card_on_delivery: 'Tarjeta al entregar (terminal)',
};

/**
 * Traduce el `status` de un pago de Mercado Pago (consultado en su API, nunca
 * tomado del cuerpo del webhook) al estado interno.
 * https://www.mercadopago.com.mx/developers/es/reference/payments/_payments_id/get
 */
export function mapMercadoPagoStatus(status: string): PaymentStatus {
  switch (status) {
    case 'approved':
      return 'approved';
    case 'rejected':
      return 'rejected';
    case 'cancelled':
      return 'cancelled';
    case 'refunded':
    case 'charged_back':
      return 'refunded';
    // pending, in_process, authorized, in_mediation y cualquier estado nuevo.
    default:
      return 'pending';
  }
}

/**
 * Evita retrocesos cuando los webhooks llegan desordenados: un pago aprobado no
 * vuelve a "pendiente", pero sí puede pasar a reembolsado.
 */
export function shouldApplyPaymentStatus(current: PaymentStatus, incoming: PaymentStatus): boolean {
  if (current === incoming) return false;
  const rank: Record<PaymentStatus, number> = { pending: 0, rejected: 1, cancelled: 1, approved: 2, refunded: 3 };
  return rank[incoming] >= rank[current];
}
