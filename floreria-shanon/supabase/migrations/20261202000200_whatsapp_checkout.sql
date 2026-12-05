-- Burger Steak 2.0 · Checkout por WhatsApp, registro de restaurantes y operación en tiempo real.
-- Todo es aditivo: la versión anterior de la app sigue funcionando.

-- 1. Columnas nuevas ---------------------------------------------------------
alter table public.orders
  add column if not exists cash_tendered integer check (cash_tendered is null or cash_tendered >= 0);

alter table public.addresses
  add column if not exists maps_url text check (maps_url is null or maps_url ~ '^https://');

alter table public.restaurant_bank_accounts
  add column if not exists card_number text check (card_number is null or card_number ~ '^\d{15,16}$');

alter table public.restaurants
  add column if not exists store_mode text not null default 'auto' check (store_mode in ('auto', 'open', 'closed')),
  add column if not exists payment_methods text[] not null default '{cash,card,transfer}'
    check (payment_methods <@ array['cash', 'card', 'transfer']::text[] and cardinality(payment_methods) > 0);

-- El interruptor anterior (accepting_orders) se respeta como "cerrada".
update public.restaurants set store_mode = 'closed' where accepting_orders = false and store_mode = 'auto';

-- 2. Datos de pago públicos (CLABE / tarjeta) para mostrarlos en el checkout ---
create or replace function public.get_public_payment_info(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select jsonb_build_object(
    'bank_name', b.bank_name,
    'account_holder', b.account_holder,
    'clabe', nullif(b.clabe, ''),
    'card_number', b.card_number,
    'instructions', b.instructions)
  from public.restaurants r
  join public.restaurant_bank_accounts b on b.restaurant_id = r.id
  where r.slug = p_slug and r.status = 'active' and 'transfer' = any (r.payment_methods);
$$;
revoke all on function public.get_public_payment_info(text) from public;
grant execute on function public.get_public_payment_info(text) to anon, authenticated;

-- 3. Registro de restaurante desde la pantalla "Crear cuenta" -------------------
create or replace function public.register_restaurant(p_name text, p_admin_name text, p_whatsapp text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_uid uuid := auth.uid();
  v_rid uuid;
  v_slug text;
  v_base text;
  v_n integer := 1;
  v_digits text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_name text := btrim(coalesce(p_name, ''));
begin
  if v_uid is null then
    raise exception 'Inicia sesión para registrar tu restaurante' using errcode = '42501';
  end if;

  -- Evita restaurantes duplicados si el cliente reintenta en paralelo.
  perform pg_advisory_xact_lock(hashtext('register_restaurant:' || v_uid::text));

  select r.id, r.slug into v_rid, v_slug
  from public.restaurant_users ru join public.restaurants r on r.id = ru.restaurant_id
  where ru.user_id = v_uid and ru.role = 'owner'
  limit 1;
  if found then
    return jsonb_build_object('restaurant_id', v_rid, 'slug', v_slug, 'created', false);
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'El nombre del restaurante debe tener entre 2 y 80 caracteres' using errcode = 'P0001', hint = 'INVALID_NAME';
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
  if v_base = '' then v_base := 'restaurante'; end if;
  v_slug := v_base;
  while exists (select 1 from public.restaurants where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into public.restaurants (slug, name, whatsapp, phone, email, status, accepting_orders, store_mode,
    pickup_enabled, delivery_enabled, delivery_fee, timezone)
  values (v_slug, v_name, v_digits, right(v_digits, 10), (select email from auth.users where id = v_uid),
    'active', true, 'auto', true, true, 0, 'America/Hermosillo')
  returning id into v_rid;

  insert into public.subscriptions (restaurant_id, plan_id, status, current_period_end)
  select v_rid, p.id, 'trialing', current_date + 14
  from public.plans p where p.is_active order by p.sort_order limit 1;

  insert into public.restaurant_users (restaurant_id, user_id, role) values (v_rid, v_uid, 'owner');

  insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at)
  select v_rid, d, '12:00', '22:00' from generate_series(0, 6) d;

  insert into public.categories (restaurant_id, name, sort_order)
  values (v_rid, 'Hamburguesas', 0), (v_rid, 'Papas y extras', 1), (v_rid, 'Bebidas', 2);

  update public.profiles set full_name = btrim(coalesce(p_admin_name, ''))
  where id = v_uid and btrim(coalesce(p_admin_name, '')) <> '';

  insert into public.audit_log (restaurant_id, actor_id, action, entity, entity_id, details)
  values (v_rid, v_uid, 'restaurant.registered', 'restaurant', v_rid, jsonb_build_object('slug', v_slug));

  return jsonb_build_object('restaurant_id', v_rid, 'slug', v_slug, 'created', true);
end $$;
revoke all on function public.register_restaurant(text, text, text) from public, anon;
grant execute on function public.register_restaurant(text, text, text) to authenticated;

-- 4. Alta de pedidos: guarda "¿con cuánto pagas?" y la ubicación del cliente ----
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
    raise exception 'Restaurante no disponible' using errcode = 'P0001', hint = 'RESTAURANT_UNAVAILABLE';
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
      customer_name, customer_phone, notes, subtotal, discount, delivery_fee, total, coupon_id, coupon_code, cash_tendered)
    values (v_restaurant, v_number, v_key, (p ->> 'payment_method')::public.payment_method,
      (p ->> 'fulfillment')::public.fulfillment_type, p ->> 'customer_name', v_phone, nullif(p ->> 'notes', ''),
      (p ->> 'subtotal')::integer, (p ->> 'discount')::integer, (p ->> 'delivery_fee')::integer,
      (p ->> 'total')::integer, (p ->> 'coupon_id')::uuid, p ->> 'coupon_code',
      case when p ->> 'payment_method' = 'cash' then (p ->> 'cash_tendered')::integer end)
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

-- 5. Estados: efectivo/tarjeta se cobran al entregar ---------------------------
create or replace function public.update_order_status(p_order_id uuid, p_status order_status, p_note text default null::text)
returns orders
language plpgsql
security definer
set search_path to ''
as $function$
declare
  o public.orders;
  flow public.order_status[];
  idx integer;
  v_from public.order_status;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or not private.is_member(o.restaurant_id) then
    raise exception 'Pedido no encontrado' using errcode = 'P0001', hint = 'NOT_FOUND';
  end if;
  v_from := o.status;
  if o.status in ('delivered', 'cancelled') then
    raise exception 'El pedido ya está cerrado' using errcode = 'P0001', hint = 'ORDER_CLOSED';
  end if;

  if p_status <> 'cancelled' then
    flow := case o.fulfillment
      when 'pickup' then array['received', 'accepted', 'preparing', 'ready', 'delivered']::public.order_status[]
      else array['received', 'accepted', 'preparing', 'ready', 'on_the_way', 'delivered']::public.order_status[]
    end;
    idx := array_position(flow, o.status);
    if idx is null or flow[idx + 1] is distinct from p_status then
      raise exception 'Cambio de estado no permitido' using errcode = 'P0001', hint = 'INVALID_TRANSITION';
    end if;
    -- Solo la transferencia se confirma antes de cocinar; efectivo y tarjeta se cobran al entregar.
    if o.payment_method::text = 'transfer' and p_status in ('preparing', 'ready', 'on_the_way', 'delivered')
       and o.payment_status <> 'approved' then
      raise exception 'Confirma la transferencia antes de preparar el pedido' using errcode = 'P0001', hint = 'PAYMENT_REQUIRED';
    end if;
  end if;

  update public.orders set
    status = p_status,
    accepted_at = case when p_status = 'accepted' then now() else accepted_at end,
    completed_at = case when p_status = 'delivered' then now() else completed_at end,
    cancelled_at = case when p_status = 'cancelled' then now() else cancelled_at end,
    cancel_reason = case when p_status = 'cancelled' then nullif(trim(p_note), '') else cancel_reason end,
    payment_status = case
      when p_status = 'cancelled' and payment_status in ('pending', 'rejected') then 'cancelled'::public.payment_status
      when p_status = 'delivered' and payment_method::text <> 'transfer' and payment_status = 'pending' then 'approved'::public.payment_status
      else payment_status end
  where id = o.id
  returning * into o;

  if p_status = 'cancelled' then
    update public.payments set status = 'cancelled'
    where order_id = o.id and status in ('pending', 'rejected');
    if o.coupon_id is not null then
      update public.coupons set uses_count = greatest(uses_count - 1, 0) where id = o.coupon_id;
    end if;
  elsif p_status = 'delivered' and o.payment_method::text <> 'transfer' then
    update public.payments set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now()
    where order_id = o.id and status = 'pending';
  end if;

  insert into public.order_status_history (restaurant_id, order_id, from_status, to_status, changed_by, note)
  values (o.restaurant_id, o.id, v_from, p_status, (select auth.uid()), nullif(trim(p_note), ''));

  return o;
end $function$;

-- 6. Tiempo real: la tienda refleja "Agotado" y "Cerrada" al instante -----------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'products') then
    alter publication supabase_realtime add table public.products;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'restaurants') then
    alter publication supabase_realtime add table public.restaurants;
  end if;
end $$;
