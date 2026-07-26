-- ============================================================
-- Fashion Discovery & Virtual Try-On Platform — Database Schema
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

-- Vector similarity search (CLIP embeddings live in Postgres itself)
create extension if not exists vector;

-- ------------------------------------------------------------
-- PRODUCTS: the fashion catalog (migrated from phase1 catalog_v2)
-- ------------------------------------------------------------
create table if not exists products (
  id           text primary key,          -- "item_0000"
  name         text not null,
  category     text,                      -- articleType e.g. "Tshirts"
  sub_category text,                      -- e.g. "Topwear"
  gender       text,
  color        text,
  season       text,
  usage        text,                      -- "Casual" / "Formal" ...
  image_path   text not null,             -- path inside the product-images bucket
  embedding    vector(512),               -- CLIP ViT-B/32 embedding
  created_at   timestamptz default now()
);

-- Fast approximate nearest-neighbor index for similarity search
create index if not exists products_embedding_idx
  on products using hnsw (embedding vector_cosine_ops);

-- ------------------------------------------------------------
-- PROFILES: one row per user, extends Supabase auth.users
-- Stores the "digital clone" photos (paths in private bucket)
-- ------------------------------------------------------------
create table if not exists profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  face_photo_1  text,                     -- storage paths, private bucket
  face_photo_2  text,
  body_photo_1  text,                     -- the "clone base" used for try-on
  body_photo_2  text,
  onboarded     boolean default false,    -- true once all 4 photos uploaded
  created_at    timestamptz default now()
);

-- Auto-create a profile row when a user signs up
-- NOTE: must be schema-qualified + pinned search_path — the auth service
-- runs this trigger under a role that can't see "public" implicitly.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- TRYON_JOBS: every "Try it On" request and its result
-- ------------------------------------------------------------
create table if not exists tryon_jobs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  product_id  text references products(id),
  status      text not null default 'pending',  -- pending | running | done | failed
  result_path text,                             -- storage path of generated image
  error       text,
  created_at  timestamptz default now(),
  finished_at timestamptz
);

create index if not exists tryon_jobs_user_idx on tryon_jobs (user_id, created_at desc);

-- ------------------------------------------------------------
-- SEARCH FUNCTIONS (called from the website via supabase.rpc)
-- ------------------------------------------------------------

-- Similarity search: pass a CLIP embedding (from image OR text),
-- get back the closest products.
create or replace function match_products(
  query_embedding vector(512),
  match_count int default 12
)
returns table (
  id text, name text, category text, color text, gender text,
  image_path text, similarity float
)
language sql stable as $$
  select p.id, p.name, p.category, p.color, p.gender, p.image_path,
         1 - (p.embedding <=> query_embedding) as similarity
  from products p
  where p.embedding is not null
  order by p.embedding <=> query_embedding
  limit match_count;
$$;

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY: users only see their own data
-- ------------------------------------------------------------
alter table profiles enable row level security;
alter table tryon_jobs enable row level security;
alter table products enable row level security;

-- Products are public (read-only catalog)
create policy "products are readable by everyone"
  on products for select using (true);

-- Profiles: owner only
create policy "users read own profile"
  on profiles for select using (auth.uid() = id);
create policy "users update own profile"
  on profiles for update using (auth.uid() = id);

-- Try-on jobs: owner only
create policy "users read own jobs"
  on tryon_jobs for select using (auth.uid() = user_id);
create policy "users create own jobs"
  on tryon_jobs for insert with check (auth.uid() = user_id);
create policy "users update own jobs"
  on tryon_jobs for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "users delete own jobs"
  on tryon_jobs for delete using (auth.uid() = user_id);
