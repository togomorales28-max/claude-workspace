import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { admin, anon, callFunction, defaults, demoId, env, fnUrl, openAllDay, product, randomPhone, userClient } from './setup';

let ridA: string;
let ridB: string;
let ownerA: SupabaseClient;
let staffA: SupabaseClient;
let ownerB: SupabaseClient;
let superadmin: SupabaseClient;
let ownerAId: string;
const testUsers: string[] = [];
let orderA: { id: string; token: string };
const trackingKey = `MBAN${Date.now()}`;

afterAll(async () => {
  await admin.from('restaurants').delete().eq('id', ridB);
  for (const id of testUsers) await admin.auth.admin.deleteUser(id);
});

beforeAll(async () => {
  ridA = await demoId();
  await openAllDay(ridA);

  // Segundo restaurante, aislado del primero.
  const slug = `prueba-${randomUUID().slice(0, 6)}`;
  const { data: b, error } = await admin.from('restaurants').insert({ slug, name: 'Restaurante B' }).select('id').single();
  if (error) throw error;
  ridB = b.id;
  await admin.from('subscriptions').insert({ restaurant_id: ridB, plan_id: 'basico' });

  const oA = await userClient('owner-a');
  const sA = await userClient('staff-a');
  const oB = await userClient('owner-b');
  const sup = await userClient('super');
  testUsers.push(oA.id, sA.id, oB.id, sup.id);
  ownerA = oA.db; staffA = sA.db; ownerB = oB.db; superadmin = sup.db; ownerAId = oA.id;
  await admin.from('restaurant_users').insert([
    { restaurant_id: ridA, user_id: oA.id, role: 'owner' },
    { restaurant_id: ridA, user_id: sA.id, role: 'staff' },
    { restaurant_id: ridB, user_id: oB.id, role: 'owner' },
  ]);
  await admin.from('profiles').update({ platform_role: 'superadmin' }).eq('id', sup.id);

  const agua = await product(ridA, 'Malteada');
  const r = await callFunction('create-order', {
    restaurant_slug: 'burger-steak', idempotency_key: randomUUID(), fulfillment: 'pickup', payment_method: 'transfer',
    customer: { name: 'Cliente Seguridad', phone: randomPhone() },
    items: [{ product_id: agua.id, quantity: 5, option_value_ids: defaults(agua) }],
  });
  const { data: o } = await admin.from('orders').select('id').eq('public_token', r.body.public_token).single();
  orderA = { id: o!.id, token: r.body.public_token };
});

describe('público (sin sesión)', () => {
  it('lee el menú de restaurantes activos', async () => {
    const { data } = await anon().from('products').select('id').eq('restaurant_id', ridA);
    expect(data!.length).toBeGreaterThan(5);
  });
  it.each(['orders', 'payments', 'coupons', 'restaurant_bank_accounts', 'profiles', 'restaurant_users', 'subscriptions', 'audit_log'])(
    'no puede leer %s', async (table) => {
      const { data, error } = await anon().from(table).select('*').limit(1);
      expect(error ?? (data && data.length === 0 ? 'vacío' : null)).toBeTruthy();
    });
  it('no puede crear pedidos directo en la tabla ni con la función interna', async () => {
    const { error } = await anon().from('orders').insert({ restaurant_id: ridA });
    expect(error).toBeTruthy();
    const { error: e2 } = await anon().rpc('create_order_internal', { p: {} });
    expect(e2).toBeTruthy();
  });
  it('no puede registrarse por su cuenta (las cuentas las crea CraftCode)', async () => {
    const { error } = await anon().auth.signUp({ email: `intruso-${randomUUID().slice(0, 6)}@test.foodflow.local`, password: 'contraseña-larga-123' });
    expect(error).toBeTruthy();
  });
  it('no ve restaurantes suspendidos', async () => {
    await admin.from('restaurants').update({ status: 'suspended' }).eq('id', ridB);
    const { data } = await anon().from('restaurants').select('id').eq('id', ridB);
    await admin.from('restaurants').update({ status: 'active' }).eq('id', ridB);
    expect(data).toEqual([]);
  });
});

describe('aislamiento entre restaurantes', () => {
  it('el dueño de B no ve pedidos, cuenta ni cupones de A', async () => {
    for (const t of ['orders', 'payments', 'restaurant_bank_accounts', 'coupons']) {
      const { data } = await ownerB.from(t).select('*').eq('restaurant_id', ridA);
      expect(data, t).toEqual([]);
    }
  });
  it('el dueño de B no puede modificar el menú de A', async () => {
    const { data } = await ownerB.from('products').update({ base_price: 1 }).eq('restaurant_id', ridA).select('id');
    expect(data).toEqual([]);
    const { error } = await ownerB.from('products').insert({ restaurant_id: ridA, name: 'Intruso', base_price: 1 });
    expect(error).toBeTruthy();
  });
  it('el dueño de B no puede operar pedidos de A', async () => {
    const { error } = await ownerB.rpc('update_order_status', { p_order_id: orderA.id, p_status: 'accepted' });
    expect(error?.hint).toBe('NOT_FOUND');
    const { error: e2 } = await ownerB.rpc('review_payment', { p_order_id: orderA.id, p_status: 'approved' });
    expect(e2?.hint).toBe('NOT_FOUND');
  });
  it('el dueño de B no puede subir fotos a la carpeta de A', async () => {
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' });
    const { error } = await ownerB.storage.from('menu-images').upload(`${ridA}/intruso.png`, png);
    expect(error).toBeTruthy();
    const { error: ok } = await ownerB.storage.from('menu-images').upload(`${ridB}/logo-${randomUUID()}.png`, png);
    expect(ok).toBeNull();
  });
});

describe('roles dentro del restaurante', () => {
  it('el empleado ve pedidos pero no edita el menú', async () => {
    const { data } = await staffA.from('orders').select('id').eq('id', orderA.id);
    expect(data).toHaveLength(1);
    const { data: upd } = await staffA.from('products').update({ base_price: 1 }).eq('restaurant_id', ridA).select('id');
    expect(upd).toEqual([]);
  });
  it('el empleado sí puede marcar un producto como agotado', async () => {
    const p = await product(ridA, 'Agua fresca');
    expect((await staffA.rpc('set_product_availability', { p_product_id: p.id, p_available: false })).error).toBeNull();
    expect((await staffA.rpc('set_product_availability', { p_product_id: p.id, p_available: true })).error).toBeNull();
  });
  it('nadie escribe directamente en pedidos ni pagos', async () => {
    const { error } = await ownerA.from('orders').update({ total: 0 }).eq('id', orderA.id);
    expect(error).toBeTruthy();
    const { error: e2 } = await ownerA.from('payments').update({ status: 'approved' }).eq('order_id', orderA.id);
    expect(e2).toBeTruthy();
  });
  it('el dueño no puede cambiar su URL, su estado ni volverse superadmin', async () => {
    const { error } = await ownerA.from('restaurants').update({ slug: 'otra-url' }).eq('id', ridA);
    expect(error?.code).toBe('42501');
    const { error: e2 } = await ownerA.from('profiles').update({ platform_role: 'superadmin' }).eq('id', ownerAId);
    expect(e2).toBeTruthy();
  });
  it('el dueño sí puede editar sus ajustes', async () => {
    const { error } = await ownerA.from('restaurants').update({ prep_time_minutes: 30 }).eq('id', ridA);
    expect(error).toBeNull();
  });
});

describe('flujo del pedido con transferencia', () => {
  it('se puede aceptar sin pago, pero no preparar', async () => {
    expect((await staffA.rpc('update_order_status', { p_order_id: orderA.id, p_status: 'accepted' })).error).toBeNull();
    const { error } = await staffA.rpc('update_order_status', { p_order_id: orderA.id, p_status: 'preparing' });
    expect(error?.hint).toBe('PAYMENT_REQUIRED');
  });
  it('no permite saltar pasos', async () => {
    const { error } = await staffA.rpc('update_order_status', { p_order_id: orderA.id, p_status: 'delivered' });
    expect(error?.hint).toBe('INVALID_TRANSITION');
  });
  it('rechazar exige motivo; confirmar habilita la preparación', async () => {
    const { error } = await staffA.rpc('review_payment', { p_order_id: orderA.id, p_status: 'rejected' });
    expect(error?.hint).toBe('REASON_REQUIRED');
    const ok = await staffA.rpc('review_payment', { p_order_id: orderA.id, p_status: 'approved', p_tracking_key: trackingKey });
    expect(ok.error).toBeNull();
    for (const s of ['preparing', 'ready', 'delivered']) {
      const r = await staffA.rpc('update_order_status', { p_order_id: orderA.id, p_status: s });
      expect(r.error, s).toBeNull();
    }
    const { data } = await anon().rpc('get_order_tracking', { p_token: orderA.token });
    expect(data.status).toBe('delivered');
    expect(data.payment_status).toBe('approved');
    expect(data.bank).toBeNull();
    expect(data.history.map((h: { status: string }) => h.status)).toEqual(['received', 'accepted', 'preparing', 'ready', 'delivered']);
  });
  it('una clave de rastreo no puede pagar dos pedidos', async () => {
    const agua = await product(ridA, 'Malteada');
    const r = await callFunction('create-order', {
      restaurant_slug: 'burger-steak', idempotency_key: randomUUID(), fulfillment: 'pickup', payment_method: 'transfer',
      customer: { name: 'Otro', phone: randomPhone() }, items: [{ product_id: agua.id, quantity: 3, option_value_ids: defaults(agua) }],
    });
    const { data: o } = await admin.from('orders').select('id').eq('public_token', r.body.public_token).single();
    const { error } = await staffA.rpc('review_payment', { p_order_id: o!.id, p_status: 'approved', p_tracking_key: trackingKey });
    expect(error?.hint).toBe('TRACKING_KEY_USED');
  });
  it('solo un administrador registra reembolsos', async () => {
    const { error } = await staffA.rpc('review_payment', { p_order_id: orderA.id, p_status: 'refunded', p_note: 'x' });
    expect(error?.code).toBe('42501');
    expect((await ownerA.rpc('review_payment', { p_order_id: orderA.id, p_status: 'refunded', p_note: 'Devolución' })).error).toBeNull();
  });
});

describe('estadísticas y superadmin', () => {
  it('el restaurante ve sus estadísticas, no las de otro', async () => {
    const from = new Date(Date.now() - 86400000).toISOString();
    const to = new Date(Date.now() + 86400000).toISOString();
    const { data } = await ownerA.rpc('restaurant_stats', { p_restaurant_id: ridA, p_from: from, p_to: to });
    expect(data.orders).toBeGreaterThan(0);
    expect(data.top_products.length).toBeGreaterThan(0);
    const { error } = await ownerB.rpc('restaurant_stats', { p_restaurant_id: ridA, p_from: from, p_to: to });
    expect(error).toBeTruthy();
  });
  it('solo CraftCode consulta la plataforma y suspende restaurantes', async () => {
    const range = { p_from: new Date(0).toISOString(), p_to: new Date(Date.now() + 86400000).toISOString() };
    expect((await ownerA.rpc('platform_stats', range)).error).toBeTruthy();
    const { data } = await superadmin.rpc('platform_stats', range);
    expect(data.restaurants_active).toBeGreaterThanOrEqual(2);
    expect((await superadmin.from('restaurants').update({ status: 'suspended' }).eq('id', ridB)).error).toBeNull();
    expect((await superadmin.from('restaurants').update({ status: 'active' }).eq('id', ridB)).error).toBeNull();
  });
  it('el único dueño no puede quitarse a sí mismo', async () => {
    const { data: me } = await ownerB.auth.getUser();
    const { error } = await ownerB.from('restaurant_users').delete().eq('restaurant_id', ridB).eq('user_id', me.user!.id);
    expect(error?.hint).toBe('LAST_OWNER');
  });
});

describe('manage-users (cuentas)', () => {
  const call = async (db: SupabaseClient, body: unknown) => {
    const { data } = await db.auth.getSession();
    const res = await fetch(fnUrl('manage-users'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: env.ANON_KEY, Authorization: `Bearer ${data.session!.access_token}` },
      body: JSON.stringify(body),
    });
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };

  it('el dueño agrega un empleado con cuenta nueva', async () => {
    const r = await call(ownerB, { action: 'add_member', restaurant_id: ridB, email: `emp-${randomUUID().slice(0, 6)}@test.foodflow.local`, full_name: 'Empleado Nuevo', password: 'clave-segura-123', role: 'staff' });
    expect(r.status).toBe(200);
    expect(r.body.created).toBe(true);
    testUsers.push(r.body.user_id);
  });
  it('un empleado no puede agregar gente', async () => {
    const r = await call(staffA, { action: 'add_member', restaurant_id: ridA, email: 'x@test.foodflow.local', full_name: 'Intruso', password: 'clave-segura-123', role: 'admin' });
    expect(r.status).toBe(403);
  });
  it('el dueño de B no puede agregar gente a A', async () => {
    const r = await call(ownerB, { action: 'add_member', restaurant_id: ridA, email: 'y@test.foodflow.local', full_name: 'Intruso', password: 'clave-segura-123', role: 'staff' });
    expect(r.status).toBe(403);
  });
  it('solo CraftCode registra restaurantes', async () => {
    const body = { action: 'create_restaurant', name: 'Nuevo', slug: `nuevo-${randomUUID().slice(0, 6)}`, plan_id: 'basico', owner: { email: `due-${randomUUID().slice(0, 6)}@test.foodflow.local`, full_name: 'Dueña', password: 'clave-segura-123' } };
    expect((await call(ownerA, body)).status).toBe(403);
    const r = await call(superadmin, body);
    expect(r.status).toBe(201);
    await admin.from('restaurants').delete().eq('id', r.body.restaurant_id);
    const { data } = await admin.from('profiles').select('id').eq('full_name', 'Dueña');
    for (const u of data ?? []) testUsers.push(u.id);
  });
  it('rechaza peticiones sin sesión', async () => {
    const res = await fetch(fnUrl('manage-users'), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: env.ANON_KEY }, body: '{}' });
    expect(res.status).toBe(401);
  });
});
