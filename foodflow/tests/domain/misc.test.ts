import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoney } from '@shared/money.ts';
import { canTransition, nextStatus } from '@shared/orderStatus.ts';
import { blockedByPayment, canChangePaymentStatus, formatClabe, isValidClabe, transferReference } from '@shared/payments.ts';
import { isValidSlug, slugify } from '@shared/slug.ts';
import { checkoutRequestSchema } from '@shared/schemas.ts';
import { uuid } from './fixtures';

describe('dinero', () => {
  it('formatea en pesos mexicanos', () => {
    expect(formatMoney(12550)).toBe('$125.50');
    expect(formatMoney(12000)).toBe('$120');
    expect(formatMoney(125000)).toBe('$1,250');
  });
  it.each([
    ['125', 12500], ['125.5', 12550], ['$1,250.50', 125050], ['0', 0],
    ['-5', null], ['12.345', null], ['abc', null], ['', null],
  ])('parseMoney(%s) = %s', (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });
});

describe('estados del pedido', () => {
  it('avanza un paso a la vez', () => {
    expect(canTransition('received', 'accepted', 'pickup')).toBe(true);
    expect(canTransition('received', 'ready', 'pickup')).toBe(false);
  });
  it('"En camino" solo existe en domicilio', () => {
    expect(nextStatus('ready', 'pickup')).toBe('delivered');
    expect(nextStatus('ready', 'delivery')).toBe('on_the_way');
    expect(canTransition('ready', 'on_the_way', 'pickup')).toBe(false);
  });
  it('se puede cancelar hasta antes de entregar', () => {
    expect(canTransition('preparing', 'cancelled', 'delivery')).toBe(true);
    expect(canTransition('delivered', 'cancelled', 'delivery')).toBe(false);
    expect(canTransition('cancelled', 'accepted', 'delivery')).toBe(false);
  });
});

describe('pagos por transferencia', () => {
  it('se puede aceptar sin pago, pero no preparar', () => {
    expect(blockedByPayment('accepted', 'pending')).toBe(false);
    expect(blockedByPayment('preparing', 'pending')).toBe(true);
    expect(blockedByPayment('preparing', 'approved')).toBe(false);
    expect(blockedByPayment('cancelled', 'pending')).toBe(false);
  });
  it('flujo de estados del pago', () => {
    expect(canChangePaymentStatus('pending', 'approved')).toBe(true);
    expect(canChangePaymentStatus('rejected', 'pending')).toBe(true);
    expect(canChangePaymentStatus('approved', 'pending')).toBe(false);
    expect(canChangePaymentStatus('approved', 'refunded')).toBe(true);
    expect(canChangePaymentStatus('refunded', 'approved')).toBe(false);
  });
  it('valida el dígito verificador de la CLABE', () => {
    expect(isValidClabe('002180012345678906')).toBe(true);
    expect(isValidClabe('012 180 00118359719 8')).toBe(true);
    expect(isValidClabe('002180012345678907')).toBe(false);
    expect(isValidClabe('00218001234567890')).toBe(false);
    expect(isValidClabe('abc')).toBe(false);
  });
  it('formatea CLABE y concepto', () => {
    expect(formatClabe('002180012345678906')).toBe('002 180 01234567890 6');
    expect(transferReference(1042)).toBe('PEDIDO 1042');
  });
});

describe('slugs', () => {
  it('normaliza acentos y símbolos', () => {
    expect(slugify('Taquería El Güero #2')).toBe('taqueria-el-guero-2');
    expect(slugify('  --Café  & Pan-- ')).toBe('cafe-pan');
  });
  it('bloquea rutas reservadas', () => {
    expect(isValidSlug('admin')).toBe(false);
    expect(isValidSlug('la-cocina')).toBe(true);
    expect(isValidSlug('-mal')).toBe(false);
  });
});

describe('checkoutRequestSchema', () => {
  const valid = {
    restaurant_slug: 'la-cocina',
    idempotency_key: uuid(77),
    items: [{ product_id: uuid(1), quantity: 1, option_value_ids: [] }],
    fulfillment: 'pickup',
    payment_method: 'transfer',
    customer: { name: 'Ana', phone: '+52 55 1234 5678' },
  };
  it('acepta un pedido válido y normaliza el teléfono y el cupón', () => {
    const r = checkoutRequestSchema.safeParse({ ...valid, coupon_code: ' bienvenida ' });
    expect(r.success && r.data.customer.phone).toBe('525512345678');
    expect(r.success && r.data.coupon_code).toBe('BIENVENIDA');
  });
  it('exige dirección a domicilio', () => {
    const r = checkoutRequestSchema.safeParse({ ...valid, fulfillment: 'delivery' });
    expect(r.success).toBe(false);
  });
  it('rechaza teléfonos incompletos', () => {
    expect(checkoutRequestSchema.safeParse({ ...valid, customer: { name: 'Ana', phone: '1234' } }).success).toBe(false);
  });
  it('descarta campos de precio enviados por el navegador', () => {
    const r = checkoutRequestSchema.safeParse({ ...valid, total: 1, items: [{ ...valid.items[0], unit_price: 1 }] });
    expect(r.success && 'total' in r.data).toBe(false);
    expect(r.success && 'unit_price' in r.data.items[0]!).toBe(false);
  });
});
