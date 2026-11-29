import type { SupabaseClient } from '@supabase/supabase-js';
import type { Coupon, MenuProduct, OpeningHours, OrderSettings } from './domain/index.ts';

const PRODUCT_SELECT = `
  id, category_id, name, description, base_price, image_url, is_active, is_available, sort_order, promo_quantity, promo_price,
  product_options ( id, name, kind, min_select, max_select, sort_order,
    product_option_values ( id, name, price_delta, is_default, is_available, sort_order ) )`;

type Row = Record<string, unknown> & {
  product_options?: Array<Record<string, unknown> & { product_option_values?: Record<string, unknown>[] }>;
};

/** Convierte filas de Supabase al tipo de dominio que usa el motor de precios. */
export function toMenuProduct(row: Row): MenuProduct {
  return {
    id: row.id as string,
    category_id: (row.category_id as string | null) ?? null,
    name: row.name as string,
    description: (row.description as string | null) ?? null,
    base_price: row.base_price as number,
    image_url: (row.image_url as string | null) ?? null,
    is_active: row.is_active as boolean,
    is_available: row.is_available as boolean,
    sort_order: row.sort_order as number,
    promo: row.promo_quantity && row.promo_price
      ? { quantity: row.promo_quantity as number, price: row.promo_price as number }
      : null,
    options: (row.product_options ?? []).map((g) => ({
      id: g.id as string,
      name: g.name as string,
      kind: g.kind as MenuProduct['options'][number]['kind'],
      min_select: g.min_select as number,
      max_select: g.max_select as number,
      sort_order: g.sort_order as number,
      values: (g.product_option_values ?? []).map((v) => ({
        id: v.id as string,
        name: v.name as string,
        price_delta: v.price_delta as number,
        is_default: v.is_default as boolean,
        is_available: v.is_available as boolean,
        sort_order: v.sort_order as number,
      })),
    })),
  };
}

export interface RestaurantRow extends OrderSettings {
  id: string;
  slug: string;
  name: string;
  status: 'active' | 'suspended';
  timezone: string;
  accepting_orders: boolean;
}

export async function loadRestaurant(db: SupabaseClient, slug: string) {
  const { data, error } = await db
    .from('restaurants')
    .select('id, slug, name, status, timezone, accepting_orders, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from, min_order_amount')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data as RestaurantRow | null;
}

export async function loadHours(db: SupabaseClient, restaurantId: string): Promise<OpeningHours[]> {
  const { data, error } = await db.from('restaurant_hours').select('weekday, opens_at, closes_at').eq('restaurant_id', restaurantId);
  if (error) throw error;
  return (data ?? []) as OpeningHours[];
}

export async function loadProducts(db: SupabaseClient, restaurantId: string, ids: string[]): Promise<MenuProduct[]> {
  const { data, error } = await db.from('products').select(PRODUCT_SELECT).eq('restaurant_id', restaurantId).in('id', ids);
  if (error) throw error;
  return (data as Row[]).map(toMenuProduct);
}

export async function loadCoupon(db: SupabaseClient, restaurantId: string, code: string) {
  const { data, error } = await db
    .from('coupons')
    .select('id, code, type, value, min_subtotal, max_discount, starts_at, ends_at, max_uses, uses_count, is_active')
    .eq('restaurant_id', restaurantId)
    .eq('code', code)
    .maybeSingle();
  if (error) throw error;
  return data as (Coupon & { id: string }) | null;
}
