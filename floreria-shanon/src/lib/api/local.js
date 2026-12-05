/**
 * MODO LOCAL: toda la "base de datos" vive en localStorage. Se usa cuando no hay
 * credenciales de Supabase (o con VITE_DATA_MODE=local). Implementa la misma interfaz
 * que el adaptador de Supabase, incluido el registro de restaurantes y el tiempo real
 * entre pestañas (BroadcastChannel), para probar la tienda y el panel lado a lado.
 */
import { buildSeed, DEMO_LOGIN, DEMO_RESTAURANT_ID } from './seed';
import { TEST_ORDER_MARK } from './shared';
import { ApiError, normalizeOrder, normalizeProduct, normalizeRestaurant, orderFlow, uuid } from './shared';
import { unasset } from '../base';
import { computeOrder } from '../pricing';
import { acceptsOrders } from '../dates';
import { CARD_MESSAGE_MAX, slotProblem } from '../delivery';
import { slugify } from '../slug';

const DB_KEY = 'fs.db.v3';
const SESSION_KEY = 'fs.session.v3';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('fs-db') : null;
const listeners = new Set();

function emit(kind) {
  for (const l of listeners) l(kind);
  channel?.postMessage(kind);
}
channel?.addEventListener('message', (e) => {
  for (const l of listeners) l(e.data);
});
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY) for (const l of listeners) l('db');
    if (e.key === SESSION_KEY) for (const l of listeners) l('session');
  });
}

function read() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      if (db?.version === 3) return db;
    }
  } catch {
    /* almacenamiento bloqueado o corrupto: se vuelve a sembrar */
  }
  const db = buildSeed();
  write(db, false);
  return db;
}

function write(db, notify = true) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new ApiError('STORAGE_FULL', 'No hay espacio en el almacenamiento del navegador.');
  }
  if (notify) emit('db');
}

function mutate(fn) {
  const db = read();
  const result = fn(db);
  write(db);
  return result;
}

const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

async function hash(password) {
  const data = new TextEncoder().encode(`fs:${password}`);
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return btoa(String.fromCharCode(...data));
}

/** La cuenta demo se crea en el primer arranque para entrar al panel de inmediato. */
async function ensureDemoUser() {
  const db = read();
  const userId = 'user-demo';
  // Si el demo cambió su correo, se respeta (no se recrea la cuenta con el correo viejo).
  if (db.users.some((u) => u.email === DEMO_LOGIN.email || u.id === userId)) return;
  db.users.push({ id: userId, email: DEMO_LOGIN.email, password: await hash(DEMO_LOGIN.password), metadata: { full_name: 'Administrador' } });
  db.profiles.push({ id: userId, full_name: 'Administrador', platform_role: 'superadmin' });
  db.memberships.push({ restaurant_id: DEMO_RESTAURANT_ID, user_id: userId, role: 'owner' });
  write(db, false);
}

function currentSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(user) {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify({ user: { id: user.id, email: user.email, metadata: user.metadata ?? {} } }));
  else localStorage.removeItem(SESSION_KEY);
  emit('session');
}

function requireUser() {
  const s = currentSession();
  if (!s) throw new ApiError('AUTH', 'Tu sesión expiró. Inicia sesión de nuevo.');
  return s.user;
}

function requireMember(db, restaurantId) {
  const user = requireUser();
  const isSuper = db.profiles.find((p) => p.id === user.id)?.platform_role === 'superadmin';
  if (!isSuper && !db.memberships.some((m) => m.user_id === user.id && m.restaurant_id === restaurantId))
    throw new ApiError('FORBIDDEN', 'No tienes permiso para esta florería.');
  return user;
}

/* ------------------------------------------------------------------ auth */

const auth = {
  async getSession() {
    await ensureDemoUser();
    return currentSession();
  },
  onAuthChange(cb) {
    const l = (kind) => kind === 'session' && cb(currentSession());
    listeners.add(l);
    return () => listeners.delete(l);
  },
  async signIn(email, password) {
    await ensureDemoUser();
    await delay();
    const db = read();
    const user = db.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || user.password !== (await hash(password))) throw new ApiError('INVALID_LOGIN', 'Correo o contraseña incorrectos.');
    setSession(user);
  },
  async signUp({ email, password, fullName, restaurantName, whatsapp }) {
    await delay();
    const mail = email.trim().toLowerCase();
    const db = read();
    if (db.users.some((u) => u.email === mail)) throw new ApiError('EMAIL_TAKEN', 'Ya existe una cuenta con ese correo. Inicia sesión.');
    const user = {
      id: `user-${uuid()}`,
      email: mail,
      password: await hash(password),
      metadata: { full_name: fullName.trim(), pending_restaurant: { name: restaurantName.trim(), whatsapp } },
    };
    db.users.push(user);
    db.profiles.push({ id: user.id, full_name: fullName.trim(), platform_role: null });
    write(db);
    setSession(user);
    return { needsConfirmation: false };
  },
  async signOut() {
    setSession(null);
  },
  async verifyPassword(password) {
    const me = requireUser();
    const user = read().users.find((u) => u.id === me.id);
    if (!user || user.password !== (await hash(password))) throw new ApiError('WRONG_PASSWORD', 'La contraseña actual no es correcta.');
  },
  async updatePassword({ currentPassword, newPassword }) {
    await delay();
    if (currentPassword !== undefined) await auth.verifyPassword(currentPassword);
    const me = requireUser();
    const db = read();
    const user = db.users.find((u) => u.id === me.id);
    const next = await hash(newPassword);
    if (user.password === next) throw new ApiError('SAME_PASSWORD', 'La nueva contraseña debe ser distinta de la actual.');
    user.password = next;
    write(db, false);
  },
  async updateEmail({ currentPassword, newEmail }) {
    await delay();
    await auth.verifyPassword(currentPassword);
    const me = requireUser();
    const mail = newEmail.trim().toLowerCase();
    const db = read();
    if (db.users.some((u) => u.email === mail && u.id !== me.id)) throw new ApiError('EMAIL_TAKEN', 'Ese correo ya pertenece a otra cuenta.');
    const user = db.users.find((u) => u.id === me.id);
    user.email = mail;
    write(db, false);
    setSession(user);
    return { needsConfirmation: false, pendingEmail: null };
  },
  async updateName(fullName) {
    await delay();
    const me = requireUser();
    const db = read();
    const user = db.users.find((u) => u.id === me.id);
    user.metadata = { ...(user.metadata ?? {}), full_name: fullName.trim() };
    const profile = db.profiles.find((x) => x.id === me.id);
    if (profile) profile.full_name = fullName.trim();
    write(db, false);
    setSession(user);
  },
  async resetPassword() {
    await delay();
    throw new ApiError('LOCAL_MODE', 'En modo local no se envían correos. Crea una cuenta nueva o usa la cuenta demo.');
  },
  async getUserContext(user) {
    const db = read();
    const profile = db.profiles.find((p) => p.id === user.id) ?? null;
    const memberships = db.memberships
      .filter((m) => m.user_id === user.id)
      .map((m) => {
        const r = db.restaurants.find((x) => x.id === m.restaurant_id);
        return { restaurant_id: m.restaurant_id, role: m.role, restaurant: r && { id: r.id, name: r.name, slug: r.slug, logo_url: r.logo_url, status: r.status } };
      })
      .filter((m) => m.restaurant);
    return { profile: clone(profile), memberships };
  },
  async registerRestaurant({ name, adminName, whatsapp }) {
    await delay();
    const user = requireUser();
    return mutate((db) => {
      const owned = db.memberships.find((m) => m.user_id === user.id && m.role === 'owner');
      if (owned) return { restaurant_id: owned.restaurant_id, slug: db.restaurants.find((r) => r.id === owned.restaurant_id)?.slug, created: false };
      const base = slugify(name) || 'floreria';
      let slug = base;
      for (let n = 2; db.restaurants.some((r) => r.slug === slug); n++) slug = `${base}-${n}`;
      const rid = `rest-${uuid()}`;
      const digits = String(whatsapp).replace(/\D/g, '');
      db.restaurants.push({
        ...db.restaurants.find((r) => r.id === DEMO_RESTAURANT_ID),
        id: rid,
        slug,
        name: name.trim(),
        description: '',
        logo_url: null,
        brand_color: '#D6336C',
        phone: digits.slice(-10),
        whatsapp: digits,
        email: user.email,
        address_line: '',
        city: '',
        store_mode: 'auto',
        accepting_orders: true,
        delivery_fee: 0,
        delivery_area_note: null,
        plan_id: 'basico',
        created_at: new Date().toISOString(),
      });
      for (let d = 0; d < 7; d++) db.hours.push({ restaurant_id: rid, weekday: d, opens_at: '09:00', closes_at: '19:00' });
      db.counters[rid] = 1;
      db.memberships.push({ restaurant_id: rid, user_id: user.id, role: 'owner' });
      const profile = db.profiles.find((p) => p.id === user.id);
      if (profile) profile.full_name = adminName.trim();
      const u = db.users.find((x) => x.id === user.id);
      if (u) u.metadata = { ...u.metadata, pending_restaurant: null };
      return { restaurant_id: rid, slug, created: true };
    });
  },
};

/* ------------------------------------------------------------ storefront */

async function getStorefront(slug) {
  await delay(60);
  const db = read();
  const r = db.restaurants.find((x) => x.slug === slug && x.status === 'active');
  if (!r) return null;
  const bank = db.banks.find((b) => b.restaurant_id === r.id) ?? null;
  return {
    restaurant: normalizeRestaurant(clone(r)),
    hours: db.hours.filter((h) => h.restaurant_id === r.id).map(clone),
    categories: db.categories.filter((c) => c.restaurant_id === r.id && c.is_active).sort((a, b) => a.sort_order - b.sort_order).map(clone),
    products: db.products
      .filter((p) => p.restaurant_id === r.id && p.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((p) => normalizeProduct(clone(p))),
    bank: bank && { bank_name: bank.bank_name, account_holder: bank.account_holder, clabe: bank.clabe, card_number: bank.card_number, instructions: bank.instructions },
  };
}

function subscribeMenu(_restaurantId, onChange) {
  const l = (kind) => kind === 'db' && onChange();
  listeners.add(l);
  return () => listeners.delete(l);
}

async function placeOrder(payload) {
  await delay(250);
  return mutate((db) => {
    const r = db.restaurants.find((x) => x.slug === payload.restaurant_slug && x.status === 'active');
    if (!r) throw new ApiError('RESTAURANT_UNAVAILABLE', 'Esta florería no está disponible.');
    // Pedidos de prueba: a cualquier hora y aunque la tienda esté cerrada.
    if (!payload.test_mode && !acceptsOrders(r)) throw new ApiError('NOT_ACCEPTING', 'La florería no está recibiendo pedidos por el momento.');
    if (!(r.payment_methods ?? ['cash', 'transfer']).includes(payload.payment_method))
      throw new ApiError('PAYMENT_METHOD', 'Ese método de pago no está disponible.');
    if (payload.payment_method === 'transfer') {
      const bank = db.banks.find((b) => b.restaurant_id === r.id);
      const clabe = bank?.clabe ?? '';
      if (!/^\d{18}$/.test(clabe) || clabe.startsWith('999')) throw new ApiError('PAYMENT_NOT_CONFIGURED', 'La florería aún no configura su cuenta para transferencias.');
    }
    const recipientName = (payload.recipient?.name ?? '').trim();
    const recipientPhone = String(payload.recipient?.phone ?? '').replace(/\D/g, '');
    const cardMessage = (payload.card_message ?? '').trim();
    if (recipientName.length < 2) throw new ApiError('VALIDATION', 'Escribe el nombre de quien recibe.');
    if (recipientPhone.length < 10 || recipientPhone.length > 13) throw new ApiError('VALIDATION', 'Escribe el teléfono de quien recibe (10 dígitos).');
    if (cardMessage.length > CARD_MESSAGE_MAX) throw new ApiError('VALIDATION', `El mensaje de la tarjeta admite hasta ${CARD_MESSAGE_MAX} letras.`);
    // Los pedidos de prueba se aceptan a cualquier hora (solo se revisa que traigan fecha y horario).
    const slotIssue = payload.test_mode ? (/^\d{4}-\d{2}-\d{2}$/.test(payload.delivery_date ?? '') && payload.delivery_slot ? null : 'Falta la fecha de entrega.') : slotProblem({ hours: db.hours.filter((h) => h.restaurant_id === r.id), timezone: r.timezone, min_lead_hours: payload.test_mode ? 0 : r.min_lead_hours }, payload.delivery_date, payload.delivery_slot);
    if (slotIssue) throw new ApiError('DELIVERY_SLOT', slotIssue);

    const existing = db.orders.find((o) => o.restaurant_id === r.id && o.idempotency_key === payload.idempotency_key);
    if (existing) return { order_id: existing.id, order_number: existing.order_number, public_token: existing.public_token, created: false, order: normalizeOrder(existing) };

    const products = db.products.filter((p) => p.restaurant_id === r.id).map((p) => normalizeProduct(p));
    const calc = computeOrder({ products, items: payload.items, settings: r, fulfillment: payload.fulfillment });
    if (!calc.ok) throw new ApiError(calc.error.code, calc.error.message);
    const s = calc.value;
    if (payload.payment_method === 'cash' && payload.cash_tendered && payload.cash_tendered < s.total)
      throw new ApiError('CASH_TOO_LOW', 'El monto con el que pagas es menor al total.');

    const number = db.counters[r.id] ?? 1;
    db.counters[r.id] = number + 1;
    const now = new Date().toISOString();
    const order = {
      id: uuid(),
      restaurant_id: r.id,
      order_number: number,
      public_token: uuid(),
      idempotency_key: payload.idempotency_key,
      status: 'received',
      payment_status: 'pending',
      payment_method: payload.payment_method,
      fulfillment: payload.fulfillment,
      customer_name: payload.customer.name.trim(),
      customer_phone: payload.customer.phone.replace(/\D/g, ''),
      notes: payload.notes?.trim() || null,
      subtotal: s.subtotal,
      discount: 0,
      delivery_fee: s.delivery_fee,
      total: s.total,
      cash_tendered: payload.payment_method === 'cash' ? payload.cash_tendered ?? null : null,
      recipient_name: recipientName,
      recipient_phone: recipientPhone,
      card_message: cardMessage || null,
      delivery_date: payload.delivery_date,
      delivery_slot: payload.delivery_slot,
      is_surprise: !!payload.is_surprise,
      cancel_reason: null,
      created_at: now,
      updated_at: now,
      address: payload.fulfillment === 'delivery' ? payload.address : null,
      items: s.lines.map((l, i) => ({
        product_name: l.product_name,
        quantity: l.quantity,
        unit_price: l.unit_price,
        line_total: l.line_total,
        notes: l.notes,
        removed_ingredients: l.removed_ingredients,
        promo_label: l.promo_label,
        sort_order: i,
        options: l.options.map((o) => ({ group_name: o.group_name, value_name: o.value_name, price_delta: o.price_delta })),
      })),
    };
    if (payload.test_mode && order.payment_method === 'transfer') {
      order.payment_status = 'approved';
      order.payment = { cep_status: 'verified', verify_attempts: 0, cep_data: { estado: 'simulado (pedido de prueba)', monto: (order.total / 100).toFixed(2), ordenante_nombre: order.customer_name } };
    }
    db.orders.push(order);
    return { order_id: order.id, order_number: number, public_token: order.public_token, created: true, order: normalizeOrder(clone(order)) };
  });
}

/**
 * Modo demo: simula la consulta al CEP de Banxico. Una clave de rastreo que empiece con "NO"
 * se toma como "no encontrada"; cualquier otra se aprueba (en el modo real lo decide Banxico).
 */
async function verifyTransfer({ order_id, public_token, tracking_key, issuer_code, proof }) {
  await delay(900);
  return mutate((db) => {
    const o = db.orders.find((x) => x.id === order_id);
    if (!o || o.public_token !== public_token) throw new ApiError('NOT_FOUND', 'No encontramos tu pedido.');
    if (o.payment_method !== 'transfer') throw new ApiError('NOT_TRANSFER', 'Este pedido no es por transferencia.');
    if (o.status === 'cancelled') throw new ApiError('CANCELLED', 'Este pedido fue cancelado.');
    if (o.payment_status === 'approved') return { verified: true, already: true, order_number: o.order_number };
    const p = (o.payment ??= { verify_attempts: 0 });
    p.verify_attempts += 1;
    const now = new Date().toISOString();
    if (proof) {
      p.proof_path = proof.base64.length < 600_000 ? `data:${proof.type};base64,${proof.base64}` : 'local-proof';
      p.proof_uploaded_at = now;
    }
    const clave = tracking_key?.replace(/\s+/g, '').toUpperCase() || p.claimed_tracking_key;
    if (clave) p.claimed_tracking_key = clave;
    if (issuer_code) p.issuer_bank = issuer_code;
    o.updated_at = now;
    if (!clave || !p.issuer_bank) {
      return { verified: false, reason: 'missing', message: 'Recibimos tu comprobante. Falta la clave de rastreo y el banco para verificarlo automáticamente.' };
    }
    const used = db.orders.some((x) => x.id !== o.id && x.restaurant_id === o.restaurant_id && x.payment?.tracking_key === clave);
    if (used) {
      p.cep_status = 'used';
      return { verified: false, reason: 'used', message: 'Esa transferencia ya se usó para pagar otro pedido.' };
    }
    p.cep_checked_at = now;
    if (/^NO/.test(clave)) {
      p.cep_status = 'not_found';
      return {
        verified: false,
        reason: 'not_found',
        message: 'Banxico aún no muestra esa transferencia. Puede tardar unos minutos: revisa la clave de rastreo, el banco y que el monto sea exacto, e intenta de nuevo.',
      };
    }
    const bank = db.banks.find((b) => b.restaurant_id === o.restaurant_id);
    p.cep_status = 'verified';
    p.tracking_key = clave;
    p.cep_data = {
      estado: 'liquidada (demo)',
      clave_rastreo: clave,
      monto: (o.total / 100).toFixed(2),
      beneficiario_nombre: bank?.account_holder ?? '',
      beneficiario_cuenta: bank?.clabe ?? '',
      ordenante_nombre: o.customer_name.toUpperCase(),
      ordenante_banco: p.issuer_bank,
    };
    o.payment_status = 'approved';
    return { verified: true, order_number: o.order_number, cep: p.cep_data };
  });
}

async function trackOrder(token) {
  const o = read().orders.find((x) => x.public_token === token);
  return o
    ? { order_number: o.order_number, status: o.status, payment_status: o.payment_status, cancel_reason: o.cancel_reason ?? null, delivery_date: o.delivery_date ?? null, delivery_slot: o.delivery_slot ?? null }
    : null;
}

async function listBanks() {
  return [];
}

async function getProofUrl(path) {
  if (!path?.startsWith('data:')) throw new ApiError('NO_PROOF', 'En el modo demo el comprobante era muy grande para guardarse.');
  return path;
}

/* ----------------------------------------------------------------- admin */

async function getRestaurant(id) {
  const db = read();
  requireMember(db, id);
  const r = db.restaurants.find((x) => x.id === id);
  if (!r) throw new ApiError('NOT_FOUND', 'Florería no encontrada.');
  return { restaurant: normalizeRestaurant(clone(r)), hours: db.hours.filter((h) => h.restaurant_id === id).map(clone), bank: clone(db.banks.find((b) => b.restaurant_id === id) ?? null) };
}

async function updateRestaurant(id, patch) {
  await delay();
  return mutate((db) => {
    requireMember(db, id);
    const r = db.restaurants.find((x) => x.id === id);
    const { id: _i, slug: _s, status: _st, ...rest } = patch;
    if ('logo_url' in rest) rest.logo_url = unasset(rest.logo_url);
    Object.assign(r, rest);
    if ('store_mode' in patch) r.accepting_orders = patch.store_mode !== 'closed';
    return normalizeRestaurant(clone(r));
  });
}

async function saveHours(id, hours) {
  await delay();
  mutate((db) => {
    requireMember(db, id);
    db.hours = db.hours.filter((h) => h.restaurant_id !== id).concat(hours.map((h) => ({ ...h, restaurant_id: id })));
  });
}

async function saveBank(id, bank) {
  await delay();
  return mutate((db) => {
    requireMember(db, id);
    db.banks = db.banks.filter((b) => b.restaurant_id !== id);
    if (!bank || !(bank.clabe?.trim() || bank.card_number?.trim())) return null;
    const row = {
      restaurant_id: id,
      bank_name: bank.bank_name?.trim() ?? '',
      account_holder: bank.account_holder?.trim() ?? '',
      clabe: bank.clabe?.replace(/\D/g, '') ?? '',
      card_number: bank.card_number?.replace(/\D/g, '') || null,
      instructions: bank.instructions?.trim() || null,
    };
    db.banks.push(row);
    return clone(row);
  });
}

async function deleteTestOrders(restaurantId) {
  await delay();
  return mutate((db) => {
    requireMember(db, restaurantId);
    const before = db.orders.length;
    db.orders = db.orders.filter((o) => !(o.restaurant_id === restaurantId && (o.notes ?? '').startsWith(TEST_ORDER_MARK)));
    return before - db.orders.length;
  });
}

async function listOrders(restaurantId, { from } = {}) {
  const db = read();
  requireMember(db, restaurantId);
  return db.orders
    .filter((o) => o.restaurant_id === restaurantId && (!from || new Date(o.created_at) >= from || !['delivered', 'cancelled'].includes(o.status)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 200)
    .map((o) => normalizeOrder(clone(o)));
}

function subscribeOrders(_restaurantId, onChange) {
  const l = (kind) => kind === 'db' && onChange({ type: 'UPDATE' });
  listeners.add(l);
  return () => listeners.delete(l);
}

async function updateOrderStatus(orderId, status, note = null) {
  await delay(80);
  mutate((db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) throw new ApiError('NOT_FOUND', 'Pedido no encontrado.');
    requireMember(db, o.restaurant_id);
    if (['delivered', 'cancelled'].includes(o.status)) throw new ApiError('ORDER_CLOSED', 'El pedido ya está cerrado.');
    if (status !== 'cancelled') {
      const flow = orderFlow(o.fulfillment);
      if (flow[flow.indexOf(o.status) + 1] !== status) throw new ApiError('INVALID_TRANSITION', 'Cambio de estado no permitido.');
      if (o.payment_method === 'transfer' && ['preparing', 'ready', 'on_the_way', 'delivered'].includes(status) && o.payment_status !== 'approved')
        throw new ApiError('PAYMENT_REQUIRED', 'Confirma la transferencia antes de preparar el pedido.');
    }
    o.status = status;
    o.updated_at = new Date().toISOString();
    if (status === 'cancelled') {
      o.cancel_reason = note?.trim() || null;
      if (o.payment_status === 'pending') o.payment_status = 'cancelled';
    }
    if (status === 'delivered' && o.payment_method !== 'transfer' && o.payment_status === 'pending') o.payment_status = 'approved';
  });
}

async function setPaymentStatus(orderId, status, note = null) {
  await delay(80);
  mutate((db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) throw new ApiError('NOT_FOUND', 'Pedido no encontrado.');
    requireMember(db, o.restaurant_id);
    if (status === 'rejected' && !note?.trim()) throw new ApiError('NOTE_REQUIRED', 'Escribe el motivo del rechazo.');
    if (status === 'rejected') (o.payment ??= {}).rejection_reason = note.trim();
    o.payment_status = status;
    o.updated_at = new Date().toISOString();
  });
}

async function listMenu(restaurantId) {
  const db = read();
  requireMember(db, restaurantId);
  return {
    categories: db.categories.filter((c) => c.restaurant_id === restaurantId).sort((a, b) => a.sort_order - b.sort_order).map(clone),
    products: db.products
      .filter((p) => p.restaurant_id === restaurantId)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((p) => normalizeProduct(clone(p))),
  };
}

async function saveCategory(restaurantId, cat) {
  await delay();
  return mutate((db) => {
    requireMember(db, restaurantId);
    if (cat.id) {
      const c = db.categories.find((x) => x.id === cat.id);
      Object.assign(c, { name: cat.name.trim(), description: cat.description ?? null, is_active: cat.is_active ?? true });
      return clone(c);
    }
    const c = {
      id: `cat-${uuid()}`,
      restaurant_id: restaurantId,
      name: cat.name.trim(),
      description: cat.description ?? null,
      is_active: true,
      sort_order: db.categories.filter((x) => x.restaurant_id === restaurantId).length,
    };
    db.categories.push(c);
    return clone(c);
  });
}

async function deleteCategory(id) {
  await delay();
  mutate((db) => {
    const c = db.categories.find((x) => x.id === id);
    if (!c) return;
    requireMember(db, c.restaurant_id);
    db.categories = db.categories.filter((x) => x.id !== id);
    for (const p of db.products) if (p.category_id === id) p.category_id = null;
  });
}

async function saveProduct(restaurantId, p) {
  await delay();
  return mutate((db) => {
    requireMember(db, restaurantId);
    const withIds = (p.options ?? []).map((g, gi) => ({
      ...g,
      id: g.id || `opt-${uuid()}`,
      sort_order: gi,
      values: g.values.map((v, vi) => ({ ...v, id: v.id || `val-${uuid()}`, sort_order: vi })),
    }));
    const row = {
      name: p.name.trim(),
      description: p.description?.trim() ?? '',
      category_id: p.category_id || null,
      base_price: p.base_price,
      image_url: unasset(p.image_url) || null,
      is_available: p.is_available ?? true,
      is_active: p.is_active ?? true,
      is_featured: p.is_featured ?? false,
      promo: p.promo ?? null,
      options: withIds,
    };
    if (p.id) {
      const existing = db.products.find((x) => x.id === p.id);
      Object.assign(existing, row);
      return normalizeProduct(clone(existing));
    }
    const created = { id: `prod-${uuid()}`, restaurant_id: restaurantId, sort_order: db.products.filter((x) => x.restaurant_id === restaurantId).length, ...row };
    db.products.push(created);
    return normalizeProduct(clone(created));
  });
}

async function setProductImage(productId, imageUrl) {
  await delay();
  mutate((db) => {
    const p = db.products.find((x) => x.id === productId);
    if (!p) throw new ApiError('PRODUCT_NOT_FOUND', 'Ese arreglo ya no existe.');
    requireMember(db, p.restaurant_id);
    p.image_url = unasset(imageUrl) || null;
  });
}

async function deleteProduct(id) {
  await delay();
  mutate((db) => {
    const p = db.products.find((x) => x.id === id);
    if (!p) return;
    requireMember(db, p.restaurant_id);
    db.products = db.products.filter((x) => x.id !== id);
  });
}

async function setProductAvailability(id, available) {
  mutate((db) => {
    const p = db.products.find((x) => x.id === id);
    if (!p) throw new ApiError('NOT_FOUND', 'Producto no encontrado.');
    requireMember(db, p.restaurant_id);
    p.is_available = available;
  });
}

/** En modo local la foto se guarda reducida como data URL (cabe en localStorage). */
async function uploadImage(_restaurantId, file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new ApiError('IMAGE', 'No pudimos leer la imagen.'));
      i.src = url;
    });
    const max = 800;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* -------------------------------------------------------------- platform */

async function platformOverview(from, to) {
  const db = read();
  const user = requireUser();
  if (db.profiles.find((p) => p.id === user.id)?.platform_role !== 'superadmin') throw new ApiError('FORBIDDEN', 'Sin permiso.');
  const inRange = (o) => new Date(o.created_at) >= from && new Date(o.created_at) < to;
  const orders = db.orders.filter(inRange);
  return {
    restaurants_active: db.restaurants.filter((r) => r.status === 'active').length,
    restaurants_suspended: db.restaurants.filter((r) => r.status === 'suspended').length,
    orders: orders.filter((o) => o.status !== 'cancelled').length,
    sales: orders.filter((o) => o.payment_status === 'approved').reduce((s, o) => s + o.total, 0),
    by_restaurant: db.restaurants.map((r) => {
      const mine = orders.filter((o) => o.restaurant_id === r.id);
      return {
        id: r.id,
        name: r.name,
        slug: r.slug,
        status: r.status,
        plan_id: r.plan_id ?? 'basico',
        subscription_status: 'trialing',
        orders: mine.filter((o) => o.status !== 'cancelled').length,
        sales: mine.filter((o) => o.payment_status === 'approved').reduce((s, o) => s + o.total, 0),
        last_order_at: mine.map((o) => o.created_at).sort().pop() ?? null,
      };
    }),
  };
}

async function setRestaurantStatus(id, status) {
  mutate((db) => {
    const user = requireUser();
    if (db.profiles.find((p) => p.id === user.id)?.platform_role !== 'superadmin') throw new ApiError('FORBIDDEN', 'Sin permiso.');
    db.restaurants.find((r) => r.id === id).status = status;
  });
}

/** Borra los datos locales y vuelve a cargar el menú de ejemplo. */
export function resetLocalData() {
  localStorage.removeItem(DB_KEY);
  localStorage.removeItem(SESSION_KEY);
}

export const localApi = {
  mode: 'local',
  demoLogin: DEMO_LOGIN,
  auth,
  getStorefront,
  subscribeMenu,
  placeOrder,
  verifyTransfer,
  trackOrder,
  listBanks,
  getProofUrl,
  getRestaurant,
  updateRestaurant,
  saveHours,
  saveBank,
  listOrders,
  deleteTestOrders,
  subscribeOrders,
  updateOrderStatus,
  setPaymentStatus,
  listMenu,
  saveCategory,
  deleteCategory,
  saveProduct,
  deleteProduct,
  setProductAvailability,
  uploadImage,
  setProductImage,
  platformOverview,
  setRestaurantStatus,
  resetLocalData,
};
