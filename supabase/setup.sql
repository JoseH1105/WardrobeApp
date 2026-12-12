-- Armario: setup de Supabase. Ejecutar completo en SQL Editor (una sola vez).

-- ===== Perfiles =====
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  mannequin text not null default 'male' check (mannequin in ('male', 'female')),
  created_at timestamptz not null default now()
);

-- Crea el perfil automáticamente al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Prendas =====
create table if not exists public.garments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category text not null check (category in ('top', 'bottom', 'shoes', 'outerwear', 'dress')),
  color_hex text not null,
  color_name text not null,
  styles text[] not null default '{}',
  tags text[] not null default '{}',
  image_path text not null,
  available boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists garments_user_idx on public.garments (user_id);

-- ===== Outfits =====
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  garment_ids uuid[] not null,
  occasion text,
  favorite boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists outfits_user_idx on public.outfits (user_id);

-- ===== Historial de uso =====
create table if not exists public.wear_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  outfit_id uuid references public.outfits (id) on delete set null,
  garment_ids uuid[] not null,
  worn_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists wear_log_user_idx on public.wear_log (user_id, worn_on desc);

-- ===== RLS: cada usuario solo ve lo suyo =====
alter table public.profiles enable row level security;
alter table public.garments enable row level security;
alter table public.outfits enable row level security;
alter table public.wear_log enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "own garments" on public.garments;
create policy "own garments" on public.garments
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own outfits" on public.outfits;
create policy "own outfits" on public.outfits
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own wear_log" on public.wear_log;
create policy "own wear_log" on public.wear_log
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== Storage: bucket privado, carpeta por usuario (<uid>/<archivo>) =====
insert into storage.buckets (id, name, public)
values ('garments', 'garments', false)
on conflict (id) do nothing;

drop policy if exists "garments read own" on storage.objects;
create policy "garments read own" on storage.objects
  for select using (bucket_id = 'garments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "garments insert own" on storage.objects;
create policy "garments insert own" on storage.objects
  for insert with check (bucket_id = 'garments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "garments update own" on storage.objects;
create policy "garments update own" on storage.objects
  for update using (bucket_id = 'garments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "garments delete own" on storage.objects;
create policy "garments delete own" on storage.objects
  for delete using (bucket_id = 'garments' and (storage.foldername(name))[1] = auth.uid()::text);
