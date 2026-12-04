// Edge function `create-order` (Burger Steak 2.0).
// Valida el carrito contra la base de datos, recalcula precios en el servidor y registra el pedido.
// Pagos: efectivo (con "¿con cuánto pagas?"), tarjeta al recibir o transferencia.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.47.10';
import { z } from 'npm:zod@3.25.76';

/* ------------------------------------------------------------------ HTTP */

const ALLOWED = (Deno.env.get('ALLOWED_ORIGINS') ?? '*').split(',').map((s) => s.trim()).filter(Boolean);

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ALLOWED.includes('*') ? '*' : ALLOWED.includes(origin) ? origin : ALLOWED[0] ?? '',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(req: Request, status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(req), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

const fail = (req: Request, status: number, code: string, message: string, extra: Record<string, unknown> = {}) =>
  json(req, status, { error: { code, message, ...extra } });

function admin(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/* ---------------------------------------------------------------- tipos */

type OptionValue = { id: string; name: string; price_delta: number; is_default: boolean; is_available: boolean; sort_order: number };
type OptionGroup = { id: string; name: string; kind: string; min_select: number; max_select: number; sort_order: number; values: OptionValue[] };
type Product = {
  id: string;
  name: string;
  base_price: number;
  is_active: boolean;
  is_available: boolean;
  promo: { quantity: number; price: number } | null;
  options: OptionGroup[];
};
type Line = {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_base_price: number;
  unit_options_price: number;
  unit_price: number;
  promo_discount: number;
  promo_label: string | null;
  line_total: number;
  options: { group_id: string; group_name: string; value_id: string; value_name: string; price_delta: number }[];
  removed_ingredients: string[];
  notes: string | null;
};
type Result<T> = { ok: true; value: T } | { ok: false; error: { code: string; message: string; product_id?: string; group_id?: string } };

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const err = <T>(code: string, message: string, extra: { product_id?: string; group_id?: string } = {}): Result<T> => ({
  ok: false,
  error: { code, message, ...extra },
});

/* ------------------------------------------------------------- dinero */

const mxn = (cents: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);

/* -------------------------------------------------------------- precios */

const MAX_LINES = 50;
const MAX_QTY = 50;

function priceLine(product: Product | undefined, item: { product_id: string; quantity: number; option_value_ids: string[]; notes?: string | null }): Result<Line> {
  if (!product) return err('PRODUCT_NOT_FOUND', 'Un producto ya no existe en el menú.', { product_id: item.product_id });
  if (!product.is_active || !product.is_available) return err('PRODUCT_UNAVAILABLE', `${product.name} no está disponible por ahora.`, { product_id: product.id });
  const chosen = new Set<string>();
  for (const id of item.option_value_ids) {
    if (chosen.has(id)) return err('OPTION_DUPLICATED', 'Una opción está repetida.', { product_id: product.id });
    chosen.add(id);
  }
  const owner = new Map<string, OptionGroup>();
  for (const g of product.options) for (const v of g.values) owner.set(v.id, g);
  for (const id of chosen) if (!owner.has(id)) return err('OPTION_NOT_FOUND', `Una opción de ${product.name} ya no existe. Vuelve a elegirlas.`, { product_id: product.id });

  const options: Line['options'] = [];
  const removed: string[] = [];
  let optionsPrice = 0;
  for (const g of [...product.options].sort((a, b) => a.sort_order - b.sort_order)) {
    const values = [...g.values].sort((a, b) => a.sort_order - b.sort_order);
    const picked = values.filter((v) => chosen.has(v.id));
    for (const v of picked) if (!v.is_available) return err('OPTION_UNAVAILABLE', `${v.name} se agotó. Elige otra opción.`, { product_id: product.id, group_id: g.id });
    if (picked.length < g.min_select)
      return err('OPTION_MIN', g.min_select === 1 ? `Elige ${g.name.toLowerCase()}.` : `Elige al menos ${g.min_select} en ${g.name}.`, { product_id: product.id, group_id: g.id });
    if (picked.length > g.max_select) return err('OPTION_MAX', `Puedes elegir hasta ${g.max_select} en ${g.name}.`, { product_id: product.id, group_id: g.id });
    for (const v of picked) {
      optionsPrice += v.price_delta;
      // Ingredientes incluidos por defecto no se listan; solo se registran los que se quitan.
      if (g.kind === 'ingredients' && v.is_default) continue;
      options.push({ group_id: g.id, group_name: g.name, value_id: v.id, value_name: v.name, price_delta: v.price_delta });
    }
    if (g.kind === 'ingredients') for (const v of values) if (v.is_default && !chosen.has(v.id)) removed.push(v.name);
  }
  const unit = Math.max(0, product.base_price + optionsPrice);
  return ok({
    product_id: product.id,
    product_name: product.name,
    quantity: item.quantity,
    unit_base_price: product.base_price,
    unit_options_price: optionsPrice,
    unit_price: unit,
    promo_discount: 0,
    promo_label: null,
    line_total: unit * item.quantity,
    options,
    removed_ingredients: removed,
    notes: item.notes?.trim() ? item.notes.trim().slice(0, 300) : null,
  });
}

function applyPromos(lines: Line[], products: Map<string, Product>): Line[] {
  const out = lines.map((l) => ({ ...l }));
  const seen = new Set<string>();
  for (const line of out) {
    if (seen.has(line.product_id)) continue;
    seen.add(line.product_id);
    const promo = products.get(line.product_id)?.promo;
    if (!promo || promo.quantity < 2) continue;
    const same = out.filter((l) => l.product_id === line.product_id);
    const bundles = Math.floor(same.reduce((s, l) => s + l.quantity, 0) / promo.quantity);
    const saving = promo.quantity * line.unit_base_price - promo.price;
    if (bundles === 0 || saving <= 0) continue;
    const promoUnits = bundles * promo.quantity;
    const share = (n: number) => Math.round((n * saving) / promo.quantity);
    let used = 0;
    for (const l of same) {
      const take = Math.min(l.quantity, promoUnits - used);
      if (take <= 0) break;
      const discount = share(used + take) - share(used);
      used += take;
      l.promo_discount += discount;
      l.line_total -= discount;
      l.promo_label = `${promo.quantity} × ${mxn(promo.price)}`;
    }
  }
  return out;
}

type Coupon = {
  id: string;
  code: string;
  type: 'percent' | 'fixed' | 'free_delivery';
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  uses_count: number;
  is_active: boolean;
};

function couponDiscount(c: Coupon, subtotal: number, deliveryFee: number, fulfillment: string): Result<number> {
  const now = Date.now();
  if (!c.is_active) return err('COUPON_INACTIVE', 'Este cupón no está activo.');
  if (c.starts_at && Date.parse(c.starts_at) > now) return err('COUPON_NOT_STARTED', 'Este cupón todavía no es válido.');
  if (c.ends_at && Date.parse(c.ends_at) < now) return err('COUPON_EXPIRED', 'Este cupón ya venció.');
  if (c.max_uses !== null && c.uses_count >= c.max_uses) return err('COUPON_EXHAUSTED', 'Este cupón ya se agotó.');
  if (subtotal < c.min_subtotal) return err('COUPON_MIN_SUBTOTAL', `Este cupón aplica en compras desde ${mxn(c.min_subtotal)}.`);
  switch (c.type) {
    case 'percent': {
      let d = Math.round((subtotal * Math.min(100, Math.max(0, c.value))) / 100);
      if (c.max_discount !== null) d = Math.min(d, c.max_discount);
      return ok(d);
    }
    case 'fixed':
      return ok(Math.min(Math.max(0, Math.round(c.value)), subtotal));
    case 'free_delivery':
      return fulfillment !== 'delivery' || deliveryFee === 0 ? err('COUPON_NOT_APPLICABLE', 'Este cupón solo aplica en pedidos con envío.') : ok(deliveryFee);
  }
}

/* ------------------------------------------------------------- horario */

const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const toMin = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!m) throw new Error(`Hora inválida: ${t}`);
  return Number(m[1]) * 60 + Number(m[2]);
};
const fromMin = (n: number) => {
  const t = ((n % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

function scheduleStatus(hours: { weekday: number; opens_at: string; closes_at: string }[], tz: string) {
  if (hours.length === 0) return { open: false, label: 'Cerrado' };
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const weekday = SHORT.indexOf(get('weekday'));
  const now = weekday * 1440 + (Number(get('hour')) % 24) * 60 + Number(get('minute'));
  const ranges: [number, number][] = [];
  for (const h of hours) {
    const s = h.weekday * 1440 + toMin(h.opens_at);
    let e = h.weekday * 1440 + toMin(h.closes_at);
    if (e <= s) e += 1440;
    ranges.push([s, e]);
    if (e > 7 * 1440) ranges.push([0, e - 7 * 1440]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  if (ranges.some(([s, e]) => now >= s && now < e)) return { open: true, label: 'Abierto' };
  const next = ranges.map(([s]) => s).find((s) => s > now) ?? ranges[0][0] + 7 * 1440;
  const day = Math.floor(next / 1440) % 7;
  const when = day === weekday ? 'hoy' : day === (weekday + 1) % 7 ? 'mañana' : `el ${WEEKDAYS[day].toLowerCase()}`;
  return { open: false, label: `Cerrado · abre ${when} a las ${fromMin(next)}` };
}

/* ------------------------------------------------------------ validación */

const text = (max: number) => z.string().trim().max(max);
const Body = z
  .object({
    restaurant_slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/),
    idempotency_key: z.string().uuid(),
    items: z
      .array(
        z.object({
          product_id: z.string().uuid(),
          quantity: z.number().int().min(1).max(MAX_QTY),
          option_value_ids: z.array(z.string().uuid()).max(40).default([]),
          notes: text(300).optional().nullable(),
        }),
      )
      .min(1, 'Tu carrito está vacío.')
      .max(MAX_LINES),
    fulfillment: z.enum(['pickup', 'delivery']),
    payment_method: z.enum(['cash', 'card', 'transfer']),
    cash_tendered: z.number().int().min(0).max(10_000_000).optional().nullable(),
    customer: z.object({
      name: text(80).min(2, 'Escribe tu nombre.'),
      phone: z
        .string()
        .transform((s) => s.replace(/\D/g, ''))
        .refine((s) => s.length >= 10 && s.length <= 13, 'Escribe un teléfono de 10 dígitos.'),
    }),
    address: z
      .object({
        street: text(160).min(3, 'Escribe la calle y el número.'),
        neighborhood: text(120).min(2, 'Escribe la colonia.'),
        city: text(120).optional().default(''),
        postal_code: z.string().trim().regex(/^\d{5}$/, 'El código postal tiene 5 dígitos.').optional().or(z.literal('')),
        references: text(300).optional().default(''),
        maps_url: z
          .string()
          .trim()
          .max(300)
          .regex(/^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl)/, 'Ubicación inválida.')
          .optional()
          .nullable(),
      })
      .optional()
      .nullable(),
    coupon_code: z.string().trim().toUpperCase().max(32).optional().nullable().transform((v) => v || null),
    notes: text(500).optional().nullable(),
    // Pedido de prueba desde el panel: solo con la sesión de un miembro del restaurante.
    test_mode: z.boolean().optional().default(false),
  })
  .superRefine((b, ctx) => {
    if (b.fulfillment === 'delivery' && !b.address) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['address'], message: 'Agrega la dirección de entrega.' });
  });

const PRODUCT_SELECT = `id, name, base_price, is_active, is_available, promo_quantity, promo_price,
  product_options ( id, name, kind, min_select, max_select, sort_order,
    product_option_values ( id, name, price_delta, is_default, is_available, sort_order ) )`;

// deno-lint-ignore no-explicit-any
function toProduct(p: any): Product {
  return {
    id: p.id,
    name: p.name,
    base_price: p.base_price,
    is_active: p.is_active,
    is_available: p.is_available,
    promo: p.promo_quantity && p.promo_price ? { quantity: p.promo_quantity, price: p.promo_price } : null,
    // deno-lint-ignore no-explicit-any
    options: (p.product_options ?? []).map((g: any) => ({
      id: g.id,
      name: g.name,
      kind: g.kind,
      min_select: g.min_select,
      max_select: g.max_select,
      sort_order: g.sort_order,
      values: g.product_option_values ?? [],
    })),
  };
}

const DB_ERRORS: Record<string, [number, string]> = {
  RESTAURANT_UNAVAILABLE: [404, 'Este restaurante no está disponible.'],
  PLAN_LIMIT: [409, 'El restaurante no puede recibir más pedidos por ahora. Llámales directamente.'],
  RATE_LIMIT: [429, 'Hiciste varios pedidos seguidos. Espera unos minutos e intenta de nuevo.'],
  COUPON_EXHAUSTED: [409, 'Este cupón ya se agotó.'],
  TOTALS_MISMATCH: [500, 'No pudimos calcular tu pedido. Intenta de nuevo.'],
};

/* ---------------------------------------------------------------- main */

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return fail(req, 405, 'METHOD_NOT_ALLOWED', 'Método no permitido.');

  const raw = await req.text();
  if (raw.length > 32 * 1024) return fail(req, 413, 'TOO_LARGE', 'El pedido es demasiado grande.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fail(req, 400, 'INVALID_JSON', 'Solicitud inválida.');
  }
  const check = Body.safeParse(parsed);
  if (!check.success) {
    const first = check.error.issues[0];
    return fail(req, 400, 'VALIDATION', first?.message ?? 'Revisa los datos del pedido.', {
      fields: check.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  const body = check.data;

  try {
    const db = admin();
    const { data: r, error: rErr } = await db
      .from('restaurants')
      .select('id, slug, name, status, timezone, accepting_orders, store_mode, payment_methods, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from, min_order_amount')
      .eq('slug', body.restaurant_slug)
      .maybeSingle();
    if (rErr) throw rErr;
    if (!r || r.status !== 'active') return fail(req, 404, 'RESTAURANT_UNAVAILABLE', 'Este restaurante no está disponible.');

    // Pedido de prueba: el dueño/equipo puede probar a cualquier hora (aunque la tienda esté cerrada).
    let isTest = false;
    if (body.test_mode) {
      const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
      const { data: u } = token ? await db.auth.getUser(token) : { data: { user: null } };
      if (!u?.user) return fail(req, 401, 'AUTH', 'Inicia sesión en el panel para crear pedidos de prueba.');
      const [{ data: member }, { data: prof }] = await Promise.all([
        db.from('restaurant_users').select('role').eq('restaurant_id', r.id).eq('user_id', u.user.id).maybeSingle(),
        db.from('profiles').select('platform_role').eq('id', u.user.id).maybeSingle(),
      ]);
      if (!member && prof?.platform_role !== 'superadmin') return fail(req, 403, 'FORBIDDEN', 'No tienes acceso a este restaurante.');
      isTest = true;
    }

    // Interruptor manual + horario (los pedidos de prueba se saltan este paso).
    const mode = isTest ? 'open' : r.store_mode ?? 'auto';
    if (!isTest && (mode === 'closed' || !r.accepting_orders)) return fail(req, 409, 'NOT_ACCEPTING', 'El restaurante está cerrado por el momento.');
    if (mode === 'auto') {
      const { data: hours, error: hErr } = await db.from('restaurant_hours').select('weekday, opens_at, closes_at').eq('restaurant_id', r.id);
      if (hErr) throw hErr;
      const s = scheduleStatus(hours ?? [], r.timezone);
      if (!s.open) return fail(req, 409, 'CLOSED', s.label);
    }

    const methods: string[] = r.payment_methods?.length ? r.payment_methods : ['cash', 'card', 'transfer'];
    if (!methods.includes(body.payment_method)) return fail(req, 422, 'PAYMENT_METHOD', 'Ese método de pago no está disponible.');
    if (body.payment_method === 'transfer') {
      const { data: bank } = await db.from('restaurant_bank_accounts').select('restaurant_id').eq('restaurant_id', r.id).maybeSingle();
      if (!bank) return fail(req, 409, 'PAYMENT_NOT_CONFIGURED', 'El restaurante aún no configura su cuenta para transferencias.');
    }
    const enabled = body.fulfillment === 'delivery' ? r.delivery_enabled : r.pickup_enabled;
    if (!enabled)
      return fail(req, 422, 'FULFILLMENT_UNAVAILABLE', body.fulfillment === 'delivery' ? 'Por ahora no tenemos envío a domicilio.' : 'Por ahora no aceptamos pedidos para recoger.');

    const ids = [...new Set(body.items.map((i) => i.product_id))];
    const { data: rows, error: pErr } = await db.from('products').select(PRODUCT_SELECT).eq('restaurant_id', r.id).in('id', ids);
    if (pErr) throw pErr;
    const products = new Map((rows ?? []).map((p) => [p.id, toProduct(p)]));

    const lines: Line[] = [];
    for (const item of body.items) {
      const res = priceLine(products.get(item.product_id), item);
      if (!res.ok) return fail(req, 422, res.error.code, res.error.message, { product_id: res.error.product_id });
      lines.push(res.value);
    }
    const priced = applyPromos(lines, products);
    const subtotal = priced.reduce((s, l) => s + l.line_total, 0);
    if (subtotal < r.min_order_amount) return fail(req, 422, 'MIN_ORDER', `El pedido mínimo es de ${mxn(r.min_order_amount)}.`);
    const deliveryFee =
      body.fulfillment !== 'delivery' || (r.free_delivery_from !== null && subtotal >= r.free_delivery_from) ? 0 : r.delivery_fee;

    let coupon: Coupon | null = null;
    let discount = 0;
    if (body.coupon_code) {
      const { data: c, error: cErr } = await db
        .from('coupons')
        .select('id, code, type, value, min_subtotal, max_discount, starts_at, ends_at, max_uses, uses_count, is_active')
        .eq('restaurant_id', r.id)
        .eq('code', body.coupon_code)
        .maybeSingle();
      if (cErr) throw cErr;
      if (!c) return fail(req, 422, 'COUPON_NOT_FOUND', 'Ese cupón no existe.');
      coupon = c as Coupon;
      const d = couponDiscount(coupon, subtotal, deliveryFee, body.fulfillment);
      if (!d.ok) return fail(req, 422, d.error.code, d.error.message);
      discount = Math.min(d.value, subtotal + deliveryFee);
    }
    const total = subtotal + deliveryFee - discount;

    const tendered = body.payment_method === 'cash' && body.cash_tendered ? body.cash_tendered : null;
    if (tendered !== null && tendered < total) return fail(req, 422, 'CASH_TOO_LOW', `El monto con el que pagas debe ser de al menos ${mxn(total)}.`);

    const address = body.fulfillment === 'delivery' && body.address ? { ...body.address, maps_url: body.address.maps_url || null } : null;

    const { data: created, error: oErr } = await db.rpc('create_order_internal', {
      p: {
        restaurant_id: r.id,
        idempotency_key: body.idempotency_key,
        fulfillment: body.fulfillment,
        payment_method: body.payment_method,
        cash_tendered: tendered,
        customer_name: body.customer.name,
        customer_phone: body.customer.phone,
        notes: isTest ? `🧪 PEDIDO DE PRUEBA · ${(body.notes ?? '').replace(/^🧪 PEDIDO DE PRUEBA\s*·?\s*/, '') || 'se puede borrar'}` : body.notes ?? null,
        subtotal,
        discount,
        delivery_fee: deliveryFee,
        total,
        coupon_id: coupon?.id ?? null,
        coupon_code: coupon?.code ?? null,
        address,
        lines: priced,
      },
    });
    if (oErr) {
      const known = oErr.hint ? DB_ERRORS[oErr.hint] : undefined;
      if (known) return fail(req, known[0], oErr.hint, known[1]);
      console.error('create_order_internal', oErr);
      return fail(req, 500, 'INTERNAL', 'No pudimos registrar tu pedido. Intenta de nuevo.');
    }

    // Prueba con transferencia: se simula que Banxico ya confirmó el pago para seguir el flujo completo.
    if (isTest && body.payment_method === 'transfer' && created.created) {
      const now = new Date().toISOString();
      await db
        .from('payments')
        .update({ status: 'approved', cep_status: 'verified', cep_checked_at: now, reviewed_at: now, cep_data: { estado: 'simulado (pedido de prueba)', monto: (total / 100).toFixed(2), ordenante_nombre: body.customer.name } })
        .eq('order_id', created.order_id);
      await db.from('orders').update({ payment_status: 'approved', updated_at: now }).eq('id', created.order_id);
    }

    // El cliente usa `order` para armar el mensaje de WhatsApp con los precios del servidor.
    const order = {
      order_number: created.order_number,
      public_token: created.public_token,
      created_at: created.created_at ?? new Date().toISOString(),
      status: 'received',
      fulfillment: body.fulfillment,
      payment_method: body.payment_method,
      cash_tendered: tendered,
      customer_name: body.customer.name,
      customer_phone: body.customer.phone,
      notes: body.notes ?? null,
      address,
      subtotal,
      discount,
      delivery_fee: deliveryFee,
      total,
      items: priced.map((l) => ({
        product_name: l.product_name,
        quantity: l.quantity,
        unit_price: l.unit_price,
        line_total: l.line_total,
        notes: l.notes,
        removed_ingredients: l.removed_ingredients,
        promo_label: l.promo_label,
        options: l.options.map((o) => ({ group_name: o.group_name, value_name: o.value_name, price_delta: o.price_delta })),
      })),
    };
    return json(req, created.created ? 201 : 200, { ...created, order });
  } catch (e) {
    console.error('create-order', e);
    return fail(req, 500, 'INTERNAL', 'No pudimos registrar tu pedido. Intenta de nuevo.');
  }
});
