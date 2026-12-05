-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · 1/4 · Esquema
-- Dinero en centavos (integer). Toda tabla de un restaurante lleva restaurant_id.
-- ════════════════════════════════════════════════════════════════════════

create schema if not exists private;
revoke all on schema private from public;

-- ─── Tipos ──────────────────────────────────────────────────────────────
create type public.order_status as enum ('received', 'accepted', 'preparing', 'ready', 'on_the_way', 'delivered', 'cancelled');
create type public.payment_status as enum ('pending', 'approved', 'rejected', 'cancelled', 'refunded');
create type public.payment_method as enum ('transfer');
create type public.fulfillment_type as enum ('pickup', 'delivery');
create type public.option_kind as enum ('size', 'ingredients', 'extras', 'preparation', 'custom');
create type public.restaurant_role as enum ('owner', 'admin', 'staff');
create type public.platform_role as enum ('superadmin');
create type public.restaurant_status as enum ('active', 'suspended');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'cancelled');
create type public.coupon_type as enum ('percent', 'fixed', 'free_delivery');

-- ─── Utilidades ─────────────────────────────────────────────────────────
create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ─── Perfiles (1:1 con auth.users) ──────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^\d{10,13}$'),
  -- Solo CraftCode. Nunca editable por el propio usuario (ver grants).
  platform_role public.platform_role,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ─── Planes y suscripciones ─────────────────────────────────────────────
create table public.plans (
  id text primary key check (id ~ '^[a-z0-9_-]{2,32}$'),
  name text not null check (char_length(name) between 2 and 60),
  description text,
  price_monthly integer not null default 0 check (price_monthly >= 0),
  -- null = ilimitado
  max_products integer check (max_products is null or max_products > 0),
  max_staff integer check (max_staff is null or max_staff > 0),
  max_orders_per_month integer check (max_orders_per_month is null or max_orders_per_month > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── Restaurantes ───────────────────────────────────────────────────────
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$'),
  name text not null check (char_length(name) between 2 and 80),
  description text check (char_length(description) <= 500),
  logo_url text,
  cover_url text,
  brand_color text not null default '#b4381f' check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  phone text check (phone is null or phone ~ '^\d{10,13}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\d{10,13}$'),
  email text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  address_line text check (char_length(address_line) <= 200),
  city text check (char_length(city) <= 80),
  timezone text not null default 'America/Mexico_City',
  currency char(3) not null default 'MXN',
  status public.restaurant_status not null default 'active',
  -- Interruptor rápido: "pausar pedidos" sin cambiar el horario.
  accepting_orders boolean not null default true,
  pickup_enabled boolean not null default true,
  delivery_enabled boolean not null default false,
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  free_delivery_from integer check (free_delivery_from is null or free_delivery_from > 0),
  min_order_amount integer not null default 0 check (min_order_amount >= 0),
  prep_time_minutes integer not null default 25 check (prep_time_minutes between 1 and 300),
  delivery_time_minutes integer not null default 45 check (delivery_time_minutes between 1 and 300),
  delivery_area_note text check (char_length(delivery_area_note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (pickup_enabled or delivery_enabled)
);

create table public.restaurant_hours (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  unique (restaurant_id, weekday, opens_at)
);

-- Cuenta para transferencias. Separada de `restaurants` para que la CLABE no se
-- exponga en el listado público: el cliente la recibe solo con su pedido.
create table public.restaurant_bank_accounts (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  bank_name text not null check (char_length(bank_name) between 2 and 60),
  account_holder text not null check (char_length(account_holder) between 2 and 120),
  clabe text not null check (clabe ~ '^\d{18}$'),
  instructions text check (char_length(instructions) <= 300),
  updated_at timestamptz not null default now()
);

create table public.restaurant_users (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.restaurant_role not null,
  created_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);
create index restaurant_users_user_idx on public.restaurant_users (user_id);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null unique references public.restaurants (id) on delete cascade,
  plan_id text not null references public.plans (id),
  status public.subscription_status not null default 'trialing',
  current_period_start date not null default current_date,
  current_period_end date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_plan_idx on public.subscriptions (plan_id);

-- Folio consecutivo por restaurante. Privado: solo lo usa create_order_internal.
create table private.order_counters (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  next_number integer not null default 1001
);

create function private.init_restaurant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.order_counters (restaurant_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger restaurants_init after insert on public.restaurants
  for each row execute function private.init_restaurant();

-- ─── Menú ───────────────────────────────────────────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  description text check (char_length(description) <= 200),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, restaurant_id)
);
create index categories_restaurant_idx on public.categories (restaurant_id, sort_order);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category_id uuid,
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 400),
  base_price integer not null check (base_price >= 0),
  image_url text,
  is_active boolean not null default true,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  -- Promoción por volumen: promo_quantity piezas por promo_price (3 × $250).
  promo_quantity integer check (promo_quantity is null or promo_quantity between 2 and 20),
  promo_price integer check (promo_price is null or promo_price > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((promo_quantity is null) = (promo_price is null)),
  check (promo_quantity is null or promo_price < promo_quantity * base_price),
  unique (id, restaurant_id),
  -- La categoría debe ser del mismo restaurante.
  foreign key (category_id, restaurant_id) references public.categories (id, restaurant_id) on delete set null (category_id)
);
create index products_restaurant_idx on public.products (restaurant_id, category_id, sort_order);

create table public.product_options (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  product_id uuid not null,
  name text not null check (char_length(name) between 1 and 60),
  kind public.option_kind not null default 'custom',
  min_select integer not null default 0 check (min_select >= 0),
  max_select integer not null default 1 check (max_select >= 1),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check (min_select <= max_select),
  unique (id, restaurant_id),
  foreign key (product_id, restaurant_id) references public.products (id, restaurant_id) on delete cascade
);
create index product_options_product_idx on public.product_options (product_id, sort_order);

create table public.product_option_values (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  option_id uuid not null,
  name text not null check (char_length(name) between 1 and 60),
  price_delta integer not null default 0 check (price_delta between -10000000 and 10000000),
  is_default boolean not null default false,
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  foreign key (option_id, restaurant_id) references public.product_options (id, restaurant_id) on delete cascade
);
create index product_option_values_option_idx on public.product_option_values (option_id, sort_order);

-- ─── Cupones ────────────────────────────────────────────────────────────
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9_-]{3,32}$'),
  type public.coupon_type not null,
  value integer not null default 0 check (value >= 0),
  min_subtotal integer not null default 0 check (min_subtotal >= 0),
  max_discount integer check (max_discount is null or max_discount > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, code),
  check (type <> 'percent' or value between 1 and 100),
  check (type <> 'fixed' or value > 0),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

-- ─── Pedidos ────────────────────────────────────────────────────────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete restrict,
  order_number integer not null,
  -- Lo único que el cliente necesita para ver su pedido. Imposible de adivinar.
  public_token uuid not null default gen_random_uuid() unique,
  idempotency_key uuid not null,
  status public.order_status not null default 'received',
  payment_status public.payment_status not null default 'pending',
  payment_method public.payment_method not null,
  fulfillment public.fulfillment_type not null,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (customer_phone ~ '^\d{10,13}$'),
  notes text check (char_length(notes) <= 500),
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  total integer not null check (total >= 0),
  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  cancel_reason text check (char_length(cancel_reason) <= 300),
  accepted_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, order_number),
  unique (restaurant_id, idempotency_key),
  unique (id, restaurant_id),
  check (total = subtotal - discount + delivery_fee),
  check (fulfillment = 'delivery' or delivery_fee = 0)
);
create index orders_restaurant_created_idx on public.orders (restaurant_id, created_at desc);
create index orders_restaurant_status_idx on public.orders (restaurant_id, status);
create index orders_restaurant_payment_idx on public.orders (restaurant_id, payment_status);
create index orders_phone_recent_idx on public.orders (restaurant_id, customer_phone, created_at desc);
create index orders_coupon_idx on public.orders (coupon_id) where coupon_id is not null;

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  order_id uuid not null unique,
  street text not null check (char_length(street) between 3 and 160),
  neighborhood text not null check (char_length(neighborhood) between 2 and 120),
  city text not null default '' check (char_length(city) <= 120),
  postal_code text check (postal_code is null or postal_code ~ '^\d{5}$'),
  "references" text not null default '' check (char_length("references") <= 300),
  created_at timestamptz not null default now(),
  foreign key (order_id, restaurant_id) references public.orders (id, restaurant_id) on delete cascade
);

-- Copia histórica: nombres y precios al momento de la compra.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  order_id uuid not null,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_base_price integer not null check (unit_base_price >= 0),
  unit_options_price integer not null default 0,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 50),
  promo_discount integer not null default 0 check (promo_discount >= 0),
  promo_label text,
  line_total integer not null check (line_total >= 0),
  removed_ingredients text[] not null default '{}',
  notes text check (char_length(notes) <= 300),
  sort_order integer not null default 0,
  check (line_total = unit_price * quantity - promo_discount),
  unique (id, restaurant_id),
  foreign key (order_id, restaurant_id) references public.orders (id, restaurant_id) on delete cascade
);
create index order_items_order_idx on public.order_items (order_id, sort_order);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_item_options (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  order_item_id uuid not null,
  option_id uuid references public.product_options (id) on delete set null,
  option_value_id uuid references public.product_option_values (id) on delete set null,
  group_name text not null,
  value_name text not null,
  price_delta integer not null default 0,
  foreign key (order_item_id, restaurant_id) references public.order_items (id, restaurant_id) on delete cascade
);
create index order_item_options_item_idx on public.order_item_options (order_item_id);
create index order_item_options_option_idx on public.order_item_options (option_id);
create index order_item_options_value_idx on public.order_item_options (option_value_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  restaurant_id uuid not null,
  order_id uuid not null,
  from_status public.order_status,
  to_status public.order_status not null,
  changed_by uuid references public.profiles (id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  foreign key (order_id, restaurant_id) references public.orders (id, restaurant_id) on delete cascade
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);
create index order_status_history_user_idx on public.order_status_history (changed_by);

-- ─── Pagos ──────────────────────────────────────────────────────────────
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  order_id uuid not null unique,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount integer not null check (amount >= 0),
  -- Concepto que el cliente escribe en la transferencia ("PEDIDO 1042").
  reference text not null,
  -- Clave de rastreo SPEI capturada al confirmar. Única por restaurante:
  -- una misma transferencia no puede pagar dos pedidos.
  tracking_key text check (tracking_key is null or tracking_key ~ '^[A-Za-z0-9]{6,30}$'),
  proof_path text,
  proof_uploaded_at timestamptz,
  proof_uploads integer not null default 0 check (proof_uploads between 0 and 10),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text check (char_length(rejection_reason) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, tracking_key),
  foreign key (order_id, restaurant_id) references public.orders (id, restaurant_id) on delete cascade
);
create index payments_restaurant_status_idx on public.payments (restaurant_id, status);
create index payments_reviewer_idx on public.payments (reviewed_by);

-- ─── Auditoría ──────────────────────────────────────────────────────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  restaurant_id uuid references public.restaurants (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_restaurant_idx on public.audit_log (restaurant_id, created_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id);

-- ─── updated_at ─────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles', 'plans', 'restaurants', 'restaurant_bank_accounts', 'subscriptions',
                           'categories', 'products', 'coupons', 'orders', 'payments']
  loop
    execute format('create trigger set_updated_at before update on public.%I
                    for each row execute function private.set_updated_at()', t);
  end loop;
end $$;
