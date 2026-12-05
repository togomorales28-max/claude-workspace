-- Florería Shanon · datos iniciales (generado con scripts/seed-sql.mjs).
-- Pégalo en Supabase → SQL Editor DESPUÉS de las migraciones. Se puede correr más de una vez.
-- ⚠️ Cambia el correo de abajo por el del dueño: con ese correo, "Crear cuenta" en /admin entra a esta florería.
do $$
declare
  v_rid uuid;
  v_cat uuid;
  v_prod uuid;
  v_opt uuid;
  v_owner_email text := 'CAMBIA-ESTE-CORREO@ejemplo.com';
begin
  select id into v_rid from public.restaurants where slug = 'floreria-shanon';
  if v_rid is not null then
    raise notice 'Florería Shanon ya existe: no se duplica.';
    return;
  end if;
  insert into public.restaurants (slug, name, description, logo_url, brand_color, phone, whatsapp, email, address_line, city, timezone,
    status, accepting_orders, store_mode, payment_methods, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from,
    min_order_amount, min_lead_hours, delivery_area_note)
  values ('floreria-shanon', 'Florería Shanon', 'Ramos y arreglos florales a domicilio en Nogales, Sonora.', '/demo/floreria-shanon/logo.webp', '#D6336C', '6310000000', '526310000000', lower(v_owner_email), 'Nogales, Sonora', 'Nogales, Sonora', 'America/Hermosillo',
    'active', true, 'auto', '{cash,transfer}', true, true, 8000, 150000, 0, 3, 'Entregas dentro de Nogales.')
  returning id into v_rid;
  insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at) values
    (v_rid, 0, '10:00', '14:00'),
    (v_rid, 1, '09:00', '19:00'),
    (v_rid, 2, '09:00', '19:00'),
    (v_rid, 3, '09:00', '19:00'),
    (v_rid, 4, '09:00', '19:00'),
    (v_rid, 5, '09:00', '19:00'),
    (v_rid, 6, '09:00', '19:00');
  insert into public.categories (restaurant_id, name, sort_order) values (v_rid, 'Ramos', 0) returning id into v_cat;
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Ramo Clásico de Rosas (ejemplo)', 'EJEMPLO · 12 rosas con follaje y papel coreano. Cámbialo desde el panel.', 65000, '/demo/floreria-shanon/ramo-rosas.webp', true, 0) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 25000, false, 1),
    (v_rid, v_opt, 'Grande', 55000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Rosas', 0, true, 0);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Rojo', 0, true, 0),
    (v_rid, v_opt, 'Rosa', 0, false, 1),
    (v_rid, v_opt, 'Blanco', 0, false, 2),
    (v_rid, v_opt, 'Amarillo', 0, false, 3);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Ramo de Girasoles (ejemplo)', 'EJEMPLO · Girasoles con flor de relleno y listón.', 55000, '/demo/floreria-shanon/girasoles.webp', true, 1) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 25000, false, 1),
    (v_rid, v_opt, 'Grande', 55000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Girasoles', 0, true, 0),
    (v_rid, v_opt, 'Girasoles y rosas', 0, false, 1);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Amarillo', 0, true, 0),
    (v_rid, v_opt, 'Amarillo y blanco', 0, false, 1);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Tulipanes Primavera (ejemplo)', 'EJEMPLO · Tulipanes holandeses en ramo envuelto.', 79000, '/demo/floreria-shanon/tulipanes.webp', false, 2) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 25000, false, 1),
    (v_rid, v_opt, 'Grande', 55000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Tulipanes', 0, true, 0);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Rosa', 0, true, 0),
    (v_rid, v_opt, 'Blanco', 0, false, 1),
    (v_rid, v_opt, 'Morado', 0, false, 2),
    (v_rid, v_opt, 'Amarillo', 0, false, 3),
    (v_rid, v_opt, 'Rojo', 0, false, 4);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  insert into public.categories (restaurant_id, name, sort_order) values (v_rid, 'Arreglos', 1) returning id into v_cat;
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Arreglo Amor Eterno (ejemplo)', 'EJEMPLO · Rosas en base de cerámica con follaje fino.', 89000, '/demo/floreria-shanon/amor-eterno.webp', true, 3) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 25000, false, 1),
    (v_rid, v_opt, 'Grande', 55000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Rosas', 0, true, 0),
    (v_rid, v_opt, 'Rosas y lilis', 0, false, 1);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Rojo', 0, true, 0),
    (v_rid, v_opt, 'Rosa', 0, false, 1),
    (v_rid, v_opt, 'Blanco', 0, false, 2),
    (v_rid, v_opt, 'Amarillo', 0, false, 3),
    (v_rid, v_opt, 'Morado', 0, false, 4);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Arreglo Lilis Blancas (ejemplo)', 'EJEMPLO · Lilis perfumadas en florero de cristal.', 72000, '/demo/floreria-shanon/lilis.webp', false, 4) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 25000, false, 1),
    (v_rid, v_opt, 'Grande', 55000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Lilis', 0, true, 0),
    (v_rid, v_opt, 'Lilis y rosas', 0, false, 1);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Blanco', 0, true, 0),
    (v_rid, v_opt, 'Rosa', 0, false, 1);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Orquídea en Maceta (ejemplo)', 'EJEMPLO · Orquídea phalaenopsis en maceta decorativa.', 95000, '/demo/floreria-shanon/orquidea.webp', false, 5) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 30000, false, 1),
    (v_rid, v_opt, 'Grande', 70000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Orquídea', 0, true, 0);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Blanco', 0, true, 0),
    (v_rid, v_opt, 'Morado', 0, false, 1),
    (v_rid, v_opt, 'Rosa', 0, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  insert into public.categories (restaurant_id, name, sort_order) values (v_rid, 'Cajas y canastas', 2) returning id into v_cat;
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Caja de Rosas y Chocolates (ejemplo)', 'EJEMPLO · Caja redonda con rosas y chocolates finos.', 99000, '/demo/floreria-shanon/caja-rosas.webp', true, 6) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 25000, false, 1),
    (v_rid, v_opt, 'Grande', 55000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Rosas', 0, true, 0);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Rojo', 0, true, 0),
    (v_rid, v_opt, 'Rosa', 0, false, 1),
    (v_rid, v_opt, 'Blanco', 0, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  insert into public.products (restaurant_id, category_id, name, description, base_price, image_url, is_featured, sort_order)
    values (v_rid, v_cat, 'Canasta Cumpleaños (ejemplo)', 'EJEMPLO · Flores mixtas de colores en canasta de mimbre.', 85000, '/demo/floreria-shanon/canasta.webp', false, 7) returning id into v_prod;
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tamaño', 'size', 1, 1, 0) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Chico', 0, true, 0),
    (v_rid, v_opt, 'Mediano', 25000, false, 1),
    (v_rid, v_opt, 'Grande', 55000, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Tipo de flor', 'preparation', 1, 1, 1) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Mixtas', 0, true, 0),
    (v_rid, v_opt, 'Gerberas', 0, false, 1),
    (v_rid, v_opt, 'Rosas y girasoles', 0, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Color', 'custom', 1, 1, 2) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Multicolor', 0, true, 0),
    (v_rid, v_opt, 'Rosa', 0, false, 1),
    (v_rid, v_opt, 'Amarillo', 0, false, 2);
  insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (v_rid, v_prod, 'Extras', 'extras', 0, 4, 3) returning id into v_opt;
  insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, sort_order) values
    (v_rid, v_opt, 'Globo', 8000, false, 0),
    (v_rid, v_opt, 'Chocolates', 12000, false, 1),
    (v_rid, v_opt, 'Peluche', 18000, false, 2),
    (v_rid, v_opt, 'Vino', 35000, false, 3);
  raise notice 'Florería Shanon creada con 8 arreglos de ejemplo.';
end $$;
