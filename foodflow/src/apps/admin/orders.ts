import type { FulfillmentType, OrderStatus, PaymentStatus } from '@shared/types.ts';
import { getSupabase } from '@/lib/supabase';

export interface AdminOrder {
  id: string;
  order_number: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  fulfillment: FulfillmentType;
  customer_name: string;
  customer_phone: string;
  notes: string | null;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  coupon_code: string | null;
  cancel_reason: string | null;
  public_token: string;
  created_at: string;
  accepted_at: string | null;
  completed_at: string | null;
  order_items: Array<{
    id: string;
    product_name: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    promo_label: string | null;
    notes: string | null;
    removed_ingredients: string[];
    sort_order: number;
    order_item_options: Array<{ group_name: string; value_name: string; price_delta: number }>;
  }>;
  payments: {
    status: PaymentStatus;
    amount: number;
    reference: string;
    tracking_key: string | null;
    proof_path: string | null;
    proof_uploaded_at: string | null;
    proof_uploads: number;
    rejection_reason: string | null;
    reviewed_at: string | null;
  } | null;
  addresses: { street: string; neighborhood: string; city: string; postal_code: string | null; references: string } | null;
  order_status_history: Array<{ to_status: OrderStatus; created_at: string; note: string | null }>;
}

export const ORDER_SELECT = `
  id, order_number, status, payment_status, fulfillment, customer_name, customer_phone, notes,
  subtotal, discount, delivery_fee, total, coupon_code, cancel_reason, public_token, created_at, accepted_at, completed_at,
  order_items ( id, product_name, quantity, unit_price, line_total, promo_label, notes, removed_ingredients, sort_order,
    order_item_options ( group_name, value_name, price_delta ) ),
  payments ( status, amount, reference, tracking_key, proof_path, proof_uploaded_at, proof_uploads, rejection_reason, reviewed_at ),
  addresses ( street, neighborhood, city, postal_code, references ),
  order_status_history ( to_status, created_at, note )`;

/** Las relaciones 1:1 pueden llegar como arreglo según la versión de PostgREST. */
export function normalizeOrder(raw: Record<string, unknown>): AdminOrder {
  const one = <T,>(v: unknown): T | null => (Array.isArray(v) ? ((v[0] as T) ?? null) : ((v as T) ?? null));
  const o = raw as unknown as AdminOrder;
  return {
    ...o,
    payments: one(raw.payments),
    addresses: one(raw.addresses),
    order_items: [...(o.order_items ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    order_status_history: [...(o.order_status_history ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)),
  };
}

export const ACTIVE_STATUSES: OrderStatus[] = ['received', 'accepted', 'preparing', 'ready', 'on_the_way'];

export async function fetchOrders(
  restaurantId: string,
  filter: { kind: 'active' } | { kind: 'unpaid' } | { kind: 'history'; from: string; to: string } | { kind: 'number'; number: number },
): Promise<AdminOrder[]> {
  let q = getSupabase().from('orders').select(ORDER_SELECT).eq('restaurant_id', restaurantId);
  if (filter.kind === 'active') q = q.in('status', ACTIVE_STATUSES).order('created_at', { ascending: true });
  if (filter.kind === 'unpaid') q = q.in('payment_status', ['pending', 'rejected']).neq('status', 'cancelled').order('created_at', { ascending: false });
  if (filter.kind === 'history') q = q.gte('created_at', filter.from).lt('created_at', filter.to).order('created_at', { ascending: false });
  if (filter.kind === 'number') q = q.eq('order_number', filter.number);
  const { data, error } = await q.limit(200);
  if (error) throw error;
  return (data ?? []).map((r) => normalizeOrder(r as Record<string, unknown>));
}

export async function fetchOrder(id: string): Promise<AdminOrder | null> {
  const { data, error } = await getSupabase().from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? normalizeOrder(data as Record<string, unknown>) : null;
}

/** Botón principal según el estado actual. */
export const NEXT_ACTION: Partial<Record<OrderStatus, string>> = {
  received: 'Aceptar pedido',
  accepted: 'Empezar a preparar',
  preparing: 'Marcar como listo',
};

export function nextActionLabel(status: OrderStatus, fulfillment: FulfillmentType): string | null {
  if (status === 'ready') return fulfillment === 'delivery' ? 'Enviar a domicilio' : 'Marcar como entregado';
  if (status === 'on_the_way') return 'Marcar como entregado';
  return NEXT_ACTION[status] ?? null;
}

/** Mensaje de WhatsApp para avisar al cliente. */
export function customerMessage(o: AdminOrder, restaurantName: string, trackingUrl: string): string {
  const first = o.customer_name.split(' ')[0];
  const map: Partial<Record<OrderStatus, string>> = {
    received: `recibimos tu pedido #${o.order_number}.`,
    accepted: `aceptamos tu pedido #${o.order_number}.`,
    preparing: `ya estamos preparando tu pedido #${o.order_number}.`,
    ready: o.fulfillment === 'pickup' ? `tu pedido #${o.order_number} está listo para recoger.` : `tu pedido #${o.order_number} está listo y sale en un momento.`,
    on_the_way: `tu pedido #${o.order_number} va en camino.`,
    delivered: `gracias por tu pedido #${o.order_number}.`,
    cancelled: `tu pedido #${o.order_number} fue cancelado.`,
  };
  return `Hola ${first}, ${map[o.status]}${trackingUrl ? ` Sigue tu pedido aquí: ${trackingUrl}` : ''} — ${restaurantName}`;
}
