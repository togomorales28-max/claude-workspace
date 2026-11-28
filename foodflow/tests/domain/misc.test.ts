import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoney } from '@shared/money.ts';
import { canTransition, nextStatus, requiresApprovedPayment } from '@shared/orderStatus.ts';
import { mapMercadoPagoStatus, shouldApplyPaymentStatus } from '@shared/payments.ts';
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
  it('el pago en línea debe estar aprobado para avanzar', () => {
    expect(requiresApprovedPayment('mercado_pago', 'accepted')).toBe(true);
    expect(requiresApprovedPayment('mercado_pago', 'cancelled')).toBe(false);
    expect(requiresApprovedPayment('cash', 'accepted')).toBe(false);
  });
});

describe('pagos', () => {
  it.each([
    ['approved', 'approved'], ['in_process', 'pending'], ['authorized', 'pending'], ['rejected', 'rejected'],
    ['cancelled', 'cancelled'], ['refunded', 'refunded'], ['charged_back', 'refunded'], ['algo_nuevo', 'pending'],
  ] as const)('MP %s → %s', (mp, ours) => {
    expect(mapMercadoPagoStatus(mp)).toBe(ours);
  });
  it('un webhook atrasado no regresa un pago aprobado a pendiente', () => {
    expect(shouldApplyPaymentStatus('approved', 'pending')).toBe(false);
    expect(shouldApplyPaymentStatus('approved', 'refunded')).toBe(true);
    expect(shouldApplyPaymentStatus('pending', 'approved')).toBe(true);
    expect(shouldApplyPaymentStatus('rejected', 'approved')).toBe(true);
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
    payment_method: 'cash',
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
