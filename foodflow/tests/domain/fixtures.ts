import type { Coupon, MenuProduct, OrderSettings } from '@shared/types.ts';

export const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const burger: MenuProduct = {
  id: uuid(1),
  category_id: uuid(100),
  name: 'Hamburguesa clásica',
  description: null,
  base_price: 12000,
  image_url: null,
  is_active: true,
  is_available: true,
  sort_order: 0,
  options: [
    {
      id: uuid(10), name: 'Tamaño', kind: 'size', min_select: 1, max_select: 1, sort_order: 0,
      values: [
        { id: uuid(11), name: 'Sencilla', price_delta: 0, is_default: true, is_available: true, sort_order: 0 },
        { id: uuid(12), name: 'Doble', price_delta: 4500, is_default: false, is_available: true, sort_order: 1 },
      ],
    },
    {
      id: uuid(20), name: 'Ingredientes', kind: 'ingredients', min_select: 0, max_select: 3, sort_order: 1,
      values: [
        { id: uuid(21), name: 'Cebolla', price_delta: 0, is_default: true, is_available: true, sort_order: 0 },
        { id: uuid(22), name: 'Jitomate', price_delta: 0, is_default: true, is_available: true, sort_order: 1 },
        { id: uuid(23), name: 'Pepinillos', price_delta: 0, is_default: true, is_available: true, sort_order: 2 },
      ],
    },
    {
      id: uuid(30), name: 'Extras', kind: 'extras', min_select: 0, max_select: 2, sort_order: 2,
      values: [
        { id: uuid(31), name: 'Tocino', price_delta: 2000, is_default: false, is_available: true, sort_order: 0 },
        { id: uuid(32), name: 'Queso extra', price_delta: 1500, is_default: false, is_available: true, sort_order: 1 },
        { id: uuid(33), name: 'Aguacate', price_delta: 2500, is_default: false, is_available: false, sort_order: 2 },
      ],
    },
  ],
};

export const soda: MenuProduct = {
  id: uuid(2), category_id: uuid(101), name: 'Agua de horchata', description: null,
  base_price: 4000, image_url: null, is_active: true, is_available: true, sort_order: 1, options: [],
};

export const settings: OrderSettings = {
  pickup_enabled: true,
  delivery_enabled: true,
  delivery_fee: 3500,
  free_delivery_from: 50000,
  min_order_amount: 0,
};

export const coupon = (over: Partial<Coupon> = {}): Coupon => ({
  code: 'BIENVENIDA', type: 'percent', value: 10, min_subtotal: 0, max_discount: null,
  starts_at: null, ends_at: null, max_uses: null, uses_count: 0, is_active: true, ...over,
});
