-- ============================================================
-- gharkala — Curated Homemade Products Marketplace (Surat)
-- Migration 0001: full Phase-1 schema per SRS v1.0
-- Run this in Supabase SQL Editor (or `supabase db push`)
-- ============================================================

-- ---------- ENUM-like domains via CHECK constraints ----------

-- ---------- PROFILES (extends auth.users) ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  mobile text unique,
  name text,
  email text,
  is_seller boolean not null default false,
  is_admin boolean not null default false,
  language text not null default 'en' check (language in ('en','gu')),
  cod_blocked boolean not null default false, -- FR-PAY-08 repeat-refusal block
  created_at timestamptz not null default now()
);

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, mobile)
  values (new.id, new.phone)
  on conflict (id) do nothing;
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- SELLER PROFILES ----------
create table public.seller_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  shop_name text not null,
  bio text,
  photo_url text,
  area text not null,                -- public (area only)
  address text not null,             -- PRIVATE: admin only
  upi_id text,
  category_interest text,
  sample_photos text[] default '{}',
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','suspended')),
  rejection_reason text,
  commission_override numeric(5,2),  -- per-seller rate (FR-PAY-06)
  vacation_mode boolean not null default false, -- FR-SELL-08
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- CATEGORIES ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_gu text,
  slug text not null unique,
  parent_id uuid references public.categories(id) on delete set null,
  commission_override numeric(5,2), -- per-category rate (FR-PAY-06)
  sort_order int not null default 0,
  active boolean not null default true
);

-- ---------- PRODUCTS ----------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_profiles(id) on delete cascade,
  title text not null,
  title_gu text,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  photos text[] not null default '{}',       -- 1..6 storage URLs
  price numeric(10,2) not null check (price > 0),
  stock int not null default 0 check (stock >= 0),
  prep_days int not null default 1 check (prep_days >= 0),
  status text not null default 'pending'
    check (status in ('pending','live','rejected','hidden')),
  rejection_reason text,
  featured boolean not null default false,    -- FR-ADM-02
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_status_idx on public.products (status);
create index products_category_idx on public.products (category_id);
create index products_seller_idx on public.products (seller_id);

-- ---------- ORDERS ----------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no serial unique,                      -- human-friendly number
  customer_id uuid not null references public.profiles(id),
  customer_name text not null,
  customer_phone text not null,                -- shown to admin only
  address text not null,
  area text,
  pincode text not null,
  delivery_note text,
  payment_mode text not null check (payment_mode in ('online','cod')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending','paid','failed','refunded','partial_refund','cod_pending','cod_collected')),
  delivery_fee numeric(10,2) not null default 0,
  subtotal numeric(10,2) not null,
  total numeric(10,2) not null,
  status text not null default 'placed'
    check (status in ('placed','confirmed','completed','cancelled')),
  cod_cash_received numeric(10,2),             -- FR-ADM-04 reconciliation
  created_at timestamptz not null default now()
);
create index orders_customer_idx on public.orders (customer_id);
create index orders_created_idx on public.orders (created_at desc);

-- ---------- ORDER ITEMS (per-seller lifecycle lives here) ----------
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  seller_id uuid not null references public.seller_profiles(id),
  product_title text not null,                 -- snapshot at order time
  product_photo text,
  qty int not null check (qty > 0),
  unit_price numeric(10,2) not null,           -- snapshot at order time
  commission_pct numeric(5,2) not null,        -- rate active at order time
  commission_amt numeric(10,2) not null,
  seller_margin numeric(10,2) not null,
  item_status text not null default 'placed'
    check (item_status in ('placed','accepted','ready','out_for_delivery','delivered','cancelled','refunded','rejected')),
  reject_reason text,
  accept_deadline timestamptz not null,        -- FR-ORD-05 auto-cancel
  accepted_at timestamptz,
  ready_at timestamptz,
  out_for_delivery_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_seller_idx on public.order_items (seller_id);
create index order_items_status_idx on public.order_items (item_status);

-- ---------- PAYOUTS (one per delivered order item) ----------
create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_profiles(id),
  order_item_id uuid not null unique references public.order_items(id),
  amount numeric(10,2) not null,
  status text not null default 'due'
    check (status in ('due','paid','withheld','reversed')),
  withheld_reason text,
  paid_at timestamptz,
  upi_reference text,
  created_at timestamptz not null default now()
);
create index payouts_seller_idx on public.payouts (seller_id);
create index payouts_status_idx on public.payouts (status);

-- ---------- PAYMENTS (gateway records) ----------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  gateway text not null default 'razorpay',
  gateway_order_id text,
  gateway_payment_id text,
  amount numeric(10,2) not null,
  status text not null default 'created'
    check (status in ('created','captured','failed','refunded','partial_refund')),
  refund_refs jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

-- ---------- REVIEWS (verified purchase only, FR-TRUST-01) ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.order_items(id),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_id uuid not null references public.profiles(id),
  stars int not null check (stars between 1 and 5),
  text text,
  status text not null default 'visible' check (status in ('visible','hidden')),
  created_at timestamptz not null default now()
);
create index reviews_product_idx on public.reviews (product_id);

-- Keep product + seller rating_avg current
create or replace function public.refresh_ratings()
returns trigger language plpgsql security definer set search_path = public as $$
declare pid uuid; sid uuid;
begin
  pid := coalesce(new.product_id, old.product_id);
  update public.products p set
    rating_avg = coalesce((select round(avg(stars)::numeric,2) from public.reviews r
                           where r.product_id = pid and r.status = 'visible'), 0),
    rating_count = (select count(*) from public.reviews r
                    where r.product_id = pid and r.status = 'visible')
  where p.id = pid
  returning p.seller_id into sid;

  update public.seller_profiles s set
    rating_avg = coalesce((select round(avg(r.stars)::numeric,2)
                           from public.reviews r
                           join public.products pr on pr.id = r.product_id
                           where pr.seller_id = sid and r.status = 'visible'), 0),
    rating_count = (select count(*)
                    from public.reviews r
                    join public.products pr on pr.id = r.product_id
                    where pr.seller_id = sid and r.status = 'visible')
  where s.id = sid;
  return null;
end; $$;

create trigger reviews_refresh_ratings
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_ratings();

-- ---------- DISPUTES (FR-ADM-08 / 3.5) ----------
create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items(id),
  customer_id uuid not null references public.profiles(id),
  type text not null check (type in ('damaged','wrong_item','quality','other')),
  description text not null,
  photos text[] not null default '{}',
  status text not null default 'open'
    check (status in ('open','resolved','rejected')),
  resolution text,           -- refund_full / refund_partial / replacement / rejected
  refund_amount numeric(10,2),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---------- SETTINGS (single row, FR-ADM-05) ----------
create table public.settings (
  id int primary key default 1 check (id = 1),
  commission_default numeric(5,2) not null default 8.00,
  delivery_fee numeric(10,2) not null default 40.00,
  free_delivery_above numeric(10,2) not null default 999.00,
  serviceable_pincodes text[] not null default
    '{394101,394105,394107,394110,394210,394221,394230,394305,394510,394515,394516,394517,394518,394520,394540,394550,395001,395002,395003,395004,395005,395006,395007,395008,395009,395010,395011,395012,395013,395017,395023}',
  accept_window_hrs int not null default 12,
  cod_max_value numeric(10,2) not null default 2000.00,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

-- ---------- NOTIFICATIONS (in-app; WhatsApp/SMS via stub) ----------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read);

-- ---------- ADMIN AUDIT LOG (FR-AUTH-05) ----------
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id),
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- Server code uses the service-role key for privileged writes.
-- RLS below protects direct client access.
-- ============================================================
alter table public.profiles enable row level security;
alter table public.seller_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payouts enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.disputes enable row level security;
alter table public.settings enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

-- helper: is current user admin?
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;

-- profiles: self read/update; admin read all
create policy "profiles self read" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "profiles self update" on public.profiles for update
  using (id = auth.uid());

-- seller_profiles: public sees approved shops (not address/phone — column
-- filtering is done in app queries; address exposure is prevented by only
-- selecting safe columns in public pages). Owner + admin full row access.
create policy "sellers public read" on public.seller_profiles for select
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy "sellers self insert" on public.seller_profiles for insert
  with check (user_id = auth.uid());
create policy "sellers self update" on public.seller_profiles for update
  using (user_id = auth.uid());

-- categories: public read
create policy "categories public read" on public.categories for select using (true);

-- products: public sees live; seller sees own; admin all
create policy "products public read" on public.products for select
  using (
    status = 'live'
    or public.is_admin()
    or seller_id in (select id from public.seller_profiles where user_id = auth.uid())
  );
create policy "products seller insert" on public.products for insert
  with check (seller_id in (select id from public.seller_profiles where user_id = auth.uid() and status = 'approved'));
create policy "products seller update" on public.products for update
  using (seller_id in (select id from public.seller_profiles where user_id = auth.uid()));

-- orders: customer own; admin all (sellers see via order_items join in app)
create policy "orders customer read" on public.orders for select
  using (customer_id = auth.uid() or public.is_admin());

-- order_items: customer of parent order, the seller, or admin
create policy "order_items read" on public.order_items for select
  using (
    public.is_admin()
    or seller_id in (select id from public.seller_profiles where user_id = auth.uid())
    or order_id in (select id from public.orders where customer_id = auth.uid())
  );

-- payouts: seller own; admin all
create policy "payouts read" on public.payouts for select
  using (
    public.is_admin()
    or seller_id in (select id from public.seller_profiles where user_id = auth.uid())
  );

-- payments: customer own order; admin
create policy "payments read" on public.payments for select
  using (
    public.is_admin()
    or order_id in (select id from public.orders where customer_id = auth.uid())
  );

-- reviews: visible ones public; owner sees own; admin all
create policy "reviews public read" on public.reviews for select
  using (status = 'visible' or customer_id = auth.uid() or public.is_admin());

-- disputes: customer own; admin
create policy "disputes read" on public.disputes for select
  using (customer_id = auth.uid() or public.is_admin());
create policy "disputes customer insert" on public.disputes for insert
  with check (customer_id = auth.uid());

-- settings: public read (delivery fee etc. needed at checkout)
create policy "settings public read" on public.settings for select using (true);

-- notifications: own only
create policy "notifications own read" on public.notifications for select
  using (user_id = auth.uid());
create policy "notifications own update" on public.notifications for update
  using (user_id = auth.uid());

-- audit_log: admin only
create policy "audit admin read" on public.audit_log for select using (public.is_admin());

-- ============================================================
-- STORAGE bucket for product/seller photos
-- ============================================================
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "photos public read" on storage.objects for select
  using (bucket_id = 'photos');
create policy "photos authenticated upload" on storage.objects for insert
  with check (bucket_id = 'photos' and auth.role() = 'authenticated');
