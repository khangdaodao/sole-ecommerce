-- SOLE Minimalist Premium Sneaker E-Commerce — PostgreSQL / Supabase Schema
-- Includes normalized catalog, auth profiles with RBAC, wishlist, addresses,
-- orders with atomic checkout & stock deduction RPC, tracking timeline, and RLS.

create extension if not exists "pgcrypto";

-- ============================================================================
-- Helper Functions
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin';
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. Products, Variants & Reviews
-- ============================================================================

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null check (category in ('Running', 'Lifestyle', 'Casual', 'Trail')),
  gender text not null check (gender in ('Men', 'Women', 'Unisex')),
  collection_line text not null check (collection_line in ('SOLE Run', 'SOLE Studio', 'SOLE Heritage', 'SOLE Trail')),
  price_usd numeric(10, 2) not null check (price_usd >= 0),
  rating numeric(2, 1) not null default 4.8 check (rating >= 0 and rating <= 5),
  review_count int not null default 0 check (review_count >= 0),
  badge text,
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  is_best_seller boolean not null default false,
  description text not null,
  details text[] not null default '{}'::text[],
  specs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text not null,
  color_hex text not null,
  image_urls text[] not null default '{}'::text[],
  size_stock jsonb not null default '{}'::jsonb,
  sku text unique not null,
  sort_order int not null default 0
);

create index if not exists idx_product_variants_product_id on public.product_variants(product_id);

-- ============================================================================
-- 2. Profiles & Address Book (linked to auth.users)
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    case
      when coalesce(new.raw_app_meta_data ->> 'role', '') = 'admin' then 'admin'
      else 'customer'
    end
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  author text not null,
  size_purchased text not null default 'US 9',
  rating int not null check (rating >= 1 and rating <= 5),
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_reviews_product_id on public.product_reviews(product_id);
create index if not exists idx_product_reviews_user_id on public.product_reviews(user_id);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  province text not null,
  district text not null,
  ward text not null,
  street_address text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_addresses_user_id on public.addresses(user_id);

-- ============================================================================
-- 3. Wishlist
-- ============================================================================

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_wishlist_items_user_id on public.wishlist_items(user_id);
create index if not exists idx_wishlist_items_product_id on public.wishlist_items(product_id);

-- ============================================================================
-- 4. Orders, Items & Tracking Timeline
-- ============================================================================

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_province text not null,
  shipping_district text not null,
  shipping_ward text not null,
  shipping_address text not null,
  shipping_method text not null check (shipping_method in ('standard', 'express')),
  payment_method text not null check (payment_method in ('cod', 'bank_transfer', 'online_demo')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'authorized_demo', 'awaiting_transfer', 'paid')),
  status text not null default 'placed' check (status in ('placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  subtotal_usd numeric(10, 2) not null check (subtotal_usd >= 0),
  shipping_fee_usd numeric(10, 2) not null check (shipping_fee_usd >= 0),
  discount_usd numeric(10, 2) not null default 0 check (discount_usd >= 0),
  total_usd numeric(10, 2) not null check (total_usd >= 0),
  promo_code text,
  estimated_delivery text not null default '3–5 business days',
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_status on public.orders(status);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_slug text not null default '',
  product_name text not null,
  product_category text not null default 'Lifestyle',
  color_name text not null,
  color_hex text not null default '#191919',
  size_us text not null,
  unit_price_usd numeric(10, 2) not null check (unit_price_usd >= 0),
  quantity int not null check (quantity > 0),
  image_url text not null
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_items_product_id on public.order_items(product_id);

create table if not exists public.order_tracking_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  stage text not null check (stage in ('placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  title text not null,
  description text not null,
  occurred_at timestamptz not null default now()
);

create index if not exists idx_order_tracking_events_order_id on public.order_tracking_events(order_id);

-- ============================================================================
-- 5. Marketing & Support
-- ============================================================================

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  topic text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Grants (Data API accessibility)
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select on public.products, public.product_variants, public.product_reviews to anon, authenticated;
grant insert, update, delete on public.products, public.product_variants to authenticated;
grant insert on public.product_reviews to authenticated;
grant select, insert, update, delete on public.profiles, public.addresses, public.wishlist_items to authenticated;
grant select, insert, update, delete on public.orders, public.order_items, public.order_tracking_events to authenticated;
grant insert on public.newsletter_subscribers, public.contact_messages to anon, authenticated;
grant select on public.newsletter_subscribers, public.contact_messages to authenticated;

-- ============================================================================
-- Row Level Security (enable on EVERY table in public)
-- ============================================================================

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_reviews enable row level security;
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_tracking_events enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages enable row level security;

-- Products
drop policy if exists "Public read products" on public.products;
create policy "Public read products" on public.products
  for select to anon, authenticated using (true);

drop policy if exists "Admins insert products" on public.products;
create policy "Admins insert products" on public.products
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "Admins update products" on public.products;
create policy "Admins update products" on public.products
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products" on public.products
  for delete to authenticated using ((select public.is_admin()));

-- Product Variants
drop policy if exists "Public read variants" on public.product_variants;
create policy "Public read variants" on public.product_variants
  for select to anon, authenticated using (true);

drop policy if exists "Admins insert variants" on public.product_variants;
create policy "Admins insert variants" on public.product_variants
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "Admins update variants" on public.product_variants;
create policy "Admins update variants" on public.product_variants
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete variants" on public.product_variants;
create policy "Admins delete variants" on public.product_variants
  for delete to authenticated using ((select public.is_admin()));

-- Product Reviews
drop policy if exists "Public read reviews" on public.product_reviews;
create policy "Public read reviews" on public.product_reviews
  for select to anon, authenticated using (true);

drop policy if exists "Authenticated insert own reviews" on public.product_reviews;
create policy "Authenticated insert own reviews" on public.product_reviews
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Profiles (prevent role privilege escalation)
drop policy if exists "Users or admins read profiles" on public.profiles;
create policy "Users or admins read profiles" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

drop policy if exists "Users update own profile without escalating role" on public.profiles;
create policy "Users update own profile without escalating role" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()))
  with check (
    ((select auth.uid()) = id and role = 'customer')
    or (select public.is_admin())
  );

-- Addresses
drop policy if exists "Users or admins read addresses" on public.addresses;
create policy "Users or admins read addresses" on public.addresses
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

drop policy if exists "Users insert own addresses" on public.addresses;
create policy "Users insert own addresses" on public.addresses
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own addresses" on public.addresses;
create policy "Users update own addresses" on public.addresses
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own addresses" on public.addresses;
create policy "Users delete own addresses" on public.addresses
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Wishlist
drop policy if exists "Users or admins read wishlist" on public.wishlist_items;
create policy "Users or admins read wishlist" on public.wishlist_items
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

drop policy if exists "Users insert own wishlist" on public.wishlist_items;
create policy "Users insert own wishlist" on public.wishlist_items
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own wishlist" on public.wishlist_items;
create policy "Users delete own wishlist" on public.wishlist_items
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Orders
drop policy if exists "Users or admins read orders" on public.orders;
create policy "Users or admins read orders" on public.orders
  for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_admin()));

drop policy if exists "Admins insert orders" on public.orders;
create policy "Admins insert orders" on public.orders
  for insert to authenticated with check ((select public.is_admin()));

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete orders" on public.orders;
create policy "Admins delete orders" on public.orders
  for delete to authenticated using ((select public.is_admin()));

-- Order Items
drop policy if exists "Users or admins read order items" on public.order_items;
create policy "Users or admins read order items" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id = (select auth.uid()) or (select public.is_admin()))
    )
  );

drop policy if exists "Admins insert order items" on public.order_items;
create policy "Admins insert order items" on public.order_items
  for insert to authenticated with check ((select public.is_admin()));

-- Order Tracking Events
drop policy if exists "Users or admins read tracking events" on public.order_tracking_events;
create policy "Users or admins read tracking events" on public.order_tracking_events
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id = (select auth.uid()) or (select public.is_admin()))
    )
  );

drop policy if exists "Admins insert tracking events" on public.order_tracking_events;
create policy "Admins insert tracking events" on public.order_tracking_events
  for insert to authenticated with check ((select public.is_admin()));

-- Newsletter & Contact (non-empty check on public insert, admin-only select)
drop policy if exists "Public subscribe newsletter" on public.newsletter_subscribers;
create policy "Public subscribe newsletter" on public.newsletter_subscribers
  for insert to anon, authenticated
  with check (length(trim(email)) >= 5 and position('@' in email) > 1);

drop policy if exists "Admins read newsletter" on public.newsletter_subscribers;
create policy "Admins read newsletter" on public.newsletter_subscribers
  for select to authenticated using ((select public.is_admin()));

drop policy if exists "Public submit contact message" on public.contact_messages;
create policy "Public submit contact message" on public.contact_messages
  for insert to anon, authenticated
  with check (
    length(trim(name)) >= 2
    and length(trim(email)) >= 5
    and length(trim(message)) >= 10
  );

drop policy if exists "Admins read contact messages" on public.contact_messages;
create policy "Admins read contact messages" on public.contact_messages
  for select to authenticated using ((select public.is_admin()));

-- ============================================================================
-- Atomic RPC Functions
-- ============================================================================

create or replace function public.create_sole_order(
  p_customer jsonb,
  p_shipping_address jsonb,
  p_shipping_method text,
  p_payment_method text,
  p_promo_code text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_order_number text;
  v_item jsonb;
  v_product record;
  v_variant record;
  v_size text;
  v_qty int;
  v_current_stock int;
  v_subtotal numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0;
  v_shipping_fee numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0;
  v_promo text := nullif(upper(trim(coalesce(p_promo_code, ''))), '');
  v_payment_status text;
  v_est_delivery text;
  v_resolved_items jsonb := '[]'::jsonb;
  v_result jsonb;
  v_key text;
  v_attempt int := 0;
begin
  if p_shipping_method not in ('standard', 'express') then
    raise exception 'Invalid shipping method.';
  end if;

  if p_payment_method not in ('cod', 'bank_transfer', 'online_demo') then
    raise exception 'Invalid payment method.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your shopping bag is empty.';
  end if;

  -- Generate unique order number
  loop
    v_attempt := v_attempt + 1;
    v_order_number := 'SL-2026-' || lpad(floor(1000 + random() * 9000)::int::text, 4, '0');
    exit when not exists (select 1 from public.orders where order_number = v_order_number);
    if v_attempt > 25 then
      v_order_number := 'SL-2026-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
      exit;
    end if;
  end loop;

  -- Validate and lock inventory rows atomically
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_key := trim(coalesce(v_item ->> 'productId', ''));
    v_size := trim(coalesce(v_item ->> 'size', ''));
    v_qty := greatest(0, coalesce((v_item ->> 'quantity')::int, 0));

    if v_key = '' or v_size = '' or v_qty < 1 or v_qty > 20 then
      raise exception 'Invalid order item payload.';
    end if;

    select id, slug, name, category, price_usd
      into v_product
    from public.products
    where id::text = v_key or slug = v_key
    limit 1;

    if not found then
      raise exception 'Product % does not exist.', v_key;
    end if;

    select id, color_name, color_hex, image_urls, size_stock
      into v_variant
    from public.product_variants
    where product_id = v_product.id
      and lower(color_name) = lower(trim(coalesce(v_item ->> 'colorName', '')))
    order by sort_order asc
    limit 1
    for update;

    if not found then
      select id, color_name, color_hex, image_urls, size_stock
        into v_variant
      from public.product_variants
      where product_id = v_product.id
      order by sort_order asc
      limit 1
      for update;
    end if;

    if not found then
      raise exception 'Variant for product % is unavailable.', v_product.name;
    end if;

    v_current_stock := coalesce((v_variant.size_stock ->> v_size)::int, 0);
    if v_current_stock < v_qty then
      raise exception 'Insufficient stock for % (% · %). Only % left.', v_product.name, v_variant.color_name, v_size, v_current_stock;
    end if;

    update public.product_variants
    set size_stock = jsonb_set(size_stock, array[v_size], to_jsonb(v_current_stock - v_qty), true)
    where id = v_variant.id;

    v_subtotal := v_subtotal + (v_product.price_usd * v_qty);

    v_resolved_items := v_resolved_items || jsonb_build_object(
      'product_id', v_product.id,
      'product_slug', v_product.slug,
      'product_name', v_product.name,
      'product_category', v_product.category,
      'color_name', v_variant.color_name,
      'color_hex', v_variant.color_hex,
      'size_us', v_size,
      'unit_price_usd', v_product.price_usd,
      'quantity', v_qty,
      'image_url', coalesce(v_variant.image_urls[1], '/images/studio-stride-olive.jpg')
    );
  end loop;

  -- Authoritative pricing
  if v_promo = 'WELCOME20' then
    v_discount := least(20.00, v_subtotal);
  else
    v_promo := null;
    v_discount := 0;
  end if;

  if p_shipping_method = 'express' then
    v_shipping_fee := 18.00;
    v_est_delivery := '1–2 business days';
  else
    v_shipping_fee := case when v_subtotal >= 150.00 then 0.00 else 12.00 end;
    v_est_delivery := '3–5 business days';
  end if;

  v_total := greatest(0, v_subtotal - v_discount + v_shipping_fee);

  v_payment_status := case p_payment_method
    when 'online_demo' then 'authorized_demo'
    when 'bank_transfer' then 'awaiting_transfer'
    else 'pending'
  end;

  insert into public.orders (
    order_number, user_id,
    customer_name, customer_email, customer_phone,
    shipping_province, shipping_district, shipping_ward, shipping_address,
    shipping_method, payment_method, payment_status, status,
    subtotal_usd, shipping_fee_usd, discount_usd, total_usd,
    promo_code, estimated_delivery
  ) values (
    v_order_number, v_user_id,
    trim(p_customer ->> 'fullName'),
    trim(p_customer ->> 'email'),
    trim(p_customer ->> 'phone'),
    trim(p_shipping_address ->> 'province'),
    trim(p_shipping_address ->> 'district'),
    trim(p_shipping_address ->> 'ward'),
    trim(p_shipping_address ->> 'streetAddress'),
    p_shipping_method, p_payment_method, v_payment_status, 'confirmed',
    v_subtotal, v_shipping_fee, v_discount, v_total,
    v_promo, v_est_delivery
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, product_slug, product_name, product_category,
    color_name, color_hex, size_us, unit_price_usd, quantity, image_url
  )
  select
    v_order_id,
    (elem ->> 'product_id')::uuid,
    elem ->> 'product_slug',
    elem ->> 'product_name',
    elem ->> 'product_category',
    elem ->> 'color_name',
    elem ->> 'color_hex',
    elem ->> 'size_us',
    (elem ->> 'unit_price_usd')::numeric(10, 2),
    (elem ->> 'quantity')::int,
    elem ->> 'image_url'
  from jsonb_array_elements(v_resolved_items) as elem;

  insert into public.order_tracking_events (order_id, stage, title, description, occurred_at)
  values
    (v_order_id, 'placed', 'Order Placed', 'Order #' || v_order_number || ' submitted online.', now()),
    (
      v_order_id,
      'confirmed',
      'Confirmed',
      case
        when p_payment_method = 'online_demo' then 'Demo payment simulation authorized. Pending real merchant config in production.'
        else 'Order confirmed by SOLE Studio.'
      end,
      now() + interval '1 second'
    );

  select jsonb_build_object(
    'id', o.id,
    'order_number', o.order_number,
    'user_id', o.user_id,
    'created_at', o.created_at,
    'status', o.status,
    'customer_name', o.customer_name,
    'customer_email', o.customer_email,
    'customer_phone', o.customer_phone,
    'shipping_province', o.shipping_province,
    'shipping_district', o.shipping_district,
    'shipping_ward', o.shipping_ward,
    'shipping_address', o.shipping_address,
    'shipping_method', o.shipping_method,
    'payment_method', o.payment_method,
    'payment_status', o.payment_status,
    'subtotal_usd', o.subtotal_usd,
    'shipping_fee_usd', o.shipping_fee_usd,
    'discount_usd', o.discount_usd,
    'total_usd', o.total_usd,
    'promo_code', o.promo_code,
    'estimated_delivery', o.estimated_delivery,
    'order_items', coalesce((
      select jsonb_agg(to_jsonb(oi))
      from public.order_items oi
      where oi.order_id = o.id
    ), '[]'::jsonb),
    'order_tracking_events', coalesce((
      select jsonb_agg(to_jsonb(te) order by te.occurred_at asc)
      from public.order_tracking_events te
      where te.order_id = o.id
    ), '[]'::jsonb)
  )
  into v_result
  from public.orders o
  where o.id = v_order_id;

  return v_result;
end;
$$;

grant execute on function public.create_sole_order(jsonb, jsonb, text, text, text, jsonb) to anon, authenticated;

create or replace function public.track_sole_order(p_order_number text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(trim(replace(coalesce(p_order_number, ''), '#', '')));
  v_result jsonb;
begin
  if v_code = '' then
    return null;
  end if;

  select jsonb_build_object(
    'id', o.id,
    'order_number', o.order_number,
    'created_at', o.created_at,
    'status', o.status,
    'customer_name', o.customer_name,
    'customer_email', o.customer_email,
    'customer_phone', o.customer_phone,
    'shipping_province', o.shipping_province,
    'shipping_district', o.shipping_district,
    'shipping_ward', o.shipping_ward,
    'shipping_address', o.shipping_address,
    'shipping_method', o.shipping_method,
    'payment_method', o.payment_method,
    'payment_status', o.payment_status,
    'subtotal_usd', o.subtotal_usd,
    'shipping_fee_usd', o.shipping_fee_usd,
    'discount_usd', o.discount_usd,
    'total_usd', o.total_usd,
    'promo_code', o.promo_code,
    'estimated_delivery', o.estimated_delivery,
    'order_items', coalesce((
      select jsonb_agg(to_jsonb(oi))
      from public.order_items oi
      where oi.order_id = o.id
    ), '[]'::jsonb),
    'order_tracking_events', coalesce((
      select jsonb_agg(to_jsonb(te) order by te.occurred_at asc)
      from public.order_tracking_events te
      where te.order_id = o.id
    ), '[]'::jsonb)
  )
  into v_result
  from public.orders o
  where upper(o.order_number) = v_code
  limit 1;

  return v_result;
end;
$$;

grant execute on function public.track_sole_order(text) to anon, authenticated;

-- ============================================================================
-- Storage bucket for product & editorial photography
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;
