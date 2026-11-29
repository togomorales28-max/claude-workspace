-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · Datos iniciales
--  · Planes (precios y límites editables desde el panel CraftCode).
--  · Restaurante "Burger Steak", Nogales, Sonora (/r/burger-steak).
--    Menú y precios: carta y catálogo de WhatsApp del restaurante.
--    Dirección y horario: fuentes públicas, pendientes de confirmar.
--    Envío a domicilio desactivado hasta conocer su costo ("con costo extra").
--    La cuenta bancaria es ficticia; el restaurante captura la real en su panel.
-- IDs deterministas (md5 → uuid) para que el seed sea reproducible.
-- Los usuarios se crean con: npm run user:create (ver README).
-- ════════════════════════════════════════════════════════════════════════

insert into public.plans (id, name, description, price_monthly, max_products, max_staff, max_orders_per_month, sort_order) values
  ('basico',  'Básico',  'Para empezar a vender en línea.',          49900,  60,   3,    600,  1),
  ('pro',     'Pro',     'Para restaurantes con volumen constante.', 89900,  250,  10,   3000, 2),
  ('empresa', 'Empresa', 'Sin límites.',                             149900, null, null, null, 3)
on conflict (id) do nothing;

create function pg_temp.id(k text) returns uuid language sql immutable as $$ select md5('foodflow-demo:' || k)::uuid $$;

-- ─── Restaurante ────────────────────────────────────────────────────────
insert into public.restaurants (id, slug, name, description, brand_color, phone, whatsapp,
  address_line, city, timezone, pickup_enabled, delivery_enabled, delivery_fee,
  min_order_amount, prep_time_minutes, delivery_time_minutes)
values (pg_temp.id('restaurant'), 'burger-steak', 'Burger Steak',
  'Hamburguesas, boneless, combos y papas en Nogales, Sonora.',
  '#c8102e', '6311686022', '5216311686022',
  'Plaza San Miguel, locales 1 y 2, Col. San Miguel', 'Nogales, Sonora',
  -- Sonora no cambia de horario en verano (UTC−7 todo el año).
  'America/Hermosillo',
  true, false, 0, 0, 25, 45);

-- Logo y fotos recortados del catálogo de WhatsApp del restaurante (public/demo/burger-steak).
-- En producción el restaurante sube sus fotos desde el panel (bucket menu-images).
update public.restaurants set logo_url = '/demo/burger-steak/logo.webp' where id = pg_temp.id('restaurant');

insert into public.subscriptions (restaurant_id, plan_id, status, current_period_end)
values (pg_temp.id('restaurant'), 'pro', 'trialing', current_date + 30);

-- CLABE de demostración (banco 999 inexistente): nadie puede transferir aquí por error.
insert into public.restaurant_bank_accounts (restaurant_id, bank_name, account_holder, clabe, instructions)
values (pg_temp.id('restaurant'), 'Banco de demostración', 'CUENTA DE DEMOSTRACION', '999180000000000002',
  'Cuenta de demostración: no realices transferencias reales.');

-- Martes a domingo 11:15–20:00; lunes cerrado (fuente pública; por confirmar).
insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at)
select pg_temp.id('restaurant'), d, '11:15', '20:00'
from unnest(array[0, 2, 3, 4, 5, 6]) d;

-- ─── Categorías ─────────────────────────────────────────────────────────
insert into public.categories (id, restaurant_id, name, description, sort_order) values
  (pg_temp.id('c-hamburguesas'), pg_temp.id('restaurant'), 'Hamburguesas', 'Todas las hamburguesas incluyen papas.', 1),
  (pg_temp.id('c-combos'),       pg_temp.id('restaurant'), 'Combos',       null, 2),
  (pg_temp.id('c-boneless'),     pg_temp.id('restaurant'), 'Boneless',     'Salsas: búfalo, BBQ, especial o mango habanero.', 3),
  (pg_temp.id('c-ensaladas'),    pg_temp.id('restaurant'), 'Ensaladas',    null, 4),
  (pg_temp.id('c-papas'),        pg_temp.id('restaurant'), 'Papas',        null, 5),
  (pg_temp.id('c-extras'),       pg_temp.id('restaurant'), 'Extras',       null, 6),
  (pg_temp.id('c-malteadas'),    pg_temp.id('restaurant'), 'Malteadas',    null, 7),
  (pg_temp.id('c-bebidas'),      pg_temp.id('restaurant'), 'Bebidas',      null, 8);

-- ─── Productos (carta oficial) ──────────────────────────────────────────
-- (clave, categoría, nombre, descripción, precio en centavos, destacado, orden, promo piezas, promo precio)
insert into public.products (id, restaurant_id, category_id, name, description, base_price, is_featured, sort_order, promo_quantity, promo_price)
select pg_temp.id(k), pg_temp.id('restaurant'), pg_temp.id(c), n, d, price, feat, o, pq, pp
from (values
  ('p-sencilla',  'c-hamburguesas', 'Sencilla',             'Carne de res. Incluye papas.',                                                   11000, true,  1, 3, 25000),
  ('p-cowboy',    'c-hamburguesas', 'Cowboy',               'Carne de res, tocino, aros de cebolla y salsa BBQ. Incluye papas.',              14000, true,  2, null, null),
  ('p-gula',      'c-hamburguesas', 'Gula',                 'Doble carne de res y doble tocino. Incluye papas.',                              16000, true,  3, null, null),
  ('p-mexicana',  'c-hamburguesas', 'Mexicana',             'Guacamole y tocino. Incluye papas.',                                             14000, false, 4, null, null),
  ('p-hawaiana',  'c-hamburguesas', 'Hawaiana',             'Piña y tocino. Incluye papas.',                                                  14000, false, 5, null, null),
  ('p-buffalo',   'c-hamburguesas', 'Buffalo Burger',       'Boneless en salsa búfalo, ranch y vegetales. Incluye papas.',                    14000, false, 6, null, null),
  ('p-especial',  'c-hamburguesas', 'Especial con tocino',  'Incluye papas.',                                                                 14000, false, 7, null, null),
  ('p-club',      'c-hamburguesas', 'Club Sandwich',        'Incluye papas.',                                                                 14000, false, 8, null, null),

  ('p-supercombo','c-combos', 'Súper combo',    'Hamburguesa, boneless y papas.',                                                             17500, true,  1, null, null),
  ('p-megacombo', 'c-combos', 'Mega combo',     'Hamburguesa, boneless, papas fritas, dedos de queso, aros de cebolla y refresco.',          22000, false, 2, null, null),
  ('p-pareja',    'c-combos', 'Combo pareja',   '2 hamburguesas, papas fritas, boneless y aros de cebolla.',                                  32000, false, 3, null, null),
  ('p-familiar',  'c-combos', 'Combo familiar', '4 hamburguesas, boneless, papas fritas, papas sazonadas y aros de cebolla.',                 51000, false, 4, null, null),
  ('p-house',     'c-combos', 'House sampler',  'Boneless, 4 dedos de queso, 5 aros de cebolla y papas fritas.',                             32000, false, 5, null, null),
  ('p-megasampler','c-combos','Mega sampler',   'Boneless, papas fritas, 6 dedos de queso, 10 aros de cebolla y 8 aderezos.',                62000, false, 6, null, null),

  ('p-bone-chica', 'c-boneless', 'Boneless orden chica',  'Acompañada de papas fritas y aderezo ranch.',                                     15000, true,  1, 3, 33000),
  ('p-bone-grande','c-boneless', 'Boneless orden grande', 'Acompañada de papas fritas y 2 aderezos ranch.',                                  18000, false, 2, null, null),

  ('p-ens-boneless','c-ensaladas', 'Ensalada boneless',    null,                                                                             16000, false, 1, null, null),
  ('p-ens-plancha', 'c-ensaladas', 'Ensalada a la plancha', null,                                                                            16000, false, 2, null, null),

  ('p-papas',      'c-papas', 'Orden de papas',     null,                                                                                     7000, false, 1, null, null),
  ('p-papas-esp',  'c-papas', 'Papas especiales',   'Papas fritas, boneless, queso amarillo, aderezo ranch y salsa a elegir.',               17000, false, 2, null, null),
  ('p-flamin',     'c-papas', 'Papas Flamin Hot',   'Papas fritas, Sabritas Flamin Hot y queso amarillo.',                                   12000, false, 3, null, null),
  ('p-salchipapas','c-papas', 'Salchipapas',        'Papas fritas, salchicha, tocino, aguacate, aderezo ranch y salsa búfalo.',              14000, false, 4, null, null),

  ('p-dedos',      'c-extras', 'Dedos de queso',  '5 piezas.',                                                                               11000, false, 1, null, null),
  ('p-aros',       'c-extras', 'Aros de cebolla', '5 piezas.',                                                                               10000, false, 2, null, null),
  ('p-kids',       'c-extras', 'Cajita kids',     'Hamburguesa o boneless naturales, papas, jugo y sorpresa.',                               15000, false, 3, null, null),

  ('p-malteada',   'c-malteadas', 'Malteada', 'Fresa, vainilla o chocolate.',                                                                 9000, false, 1, null, null),

  ('p-agua',       'c-bebidas', 'Agua fresca',     null,  3000, false, 1, null, null),
  ('p-te-chico',   'c-bebidas', 'Té chico',        null,  3000, false, 2, null, null),
  ('p-te-grande',  'c-bebidas', 'Té grande',       null,  4000, false, 3, null, null),
  ('p-soda-lata',  'c-bebidas', 'Soda de lata',    null,  3500, false, 4, null, null),
  ('p-soda-600',   'c-bebidas', 'Soda de 600 ml',  null,  4000, false, 5, null, null),
  ('p-soda-2l',    'c-bebidas', 'Soda de 2 L',     null,  6500, false, 6, null, null),
  ('p-soda-3l',    'c-bebidas', 'Soda de 3 L',     null,  8500, false, 7, null, null)
) v(k, c, n, d, price, feat, o, pq, pp);

-- ─── Opciones (solo las que indica la carta; sin costo extra) ───────────
insert into public.product_options (id, restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
select pg_temp.id(k), pg_temp.id('restaurant'), pg_temp.id(p), n, kd::public.option_kind, mn, mx, o
from (values
  ('o-bone-chica-salsa',  'p-bone-chica',  'Salsa',    'preparation', 1, 1, 1),
  ('o-bone-grande-salsa', 'p-bone-grande', 'Salsa',    'preparation', 1, 1, 1),
  ('o-papas-esp-salsa',   'p-papas-esp',   'Salsa',    'preparation', 1, 1, 1),
  ('o-kids-plato',        'p-kids',        'Elige',    'custom',      1, 1, 1),
  ('o-malteada-sabor',    'p-malteada',    'Sabor',    'preparation', 1, 1, 1)
) v(k, p, n, kd, mn, mx, o);

insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order)
select pg_temp.id('restaurant'), pg_temp.id(opt), n, 0, def, o
from (values
  ('o-bone-chica-salsa', 'Búfalo', true, 1), ('o-bone-chica-salsa', 'BBQ', false, 2),
  ('o-bone-chica-salsa', 'Especial', false, 3), ('o-bone-chica-salsa', 'Mango habanero', false, 4),
  ('o-bone-grande-salsa', 'Búfalo', true, 1), ('o-bone-grande-salsa', 'BBQ', false, 2),
  ('o-bone-grande-salsa', 'Especial', false, 3), ('o-bone-grande-salsa', 'Mango habanero', false, 4),
  ('o-papas-esp-salsa', 'Búfalo', true, 1), ('o-papas-esp-salsa', 'BBQ', false, 2),
  ('o-papas-esp-salsa', 'Especial', false, 3), ('o-papas-esp-salsa', 'Mango habanero', false, 4),
  ('o-kids-plato', 'Hamburguesa', true, 1), ('o-kids-plato', 'Boneless naturales', false, 2),
  ('o-malteada-sabor', 'Fresa', true, 1), ('o-malteada-sabor', 'Vainilla', false, 2), ('o-malteada-sabor', 'Chocolate', false, 3)
) v(opt, n, def, o);

update public.products p set image_url = '/demo/burger-steak/' || v.file || '.webp'
from (values ('p-house','house-sampler'), ('p-gula','gula'), ('p-club','club-sandwich'), ('p-cowboy','cowboy'),
  ('p-kids','cajita-kids'), ('p-malteada','malteada'), ('p-papas-esp','papas-especiales'), ('p-flamin','papas-flamin-hot'),
  ('p-megacombo','mega-combo'), ('p-pareja','combo-pareja'), ('p-familiar','combo-familiar'),
  ('p-supercombo','super-combo'), ('p-ens-boneless','ensalada-boneless')) v(k, file)
where p.id = pg_temp.id(v.k);
