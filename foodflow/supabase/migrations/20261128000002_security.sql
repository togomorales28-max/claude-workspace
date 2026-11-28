-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · 2/4 · Seguridad: roles, RLS y privilegios
--
--  anon           → lee restaurantes activos y su menú. Nada más.
--  staff          → lee y opera pedidos/pagos de SU restaurante (vía funciones).
--  owner / admin  → además administra menú, cupones, horarios, cuenta y equipo.
--  superadmin     → CraftCode: todos los restaurantes, planes y suscripciones.
--  service_role   → Edge Functions (crear pedidos, subir comprobantes).
-- ════════════════════════════════════════════════════════════════════════

grant usage on schema private to anon, authenticated, service_role;

-- ─── Funciones auxiliares (security definer: evitan recursión de RLS) ────
create function private.is_superadmin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and platform_role = 'superadmin'
  );
$$;

create function private.has_role(rid uuid, roles public.restaurant_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.restaurant_users
    where restaurant_id = rid and user_id = (select auth.uid()) and role = any (roles)
  ) or private.is_superadmin();
$$;

create function private.is_member(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role(rid, array['owner', 'admin', 'staff']::public.restaurant_role[]);
$$;

create function private.is_manager(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role(rid, array['owner', 'admin']::public.restaurant_role[]);
$$;

create function private.is_public_restaurant(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.restaurants where id = rid and status = 'active');
$$;

/** Convierte texto a uuid sin lanzar error (rutas de Storage). */
create function private.try_uuid(v text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return v::uuid;
exception when others then
  return null;
end $$;

revoke all on all functions in schema private from public;
grant execute on function private.is_superadmin(), private.has_role(uuid, public.restaurant_role[]),
  private.is_member(uuid), private.is_manager(uuid), private.is_public_restaurant(uuid), private.try_uuid(text)
  to anon, authenticated, service_role;

-- ─── Privilegios base ───────────────────────────────────────────────────
-- Supabase concede todo por defecto; se recorta a lo necesario y RLS filtra filas.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- Lectura pública del escaparate
grant select on public.plans, public.restaurants, public.restaurant_hours, public.categories,
  public.products, public.product_options, public.product_option_values to anon, authenticated;

-- Panel (siempre acotado por RLS)
grant select on public.profiles, public.restaurant_users, public.subscriptions, public.restaurant_bank_accounts,
  public.coupons, public.orders, public.addresses, public.order_items, public.order_item_options,
  public.order_status_history, public.payments, public.audit_log to authenticated;

grant insert, update, delete on public.restaurant_hours, public.categories, public.products,
  public.product_options, public.product_option_values, public.coupons, public.restaurant_users,
  public.restaurant_bank_accounts to authenticated;
grant insert, update, delete on public.plans, public.subscriptions to authenticated;   -- RLS: solo superadmin
grant insert, delete on public.restaurants to authenticated;                           -- RLS: solo superadmin
grant update (name, description, logo_url, cover_url, brand_color, phone, whatsapp, email, address_line, city,
  timezone, accepting_orders, pickup_enabled, delivery_enabled, delivery_fee, free_delivery_from,
  min_order_amount, prep_time_minutes, delivery_time_minutes, delivery_area_note, slug, status)
  on public.restaurants to authenticated;
-- El usuario solo edita su nombre y teléfono; nunca su platform_role.
grant update (full_name, phone) on public.profiles to authenticated;
-- orders / payments / historial: sin escritura directa. Se cambian con
-- update_order_status() y review_payment(), que validan las reglas.

-- ─── RLS ────────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_hours enable row level security;
alter table public.restaurant_bank_accounts enable row level security;
alter table public.restaurant_users enable row level security;
alter table public.subscriptions enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_options enable row level security;
alter table public.product_option_values enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.addresses enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_options enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.audit_log enable row level security;
alter table private.order_counters enable row level security;

-- Perfiles: el propio, los compañeros de restaurante y CraftCode.
create policy profiles_select on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or private.is_superadmin()
  or exists (
    select 1 from public.restaurant_users mine
    join public.restaurant_users theirs on theirs.restaurant_id = mine.restaurant_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = profiles.id
  )
);
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Planes
create policy plans_select on public.plans for select to anon, authenticated
  using (is_active or private.is_superadmin());
create policy plans_write on public.plans for all to authenticated
  using (private.is_superadmin()) with check (private.is_superadmin());

-- Restaurantes
create policy restaurants_select on public.restaurants for select to anon, authenticated
  using (status = 'active' or private.is_member(id));
create policy restaurants_insert on public.restaurants for insert to authenticated
  with check (private.is_superadmin());
create policy restaurants_update on public.restaurants for update to authenticated
  using (private.is_manager(id)) with check (private.is_manager(id));
create policy restaurants_delete on public.restaurants for delete to authenticated
  using (private.is_superadmin());

-- slug y status solo los cambia CraftCode.
create function private.guard_restaurant_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not private.is_superadmin()
     and (new.slug is distinct from old.slug or new.status is distinct from old.status) then
    raise exception 'Solo CraftCode puede cambiar la URL o el estado del restaurante.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_restaurant_update before update on public.restaurants
  for each row execute function private.guard_restaurant_update();

-- Tablas de menú y horario: lectura pública si el restaurante está activo.
create policy hours_select on public.restaurant_hours for select to anon, authenticated
  using (private.is_public_restaurant(restaurant_id) or private.is_member(restaurant_id));
create policy hours_write on public.restaurant_hours for all to authenticated
  using (private.is_manager(restaurant_id)) with check (private.is_manager(restaurant_id));

create policy categories_select on public.categories for select to anon, authenticated
  using ((is_active and private.is_public_restaurant(restaurant_id)) or private.is_member(restaurant_id));
create policy categories_write on public.categories for all to authenticated
  using (private.is_manager(restaurant_id)) with check (private.is_manager(restaurant_id));

create policy products_select on public.products for select to anon, authenticated
  using ((is_active and private.is_public_restaurant(restaurant_id)) or private.is_member(restaurant_id));
create policy products_write on public.products for all to authenticated
  using (private.is_manager(restaurant_id)) with check (private.is_manager(restaurant_id));

-- El personal puede marcar productos como agotados (operación del día a día).
create function public.set_product_availability(p_product_id uuid, p_available boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  select restaurant_id into rid from public.products where id = p_product_id;
  if rid is null or not private.is_member(rid) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  update public.products set is_available = p_available where id = p_product_id;
end $$;

create policy options_select on public.product_options for select to anon, authenticated
  using (private.is_public_restaurant(restaurant_id) or private.is_member(restaurant_id));
create policy options_write on public.product_options for all to authenticated
  using (private.is_manager(restaurant_id)) with check (private.is_manager(restaurant_id));

create policy option_values_select on public.product_option_values for select to anon, authenticated
  using (private.is_public_restaurant(restaurant_id) or private.is_member(restaurant_id));
create policy option_values_write on public.product_option_values for all to authenticated
  using (private.is_manager(restaurant_id)) with check (private.is_manager(restaurant_id));

-- Cuenta bancaria: solo el equipo del restaurante (el cliente la recibe con su pedido).
create policy bank_select on public.restaurant_bank_accounts for select to authenticated
  using (private.is_member(restaurant_id));
create policy bank_write on public.restaurant_bank_accounts for all to authenticated
  using (private.is_manager(restaurant_id)) with check (private.is_manager(restaurant_id));

-- Equipo: lo ven los miembros; lo administra el dueño (o CraftCode).
create policy members_select on public.restaurant_users for select to authenticated
  using (user_id = (select auth.uid()) or private.is_member(restaurant_id));
create policy members_write on public.restaurant_users for all to authenticated
  using (private.has_role(restaurant_id, array['owner']::public.restaurant_role[]))
  with check (private.has_role(restaurant_id, array['owner']::public.restaurant_role[]));

-- Nunca dejar un restaurante sin dueño desde el panel. (CraftCode, con service
-- role, sí puede: p. ej. al transferir el restaurante o borrar una cuenta.)
create function private.guard_last_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner')
     and not private.is_superadmin()
     and not exists (
       select 1 from public.restaurant_users
       where restaurant_id = old.restaurant_id and role = 'owner' and user_id <> old.user_id
     ) then
    raise exception 'El restaurante debe tener al menos un dueño.' using errcode = 'P0001', hint = 'LAST_OWNER';
  end if;
  return coalesce(new, old);
end $$;
create trigger guard_last_owner before update or delete on public.restaurant_users
  for each row execute function private.guard_last_owner();

-- Suscripciones
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (private.is_manager(restaurant_id));
create policy subscriptions_write on public.subscriptions for all to authenticated
  using (private.is_superadmin()) with check (private.is_superadmin());

-- Cupones: los evalúa el servidor; el público no puede listarlos.
create policy coupons_select on public.coupons for select to authenticated
  using (private.is_member(restaurant_id));
create policy coupons_write on public.coupons for all to authenticated
  using (private.is_manager(restaurant_id)) with check (private.is_manager(restaurant_id));

-- Pedidos y sus detalles: solo lectura para el equipo.
create policy orders_select on public.orders for select to authenticated
  using (private.is_member(restaurant_id));
create policy addresses_select on public.addresses for select to authenticated
  using (private.is_member(restaurant_id));
create policy order_items_select on public.order_items for select to authenticated
  using (private.is_member(restaurant_id));
create policy order_item_options_select on public.order_item_options for select to authenticated
  using (private.is_member(restaurant_id));
create policy order_history_select on public.order_status_history for select to authenticated
  using (private.is_member(restaurant_id));
create policy payments_select on public.payments for select to authenticated
  using (private.is_member(restaurant_id));

create policy audit_select on public.audit_log for select to authenticated
  using (private.is_superadmin() or (restaurant_id is not null and private.is_manager(restaurant_id)));

-- ─── Límites del plan ───────────────────────────────────────────────────
create function private.plan_limit(rid uuid, field text) returns integer
language sql stable security definer set search_path = '' as $$
  select case field
    when 'max_products' then p.max_products
    when 'max_staff' then p.max_staff
    when 'max_orders_per_month' then p.max_orders_per_month
  end
  from public.subscriptions s join public.plans p on p.id = s.plan_id
  where s.restaurant_id = rid;
$$;

create function private.enforce_product_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lim integer := private.plan_limit(new.restaurant_id, 'max_products');
begin
  if lim is not null and (select count(*) from public.products where restaurant_id = new.restaurant_id) >= lim then
    raise exception 'Tu plan permite hasta % productos.', lim using errcode = 'P0001', hint = 'PLAN_LIMIT';
  end if;
  return new;
end $$;
create trigger enforce_product_limit before insert on public.products
  for each row execute function private.enforce_product_limit();

create function private.enforce_staff_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lim integer := private.plan_limit(new.restaurant_id, 'max_staff');
begin
  if lim is not null and (select count(*) from public.restaurant_users where restaurant_id = new.restaurant_id) >= lim then
    raise exception 'Tu plan permite hasta % usuarios.', lim using errcode = 'P0001', hint = 'PLAN_LIMIT';
  end if;
  return new;
end $$;
create trigger enforce_staff_limit before insert on public.restaurant_users
  for each row execute function private.enforce_staff_limit();
