-- Florería Shanon · Datos propios de una florería sobre el esquema base.
-- Pedido: quién recibe, mensaje para la tarjeta, fecha y horario de entrega, sorpresa.
-- Tienda: anticipación mínima (horas) y solo efectivo + transferencia.

-- 1. Columnas nuevas -----------------------------------------------------------
alter table public.orders
  add column if not exists recipient_name text check (recipient_name is null or char_length(recipient_name) between 2 and 80),
  add column if not exists recipient_phone text check (recipient_phone is null or recipient_phone ~ '^\d{10,13}$'),
  add column if not exists card_message text check (card_message is null or char_length(card_message) <= 200),
  add column if not exists delivery_date date,
  add column if not exists delivery_slot text check (delivery_slot is null or delivery_slot in ('manana', 'tarde', 'noche')),
  add column if not exists is_surprise boolean not null default false;

create index if not exists orders_restaurant_delivery_idx on public.orders (restaurant_id, delivery_date, delivery_slot);

alter table public.restaurants
  add column if not exists min_lead_hours integer not null default 3 check (min_lead_hours between 0 and 72);
grant update (min_lead_hours) on public.restaurants to authenticated;

-- Solo efectivo y transferencia.
alter table public.restaurants alter column payment_methods set default '{cash,transfer}';

-- 2. Alta de pedidos con los datos de la florería -------------------------------
create or replace function public.create_order_internal(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_restaurant uuid := (p ->> 'restaurant_id')::uuid;
  v_key uuid := (p ->> 'idempotency_key')::uuid;
  v_phone text := p ->> 'customer_phone';
  v_tz text;
  v_limit integer;
  v_number integer;
  v_order public.orders;
  v_item_id uuid;
  v_line jsonb;
  v_opt jsonb;
  v_i integer := 0;
  v_sum integer := 0;
begin
  select * into v_order from public.orders where restaurant_id = v_restaurant and idempotency_key = v_key;
  if found then
    return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
      'public_token', v_order.public_token, 'total', v_order.total, 'created_at', v_order.created_at, 'created', false);
  end if;

  select timezone into v_tz from public.restaurants where id = v_restaurant and status = 'active';
  if not found then
    raise exception 'Florería no disponible' using errcode = 'P0001', hint = 'RESTAURANT_UNAVAILABLE';
  end if;

  v_limit := private.plan_limit(v_restaurant, 'max_orders_per_month');
  if v_limit is not null and (
    select count(*) from public.orders
    where restaurant_id = v_restaurant
      and created_at >= (date_trunc('month', now() at time zone v_tz) at time zone v_tz)
  ) >= v_limit then
    raise exception 'Límite mensual de pedidos alcanzado' using errcode = 'P0001', hint = 'PLAN_LIMIT';
  end if;

  if (select count(*) from public.orders
      where restaurant_id = v_restaurant and customer_phone = v_phone
        and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Demasiados pedidos seguidos' using errcode = 'P0001', hint = 'RATE_LIMIT';
  end if;

  select coalesce(sum((l ->> 'line_total')::integer), 0) into v_sum from jsonb_array_elements(p -> 'lines') l;
  if jsonb_array_length(p -> 'lines') = 0
     or v_sum <> (p ->> 'subtotal')::integer
     or (p ->> 'total')::integer <> (p ->> 'subtotal')::integer - (p ->> 'discount')::integer + (p ->> 'delivery_fee')::integer then
    raise exception 'Totales inconsistentes' using errcode = 'P0001', hint = 'TOTALS_MISMATCH';
  end if;

  if p ->> 'coupon_id' is not null then
    update public.coupons set uses_count = uses_count + 1
    where id = (p ->> 'coupon_id')::uuid and restaurant_id = v_restaurant and is_active
      and (max_uses is null or uses_count < max_uses);
    if not found then
      raise exception 'Cupón agotado' using errcode = 'P0001', hint = 'COUPON_EXHAUSTED';
    end if;
  end if;

  update private.order_counters set next_number = next_number + 1
  where restaurant_id = v_restaurant returning next_number - 1 into v_number;

  begin
    insert into public.orders (restaurant_id, order_number, idempotency_key, payment_method, fulfillment,
      customer_name, customer_phone, notes, subtotal, discount, delivery_fee, total, coupon_id, coupon_code, cash_tendered,
      recipient_name, recipient_phone, card_message, delivery_date, delivery_slot, is_surprise)
    values (v_restaurant, v_number, v_key, (p ->> 'payment_method')::public.payment_method,
      (p ->> 'fulfillment')::public.fulfillment_type, p ->> 'customer_name', v_phone, nullif(p ->> 'notes', ''),
      (p ->> 'subtotal')::integer, (p ->> 'discount')::integer, (p ->> 'delivery_fee')::integer,
      (p ->> 'total')::integer, (p ->> 'coupon_id')::uuid, p ->> 'coupon_code',
      case when p ->> 'payment_method' = 'cash' then (p ->> 'cash_tendered')::integer end,
      nullif(p ->> 'recipient_name', ''), nullif(p ->> 'recipient_phone', ''), nullif(p ->> 'card_message', ''),
      (p ->> 'delivery_date')::date, p ->> 'delivery_slot', coalesce((p ->> 'is_surprise')::boolean, false))
    returning * into v_order;
  exception when unique_violation then
    select * into v_order from public.orders where restaurant_id = v_restaurant and idempotency_key = v_key;
    return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
      'public_token', v_order.public_token, 'total', v_order.total, 'created_at', v_order.created_at, 'created', false);
  end;

  if v_order.fulfillment = 'delivery' then
    insert into public.addresses (restaurant_id, order_id, street, neighborhood, city, postal_code, "references", maps_url)
    values (v_restaurant, v_order.id, p -> 'address' ->> 'street', p -> 'address' ->> 'neighborhood',
      coalesce(p -> 'address' ->> 'city', ''), nullif(p -> 'address' ->> 'postal_code', ''),
      coalesce(p -> 'address' ->> 'references', ''), nullif(p -> 'address' ->> 'maps_url', ''));
  end if;

  for v_line in select * from jsonb_array_elements(p -> 'lines') loop
    insert into public.order_items (restaurant_id, order_id, product_id, product_name, unit_base_price,
      unit_options_price, unit_price, quantity, promo_discount, promo_label, line_total, removed_ingredients, notes, sort_order)
    values (v_restaurant, v_order.id, (v_line ->> 'product_id')::uuid, v_line ->> 'product_name',
      (v_line ->> 'unit_base_price')::integer, (v_line ->> 'unit_options_price')::integer,
      (v_line ->> 'unit_price')::integer, (v_line ->> 'quantity')::integer,
      coalesce((v_line ->> 'promo_discount')::integer, 0), v_line ->> 'promo_label', (v_line ->> 'line_total')::integer,
      coalesce(array(select jsonb_array_elements_text(v_line -> 'removed_ingredients')), '{}'),
      v_line ->> 'notes', v_i)
    returning id into v_item_id;
    v_i := v_i + 1;

    for v_opt in select * from jsonb_array_elements(v_line -> 'options') loop
      insert into public.order_item_options (restaurant_id, order_item_id, option_id, option_value_id,
        group_name, value_name, price_delta)
      values (v_restaurant, v_item_id, (v_opt ->> 'group_id')::uuid, (v_opt ->> 'value_id')::uuid,
        v_opt ->> 'group_name', v_opt ->> 'value_name', (v_opt ->> 'price_delta')::integer);
    end loop;
  end loop;

  insert into public.payments (restaurant_id, order_id, method, amount, reference)
  values (v_restaurant, v_order.id, v_order.payment_method, v_order.total, 'PEDIDO ' || v_number);

  insert into public.order_status_history (restaurant_id, order_id, from_status, to_status)
  values (v_restaurant, v_order.id, null, 'received');

  return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
    'public_token', v_order.public_token, 'total', v_order.total, 'created_at', v_order.created_at, 'created', true);
end $function$;

-- 3. Seguimiento del cliente: también la fecha y el horario de entrega ----------
do $$
begin
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'private' and p.proname = 'order_tracking_base') then
    alter function public.get_order_tracking(uuid) rename to order_tracking_base;
    alter function public.order_tracking_base(uuid) set schema private;
  end if;
end $$;

create or replace function public.get_order_tracking(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.order_tracking_base(p_token) || jsonb_build_object(
    'delivery_date', o.delivery_date, 'delivery_slot', o.delivery_slot,
    'recipient_name', o.recipient_name, 'is_surprise', o.is_surprise)
  from public.orders o where o.public_token = p_token;
$$;
revoke all on function public.get_order_tracking(uuid) from public;
grant execute on function public.get_order_tracking(uuid) to anon, authenticated, service_role;

-- 4. Registro desde "Crear cuenta": valores de florería ------------------------
create or replace function public.register_restaurant(p_name text, p_admin_name text, p_whatsapp text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_rid uuid;
  v_slug text;
  v_base text;
  v_n integer := 1;
  v_digits text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_name text := btrim(coalesce(p_name, ''));
begin
  if v_uid is null then
    raise exception 'Inicia sesión para registrar tu florería' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('register_restaurant:' || v_uid::text));

  select r.id, r.slug into v_rid, v_slug
  from public.restaurant_users ru join public.restaurants r on r.id = ru.restaurant_id
  where ru.user_id = v_uid and ru.role = 'owner'
  limit 1;
  if found then
    return jsonb_build_object('restaurant_id', v_rid, 'slug', v_slug, 'created', false);
  end if;

  -- El dueño de Florería Shanon (correo registrado en la florería) la reclama en lugar de crear otra.
  select email into v_email from auth.users where id = v_uid;
  select r.id, r.slug into v_rid, v_slug from public.restaurants r
  where lower(r.email) = lower(v_email)
    and not exists (select 1 from public.restaurant_users ru where ru.restaurant_id = r.id and ru.role = 'owner')
  order by r.created_at limit 1;
  if found then
    insert into public.restaurant_users (restaurant_id, user_id, role) values (v_rid, v_uid, 'owner');
    update public.profiles set full_name = btrim(coalesce(p_admin_name, ''))
    where id = v_uid and btrim(coalesce(p_admin_name, '')) <> '';
    return jsonb_build_object('restaurant_id', v_rid, 'slug', v_slug, 'created', false);
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'El nombre de la florería debe tener entre 2 y 80 caracteres' using errcode = 'P0001', hint = 'INVALID_NAME';
  end if;
  if char_length(v_digits) < 10 or char_length(v_digits) > 15 then
    raise exception 'Número de WhatsApp inválido' using errcode = 'P0001', hint = 'INVALID_WHATSAPP';
  end if;
  if char_length(v_digits) = 10 then
    v_digits := '52' || v_digits;
  end if;

  v_base := lower(translate(v_name, 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun'));
  v_base := btrim(regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'), '-');
  v_base := btrim(left(v_base, 40), '-');
  if v_base = '' then v_base := 'floreria'; end if;
  v_slug := v_base;
  while exists (select 1 from public.restaurants where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into public.restaurants (slug, name, whatsapp, phone, email, status, accepting_orders, store_mode,
    pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from, timezone, brand_color, payment_methods)
  values (v_slug, v_name, v_digits, right(v_digits, 10), v_email,
    'active', true, 'auto', true, true, 8000, 150000, 'America/Hermosillo', '#D6336C', '{cash,transfer}')
  returning id into v_rid;

  insert into public.subscriptions (restaurant_id, plan_id, status, current_period_end)
  select v_rid, p.id, 'trialing', current_date + 14
  from public.plans p where p.is_active order by p.sort_order limit 1;

  insert into public.restaurant_users (restaurant_id, user_id, role) values (v_rid, v_uid, 'owner');

  insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at)
  select v_rid, d, case when d = 0 then '10:00'::time else '09:00'::time end, case when d = 0 then '14:00'::time else '19:00'::time end
  from generate_series(0, 6) d;

  insert into public.categories (restaurant_id, name, sort_order)
  values (v_rid, 'Ramos', 0), (v_rid, 'Arreglos', 1), (v_rid, 'Cajas y canastas', 2);

  update public.profiles set full_name = btrim(coalesce(p_admin_name, ''))
  where id = v_uid and btrim(coalesce(p_admin_name, '')) <> '';

  insert into public.audit_log (restaurant_id, actor_id, action, entity, entity_id, details)
  values (v_rid, v_uid, 'restaurant.registered', 'restaurant', v_rid, jsonb_build_object('slug', v_slug));

  return jsonb_build_object('restaurant_id', v_rid, 'slug', v_slug, 'created', true);
end $$;
revoke all on function public.register_restaurant(text, text, text) from public, anon;
grant execute on function public.register_restaurant(text, text, text) to authenticated;

-- 5. Tiempo real de pedidos para el panel --------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
