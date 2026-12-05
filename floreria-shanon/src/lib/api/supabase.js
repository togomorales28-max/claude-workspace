import { createClient } from '@supabase/supabase-js';
import { config } from '../config';
import { normalizeProduct, normalizeOrder, normalizeRestaurant, ApiError, uuid } from './shared';
import { asset, unasset } from '../base';
import { compressImage } from '../image';

let client = null;
function sb() {
  if (!client) {
    client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}

function check({ data, error }) {
  if (error) throw ApiError.from(error);
  return data;
}

const RESTAURANT_FIELDS =
  'id, slug, name, description, logo_url, cover_url, brand_color, phone, whatsapp, email, address_line, city, timezone, currency, status, accepting_orders, store_mode, payment_methods, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from, min_order_amount, min_lead_hours, prep_time_minutes, delivery_time_minutes, delivery_area_note';

const PRODUCT_FIELDS = `id, category_id, name, description, base_price, image_url, is_active, is_available, is_featured, sort_order, promo_quantity, promo_price,
  product_options ( id, name, kind, min_select, max_select, sort_order,
    product_option_values ( id, name, price_delta, is_default, is_available, sort_order ) )`;

const ORDER_FIELDS = `id, restaurant_id, order_number, public_token, status, payment_status, payment_method, fulfillment,
  customer_name, customer_phone, notes, subtotal, discount, delivery_fee, total, cash_tendered, cancel_reason, created_at, updated_at,
  recipient_name, recipient_phone, card_message, delivery_date, delivery_slot, is_surprise,
  payments ( proof_path, proof_uploaded_at, cep_status, cep_data, cep_checked_at, claimed_tracking_key, tracking_key, issuer_bank, verify_attempts, rejection_reason ),
  addresses ( street, neighborhood, city, postal_code, references, maps_url ),
  order_items ( product_name, quantity, unit_price, line_total, notes, removed_ingredients, promo_label, sort_order,
    order_item_options ( group_name, value_name, price_delta ) )`;

/* ------------------------------------------------------------------ auth */

const auth = {
  async getSession() {
    const { data } = await sb().auth.getSession();
    return data.session ? { user: mapUser(data.session.user) } : null;
  },
  onAuthChange(cb) {
    const { data } = sb().auth.onAuthStateChange((event, session) => {
      if (['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED', 'INITIAL_SESSION', 'PASSWORD_RECOVERY'].includes(event)) {
        cb(session ? { user: mapUser(session.user) } : null, event);
      }
    });
    return () => data.subscription.unsubscribe();
  },
  async signIn(email, password) {
    check(await sb().auth.signInWithPassword({ email: email.trim(), password }));
  },
  /**
   * Crea el usuario. Los datos de la florería viajan en user_metadata para que, si el proyecto
   * exige confirmar el correo, la florería se cree en el primer inicio de sesión.
   */
  async signUp({ email, password, fullName, restaurantName, whatsapp }) {
    const data = check(
      await sb().auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim(), pending_restaurant: { name: restaurantName.trim(), whatsapp } },
          emailRedirectTo: `${window.location.origin}${asset('/admin')}`,
        },
      }),
    );
    // Supabase devuelve un usuario "ofuscado" sin identidades cuando el correo ya existe.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new ApiError('EMAIL_TAKEN', 'Ya existe una cuenta con ese correo. Inicia sesión.');
    }
    return { needsConfirmation: !data.session };
  },
  async signOut() {
    await sb().auth.signOut();
  },
  async resetPassword(email) {
    check(await sb().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}${asset('/admin')}` }));
  },
  /** Comprueba la contraseña actual antes de cambios sensibles. */
  async verifyPassword(password) {
    const { data } = await sb().auth.getUser();
    const email = data?.user?.email;
    if (!email) throw new ApiError('AUTH', 'Tu sesión expiró. Inicia sesión de nuevo.');
    const { error } = await sb().auth.signInWithPassword({ email, password });
    if (error) throw new ApiError('WRONG_PASSWORD', 'La contraseña actual no es correcta.');
  },
  /** Cambia la contraseña. `currentPassword` es opcional solo en el flujo de "olvidé mi contraseña". */
  async updatePassword({ currentPassword, newPassword }) {
    if (currentPassword !== undefined) await auth.verifyPassword(currentPassword);
    check(await sb().auth.updateUser({ password: newPassword }));
  },
  /** Cambia el correo: Supabase envía un enlace de confirmación (al nuevo y, si está activo el cambio seguro, también al actual). */
  async updateEmail({ currentPassword, newEmail }) {
    await auth.verifyPassword(currentPassword);
    const data = check(await sb().auth.updateUser({ email: newEmail.trim().toLowerCase() }, { emailRedirectTo: `${window.location.origin}${asset('/admin/cuenta')}` }));
    const changed = data?.user?.email?.toLowerCase() === newEmail.trim().toLowerCase();
    return { needsConfirmation: !changed, pendingEmail: data?.user?.new_email ?? newEmail.trim().toLowerCase() };
  },
  async updateName(fullName) {
    const { data } = await sb().auth.getUser();
    check(await sb().auth.updateUser({ data: { full_name: fullName.trim() } }));
    check(await sb().from('profiles').update({ full_name: fullName.trim() }).eq('id', data.user.id));
  },
  async getUserContext(user) {
    const [profile, memberships] = await Promise.all([
      sb().from('profiles').select('id, full_name, platform_role').eq('id', user.id).maybeSingle(),
      sb()
        .from('restaurant_users')
        .select('restaurant_id, role, restaurant:restaurants ( id, name, slug, logo_url, status )')
        .eq('user_id', user.id),
    ]);
    return {
      profile: check(profile) ?? null,
      memberships: (check(memberships) ?? []).filter((m) => m.restaurant).sort((a, b) => a.restaurant.name.localeCompare(b.restaurant.name)),
    };
  },
  async registerRestaurant({ name, adminName, whatsapp }) {
    const data = check(await sb().rpc('register_restaurant', { p_name: name, p_admin_name: adminName, p_whatsapp: whatsapp }));
    await sb().auth.updateUser({ data: { pending_restaurant: null } });
    return data;
  },
};

function mapUser(u) {
  return { id: u.id, email: u.email, newEmail: u.new_email ?? null, metadata: u.user_metadata ?? {} };
}

/* ------------------------------------------------------------ storefront */

async function getStorefront(slug) {
  const restaurant = check(await sb().from('restaurants').select(RESTAURANT_FIELDS).eq('slug', slug).maybeSingle());
  if (!restaurant || restaurant.status !== 'active') return null;
  const [hours, categories, products, bank] = await Promise.all([
    sb().from('restaurant_hours').select('weekday, opens_at, closes_at').eq('restaurant_id', restaurant.id),
    sb().from('categories').select('id, name, description, sort_order').eq('restaurant_id', restaurant.id).eq('is_active', true).order('sort_order'),
    sb().from('products').select(PRODUCT_FIELDS).eq('restaurant_id', restaurant.id).eq('is_active', true).order('sort_order'),
    sb().rpc('get_public_payment_info', { p_slug: slug }),
  ]);
  return {
    restaurant: normalizeRestaurant(restaurant),
    hours: check(hours) ?? [],
    categories: check(categories) ?? [],
    products: (check(products) ?? []).map(normalizeProduct),
    bank: bank.error ? null : bank.data,
  };
}

/** Escucha cambios de disponibilidad/catálogo para reflejar "Agotado" al instante en la tienda. */
function subscribeMenu(restaurantId, onChange) {
  const ch = sb()
    .channel(`menu-${restaurantId}-${uuid().slice(0, 8)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products', filter: `restaurant_id=eq.${restaurantId}` }, onChange)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'restaurants', filter: `id=eq.${restaurantId}` }, onChange)
    .subscribe();
  const timer = window.setInterval(onChange, 60_000);
  return () => {
    window.clearInterval(timer);
    sb().removeChannel(ch);
  };
}

async function callFunction(name, payload, fallbackMessage) {
  const res = await fetch(`${config.supabaseUrl}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: config.supabaseAnonKey,
      Authorization: `Bearer ${config.supabaseAnonKey}`,
    },
    body: JSON.stringify(payload),
  }).catch(() => {
    throw new ApiError('NETWORK', 'Sin conexión. Revisa tu internet e intenta de nuevo.');
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body?.error?.code ?? 'INTERNAL', body?.error?.message ?? fallbackMessage);
  return body;
}

/**
 * Verifica una transferencia con el CEP de Banxico (función `verify-transfer`).
 * Devuelve { verified, reason?, message? }. Si se verifica, el pedido entra a la florería.
 */
async function verifyTransfer({ order_id, public_token, tracking_key, issuer_code, proof }) {
  return callFunction('verify-transfer', { order_id, public_token, tracking_key: tracking_key || null, issuer_code: issuer_code || null, proof: proof ?? null }, 'No pudimos verificar tu pago.');
}

let banksPromise = null;
/** Lista de bancos SPEI en vivo desde Banxico ([[código, nombre], ...]). */
function listBanks() {
  banksPromise ??= callFunction('verify-transfer', { action: 'banks' }, '')
    .then((b) => b.banks ?? [])
    .catch(() => {
      banksPromise = null;
      return [];
    });
  return banksPromise;
}

/** Estatus del pedido para el cliente (con el token público del pedido). */
async function trackOrder(token) {
  return check(await sb().rpc('get_order_tracking', { p_token: token }));
}

/** Enlace temporal (10 min) para ver el comprobante desde el panel. */
async function getProofUrl(path) {
  const data = check(await sb().storage.from('payment-proofs').createSignedUrl(path, 600));
  return data.signedUrl;
}

/** Pedido de prueba desde el panel: va con la sesión del dueño para poder probar a cualquier hora. */
async function placeTestOrder(payload) {
  const { data } = await sb().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError('AUTH', 'Tu sesión expiró. Inicia sesión de nuevo.');
  const res = await fetch(`${config.supabaseUrl}/functions/v1/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: config.supabaseAnonKey, Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...payload, test_mode: true }),
  }).catch(() => {
    throw new ApiError('NETWORK', 'Sin conexión. Revisa tu internet e intenta de nuevo.');
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body?.error?.code ?? 'INTERNAL', body?.error?.message ?? 'No pudimos crear el pedido de prueba.');
  return body;
}

async function placeOrder(payload) {
  const res = await fetch(`${config.supabaseUrl}/functions/v1/create-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: config.supabaseAnonKey,
      Authorization: `Bearer ${config.supabaseAnonKey}`,
    },
    body: JSON.stringify(payload),
  }).catch(() => {
    throw new ApiError('NETWORK', 'Sin conexión. Revisa tu internet e intenta de nuevo.');
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body?.error?.code ?? 'INTERNAL', body?.error?.message ?? 'No pudimos registrar tu pedido.');
  return body;
}

/* ----------------------------------------------------------------- admin */

async function getRestaurant(id) {
  const [restaurant, hours, bank] = await Promise.all([
    sb().from('restaurants').select(RESTAURANT_FIELDS).eq('id', id).single(),
    sb().from('restaurant_hours').select('weekday, opens_at, closes_at').eq('restaurant_id', id),
    sb().from('restaurant_bank_accounts').select('bank_name, account_holder, clabe, card_number, instructions').eq('restaurant_id', id).maybeSingle(),
  ]);
  return { restaurant: normalizeRestaurant(check(restaurant)), hours: check(hours) ?? [], bank: check(bank) ?? null };
}

async function updateRestaurant(id, patch) {
  const allowed = [
    'name', 'description', 'logo_url', 'phone', 'whatsapp', 'address_line', 'city', 'accepting_orders', 'store_mode',
    'payment_methods', 'pickup_enabled', 'delivery_enabled', 'delivery_fee', 'free_delivery_from', 'min_order_amount',
    'min_lead_hours', 'prep_time_minutes', 'delivery_time_minutes', 'delivery_area_note',
  ];
  const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => allowed.includes(k)));
  if ('logo_url' in clean) clean.logo_url = unasset(clean.logo_url);
  if ('store_mode' in clean) clean.accepting_orders = clean.store_mode !== 'closed';
  return normalizeRestaurant(check(await sb().from('restaurants').update(clean).eq('id', id).select(RESTAURANT_FIELDS).single()));
}

async function saveHours(id, hours) {
  check(await sb().rpc('set_restaurant_hours', { p_restaurant_id: id, p_hours: hours }));
}

async function saveBank(id, bank) {
  const hasData = bank && (bank.clabe?.trim() || bank.card_number?.trim());
  if (!hasData) {
    check(await sb().from('restaurant_bank_accounts').delete().eq('restaurant_id', id));
    return null;
  }
  return check(
    await sb()
      .from('restaurant_bank_accounts')
      .upsert({
        restaurant_id: id,
        bank_name: bank.bank_name?.trim() ?? '',
        account_holder: bank.account_holder?.trim() ?? '',
        clabe: bank.clabe?.replace(/\D/g, '') ?? '',
        card_number: bank.card_number?.replace(/\D/g, '') || null,
        instructions: bank.instructions?.trim() || null,
      })
      .select('bank_name, account_holder, clabe, card_number, instructions')
      .single(),
  );
}

/** Borra los pedidos marcados como "🧪 PEDIDO DE PRUEBA" (los reales no se tocan). */
async function deleteTestOrders(restaurantId) {
  return check(await sb().rpc('delete_test_orders', { p_restaurant_id: restaurantId })) ?? 0;
}

async function listOrders(restaurantId, { from } = {}) {
  let q = sb().from('orders').select(ORDER_FIELDS).eq('restaurant_id', restaurantId).order('created_at', { ascending: false }).limit(200);
  // Los pedidos programados para otro día siguen activos aunque se hayan hecho hace tiempo.
  if (from) q = q.or(`created_at.gte.${from.toISOString()},status.not.in.(delivered,cancelled)`);
  return (check(await q) ?? []).map(normalizeOrder);
}

function subscribeOrders(restaurantId, onChange) {
  const ch = sb()
    .channel(`orders-${restaurantId}-${uuid().slice(0, 8)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurantId}` }, (p) =>
      onChange({ type: p.eventType, id: p.new?.id ?? p.old?.id }),
    )
    .subscribe();
  // Respaldo por si el websocket se cae (ej. el teléfono bloqueado).
  const timer = window.setInterval(() => onChange({ type: 'POLL' }), 30_000);
  return () => {
    window.clearInterval(timer);
    sb().removeChannel(ch);
  };
}

async function updateOrderStatus(orderId, status, note = null) {
  check(await sb().rpc('update_order_status', { p_order_id: orderId, p_status: status, p_note: note }));
}

async function setPaymentStatus(orderId, status, note = null) {
  check(await sb().rpc('review_payment', { p_order_id: orderId, p_status: status, p_note: note }));
}

async function listMenu(restaurantId) {
  const [categories, products] = await Promise.all([
    sb().from('categories').select('id, name, description, sort_order, is_active').eq('restaurant_id', restaurantId).order('sort_order'),
    sb().from('products').select(PRODUCT_FIELDS).eq('restaurant_id', restaurantId).order('sort_order'),
  ]);
  return { categories: check(categories) ?? [], products: (check(products) ?? []).map(normalizeProduct) };
}

async function saveCategory(restaurantId, cat) {
  const row = { name: cat.name.trim(), description: cat.description?.trim() || null, is_active: cat.is_active ?? true };
  if (cat.id) return check(await sb().from('categories').update(row).eq('id', cat.id).select().single());
  const { count } = await sb().from('categories').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId);
  return check(await sb().from('categories').insert({ ...row, restaurant_id: restaurantId, sort_order: count ?? 0 }).select().single());
}

async function deleteCategory(id) {
  check(await sb().from('categories').delete().eq('id', id));
}

async function saveProduct(restaurantId, p) {
  const row = {
    name: p.name.trim(),
    description: p.description?.trim() || null,
    category_id: p.category_id || null,
    base_price: p.base_price,
    image_url: unasset(p.image_url) || null,
    is_available: p.is_available ?? true,
    is_active: p.is_active ?? true,
    is_featured: p.is_featured ?? false,
    promo_quantity: p.promo?.quantity ?? null,
    promo_price: p.promo?.price ?? null,
  };
  let id = p.id;
  if (id) {
    check(await sb().from('products').update(row).eq('id', id));
  } else {
    const { count } = await sb().from('products').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId);
    id = check(await sb().from('products').insert({ ...row, restaurant_id: restaurantId, sort_order: count ?? 0 }).select('id').single()).id;
  }
  if (p.options) {
    const payload = p.options.map((g) => ({
      name: g.name,
      kind: g.kind,
      min_select: g.min_select,
      max_select: g.max_select,
      values: g.values.map((v) => ({ name: v.name, price_delta: v.price_delta, is_default: v.is_default, is_available: v.is_available })),
    }));
    check(await sb().rpc('save_product_options', { p_product_id: id, p_options: payload }));
  }
  return normalizeProduct(check(await sb().from('products').select(PRODUCT_FIELDS).eq('id', id).single()));
}

async function deleteProduct(id) {
  check(await sb().from('products').delete().eq('id', id));
}

async function setProductAvailability(id, available) {
  check(await sb().rpc('set_product_availability', { p_product_id: id, p_available: available }));
}

async function uploadImage(restaurantId, original) {
  const file = await compressImage(original);
  const ext = file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${restaurantId}/${uuid()}.${ext}`;
  check(await sb().storage.from('menu-images').upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type }));
  return sb().storage.from('menu-images').getPublicUrl(path).data.publicUrl;
}

/** Cambia solo la foto de un arreglo (desde la lista del catálogo). */
async function setProductImage(productId, imageUrl) {
  check(await sb().from('products').update({ image_url: unasset(imageUrl) || null }).eq('id', productId));
}

/* -------------------------------------------------------------- platform */

async function platformOverview(from, to) {
  return check(await sb().rpc('platform_stats', { p_from: from.toISOString(), p_to: to.toISOString() }));
}

async function setRestaurantStatus(id, status) {
  check(await sb().from('restaurants').update({ status }).eq('id', id));
}

export const supabaseApi = {
  mode: 'supabase',
  auth,
  getStorefront,
  subscribeMenu,
  placeOrder,
  placeTestOrder,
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
};
