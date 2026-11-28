import type { FulfillmentType, OrderStatus, PaymentMethod } from './types.ts';

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'Recibido',
  accepted: 'Aceptado',
  preparing: 'Preparando',
  ready: 'Listo',
  on_the_way: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

/** Texto para el cliente en la pantalla de seguimiento. */
export function customerStatusText(status: OrderStatus, fulfillment: FulfillmentType): string {
  switch (status) {
    case 'received':
      return 'El restaurante recibió tu pedido y lo revisará en un momento.';
    case 'accepted':
      return 'Tu pedido fue aceptado.';
    case 'preparing':
      return 'Estamos preparando tu pedido.';
    case 'ready':
      return fulfillment === 'pickup' ? 'Tu pedido está listo para recoger.' : 'Tu pedido está listo y saldrá pronto.';
    case 'on_the_way':
      return 'Tu pedido va en camino.';
    case 'delivered':
      return 'Pedido entregado. ¡Buen provecho!';
    case 'cancelled':
      return 'Este pedido fue cancelado.';
  }
}

const FLOW: Record<FulfillmentType, OrderStatus[]> = {
  pickup: ['received', 'accepted', 'preparing', 'ready', 'delivered'],
  delivery: ['received', 'accepted', 'preparing', 'ready', 'on_the_way', 'delivered'],
};

/** Pasos visibles en la línea de tiempo según el tipo de entrega. */
export function statusSteps(fulfillment: FulfillmentType): OrderStatus[] {
  return FLOW[fulfillment];
}

export function isTerminal(status: OrderStatus): boolean {
  return status === 'delivered' || status === 'cancelled';
}

/**
 * Siguiente estado "normal" del flujo (botón principal del panel).
 * Se permite avanzar un paso a la vez; cancelar es posible hasta antes de entregar.
 */
export function nextStatus(status: OrderStatus, fulfillment: FulfillmentType): OrderStatus | null {
  const flow = FLOW[fulfillment];
  const i = flow.indexOf(status);
  if (i < 0 || i === flow.length - 1) return null;
  return flow[i + 1]!;
}

export function canTransition(from: OrderStatus, to: OrderStatus, fulfillment: FulfillmentType): boolean {
  if (isTerminal(from)) return false;
  if (to === 'cancelled') return true;
  return nextStatus(from, fulfillment) === to;
}

/**
 * Regla de cobro: un pedido con pago en línea solo puede pasar de "Recibido"
 * cuando el pago está aprobado (confirmado por webhook). Efectivo y terminal
 * se cobran al entregar.
 */
export function requiresApprovedPayment(method: PaymentMethod, to: OrderStatus): boolean {
  return method === 'mercado_pago' && to !== 'cancelled';
}
