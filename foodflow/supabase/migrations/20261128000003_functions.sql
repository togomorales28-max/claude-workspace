-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · 3/4 · Funciones de negocio
-- Errores de negocio: errcode P0001 y el código en HINT (lo traduce el cliente).
-- ════════════════════════════════════════════════════════════════════════

-- ─── Crear pedido (solo Edge Function `create-order`, con service role) ──
-- La Edge Function ya validó y calculó el pedido con el motor de precios
-- compartido usando datos de la base. Aquí se vuelve a comprobar la
-- aritmética y se inserta todo en una sola transacción.
create function public.create_order_internal(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
  -- Idempotencia: el mismo intento de compra devuelve el mismo pedido.
  select * into v_order from public.orders where restaurant_id = v_restaurant and idempotency_key = v_key;
  if found then
    return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
      'public_token', v_order.public_token, 'total', v_order.total, 'created', false);
  end if;

  select timezone into v_tz from public.restaurants where id = v_restaurant and status = 'active';
  if not found then
    raise exception 'Restaurante no disponible' using errcode = 'P0001', hint = 'RESTAURANT_UNAVAILABLE';
  end if;

  -- Límite mensual del plan (mes calendario en la zona del restaurante).
  v_limit := private.plan_limit(v_restaurant, 'max_orders_per_month');
  if v_limit is not null and (
    select count(*) from public.orders
    where restaurant_id = v_restaurant
      and created_at >= (date_trunc('month', now() at time zone v_tz) at time zone v_tz)
  ) >= v_limit then
    raise exception 'Límite mensual de pedidos alcanzado' using errcode = 'P0001', hint = 'PLAN_LIMIT';
  end if;

  -- Freno anti-abuso: máximo 5 pedidos por teléfono en 10 minutos.
  if (select count(*) from public.orders
      where restaurant_id = v_restaurant and customer_phone = v_phone
        and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Demasiados pedidos seguidos' using errcode = 'P0001', hint = 'RATE_LIMIT';
  end if;

  -- Defensa en profundidad: la suma de las líneas debe cuadrar con los totales.
  select coalesce(sum((l ->> 'line_total')::integer), 0) into v_sum from jsonb_array_elements(p -> 'lines') l;
  if jsonb_array_length(p -> 'lines') = 0
     or v_sum <> (p ->> 'subtotal')::integer
     or (p ->> 'total')::integer <> (p ->> 'subtotal')::integer - (p ->> 'discount')::integer + (p ->> 'delivery_fee')::integer then
    raise exception 'Totales inconsistentes' using errcode = 'P0001', hint = 'TOTALS_MISMATCH';
  end if;

  -- Cupón: consumo atómico (dos pedidos simultáneos no pueden rebasar max_uses).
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
      customer_name, customer_phone, notes, subtotal, discount, delivery_fee, total, coupon_id, coupon_code)
    values (v_restaurant, v_number, v_key, (p ->> 'payment_method')::public.payment_method,
      (p ->> 'fulfillment')::public.fulfillment_type, p ->> 'customer_name', v_phone, nullif(p ->> 'notes', ''),
      (p ->> 'subtotal')::integer, (p ->> 'discount')::integer, (p ->> 'delivery_fee')::integer,
      (p ->> 'total')::integer, (p ->> 'coupon_id')::uuid, p ->> 'coupon_code')
    returning * into v_order;
  exception when unique_violation then
    -- Otro request con la misma llave ganó la carrera: devolver ese pedido.
    select * into v_order from public.orders where restaurant_id = v_restaurant and idempotency_key = v_key;
    return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
      'public_token', v_order.public_token, 'total', v_order.total, 'created', false);
  end;

  if v_order.fulfillment = 'delivery' then
    insert into public.addresses (restaurant_id, order_id, street, neighborhood, city, postal_code, "references")
    values (v_restaurant, v_order.id, p -> 'address' ->> 'street', p -> 'address' ->> 'neighborhood',
      coalesce(p -> 'address' ->> 'city', ''), nullif(p -> 'address' ->> 'postal_code', ''),
      coalesce(p -> 'address' ->> 'references', ''));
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
    'public_token', v_order.public_token, 'total', v_order.total, 'created', true);
end $$;

-- ─── Seguimiento público del pedido ─────────────────────────────────────
-- Con el token (no con el número) para que nadie pueda recorrer pedidos ajenos.
create function public.get_order_tracking(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'payment_status', o.payment_status,
    'payment_method', o.payment_method,
    'fulfillment', o.fulfillment,
    'customer_name', o.customer_name,
    'subtotal', o.subtotal,
    'discount', o.discount,
    'delivery_fee', o.delivery_fee,
    'total', o.total,
    'coupon_code', o.coupon_code,
    'cancel_reason', o.cancel_reason,
    'created_at', o.created_at,
    'restaurant', jsonb_build_object('name', r.name, 'slug', r.slug, 'logo_url', r.logo_url,
      'brand_color', r.brand_color, 'phone', r.phone, 'whatsapp', r.whatsapp, 'currency', r.currency,
      'prep_time_minutes', r.prep_time_minutes, 'delivery_time_minutes', r.delivery_time_minutes),
    'payment', jsonb_build_object('reference', pay.reference, 'amount', pay.amount,
      'proof_uploaded', pay.proof_path is not null, 'proof_uploaded_at', pay.proof_uploaded_at,
      'rejection_reason', case when pay.status = 'rejected' then pay.rejection_reason end),
    -- Datos bancarios solo mientras el pago está por hacerse.
    'bank', case when o.payment_status in ('pending', 'rejected') and o.status <> 'cancelled' then
      (select jsonb_build_object('bank_name', b.bank_name, 'account_holder', b.account_holder,
         'clabe', b.clabe, 'instructions', b.instructions)
       from public.restaurant_bank_accounts b where b.restaurant_id = o.restaurant_id) end,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('name', i.product_name, 'quantity', i.quantity,
        'unit_price', i.unit_price, 'promo_discount', i.promo_discount, 'promo_label', i.promo_label,
        'line_total', i.line_total, 'notes', i.notes,
        'removed_ingredients', i.removed_ingredients,
        'options', coalesce((select jsonb_agg(jsonb_build_object('group', io.group_name,
          'value', io.value_name, 'price_delta', io.price_delta))
          from public.order_item_options io where io.order_item_id = i.id), '[]'::jsonb))
        order by i.sort_order)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('status', h.to_status, 'at', h.created_at) order by h.created_at)
      from public.order_status_history h where h.order_id = o.id), '[]'::jsonb)
  )
  from public.orders o
  join public.restaurants r on r.id = o.restaurant_id
  join public.payments pay on pay.order_id = o.id
  where o.public_token = p_token;
$$;

-- ─── Cambiar estado del pedido (panel) ──────────────────────────────────
create function public.update_order_status(p_order_id uuid, p_status public.order_status, p_note text default null)
returns public.orders
language plpgsql security definer set search_path = '' as $$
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
    -- Se puede aceptar sin pago, pero no preparar hasta confirmar la transferencia.
    if p_status in ('preparing', 'ready', 'on_the_way', 'delivered') and o.payment_status <> 'approved' then
      raise exception 'Confirma el pago antes de preparar el pedido' using errcode = 'P0001', hint = 'PAYMENT_REQUIRED';
    end if;
  end if;

  update public.orders set
    status = p_status,
    accepted_at = case when p_status = 'accepted' then now() else accepted_at end,
    completed_at = case when p_status = 'delivered' then now() else completed_at end,
    cancelled_at = case when p_status = 'cancelled' then now() else cancelled_at end,
    cancel_reason = case when p_status = 'cancelled' then nullif(trim(p_note), '') else cancel_reason end,
    payment_status = case when p_status = 'cancelled' and payment_status in ('pending', 'rejected')
                          then 'cancelled'::public.payment_status else payment_status end
  where id = o.id
  returning * into o;

  if p_status = 'cancelled' then
    update public.payments set status = 'cancelled'
    where order_id = o.id and status in ('pending', 'rejected');
    -- Devolver el uso del cupón.
    if o.coupon_id is not null then
      update public.coupons set uses_count = greatest(uses_count - 1, 0) where id = o.coupon_id;
    end if;
  end if;

  insert into public.order_status_history (restaurant_id, order_id, from_status, to_status, changed_by, note)
  values (o.restaurant_id, o.id, v_from, p_status, (select auth.uid()), nullif(trim(p_note), ''));

  return o;
end $$;

-- ─── Revisar pago por transferencia (panel) ─────────────────────────────
create function public.review_payment(
  p_order_id uuid,
  p_status public.payment_status,
  p_tracking_key text default null,
  p_note text default null
) returns public.payments
language plpgsql security definer set search_path = '' as $$
declare
  pay public.payments;
  ord public.orders;
  allowed boolean;
begin
  select * into pay from public.payments where order_id = p_order_id for update;
  if not found or not private.is_member(pay.restaurant_id) then
    raise exception 'Pago no encontrado' using errcode = 'P0001', hint = 'NOT_FOUND';
  end if;
  select * into ord from public.orders where id = p_order_id;
  if ord.status = 'cancelled' and p_status <> 'refunded' then
    raise exception 'El pedido está cancelado' using errcode = 'P0001', hint = 'ORDER_CLOSED';
  end if;
  if p_status = 'refunded' and not private.is_manager(pay.restaurant_id) then
    raise exception 'Solo un administrador puede registrar reembolsos' using errcode = '42501';
  end if;

  allowed := case pay.status
    when 'pending' then p_status in ('approved', 'rejected')
    when 'rejected' then p_status in ('pending', 'approved')
    when 'approved' then p_status = 'refunded'
    else false
  end;
  if not allowed then
    raise exception 'Cambio de estado de pago no permitido' using errcode = 'P0001', hint = 'INVALID_TRANSITION';
  end if;
  if p_status = 'rejected' and nullif(trim(p_note), '') is null then
    raise exception 'Indica el motivo del rechazo' using errcode = 'P0001', hint = 'REASON_REQUIRED';
  end if;

  begin
    update public.payments set
      status = p_status,
      tracking_key = case when p_status = 'approved' then coalesce(nullif(upper(trim(p_tracking_key)), ''), tracking_key)
                          else tracking_key end,
      rejection_reason = case when p_status = 'rejected' then trim(p_note) else rejection_reason end,
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
    where id = pay.id
    returning * into pay;
  exception when unique_violation then
    raise exception 'Esa clave de rastreo ya se usó en otro pedido' using errcode = 'P0001', hint = 'TRACKING_KEY_USED';
  end;

  update public.orders set payment_status = p_status where id = p_order_id;

  insert into public.audit_log (restaurant_id, actor_id, action, entity, entity_id, details)
  values (pay.restaurant_id, (select auth.uid()), 'payment.' || p_status, 'payment', pay.id,
    jsonb_build_object('order_number', ord.order_number, 'amount', pay.amount,
      'tracking_key', pay.tracking_key, 'note', nullif(trim(p_note), '')));

  return pay;
end $$;

-- ─── Estadísticas del restaurante ───────────────────────────────────────
create function public.restaurant_stats(p_restaurant_id uuid, p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not private.is_member(p_restaurant_id) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;

  with o as (
    select * from public.orders
    where restaurant_id = p_restaurant_id and created_at >= p_from and created_at < p_to
  )
  select jsonb_build_object(
    'orders', (select count(*) from o where status <> 'cancelled'),
    'sales', (select coalesce(sum(total), 0) from o where payment_status = 'approved'),
    'pending', (select count(*) from o where status in ('received', 'accepted', 'preparing', 'ready', 'on_the_way')),
    'awaiting_payment', (select count(*) from o where payment_status in ('pending', 'rejected') and status <> 'cancelled'),
    'completed', (select count(*) from o where status = 'delivered'),
    'cancelled', (select count(*) from o where status = 'cancelled'),
    'average_ticket', (select coalesce(round(avg(total)), 0) from o where payment_status = 'approved'),
    'top_products', coalesce((
      select jsonb_agg(t) from (
        select i.product_name as name, sum(i.quantity)::integer as quantity, sum(i.line_total)::integer as revenue
        from public.order_items i join o on o.id = i.order_id
        where o.status <> 'cancelled'
        group by i.product_name order by sum(i.quantity) desc, i.product_name limit 5
      ) t), '[]'::jsonb)
  ) into result;
  return result;
end $$;

-- ─── Estadísticas de la plataforma (CraftCode) ──────────────────────────
create function public.platform_stats(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not private.is_superadmin() then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'restaurants_active', (select count(*) from public.restaurants where status = 'active'),
    'restaurants_suspended', (select count(*) from public.restaurants where status = 'suspended'),
    'orders', (select count(*) from public.orders where created_at >= p_from and created_at < p_to and status <> 'cancelled'),
    'sales', (select coalesce(sum(total), 0) from public.orders where created_at >= p_from and created_at < p_to and payment_status = 'approved'),
    'by_restaurant', coalesce((
      select jsonb_agg(t order by t.orders desc) from (
        select r.id, r.name, r.slug, r.status, s.plan_id, s.status as subscription_status,
          count(o.id) filter (where o.status <> 'cancelled')::integer as orders,
          coalesce(sum(o.total) filter (where o.payment_status = 'approved'), 0)::integer as sales,
          max(o.created_at) as last_order_at
        from public.restaurants r
        left join public.subscriptions s on s.restaurant_id = r.id
        left join public.orders o on o.restaurant_id = r.id and o.created_at >= p_from and o.created_at < p_to
        group by r.id, s.plan_id, s.status
      ) t), '[]'::jsonb)
  ) into result;
  return result;
end $$;

-- ─── Privilegios de ejecución ───────────────────────────────────────────
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_superadmin(), private.has_role(uuid, public.restaurant_role[]),
  private.is_member(uuid), private.is_manager(uuid), private.is_public_restaurant(uuid), private.try_uuid(text)
  to anon, authenticated, service_role;

revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function public.create_order_internal(jsonb) to service_role;
grant execute on function public.get_order_tracking(uuid) to anon, authenticated, service_role;
grant execute on function public.update_order_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.review_payment(uuid, public.payment_status, text, text) to authenticated;
grant execute on function public.set_product_availability(uuid, boolean) to authenticated;
grant execute on function public.restaurant_stats(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.platform_stats(timestamptz, timestamptz) to authenticated;
