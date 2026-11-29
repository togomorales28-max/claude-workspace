import type { OptionKind } from '@shared/types.ts';
import { getSupabase } from '@/lib/supabase';
import { prepareImage } from '@/lib/image';
import { toStoreProduct, type StoreProduct } from '@/apps/storefront/data';

export interface AdminCategory {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
}

export type AdminProduct = StoreProduct;

export interface OptionDraft {
  id?: string;
  name: string;
  kind: OptionKind;
  min_select: number;
  max_select: number;
  values: Array<{ key?: string; name: string; price_delta: number; is_default: boolean; is_available: boolean }>;
}

export interface ProductDraft {
  name: string;
  description: string;
  base_price: number;
  category_id: string | null;
  image_url: string | null;
  is_active: boolean;
  is_available: boolean;
  is_featured: boolean;
  promo_quantity: number | null;
  promo_price: number | null;
  options: OptionDraft[];
}

const PRODUCT_COLUMNS =
  'id, category_id, name, description, base_price, image_url, is_active, is_available, is_featured, sort_order, promo_quantity, promo_price, ' +
  'product_options ( id, name, kind, min_select, max_select, sort_order, product_option_values ( id, name, price_delta, is_default, is_available, sort_order ) )';

export async function loadMenu(restaurantId: string) {
  const db = getSupabase();
  const [c, p] = await Promise.all([
    db.from('categories').select('id, name, description, sort_order, is_active').eq('restaurant_id', restaurantId).order('sort_order'),
    db.from('products').select(PRODUCT_COLUMNS).eq('restaurant_id', restaurantId).order('sort_order'),
  ]);
  if (c.error) throw c.error;
  if (p.error) throw p.error;
  return {
    categories: (c.data ?? []) as AdminCategory[],
    products: ((p.data ?? []) as unknown as Parameters<typeof toStoreProduct>[0][]).map(toStoreProduct),
  };
}

export async function saveProduct(restaurantId: string, id: string | null, d: ProductDraft, sortOrder: number): Promise<string> {
  const db = getSupabase();
  const row = {
    restaurant_id: restaurantId,
    name: d.name.trim(),
    description: d.description.trim() || null,
    base_price: d.base_price,
    category_id: d.category_id,
    image_url: d.image_url,
    is_active: d.is_active,
    is_available: d.is_available,
    is_featured: d.is_featured,
    promo_quantity: d.promo_quantity,
    promo_price: d.promo_price,
  };
  let productId = id;
  if (id) {
    const { error } = await db.from('products').update(row).eq('id', id);
    if (error) throw error;
  } else {
    const { data, error } = await db.from('products').insert({ ...row, sort_order: sortOrder }).select('id').single();
    if (error) throw error;
    productId = data.id as string;
  }

  // Opciones: se reemplazan completas. Los pedidos anteriores conservan su copia de nombres y precios.
  const { error: delErr } = await db.from('product_options').delete().eq('product_id', productId!);
  if (delErr) throw delErr;
  for (const [gi, g] of d.options.entries()) {
    const { data: opt, error } = await db
      .from('product_options')
      .insert({ restaurant_id: restaurantId, product_id: productId, name: g.name.trim(), kind: g.kind, min_select: g.min_select, max_select: g.max_select, sort_order: gi })
      .select('id')
      .single();
    if (error) throw error;
    if (g.values.length) {
      const { error: vErr } = await db.from('product_option_values').insert(
        g.values.map((v, vi) => ({ restaurant_id: restaurantId, option_id: opt.id, name: v.name.trim(), price_delta: v.price_delta, is_default: v.is_default, is_available: v.is_available, sort_order: vi })),
      );
      if (vErr) throw vErr;
    }
  }
  return productId!;
}

export async function uploadMenuImage(restaurantId: string, file: File, folder: 'products' | 'brand'): Promise<string> {
  const blob = await prepareImage(file, folder === 'brand' ? 1600 : 1200);
  const path = `${restaurantId}/${folder}/${crypto.randomUUID()}.webp`;
  const bucket = getSupabase().storage.from('menu-images');
  const { error } = await bucket.upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** Borra del bucket una imagen subida antes (si era nuestra). */
export async function removeMenuImage(url: string | null): Promise<void> {
  if (!url) return;
  const marker = '/storage/v1/object/public/menu-images/';
  const i = url.indexOf(marker);
  if (i < 0) return;
  await getSupabase().storage.from('menu-images').remove([url.slice(i + marker.length)]);
}

export function toDraft(p: AdminProduct | null, categoryId: string | null): ProductDraft {
  if (!p) {
    return { name: '', description: '', base_price: 0, category_id: categoryId, image_url: null, is_active: true, is_available: true, is_featured: false, promo_quantity: null, promo_price: null, options: [] };
  }
  return {
    name: p.name,
    description: p.description ?? '',
    base_price: p.base_price,
    category_id: p.category_id,
    image_url: p.image_url,
    is_active: p.is_active,
    is_available: p.is_available,
    is_featured: p.is_featured,
    promo_quantity: p.promo?.quantity ?? null,
    promo_price: p.promo?.price ?? null,
    options: p.options.map((g) => ({
      id: g.id,
      name: g.name,
      kind: g.kind,
      min_select: g.min_select,
      max_select: g.max_select,
      values: g.values.map((v) => ({ key: v.id, name: v.name, price_delta: v.price_delta, is_default: v.is_default, is_available: v.is_available })),
    })),
  };
}
