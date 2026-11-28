-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · Datos iniciales
--  · Planes (precios y límites editables desde el panel CraftCode).
--  · Restaurante de demostración "Casa Brasa" (/r/casa-brasa).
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
insert into public.restaurants (id, slug, name, description, brand_color, phone, whatsapp, address_line, city,
  pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from, min_order_amount,
  prep_time_minutes, delivery_time_minutes, delivery_area_note)
values (pg_temp.id('restaurant'), 'casa-brasa', 'Casa Brasa',
  'Tacos, hamburguesas y cortes a la brasa de carbón.',
  '#b4381f', '5512345678', '5512345678', 'Av. Ejemplo 123, Col. Centro', 'Ciudad de México',
  true, true, 3500, 40000, 10000, 25, 45, 'Entregamos a 5 km a la redonda.');

insert into public.subscriptions (restaurant_id, plan_id, status, current_period_end)
values (pg_temp.id('restaurant'), 'pro', 'trialing', current_date + 30);

-- CLABE de demostración (banco 999 inexistente): nadie puede transferir aquí por error.
insert into public.restaurant_bank_accounts (restaurant_id, bank_name, account_holder, clabe, instructions)
values (pg_temp.id('restaurant'), 'Banco de demostración', 'CASA BRASA DEMO SA DE CV', '999180000000000002',
  'Restaurante de demostración: no realices transferencias reales.');

-- Lunes a jueves 13–23 h; viernes y sábado hasta la 1 a. m.; domingo 13–21 h.
insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at)
select pg_temp.id('restaurant'), d, '13:00',
  case when d in (5, 6) then '01:00'::time when d = 0 then '21:00'::time else '23:00'::time end
from generate_series(0, 6) d;

insert into public.coupons (restaurant_id, code, type, value, min_subtotal, max_discount)
values (pg_temp.id('restaurant'), 'BIENVENIDA', 'percent', 10, 15000, 5000);

-- ─── Categorías ─────────────────────────────────────────────────────────
insert into public.categories (id, restaurant_id, name, sort_order) values
  (pg_temp.id('c-tacos'),     pg_temp.id('restaurant'), 'Tacos',          1),
  (pg_temp.id('c-burgers'),   pg_temp.id('restaurant'), 'Hamburguesas',   2),
  (pg_temp.id('c-compartir'), pg_temp.id('restaurant'), 'Para compartir', 3),
  (pg_temp.id('c-bebidas'),   pg_temp.id('restaurant'), 'Bebidas',        4),
  (pg_temp.id('c-postres'),   pg_temp.id('restaurant'), 'Postres',        5);

-- ─── Productos ──────────────────────────────────────────────────────────
insert into public.products (id, restaurant_id, category_id, name, description, base_price, is_featured, sort_order) values
  (pg_temp.id('p-pastor'),   pg_temp.id('restaurant'), pg_temp.id('c-tacos'), 'Tacos al pastor',
     'Tres tacos de cerdo al trompo con piña, cebolla y cilantro.', 9500, true, 1),
  (pg_temp.id('p-arrachera'),pg_temp.id('restaurant'), pg_temp.id('c-tacos'), 'Tacos de arrachera',
     'Tres tacos de arrachera a la brasa en tortilla de maíz hecha a mano.', 12900, false, 2),
  (pg_temp.id('p-suadero'),  pg_temp.id('restaurant'), pg_temp.id('c-tacos'), 'Tacos de suadero',
     'Tres tacos de suadero confitado, cebolla y cilantro.', 8900, false, 3),
  (pg_temp.id('p-gringa'),   pg_temp.id('restaurant'), pg_temp.id('c-tacos'), 'Gringa de pastor',
     'Tortilla de harina, queso gratinado y pastor.', 8500, false, 4),
  (pg_temp.id('p-clasica'),  pg_temp.id('restaurant'), pg_temp.id('c-burgers'), 'Brasa clásica',
     'Carne de res de 150 g a la brasa, queso americano, lechuga, jitomate, cebolla y pepinillos.', 14900, true, 1),
  (pg_temp.id('p-bbq'),      pg_temp.id('restaurant'), pg_temp.id('c-burgers'), 'Hamburguesa BBQ',
     'Carne de res, tocino, cebolla caramelizada, queso cheddar y salsa BBQ de la casa.', 16900, false, 2),
  (pg_temp.id('p-papas'),    pg_temp.id('restaurant'), pg_temp.id('c-compartir'), 'Papas a la brasa',
     'Papas gajo con sal de chile y alioli de chipotle.', 7900, false, 1),
  (pg_temp.id('p-guacamole'),pg_temp.id('restaurant'), pg_temp.id('c-compartir'), 'Guacamole con totopos',
     'Aguacate, chile serrano, cilantro y limón. Totopos recién hechos.', 9500, false, 2),
  (pg_temp.id('p-agua'),     pg_temp.id('restaurant'), pg_temp.id('c-bebidas'), 'Agua fresca',
     'Hecha en casa todos los días.', 3500, false, 1),
  (pg_temp.id('p-refresco'), pg_temp.id('restaurant'), pg_temp.id('c-bebidas'), 'Refresco de vidrio',
     '355 ml.', 3000, false, 2),
  (pg_temp.id('p-flan'),     pg_temp.id('restaurant'), pg_temp.id('c-postres'), 'Flan napolitano',
     'Receta de la casa con caramelo.', 5500, false, 1),
  (pg_temp.id('p-churros'),  pg_temp.id('restaurant'), pg_temp.id('c-postres'), 'Churros con cajeta',
     'Cinco churros con azúcar y canela.', 6000, false, 2);

-- ─── Opciones ───────────────────────────────────────────────────────────
-- (clave, producto, nombre, tipo, mín, máx, orden)
insert into public.product_options (id, restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
select pg_temp.id(k), pg_temp.id('restaurant'), pg_temp.id(p), n, kd::public.option_kind, mn, mx, o
from (values
  ('o-pastor-salsa',   'p-pastor',   'Salsa',        'preparation', 1, 1, 1),
  ('o-pastor-ingr',    'p-pastor',   'Ingredientes', 'ingredients', 0, 3, 2),
  ('o-pastor-extra',   'p-pastor',   'Extras',       'extras',      0, 2, 3),
  ('o-arr-salsa',      'p-arrachera','Salsa',        'preparation', 1, 1, 1),
  ('o-arr-extra',      'p-arrachera','Extras',       'extras',      0, 2, 2),
  ('o-clas-size',      'p-clasica',  'Tamaño',       'size',        1, 1, 1),
  ('o-clas-term',      'p-clasica',  'Término de la carne', 'preparation', 1, 1, 2),
  ('o-clas-ingr',      'p-clasica',  'Ingredientes', 'ingredients', 0, 4, 3),
  ('o-clas-extra',     'p-clasica',  'Extras',       'extras',      0, 3, 4),
  ('o-bbq-size',       'p-bbq',      'Tamaño',       'size',        1, 1, 1),
  ('o-bbq-term',       'p-bbq',      'Término de la carne', 'preparation', 1, 1, 2),
  ('o-papas-size',     'p-papas',    'Tamaño',       'size',        1, 1, 1),
  ('o-agua-sabor',     'p-agua',     'Sabor',        'preparation', 1, 1, 1),
  ('o-agua-size',      'p-agua',     'Tamaño',       'size',        1, 1, 2),
  ('o-refresco-sabor', 'p-refresco', 'Sabor',        'preparation', 1, 1, 1)
) v(k, p, n, kd, mn, mx, o);

-- (opción, nombre, precio extra en centavos, por defecto, orden)
insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order)
select pg_temp.id('restaurant'), pg_temp.id(opt), n, d, def, o
from (values
  ('o-pastor-salsa', 'Salsa verde', 0, true, 1), ('o-pastor-salsa', 'Salsa roja', 0, false, 2),
  ('o-pastor-salsa', 'Sin salsa', 0, false, 3),
  ('o-pastor-ingr', 'Piña', 0, true, 1), ('o-pastor-ingr', 'Cebolla', 0, true, 2), ('o-pastor-ingr', 'Cilantro', 0, true, 3),
  ('o-pastor-extra', 'Queso gratinado', 1500, false, 1), ('o-pastor-extra', 'Aguacate', 2000, false, 2),
  ('o-arr-salsa', 'Salsa verde', 0, true, 1), ('o-arr-salsa', 'Salsa roja', 0, false, 2), ('o-arr-salsa', 'Sin salsa', 0, false, 3),
  ('o-arr-extra', 'Queso gratinado', 1500, false, 1), ('o-arr-extra', 'Nopales asados', 1200, false, 2),
  ('o-clas-size', 'Sencilla', 0, true, 1), ('o-clas-size', 'Doble carne', 4500, false, 2),
  ('o-clas-term', 'Término medio', 0, false, 1), ('o-clas-term', 'Tres cuartos', 0, true, 2), ('o-clas-term', 'Bien cocida', 0, false, 3),
  ('o-clas-ingr', 'Lechuga', 0, true, 1), ('o-clas-ingr', 'Jitomate', 0, true, 2),
  ('o-clas-ingr', 'Cebolla', 0, true, 3), ('o-clas-ingr', 'Pepinillos', 0, true, 4),
  ('o-clas-extra', 'Tocino', 2000, false, 1), ('o-clas-extra', 'Queso extra', 1500, false, 2), ('o-clas-extra', 'Aguacate', 2500, false, 3),
  ('o-bbq-size', 'Sencilla', 0, true, 1), ('o-bbq-size', 'Doble carne', 4500, false, 2),
  ('o-bbq-term', 'Término medio', 0, false, 1), ('o-bbq-term', 'Tres cuartos', 0, true, 2), ('o-bbq-term', 'Bien cocida', 0, false, 3),
  ('o-papas-size', 'Chicas', 0, true, 1), ('o-papas-size', 'Grandes', 3000, false, 2),
  ('o-agua-sabor', 'Horchata', 0, true, 1), ('o-agua-sabor', 'Jamaica', 0, false, 2), ('o-agua-sabor', 'Limón con chía', 0, false, 3),
  ('o-agua-size', '500 ml', 0, true, 1), ('o-agua-size', '1 litro', 2000, false, 2),
  ('o-refresco-sabor', 'Coca-Cola', 0, true, 1), ('o-refresco-sabor', 'Sidral', 0, false, 2), ('o-refresco-sabor', 'Agua mineral', 0, false, 3)
) v(opt, n, d, def, o);
