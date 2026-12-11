create extension if not exists pgcrypto;

create table if not exists public.beast_profile (
  id integer primary key check (id = 1),
  store_name text not null default 'BEAST STORE',
  username text not null default 'beast.store',
  bio text not null,
  whatsapp text not null default '6281533278757',
  open_time time not null default '08:00',
  close_time time not null default '23:00',
  avatar_url text,
  banner_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.beast_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price integer check (price is null or price >= 0),
  description text not null default '',
  image_url text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.beast_product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.beast_products(id) on delete cascade,
  name text not null,
  price integer check (price is null or price >= 0),
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists beast_product_variants_product_idx
  on public.beast_product_variants (product_id, sort_order);

create table if not exists public.beast_owner_auth (
  id integer primary key check (id = 1),
  pin_hash text,
  setup_code_hash text,
  updated_at timestamptz not null default now()
);

alter table public.beast_profile enable row level security;
alter table public.beast_products enable row level security;
alter table public.beast_product_variants enable row level security;
alter table public.beast_owner_auth enable row level security;

revoke all on public.beast_profile from anon, authenticated;
revoke all on public.beast_products from anon, authenticated;
revoke all on public.beast_product_variants from anon, authenticated;
revoke all on public.beast_owner_auth from anon, authenticated;

insert into public.beast_profile (
  id, store_name, username, bio, whatsapp, open_time, close_time
) values (
  1,
  'BEAST STORE',
  'beast.store',
  E'╔═══════════════╗\n★ BEAST STORE ★\n╚═══════════════╝\n◆ TRUSTED SELLER ◆\n⚡ BERGARANSI FULL ⚡\n▓▒░ NO RIBET ░▒▓',
  '6281533278757',
  '08:00',
  '23:00'
)
on conflict (id) do nothing;

insert into public.beast_owner_auth (id, pin_hash, setup_code_hash)
values (1, null, 'faba779c816a3b15ca062e16c3a6a125a771a3dcbea16cf2e7cd0d89c5ee194c')
on conflict (id) do nothing;

insert into public.beast_products (id, name, price, description, sort_order) values
  ('11111111-1111-4111-8111-111111111111', 'Canva Invite 1 Bulan', 1000, 'Invite Canva premium 1 bulan.', 1),
  ('22222222-2222-4222-8222-222222222222', 'Disney+ 10u 1 Hari', 2000, 'Disney+ sharing 10 user, 1 hari.', 2),
  ('33333333-3333-4333-8333-333333333333', 'Disney+ 10u 7 Hari', 6500, 'Disney+ sharing 10 user, 7 hari.', 3),
  ('44444444-4444-4444-8444-444444444444', 'Disney+ Private 1 Bulan', 15000, 'Disney+ private 1 bulan.', 4),
  ('55555555-5555-4555-8555-555555555555', 'CapCut Pro', null, 'Tanya admin untuk harga dan durasi.', 5),
  ('66666666-6666-4666-8666-666666666666', 'Meitu VIP', null, 'Tanya admin untuk harga dan durasi.', 6),
  ('77777777-7777-4777-8777-777777777777', 'Wink VIP', null, 'Tanya admin untuk harga dan durasi.', 7)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'beast-images',
  'beast-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
