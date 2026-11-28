import { describe, expect, it } from 'vitest';
import { computeOrder, defaultSelection, priceLine } from '@shared/pricing.ts';
import { burger, coupon, settings, soda, uuid } from './fixtures';

const products = [burger, soda];
const base = { products, settings, fulfillment: 'pickup' as const };

describe('priceLine', () => {
  it('suma tamaño y extras al precio base', () => {
    const r = priceLine(burger, { product_id: burger.id, quantity: 2, option_value_ids: [uuid(12), uuid(21), uuid(22), uuid(23), uuid(31)] });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.unit_price).toBe(12000 + 4500 + 2000);
    expect(r.value.line_total).toBe(18500 * 2);
    expect(r.value.removed_ingredients).toEqual([]);
  });

  it('registra los ingredientes que el cliente quitó', () => {
    const r = priceLine(burger, { product_id: burger.id, quantity: 1, option_value_ids: [uuid(11), uuid(22)] });
    expect(r.ok && r.value.removed_ingredients).toEqual(['Cebolla', 'Pepinillos']);
  });

  it('exige elegir un tamaño', () => {
    const r = priceLine(burger, { product_id: burger.id, quantity: 1, option_value_ids: [] });
    expect(!r.ok && r.error.code).toBe('OPTION_MIN');
  });

  it('respeta el máximo de un grupo', () => {
    const r = priceLine(burger, { product_id: burger.id, quantity: 1, option_value_ids: [uuid(11), uuid(12)] });
    expect(!r.ok && r.error.code).toBe('OPTION_MAX');
  });

  it('rechaza opciones agotadas', () => {
    const r = priceLine(burger, { product_id: burger.id, quantity: 1, option_value_ids: [uuid(11), uuid(33)] });
    expect(!r.ok && r.error.code).toBe('OPTION_UNAVAILABLE');
  });

  it('rechaza opciones de otro producto', () => {
    const r = priceLine(soda, { product_id: soda.id, quantity: 1, option_value_ids: [uuid(31)] });
    expect(!r.ok && r.error.code).toBe('OPTION_NOT_FOUND');
  });

  it('rechaza opciones repetidas (no se puede cobrar doble ni sumar gratis)', () => {
    const r = priceLine(burger, { product_id: burger.id, quantity: 1, option_value_ids: [uuid(11), uuid(31), uuid(31)] });
    expect(!r.ok && r.error.code).toBe('OPTION_DUPLICATED');
  });

  it.each([0, -1, 1.5, 51, Number.NaN])('rechaza la cantidad %s', (quantity) => {
    const r = priceLine(soda, { product_id: soda.id, quantity, option_value_ids: [] });
    expect(!r.ok && r.error.code).toBe('INVALID_QUANTITY');
  });

  it('rechaza productos agotados o inactivos', () => {
    expect(priceLine({ ...soda, is_available: false }, { product_id: soda.id, quantity: 1, option_value_ids: [] }).ok).toBe(false);
    expect(priceLine({ ...soda, is_active: false }, { product_id: soda.id, quantity: 1, option_value_ids: [] }).ok).toBe(false);
    expect(priceLine(undefined, { product_id: uuid(999), quantity: 1, option_value_ids: [] }).ok).toBe(false);
  });
});

describe('defaultSelection', () => {
  it('preselecciona valores por defecto disponibles', () => {
    expect(defaultSelection(burger).sort()).toEqual([uuid(11), uuid(21), uuid(22), uuid(23)].sort());
  });
  it('la selección por defecto siempre es válida', () => {
    const r = priceLine(burger, { product_id: burger.id, quantity: 1, option_value_ids: defaultSelection(burger) });
    expect(r.ok).toBe(true);
  });
});

describe('computeOrder', () => {
  const items = [
    { product_id: burger.id, quantity: 1, option_value_ids: [uuid(11)] },
    { product_id: soda.id, quantity: 2, option_value_ids: [] },
  ];

  it('calcula subtotal y total para recoger', () => {
    const r = computeOrder({ ...base, items });
    expect(r.ok && r.value).toMatchObject({ subtotal: 20000, delivery_fee: 0, discount: 0, total: 20000, item_count: 3 });
  });

  it('cobra envío a domicilio y lo regala desde el umbral', () => {
    const r1 = computeOrder({ ...base, fulfillment: 'delivery', items });
    expect(r1.ok && r1.value.total).toBe(23500);
    const r2 = computeOrder({ ...base, fulfillment: 'delivery', items: [{ ...items[1]!, quantity: 13 }] });
    expect(r2.ok && r2.value.delivery_fee).toBe(0);
  });

  it('ignora cualquier precio que no venga del menú', () => {
    const tampered = [{ ...items[0]!, unit_price: 1, price: 1 } as never];
    const r = computeOrder({ ...base, items: tampered });
    expect(r.ok && r.value.subtotal).toBe(12000);
  });

  it('aplica el pedido mínimo', () => {
    const r = computeOrder({ ...base, settings: { ...settings, min_order_amount: 30000 }, items });
    expect(!r.ok && r.error.code).toBe('MIN_ORDER');
  });

  it('rechaza un tipo de entrega deshabilitado', () => {
    const r = computeOrder({ ...base, settings: { ...settings, delivery_enabled: false }, fulfillment: 'delivery', items });
    expect(!r.ok && r.error.code).toBe('FULFILLMENT_UNAVAILABLE');
  });

  it('rechaza un carrito vacío', () => {
    expect(computeOrder({ ...base, items: [] }).ok).toBe(false);
  });

  describe('cupones', () => {
    const now = new Date('2026-06-01T12:00:00Z');
    it('porcentaje con tope', () => {
      const r = computeOrder({ ...base, items, now, coupon: coupon({ value: 50, max_discount: 5000 }) });
      expect(r.ok && r.value).toMatchObject({ discount: 5000, total: 15000, coupon_code: 'BIENVENIDA' });
    });
    it('monto fijo nunca supera el subtotal', () => {
      const r = computeOrder({ ...base, items, now, coupon: coupon({ type: 'fixed', value: 999999 }) });
      expect(r.ok && r.value.total).toBe(0);
    });
    it('envío gratis solo en domicilio', () => {
      const c = coupon({ type: 'free_delivery', value: 0 });
      const r1 = computeOrder({ ...base, fulfillment: 'delivery', items, now, coupon: c });
      expect(r1.ok && r1.value).toMatchObject({ discount: 3500, total: 20000 });
      const r2 = computeOrder({ ...base, items, now, coupon: c });
      expect(!r2.ok && r2.error.code).toBe('COUPON_NOT_APPLICABLE');
    });
    it.each([
      [{ is_active: false }, 'COUPON_INACTIVE'],
      [{ starts_at: '2026-07-01T00:00:00Z' }, 'COUPON_NOT_STARTED'],
      [{ ends_at: '2026-05-01T00:00:00Z' }, 'COUPON_EXPIRED'],
      [{ max_uses: 5, uses_count: 5 }, 'COUPON_EXHAUSTED'],
      [{ min_subtotal: 100000 }, 'COUPON_MIN_SUBTOTAL'],
    ] as const)('rechaza %o con %s', (over, code) => {
      const r = computeOrder({ ...base, items, now, coupon: coupon(over) });
      expect(!r.ok && r.error.code).toBe(code);
    });
  });
});
