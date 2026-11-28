/**
 * POST /functions/v1/create-order
 *
 * Crea un pedido. El navegador solo envía qué quiere (ids, cantidades, opciones);
 * los precios se leen de la base y se calculan aquí con el motor compartido.
 * Respuesta: { order_number, public_token, total, created }
 */
import { adminClient } from '../_shared/admin.ts';
import { fail, json, preflight } from '../_shared/http.ts';
import { loadCoupon, loadHours, loadProducts, loadRestaurant } from '../_shared/menu.ts';
import { checkoutRequestSchema, computeOrder, openStatus, describeOpenStatus } from '../_shared/domain/index.ts';

const MAX_BODY = 32 * 1024;

const DB_ERRORS: Record<string, [number, string]> = {
  RESTAURANT_UNAVAILABLE: [404, 'Este restaurante no está disponible.'],
  PLAN_LIMIT: [409, 'El restaurante no puede recibir más pedidos por ahora. Llámales directamente.'],
  RATE_LIMIT: [429, 'Hiciste varios pedidos seguidos. Espera unos minutos e intenta de nuevo.'],
  COUPON_EXHAUSTED: [409, 'Este cupón ya se agotó.'],
  TOTALS_MISMATCH: [500, 'No pudimos calcular tu pedido. Intenta de nuevo.'],
};

Deno.serve(async (req) => {
  const early = preflight(req);
  if (early) return early;

  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail(req, 413, 'TOO_LARGE', 'El pedido es demasiado grande.');

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(req, 400, 'INVALID_JSON', 'Solicitud inválida.');
  }

  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(req, 400, 'VALIDATION', issue?.message ?? 'Revisa los datos del pedido.', {
      fields: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  const input = parsed.data;

  try {
    const db = adminClient();

    const restaurant = await loadRestaurant(db, input.restaurant_slug);
    if (!restaurant || restaurant.status !== 'active') {
      return fail(req, 404, 'RESTAURANT_UNAVAILABLE', 'Este restaurante no está disponible.');
    }
    if (!restaurant.accepting_orders) {
      return fail(req, 409, 'NOT_ACCEPTING', 'El restaurante pausó los pedidos en línea por el momento.');
    }
    const status = openStatus(await loadHours(db, restaurant.id), restaurant.timezone);
    if (!status.open) return fail(req, 409, 'CLOSED', describeOpenStatus(status));

    const { data: bank } = await db.from('restaurant_bank_accounts').select('restaurant_id').eq('restaurant_id', restaurant.id).maybeSingle();
    if (!bank) {
      return fail(req, 409, 'PAYMENT_NOT_CONFIGURED', 'El restaurante aún no configura su cuenta para transferencias.');
    }

    const ids = [...new Set(input.items.map((i) => i.product_id))];
    const products = await loadProducts(db, restaurant.id, ids);

    let coupon = null;
    if (input.coupon_code) {
      coupon = await loadCoupon(db, restaurant.id, input.coupon_code);
      if (!coupon) return fail(req, 422, 'COUPON_NOT_FOUND', 'Ese cupón no existe.');
    }

    const priced = computeOrder({ products, items: input.items, settings: restaurant, fulfillment: input.fulfillment, coupon });
    if (!priced.ok) {
      return fail(req, 422, priced.error.code, priced.error.message, { product_id: priced.error.product_id });
    }
    const order = priced.value;

    const { data, error } = await db.rpc('create_order_internal', {
      p: {
        restaurant_id: restaurant.id,
        idempotency_key: input.idempotency_key,
        fulfillment: input.fulfillment,
        payment_method: input.payment_method,
        customer_name: input.customer.name,
        customer_phone: input.customer.phone,
        notes: input.notes ?? null,
        subtotal: order.subtotal,
        discount: order.discount,
        delivery_fee: order.delivery_fee,
        total: order.total,
        coupon_id: coupon?.id ?? null,
        coupon_code: order.coupon_code,
        address: input.fulfillment === 'delivery' ? input.address : null,
        lines: order.lines,
      },
    });

    if (error) {
      const known = error.hint ? DB_ERRORS[error.hint] : undefined;
      if (known) return fail(req, known[0], error.hint!, known[1]);
      console.error('create_order_internal', error);
      return fail(req, 500, 'INTERNAL', 'No pudimos registrar tu pedido. Intenta de nuevo.');
    }

    const result = data as { order_number: number; public_token: string; total: number; created: boolean };
    return json(req, result.created ? 201 : 200, result);
  } catch (err) {
    console.error('create-order', err);
    return fail(req, 500, 'INTERNAL', 'No pudimos registrar tu pedido. Intenta de nuevo.');
  }
});
