// Genera supabase/seed.sql (Florería Shanon + catálogo de ejemplo) a partir de src/lib/api/seed.js.
// Uso: node scripts/seed-sql.mjs
import { writeFileSync } from 'node:fs';
import { buildSeed } from '../src/lib/api/seed.js';

const db = buildSeed();
const r = db.restaurants[0];
const q = (v) => (v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const L = [];
L.push('-- Florería Shanon · datos iniciales (generado con scripts/seed-sql.mjs).');
L.push('-- Pégalo en Supabase → SQL Editor DESPUÉS de las migraciones. Se puede correr más de una vez.');
L.push('-- ⚠️ Cambia el correo de abajo por el del dueño: con ese correo, "Crear cuenta" en /admin entra a esta florería.');
L.push('do $$');
L.push('declare');
L.push('  v_rid uuid;');
L.push('  v_cat uuid;');
L.push('  v_prod uuid;');
L.push('  v_opt uuid;');
L.push("  v_owner_email text := 'CAMBIA-ESTE-CORREO@ejemplo.com';");
L.push('begin');
L.push(`  select id into v_rid from public.restaurants where slug = ${q(r.slug)};`);
L.push('  if v_rid is not null then');
L.push("    raise notice 'Florería Shanon ya existe: no se duplica.';");
L.push('    return;');
L.push('  end if;');
L.push(`  insert into public.restaurants (slug, name, description, logo_url, brand_color, phone, whatsapp, email, address_line, city, timezone,
    status, accepting_orders, store_mode, payment_methods, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from,
    min_order_amount, min_lead_hours, delivery_area_note)
  values (${[r.slug, r.name, r.description, r.logo_url, r.brand_color, r.phone, r.whatsapp].map(q).join(', ')}, lower(v_owner_email), ${[r.address_line, r.city, r.timezone].map(q).join(', ')},
    'active', true, 'auto', '{cash,transfer}', true, true, ${r.delivery_fee}, ${r.free_delivery_from}, 0, ${r.min_lead_hours}, ${q(r.delivery_area_note)})
  returning id into v_rid;`);
L.push('  insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at) values');
L.push(db.hours.map((h) => `    (v_rid, ${h.weekday}, '${h.opens_at}', '${h.closes_at}')`).join(',\n') + ';');
for (const [ci, c] of db.categories.entries()) {
  L.push(`  insert into public.categories (restaurant_id, name, sort_order) values (v_rid, ${q(c.name)}, ${ci}) returning id into v_cat;`);
  for (const p of db.products.filter((x) => x.category_id === c.id)) {
    L.push(`  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, ${q(p.name)}, ${q(p.description)}, ${p.base_price}, ${q(p.image_url)}, ${p.is_featured}, ${p.sort_order}) returning id into v_prod;`);
    for (const [gi, g] of p.options.entries()) {
      L.push(`  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, ${q(g.name)}, '${g.kind}', ${g.min_select}, ${g.max_select}, ${gi}) returning id into v_opt;`);
      L.push(
        `  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values\n` +
          g.values.map((v, vi) => `    (v_rid, v_opt, ${q(v.name)}, ${v.price_delta}, ${v.is_default}, ${vi})`).join(',\n') +
          ';',
      );
    }
  }
}
L.push("  raise notice 'Florería Shanon creada con 8 arreglos de ejemplo.';");
L.push('end $$;');
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), L.join('\n') + '\n');
console.log('supabase/seed.sql listo');
