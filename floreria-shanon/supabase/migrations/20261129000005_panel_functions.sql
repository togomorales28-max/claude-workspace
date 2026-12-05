-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · 5 · Funciones para la tienda y los paneles
-- ════════════════════════════════════════════════════════════════════════

-- Cupón para mostrar el descuento en el carrito. Solo devuelve el cupón cuyo
-- código se escribió (no permite listarlos). La validez definitiva y el consumo
-- se deciden en create-order.
create function public.check_coupon(p_slug text, p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('code', c.code, 'type', c.type, 'value', c.value, 'min_subtotal', c.min_subtotal,
    'max_discount', c.max_discount, 'starts_at', c.starts_at, 'ends_at', c.ends_at, 'max_uses', c.max_uses,
    'uses_count', c.uses_count, 'is_active', c.is_active)
  from public.coupons c join public.restaurants r on r.id = c.restaurant_id
  where r.slug = p_slug and r.status = 'active' and c.code = upper(trim(p_code));
$$;

-- Rol del usuario actual en un restaurante ('superadmin' si es CraftCode).
create function public.my_role(p_restaurant_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select role::text from public.restaurant_users where restaurant_id = p_restaurant_id and user_id = (select auth.uid())),
    case when private.is_superadmin() then 'superadmin' end
  );
$$;

create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_superadmin();
$$;

-- Equipo del restaurante con correo (auth.users no es accesible desde la API).
create function public.restaurant_members(p_restaurant_id uuid)
returns table (user_id uuid, full_name text, email text, role public.restaurant_role, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(p_restaurant_id) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query
    select ru.user_id, p.full_name, u.email::text, ru.role, ru.created_at
    from public.restaurant_users ru
    join public.profiles p on p.id = ru.user_id
    join auth.users u on u.id = ru.user_id
    where ru.restaurant_id = p_restaurant_id
    order by ru.role, p.full_name;
end $$;

-- Usuarios de la plataforma (solo CraftCode).
create function public.platform_users()
returns table (user_id uuid, full_name text, email text, platform_role public.platform_role,
  last_sign_in_at timestamptz, memberships jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_superadmin() then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query
    select p.id, p.full_name, u.email::text, p.platform_role, u.last_sign_in_at,
      coalesce((select jsonb_agg(jsonb_build_object('restaurant_id', r.id, 'restaurant', r.name, 'role', ru.role) order by r.name)
        from public.restaurant_users ru join public.restaurants r on r.id = ru.restaurant_id
        where ru.user_id = p.id), '[]'::jsonb)
    from public.profiles p join auth.users u on u.id = p.id
    order by u.created_at desc;
end $$;

-- Reordenar (categorías o productos) en una sola llamada.
create function public.reorder_items(p_table text, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  if p_table not in ('categories', 'products') then
    raise exception 'Tabla no permitida' using errcode = '22023';
  end if;
  execute format('select restaurant_id from public.%I where id = $1', p_table) into rid using p_ids[1];
  if rid is null or not private.is_manager(rid) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  execute format(
    'update public.%I t set sort_order = x.ord from unnest($1) with ordinality as x(id, ord)
     where t.id = x.id and t.restaurant_id = $2', p_table) using p_ids, rid;
end $$;

-- Reemplazar el horario semanal completo de forma atómica.
create function public.set_restaurant_hours(p_restaurant_id uuid, p_hours jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_manager(p_restaurant_id) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  delete from public.restaurant_hours where restaurant_id = p_restaurant_id;
  insert into public.restaurant_hours (restaurant_id, weekday, opens_at, closes_at)
  select p_restaurant_id, (h ->> 'weekday')::smallint, (h ->> 'opens_at')::time, (h ->> 'closes_at')::time
  from jsonb_array_elements(p_hours) h;
end $$;

-- Ventas por día para la gráfica del panel (zona horaria del restaurante).
create function public.restaurant_daily_sales(p_restaurant_id uuid, p_days integer default 14)
returns table (day date, orders integer, sales integer)
language plpgsql stable security definer set search_path = '' as $$
declare tz text;
begin
  if not private.is_member(p_restaurant_id) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select timezone into tz from public.restaurants where id = p_restaurant_id;
  return query
    with days as (
      select generate_series((now() at time zone tz)::date - (least(greatest(p_days, 1), 90) - 1),
                             (now() at time zone tz)::date, interval '1 day')::date as d
    )
    select days.d,
      coalesce(count(o.id) filter (where o.status <> 'cancelled'), 0)::integer,
      coalesce(sum(o.total) filter (where o.payment_status = 'approved'), 0)::integer
    from days
    left join public.orders o on o.restaurant_id = p_restaurant_id and (o.created_at at time zone tz)::date = days.d
    group by days.d order by days.d;
end $$;

revoke execute on function public.check_coupon(text, text), public.my_role(uuid), public.is_platform_admin(),
  public.restaurant_members(uuid), public.platform_users(), public.reorder_items(text, uuid[]),
  public.set_restaurant_hours(uuid, jsonb), public.restaurant_daily_sales(uuid, integer) from public, anon, authenticated;
grant execute on function public.check_coupon(text, text) to anon, authenticated;
grant execute on function public.my_role(uuid), public.is_platform_admin(), public.restaurant_members(uuid),
  public.platform_users(), public.reorder_items(text, uuid[]), public.set_restaurant_hours(uuid, jsonb),
  public.restaurant_daily_sales(uuid, integer) to authenticated;
