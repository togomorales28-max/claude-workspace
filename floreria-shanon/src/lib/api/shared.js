import { asset } from '../base';

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }

  static from(err) {
    if (err instanceof ApiError) return err;
    const raw = String(err?.message ?? err ?? '');
    const map = [
      [/invalid login credentials/i, 'INVALID_LOGIN', 'Correo o contraseña incorrectos.'],
      [/email not confirmed/i, 'EMAIL_NOT_CONFIRMED', 'Confirma tu correo: te enviamos un enlace al registrarte.'],
      [/user already registered/i, 'EMAIL_TAKEN', 'Ya existe una cuenta con ese correo. Inicia sesión.'],
      [/password should be at least/i, 'WEAK_PASSWORD', 'La contraseña debe tener al menos 8 caracteres.'],
      [/new password should be different/i, 'SAME_PASSWORD', 'La nueva contraseña debe ser distinta de la actual.'],
      [/already been registered|email address.*(taken|exists)|email_exists/i, 'EMAIL_TAKEN', 'Ese correo ya pertenece a otra cuenta.'],
      [/unable to validate email|invalid format|email address .* is invalid/i, 'INVALID_EMAIL', 'Ese correo no es válido.'],
      [/payload too large|exceeded the maximum allowed size/i, 'TOO_LARGE', 'La foto es demasiado grande.'],
      [/mime type .* not supported/i, 'BAD_TYPE', 'Formato de foto no permitido. Usa JPG, PNG o WEBP.'],
      [/rate limit|too many/i, 'RATE_LIMIT', 'Demasiados intentos. Espera un momento e intenta de nuevo.'],
      [/failed to fetch|network/i, 'NETWORK', 'Sin conexión. Revisa tu internet.'],
    ];
    for (const [re, code, msg] of map) if (re.test(raw)) return new ApiError(code, msg);
    return new ApiError(err?.hint || err?.code || 'ERROR', raw || 'Ocurrió un error. Intenta de nuevo.');
  }
}

export function errorMessage(err) {
  return ApiError.from(err).message;
}

export function uuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0);

export function normalizeProduct(p) {
  const options = p.options ?? p.product_options ?? [];
  return {
    id: p.id,
    category_id: p.category_id ?? null,
    name: p.name,
    description: p.description ?? '',
    base_price: p.base_price,
    image_url: asset(p.image_url ?? null),
    is_active: p.is_active ?? true,
    is_available: p.is_available ?? true,
    is_featured: p.is_featured ?? false,
    sort_order: p.sort_order ?? 0,
    promo: p.promo ?? (p.promo_quantity && p.promo_price ? { quantity: p.promo_quantity, price: p.promo_price } : null),
    options: options
      .map((g) => ({
        id: g.id,
        name: g.name,
        kind: g.kind,
        min_select: g.min_select,
        max_select: g.max_select,
        sort_order: g.sort_order ?? 0,
        values: (g.values ?? g.product_option_values ?? [])
          .map((v) => ({
            id: v.id,
            name: v.name,
            price_delta: v.price_delta ?? 0,
            is_default: !!v.is_default,
            is_available: v.is_available ?? true,
            sort_order: v.sort_order ?? 0,
          }))
          .sort(bySort),
      }))
      .sort(bySort),
  };
}

/** Logo y portada con la ruta base correcta (GitHub Pages publica en una subcarpeta). */
export function normalizeRestaurant(r) {
  return r ? { ...r, logo_url: asset(r.logo_url ?? null), cover_url: asset(r.cover_url ?? null) } : r;
}

export function normalizeOrder(o) {
  const address = Array.isArray(o.addresses) ? o.addresses[0] : o.addresses ?? o.address ?? null;
  return {
    id: o.id,
    restaurant_id: o.restaurant_id,
    order_number: o.order_number,
    public_token: o.public_token,
    status: o.status,
    payment_status: o.payment_status,
    payment_method: o.payment_method,
    fulfillment: o.fulfillment,
    customer_name: o.customer_name,
    customer_phone: o.customer_phone,
    notes: o.notes ?? null,
    subtotal: o.subtotal,
    discount: o.discount ?? 0,
    delivery_fee: o.delivery_fee ?? 0,
    total: o.total,
    cash_tendered: o.cash_tendered ?? null,
    // Florería: quién recibe, tarjeta, fecha y horario de entrega, sorpresa.
    recipient_name: o.recipient_name ?? null,
    recipient_phone: o.recipient_phone ?? null,
    card_message: o.card_message ?? null,
    delivery_date: o.delivery_date ?? null,
    delivery_slot: o.delivery_slot ?? null,
    is_surprise: !!o.is_surprise,
    cancel_reason: o.cancel_reason ?? null,
    created_at: o.created_at,
    updated_at: o.updated_at ?? o.created_at,
    payment: normalizePayment(Array.isArray(o.payments) ? o.payments[0] : o.payments ?? o.payment ?? null),
    address: address
      ? {
          street: address.street,
          neighborhood: address.neighborhood,
          city: address.city ?? '',
          postal_code: address.postal_code ?? '',
          references: address.references ?? '',
          maps_url: address.maps_url ?? null,
        }
      : null,
    items: (o.order_items ?? o.items ?? [])
      .slice()
      .sort(bySort)
      .map((i) => ({
        product_name: i.product_name,
        quantity: i.quantity,
        unit_price: i.unit_price,
        line_total: i.line_total,
        notes: i.notes ?? null,
        removed_ingredients: i.removed_ingredients ?? [],
        promo_label: i.promo_label ?? null,
        options: (i.order_item_options ?? i.options ?? []).map((x) => ({
          group_name: x.group_name,
          value_name: x.value_name,
          price_delta: x.price_delta ?? 0,
        })),
      })),
  };
}

function normalizePayment(p) {
  if (!p) return null;
  return {
    proof_path: p.proof_path ?? null,
    proof_uploaded_at: p.proof_uploaded_at ?? null,
    cep_status: p.cep_status ?? null,
    cep_data: p.cep_data ?? null,
    cep_checked_at: p.cep_checked_at ?? null,
    claimed_tracking_key: p.claimed_tracking_key ?? null,
    tracking_key: p.tracking_key ?? null,
    issuer_bank: p.issuer_bank ?? null,
    verify_attempts: p.verify_attempts ?? 0,
    rejection_reason: p.rejection_reason ?? null,
  };
}

/** Transferencia sin pagar y sin comprobante: el pedido aún no "llega" a la florería. */
export const awaitingPayment = (o) =>
  o?.payment_method === 'transfer' && o.payment_status === 'pending' && o.status === 'received' && !o.payment?.proof_path && !o.payment?.claimed_tracking_key;

/** Siguiente estado según el tipo de entrega (mismo flujo que update_order_status en la BD). */
export function orderFlow(fulfillment) {
  return fulfillment === 'pickup'
    ? ['received', 'accepted', 'preparing', 'ready', 'delivered']
    : ['received', 'accepted', 'preparing', 'ready', 'on_the_way', 'delivered'];
}

export function nextStatus(order) {
  const flow = orderFlow(order.fulfillment);
  const i = flow.indexOf(order.status);
  return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
}

/** Marca que llevan en las notas los pedidos simulados desde el panel. */
export const TEST_ORDER_MARK = '🧪 PEDIDO DE PRUEBA';
export const isTestOrder = (o) => (o?.notes ?? '').startsWith(TEST_ORDER_MARK);
