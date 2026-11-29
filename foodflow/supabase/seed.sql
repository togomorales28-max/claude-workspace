-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · Datos iniciales
--  · Planes (precios y límites editables desde el panel CraftCode).
--  · Restaurante "Burger Steak", Nogales, Sonora (/r/burger-steak).
--    Teléfono, dirección y horario: fuentes públicas (Facebook, TikTok,
--    Restaurant Guru), pendientes de confirmar con el restaurante.
--    Productos y PRECIOS son de ejemplo: no se encontró la carta publicada.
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
  address_line, city, timezone, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from,
  min_order_amount, prep_time_minutes, delivery_time_minutes)
values (pg_temp.id('restaurant'), 'burger-steak', 'Burger Steak',
  'Hamburguesas, alitas, boneless y cortes en Nogales, Sonora.',
  '#b4381f', '6311686022', '6311686022',
  'Plaza San Miguel, locales 1 y 2, Col. San Miguel', 'Nogales, Sonora',
  -- Sonora no cambia de horario en verano (UTC−7 todo el año).
  'America/Hermosillo',
  true, true, 3500, 40000, 10000, 25, 45);

insert into public.subscriptions (restaurant_id, plan_id, status, current_period_end)
values (pg_temp.id('restaurant'), 'pro', 'trialing', current_date + 30);

-- CLABE de demostración (banco 999 inexistente): nadie puede transferir aquí por error.
-- El restaurante la reemplaza por la real desde su panel.
insert into public.restaurant_bank_accounts (restaurant_id, bank_name, account_holder, clabe, instructions)
values (pg_temp.id('restaurant'), 'Banco de demostración', 'CUENTA DE DEMOSTRACION', '999180000000000002',
  'Cuenta de demostración: no realices transferencias reales.');

-- Martes a domingo 11:15–20:00; lunes cerrado (según Restaurant Guru; por confirmar).
insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at)
select pg_temp.id('restaurant'), d, '11:15', '20:00'
from unnest(array[0, 2, 3, 4, 5, 6]) d;

insert into public.coupons (restaurant_id, code, type, value, min_subtotal, max_discount)
values (pg_temp.id('restaurant'), 'BIENVENIDA', 'percent', 10, 15000, 5000);

-- ─── Categorías ─────────────────────────────────────────────────────────
insert into public.categories (id, restaurant_id, name, sort_order) values
  (pg_temp.id('c-burgers'), pg_temp.id('restaurant'), 'Hamburguesas',      1),
  (pg_temp.id('c-alitas'),  pg_temp.id('restaurant'), 'Alitas y boneless', 2),
  (pg_temp.id('c-cortes'),  pg_temp.id('restaurant'), 'Cortes',            3),
  (pg_temp.id('c-sides'),   pg_temp.id('restaurant'), 'Para acompañar',    4),
  (pg_temp.id('c-bebidas'), pg_temp.id('restaurant'), 'Bebidas',           5),
  (pg_temp.id('c-postres'), pg_temp.id('restaurant'), 'Postres',           6);

-- ─── Productos (menú de ejemplo) ────────────────────────────────────────
insert into public.products (id, restaurant_id, category_id, name, description, base_price, is_featured, sort_order)
select pg_temp.id(k), pg_temp.id('restaurant'), pg_temp.id(c), n, d, price, feat, o
from (values
  ('p-clasica',   'c-burgers', 'Clásica Steak',      'Carne de res de 150 g a la parrilla, queso americano, lechuga, jitomate, cebolla y pepinillos.', 14900, true,  1),
  ('p-bbq',       'c-burgers', 'BBQ Bacon',          'Carne de res, tocino, aros de cebolla, queso cheddar y salsa BBQ.',                           16900, true,  2),
  ('p-doble',     'c-burgers', 'Doble queso',        'Dos carnes de 120 g, doble queso cheddar y salsa de la casa.',                               17900, false, 3),
  ('p-pollo',     'c-burgers', 'Pollo crispy',       'Pechuga empanizada, lechuga, jitomate y mayonesa de chipotle.',                              13900, false, 4),
  ('p-alitas',    'c-alitas',  'Alitas',             'Alitas de pollo bañadas en la salsa que elijas, con apio, zanahoria y aderezo.', 15900, true,  1),
  ('p-boneless',  'c-alitas',  'Boneless',           'Trozos de pechuga empanizada bañados en la salsa que elijas.',                  15900, false, 2),
  ('p-sampler',   'c-alitas',  'Mega Sampler',       'Para compartir: alitas, boneless, aros de cebolla y papas.',                   32900, true,  3),
  ('p-arrachera', 'c-cortes',  'Arrachera 300 g',    'Arrachera marinada a la parrilla con guarnición.',                                           28900, true,  1),
  ('p-ribeye',    'c-cortes',  'Rib eye 350 g',      'Corte rib eye a la parrilla con guarnición.',                                                41900, false, 2),
  ('p-newyork',   'c-cortes',  'New York 350 g',     'Corte New York a la parrilla con guarnición.',                                               38900, false, 3),
  ('p-papas',     'c-sides',   'Papas fritas',       'Papas a la francesa con sal de mar.',                                                         5900, false, 1),
  ('p-aros',      'c-sides',   'Aros de cebolla',    'Aros de cebolla empanizados con aderezo ranch.',                                              6900, false, 2),
  ('p-gajo',      'c-sides',   'Papas con queso y tocino', 'Papas gajo con queso cheddar fundido y tocino.',                                        8900, false, 3),
  ('p-refresco',  'c-bebidas', 'Refresco',           '355 ml.',                                                                                     3500, false, 1),
  ('p-limonada',  'c-bebidas', 'Limonada',           'Preparada al momento.',                                                                       4500, false, 2),
  ('p-malteada',  'c-bebidas', 'Malteada',           'Helado de vainilla y leche entera.',                                                          7900, false, 3),
  ('p-brownie',   'c-postres', 'Brownie con helado', 'Brownie tibio con helado de vainilla.',                                                       7500, false, 1),
  ('p-pay',       'c-postres', 'Pay de queso',       'Rebanada de pay de queso horneado.',                                                          6500, false, 2)
) v(k, c, n, d, price, feat, o);

-- ─── Opciones ───────────────────────────────────────────────────────────
-- (clave, producto, nombre, tipo, mín, máx, orden)
insert into public.product_options (id, restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
select pg_temp.id(k), pg_temp.id('restaurant'), pg_temp.id(p), n, kd::public.option_kind, mn, mx, o
from (values
  ('o-clas-size',  'p-clasica',   'Tamaño',               'size',        1, 1, 1),
  ('o-clas-term',  'p-clasica',   'Término de la carne',  'preparation', 1, 1, 2),
  ('o-clas-ingr',  'p-clasica',   'Ingredientes',         'ingredients', 0, 4, 3),
  ('o-clas-extra', 'p-clasica',   'Extras',               'extras',      0, 4, 4),
  ('o-bbq-size',   'p-bbq',       'Tamaño',               'size',        1, 1, 1),
  ('o-bbq-term',   'p-bbq',       'Término de la carne',  'preparation', 1, 1, 2),
  ('o-bbq-extra',  'p-bbq',       'Extras',               'extras',      0, 3, 3),
  ('o-doble-term', 'p-doble',     'Término de la carne',  'preparation', 1, 1, 1),
  ('o-pollo-ingr', 'p-pollo',     'Ingredientes',         'ingredients', 0, 3, 1),
  ('o-alitas-size','p-alitas',    'Cantidad',             'size',        1, 1, 1),
  ('o-alitas-salsa','p-alitas',   'Salsa',                'preparation', 1, 2, 2),
  ('o-bone-size',  'p-boneless',  'Cantidad',             'size',        1, 1, 1),
  ('o-bone-salsa', 'p-boneless',  'Salsa',                'preparation', 1, 2, 2),
  ('o-arr-term',   'p-arrachera', 'Término',              'preparation', 1, 1, 1),
  ('o-arr-guar',   'p-arrachera', 'Guarnición',           'custom',      1, 1, 2),
  ('o-rib-term',   'p-ribeye',    'Término',              'preparation', 1, 1, 1),
  ('o-rib-guar',   'p-ribeye',    'Guarnición',           'custom',      1, 1, 2),
  ('o-ny-term',    'p-newyork',   'Término',              'preparation', 1, 1, 1),
  ('o-ny-guar',    'p-newyork',   'Guarnición',           'custom',      1, 1, 2),
  ('o-papas-size', 'p-papas',     'Tamaño',               'size',        1, 1, 1),
  ('o-ref-sabor',  'p-refresco',  'Sabor',                'preparation', 1, 1, 1),
  ('o-lim-tipo',   'p-limonada',  'Preparación',          'preparation', 1, 1, 1),
  ('o-lim-size',   'p-limonada',  'Tamaño',               'size',        1, 1, 2),
  ('o-mal-sabor',  'p-malteada',  'Sabor',                'preparation', 1, 1, 1)
) v(k, p, n, kd, mn, mx, o);

-- (opción, nombre, precio extra en centavos, por defecto, orden)
insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order)
select pg_temp.id('restaurant'), pg_temp.id(opt), n, d, def, o
from (values
  ('o-clas-size', 'Sencilla', 0, true, 1), ('o-clas-size', 'Doble carne', 4500, false, 2),
  ('o-clas-term', 'Término medio', 0, false, 1), ('o-clas-term', 'Tres cuartos', 0, true, 2), ('o-clas-term', 'Bien cocida', 0, false, 3),
  ('o-clas-ingr', 'Lechuga', 0, true, 1), ('o-clas-ingr', 'Jitomate', 0, true, 2),
  ('o-clas-ingr', 'Cebolla', 0, true, 3), ('o-clas-ingr', 'Pepinillos', 0, true, 4),
  ('o-clas-extra', 'Tocino', 2000, false, 1), ('o-clas-extra', 'Queso extra', 1500, false, 2),
  ('o-clas-extra', 'Aguacate', 2500, false, 3), ('o-clas-extra', 'Jalapeños', 1000, false, 4),
  ('o-bbq-size', 'Sencilla', 0, true, 1), ('o-bbq-size', 'Doble carne', 4500, false, 2),
  ('o-bbq-term', 'Término medio', 0, false, 1), ('o-bbq-term', 'Tres cuartos', 0, true, 2), ('o-bbq-term', 'Bien cocida', 0, false, 3),
  ('o-bbq-extra', 'Tocino extra', 2000, false, 1), ('o-bbq-extra', 'Queso extra', 1500, false, 2), ('o-bbq-extra', 'Jalapeños', 1000, false, 3),
  ('o-doble-term', 'Término medio', 0, false, 1), ('o-doble-term', 'Tres cuartos', 0, true, 2), ('o-doble-term', 'Bien cocida', 0, false, 3),
  ('o-pollo-ingr', 'Lechuga', 0, true, 1), ('o-pollo-ingr', 'Jitomate', 0, true, 2), ('o-pollo-ingr', 'Mayonesa de chipotle', 0, true, 3),
  ('o-alitas-size', '10 piezas', 0, true, 1), ('o-alitas-size', '20 piezas', 13000, false, 2),
  ('o-alitas-salsa', 'Búfalo', 0, true, 1), ('o-alitas-salsa', 'BBQ', 0, false, 2),
  ('o-alitas-salsa', 'Mango habanero', 0, false, 3), ('o-alitas-salsa', 'Lemon pepper', 0, false, 4),
  ('o-bone-size', '250 g', 0, true, 1), ('o-bone-size', '500 g', 13000, false, 2),
  ('o-bone-salsa', 'Búfalo', 0, true, 1), ('o-bone-salsa', 'BBQ', 0, false, 2),
  ('o-bone-salsa', 'Mango habanero', 0, false, 3), ('o-bone-salsa', 'Lemon pepper', 0, false, 4),
  ('o-arr-term', 'Rojo', 0, false, 1), ('o-arr-term', 'Término medio', 0, true, 2), ('o-arr-term', 'Tres cuartos', 0, false, 3), ('o-arr-term', 'Bien cocido', 0, false, 4),
  ('o-arr-guar', 'Papas fritas', 0, true, 1), ('o-arr-guar', 'Puré de papa', 0, false, 2), ('o-arr-guar', 'Ensalada', 0, false, 3),
  ('o-rib-term', 'Rojo', 0, false, 1), ('o-rib-term', 'Término medio', 0, true, 2), ('o-rib-term', 'Tres cuartos', 0, false, 3), ('o-rib-term', 'Bien cocido', 0, false, 4),
  ('o-rib-guar', 'Papas fritas', 0, true, 1), ('o-rib-guar', 'Puré de papa', 0, false, 2), ('o-rib-guar', 'Ensalada', 0, false, 3),
  ('o-ny-term', 'Rojo', 0, false, 1), ('o-ny-term', 'Término medio', 0, true, 2), ('o-ny-term', 'Tres cuartos', 0, false, 3), ('o-ny-term', 'Bien cocido', 0, false, 4),
  ('o-ny-guar', 'Papas fritas', 0, true, 1), ('o-ny-guar', 'Puré de papa', 0, false, 2), ('o-ny-guar', 'Ensalada', 0, false, 3),
  ('o-papas-size', 'Chicas', 0, true, 1), ('o-papas-size', 'Grandes', 2500, false, 2),
  ('o-ref-sabor', 'Coca-Cola', 0, true, 1), ('o-ref-sabor', 'Coca-Cola sin azúcar', 0, false, 2), ('o-ref-sabor', 'Sprite', 0, false, 3),
  ('o-lim-tipo', 'Natural', 0, true, 1), ('o-lim-tipo', 'Mineral', 0, false, 2),
  ('o-lim-size', 'Vaso', 0, true, 1), ('o-lim-size', 'Jarra 1 L', 4000, false, 2),
  ('o-mal-sabor', 'Vainilla', 0, true, 1), ('o-mal-sabor', 'Chocolate', 0, false, 2), ('o-mal-sabor', 'Fresa', 0, false, 3)
) v(opt, n, d, def, o);
