import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { admin, anon, callFunction, defaults, demoId, fnUrl, env, openAllDay, product, randomPhone, valueId } from './setup';

let rid: string;
let burger: Awaited<ReturnType<typeof product>>;
let agua: Awaited<ReturnType<typeof product>>;

beforeAll(async () => {
  rid = await demoId();
  await openAllDay(rid);
  burger = await product(rid, 'Brasa clásica');
  agua = await product(rid, 'Agua fresca');
});

const order = (over: Record<string, unknown> = {}) => ({
  restaurant_slug: 'casa-brasa',
  idempotency_key: randomUUID(),
  fulfillment: 'pickup',
  payment_method: 'transfer',
  customer: { name: 'Cliente Prueba', phone: randomPhone() },
  items: [
    { product_id: burger.id, quantity: 2, option_value_ids: [...defaults(burger).filter((id) => id !== valueId(burger, 'Tamaño', 'Sencilla')), valueId(burger, 'Tamaño', 'Doble carne'), valueId(burger, 'Extras', 'Tocino')] },
    { product_id: agua.id, quantity: 1, option_value_ids: defaults(agua) },
  ],
  ...over,
});

describe('create-order', () => {
  it('crea el pedido con precios del servidor', async () => {
    const r = await callFunction('create-order', order());
    expect(r.status).toBe(201);
    // (149 + 45 + 20) × 2 + 35 = 463
    expect(r.body.total).toBe(46300);
    expect(r.body.order_number).toBeGreaterThan(1000);

    const { data: o } = await admin.from('orders').select('*, order_items(*, order_item_options(*)), payments(*)').eq('public_token', r.body.public_token).single();
    expect(o.subtotal).toBe(46300);
    expect(o.status).toBe('received');
    expect(o.payment_status).toBe('pending');
    const item = o.order_items.find((i: { product_name: string }) => i.product_name === 'Brasa clásica');
    expect(item.unit_price).toBe(21400);
    expect(item.order_item_options.map((x: { value_name: string }) => x.value_name)).toContain('Doble carne');
    const pay = Array.isArray(o.payments) ? o.payments[0] : o.payments;
    expect(pay.reference).toBe(`PEDIDO ${o.order_number}`);
  });

  it('ignora precios manipulados por el navegador', async () => {
    const body = order();
    (body.items as Array<Record<string, unknown>>)[0]!.unit_price = 1;
    Object.assign(body, { total: 1, subtotal: 1 });
    const r = await callFunction('create-order', body);
    expect(r.body.total).toBe(46300);
  });

  it('es idempotente: un reintento no duplica el pedido', async () => {
    const body = order();
    const [a, b] = await Promise.all([callFunction('create-order', body), callFunction('create-order', body)]);
    expect(a.body.order_number).toBe(b.body.order_number);
    expect([a.body.created, b.body.created].filter(Boolean)).toHaveLength(1);
    const { count } = await admin.from('orders').select('id', { count: 'exact', head: true }).eq('idempotency_key', body.idempotency_key);
    expect(count).toBe(1);
  });

  it('aplica cupones y envío a domicilio', async () => {
    const r = await callFunction('create-order', order({
      fulfillment: 'delivery',
      coupon_code: 'bienvenida',
      address: { street: 'Calle 1 #23', neighborhood: 'Centro', references: 'Portón negro' },
    }));
    expect(r.status).toBe(201);
    // subtotal 463 ≥ 400 → envío gratis; 10 % con tope de $50 → -46.30
    expect(r.body.total).toBe(46300 - 4630);
  });

  it.each([
    ['opción de otro producto', () => order({ items: [{ product_id: agua.id, quantity: 1, option_value_ids: [valueId(burger, 'Extras', 'Tocino')] }] }), 422, 'OPTION_NOT_FOUND'],
    ['falta un grupo obligatorio', () => order({ items: [{ product_id: burger.id, quantity: 1, option_value_ids: [] }] }), 422, 'OPTION_MIN'],
    ['producto inexistente', () => order({ items: [{ product_id: randomUUID(), quantity: 1, option_value_ids: [] }] }), 422, 'PRODUCT_NOT_FOUND'],
    ['domicilio sin dirección', () => order({ fulfillment: 'delivery' }), 400, 'VALIDATION'],
    ['cupón inexistente', () => order({ coupon_code: 'NOEXISTE' }), 422, 'COUPON_NOT_FOUND'],
    ['restaurante inexistente', () => order({ restaurant_slug: 'no-existe' }), 404, 'RESTAURANT_UNAVAILABLE'],
  ])('rechaza: %s', async (_label, make, status, code) => {
    const r = await callFunction('create-order', make());
    expect(r.status).toBe(status);
    expect(r.body.error.code).toBe(code);
  });

  it('rechaza pedidos si el restaurante pausó pedidos', async () => {
    await admin.from('restaurants').update({ accepting_orders: false }).eq('id', rid);
    const r = await callFunction('create-order', order());
    await admin.from('restaurants').update({ accepting_orders: true }).eq('id', rid);
    expect(r.body.error.code).toBe('NOT_ACCEPTING');
  });

  it('frena el abuso: máximo 5 pedidos por teléfono en 10 minutos', async () => {
    const phone = randomPhone();
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await callFunction('create-order', order({ customer: { name: 'Spam', phone } })));
    expect(results.slice(0, 5).every((r) => r.status === 201)).toBe(true);
    expect(results[5]!.status).toBe(429);
  });
});

describe('seguimiento y comprobante', () => {
  it('el cliente ve su pedido y la cuenta para transferir solo con su token', async () => {
    const created = await callFunction('create-order', order());
    const { data } = await anon().rpc('get_order_tracking', { p_token: created.body.public_token });
    expect(data.status).toBe('received');
    expect(data.bank.clabe).toBe('999180000000000002');
    expect(data.items).toHaveLength(2);
    const { data: none } = await anon().rpc('get_order_tracking', { p_token: randomUUID() });
    expect(none).toBeNull();
  });

  it('acepta un comprobante PNG y rechaza archivos que no son imagen ni PDF', async () => {
    const created = await callFunction('create-order', order());
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

    const send = async (bytes: Buffer, name: string, type: string) => {
      const form = new FormData();
      form.set('token', created.body.public_token);
      form.set('file', new Blob([new Uint8Array(bytes)], { type }), name);
      const res = await fetch(fnUrl('payment-proof'), { method: 'POST', headers: { apikey: env.ANON_KEY }, body: form });
      return { status: res.status, body: await res.json() };
    };

    // Un HTML renombrado a .png no pasa: se valida por contenido.
    expect((await send(Buffer.from('<html>hola</html>'), 'falso.png', 'image/png')).status).toBe(415);
    expect((await send(png, 'comprobante.png', 'image/png')).status).toBe(200);

    const { data } = await anon().rpc('get_order_tracking', { p_token: created.body.public_token });
    expect(data.payment.proof_uploaded).toBe(true);
    expect(data.payment_status).toBe('pending');
  });
});
