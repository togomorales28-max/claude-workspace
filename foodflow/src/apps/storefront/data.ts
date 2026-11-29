import type { Coupon, MenuProduct, OpeningHours, OrderSettings, OrderStatus, PaymentStatus, FulfillmentType } from '@shared/types.ts';
import type { CheckoutRequest } from '@shared/schemas.ts';
import { getSupabase } from '@/lib/supabase';
import { callFunction } from '@/lib/api';

export interface StoreRestaurant extends OrderSettings {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  brand_color: string;
  phone: string | null;
  whatsapp: string | null;
  address_line: string | null;
  city: string | null;
  timezone: string;
  currency: string;
  accepting_orders: boolean;
  prep_time_minutes: number;
  delivery_time_minutes: number;
  delivery_area_note: string | null;
}

export interface StoreCategory {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface StoreProduct extends MenuProduct {
  is_featured: boolean;
}

export interface StoreData {
  restaurant: StoreRestaurant;
  hours: OpeningHours[];
  categories: StoreCategory[];
  products: StoreProduct[];
}

const RESTAURANT_COLUMNS =
  'id, slug, name, description, logo_url, cover_url, brand_color, phone, whatsapp, address_line, city, timezone, currency, ' +
  'accepting_orders, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from, min_order_amount, ' +
  'prep_time_minutes, delivery_time_minutes, delivery_area_note';

const PRODUCT_COLUMNS =
  'id, category_id, name, description, base_price, image_url, is_active, is_available, is_featured, sort_order, promo_quantity, promo_price, ' +
  'product_options ( id, name, kind, min_select, max_select, sort_order, ' +
  'product_option_values ( id, name, price_delta, is_default, is_available, sort_order ) )';

type ProductRow = Omit<StoreProduct, 'options' | 'promo'> & {
  promo_quantity: number | null;
  promo_price: number | null;
  product_options: Array<Omit<MenuProduct['options'][number], 'values'> & { product_option_values: MenuProduct['options'][number]['values'] }>;
};

export function toStoreProduct(row: ProductRow): StoreProduct {
  const { product_options, promo_quantity, promo_price, ...rest } = row;
  return {
    ...rest,
    promo: promo_quantity && promo_price ? { quantity: promo_quantity, price: promo_price } : null,
    options: (product_options ?? [])
      .map(({ product_option_values, ...g }) => ({
        ...g,
        values: [...(product_option_values ?? [])].sort((a, b) => a.sort_order - b.sort_order),
      }))
      .sort((a, b) => a.sort_order - b.sort_order),
  };
}

export class StoreNotFound extends Error {}

export async function loadStore(slug: string): Promise<StoreData> {
  const db = getSupabase();
  const { data: restaurant, error } = await db.from('restaurants').select(RESTAURANT_COLUMNS).eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!restaurant) throw new StoreNotFound();
  const r = restaurant as unknown as StoreRestaurant;

  const [hours, categories, products] = await Promise.all([
    db.from('restaurant_hours').select('weekday, opens_at, closes_at').eq('restaurant_id', r.id),
    db.from('categories').select('id, name, description, sort_order').eq('restaurant_id', r.id).eq('is_active', true).order('sort_order'),
    db.from('products').select(PRODUCT_COLUMNS).eq('restaurant_id', r.id).eq('is_active', true).order('sort_order'),
  ]);
  for (const res of [hours, categories, products]) if (res.error) throw res.error;

  return {
    restaurant: r,
    hours: (hours.data ?? []) as OpeningHours[],
    categories: (categories.data ?? []) as StoreCategory[],
    products: ((products.data ?? []) as unknown as ProductRow[]).map(toStoreProduct),
  };
}

export async function checkCoupon(slug: string, code: string): Promise<Coupon | null> {
  const { data, error } = await getSupabase().rpc('check_coupon', { p_slug: slug, p_code: code });
  if (error) throw error;
  return (data as Coupon | null) ?? null;
}

export interface CreatedOrder {
  order_number: number;
  public_token: string;
  total: number;
  created: boolean;
}

export function createOrder(body: CheckoutRequest): Promise<CreatedOrder> {
  return callFunction<CreatedOrder>('create-order', { body: JSON.stringify(body) });
}

export function uploadProof(token: string, file: File): Promise<{ ok: true }> {
  const form = new FormData();
  form.set('token', token);
  form.set('file', file);
  return callFunction('payment-proof', { body: form, json: false });
}

export interface Tracking {
  order_number: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  fulfillment: FulfillmentType;
  customer_name: string;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  coupon_code: string | null;
  cancel_reason: string | null;
  created_at: string;
  restaurant: { name: string; slug: string; logo_url: string | null; brand_color: string; phone: string | null; whatsapp: string | null; prep_time_minutes: number; delivery_time_minutes: number };
  payment: { reference: string; amount: number; proof_uploaded: boolean; proof_uploaded_at: string | null; rejection_reason: string | null };
  bank: { bank_name: string; account_holder: string; clabe: string; instructions: string | null } | null;
  items: Array<{ name: string; quantity: number; unit_price: number; promo_discount: number; promo_label: string | null; line_total: number; notes: string | null; options: Array<{ group: string; value: string; price_delta: number }> }>;
  history: Array<{ status: OrderStatus; at: string }>;
}

export async function getTracking(token: string): Promise<Tracking | null> {
  const { data, error } = await getSupabase().rpc('get_order_tracking', { p_token: token });
  if (error) throw error;
  return (data as Tracking | null) ?? null;
}
