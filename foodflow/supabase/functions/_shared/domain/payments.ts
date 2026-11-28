import type { OrderStatus, PaymentMethod, PaymentStatus } from './types.ts';

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'Pendiente',
  approved: 'Aprobado',
  rejected: 'Rechazado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  transfer: 'Transferencia bancaria',
};

/**
 * Cambios de estado de pago permitidos. Una transferencia no se puede verificar
 * automáticamente: la confirma (o rechaza) una persona del restaurante después
 * de revisar su banca en línea.
 */
const PAYMENT_FLOW: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ['approved', 'rejected', 'cancelled'],
  // El cliente puede reenviar un comprobante correcto tras un rechazo.
  rejected: ['pending', 'approved', 'cancelled'],
  approved: ['refunded'],
  cancelled: [],
  refunded: [],
};

export function canChangePaymentStatus(from: PaymentStatus, to: PaymentStatus): boolean {
  return PAYMENT_FLOW[from].includes(to);
}

/** Estados del pedido que implican gastar insumos: exigen pago confirmado. */
const PAID_STAGES: OrderStatus[] = ['preparing', 'ready', 'on_the_way', 'delivered'];

/**
 * El restaurante puede aceptar un pedido sin pago, pero no empezar a prepararlo
 * hasta confirmar la transferencia.
 */
export function blockedByPayment(to: OrderStatus, payment: PaymentStatus): boolean {
  return PAID_STAGES.includes(to) && payment !== 'approved';
}

// ─── CLABE ───────────────────────────────────────────────────────────────

const CLABE_WEIGHTS = [3, 7, 1];

/** Deja solo dígitos: "012 180 0123…" → "012180…" */
export function normalizeClabe(input: string): string {
  return input.replace(/\D/g, '');
}

/** Valida longitud (18) y dígito verificador de una CLABE (algoritmo de Banxico). */
export function isValidClabe(input: string): boolean {
  const clabe = normalizeClabe(input);
  if (!/^\d{18}$/.test(clabe)) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += (Number(clabe[i]) * CLABE_WEIGHTS[i % 3]!) % 10;
  return (10 - (sum % 10)) % 10 === Number(clabe[17]);
}

/** "012180012345678906" → "012 180 01234567890 6" (banco · plaza · cuenta · control). */
export function formatClabe(input: string): string {
  const c = normalizeClabe(input);
  if (c.length !== 18) return c;
  return `${c.slice(0, 3)} ${c.slice(3, 6)} ${c.slice(6, 17)} ${c.slice(17)}`;
}

/** Concepto que el cliente escribe en su transferencia para identificarla. */
export function transferReference(orderNumber: number): string {
  return `PEDIDO ${orderNumber}`;
}

export const PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const PROOF_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
