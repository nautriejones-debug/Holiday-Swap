-- Step 3: listings (items for sale) and their photos.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once.

-- True when the signed-in person has a verified phone and has agreed to the guidelines.
-- Only those members may post. "security definer" lets it read the profile safely.
create or replace function public.is_verified_member()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and phone_verified
      and guidelines_accepted_at is not null
  );
$$;

-- True when every photo path is one this seller uploaded: "<their id>/<random id>.jpg".
-- Stops anyone from reusing another seller's pictures or saving odd links.
create or replace function public.listing_photos_ok(seller uuid, paths text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(
    p ~ ('^' || seller::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$')
  ), false)
  from unnest(paths) as p;
$$;

-- One row per item. No phone numbers, emails or home addresses: pickup is a general public spot.
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text not null default '' check (char_length(description) <= 1000),
  price_cents integer not null check (price_cents between 0 and 1000000), -- 0 means free
  category text not null check (category in (
    'christmas', 'hanukkah', 'kwanzaa', 'halloween', 'thanksgiving', 'easter',
    'valentines', 'fourth-of-july', 'other'
  )),
  city text not null check (char_length(city) between 2 and 40),
  pickup_area text not null check (char_length(pickup_area) between 3 and 80),
  photos text[] not null default '{}' check (cardinality(photos) between 1 and 4),
  status text not null default 'available' check (status in ('available', 'pending', 'sold')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_browse_idx on public.listings (city, created_at desc);
create index if not exists listings_category_idx on public.listings (category);
create index if not exists listings_seller_idx on public.listings (seller_id);

alter table public.listings enable row level security;

-- Signed-in members can see listings.
drop policy if exists "Members can view listings" on public.listings;
create policy "Members can view listings"
  on public.listings for select
  to authenticated
  using (true);

-- Only verified members can post, and only as themselves.
drop policy if exists "Verified members can post listings" on public.listings;
create policy "Verified members can post listings"
  on public.listings for insert
  to authenticated
  with check ((select auth.uid()) = seller_id and (select public.is_verified_member()));

-- Sellers can edit and delete only their own listings.
drop policy if exists "Sellers can update their listings" on public.listings;
create policy "Sellers can update their listings"
  on public.listings for update
  to authenticated
  using ((select auth.uid()) = seller_id)
  with check ((select auth.uid()) = seller_id);

drop policy if exists "Sellers can delete their listings" on public.listings;
create policy "Sellers can delete their listings"
  on public.listings for delete
  to authenticated
  using ((select auth.uid()) = seller_id);

-- Extra checks, added here so they also apply to a table created by an earlier run of this file.
-- City must be one of ours (keep in step with src/lib/cities.ts), so nobody can type an address there.
alter table public.listings drop constraint if exists listings_city_ok;
alter table public.listings add constraint listings_city_ok check (city in (
  'Alpharetta', 'Atlanta', 'Chattahoochee Hills', 'College Park', 'East Point', 'Fairburn',
  'Hapeville', 'Johns Creek', 'Milton', 'Mountain Park', 'Palmetto', 'Roswell', 'Sandy Springs',
  'South Fulton', 'Union City'
));
alter table public.listings drop constraint if exists listings_photos_ok;
alter table public.listings add constraint listings_photos_ok
  check (public.listing_photos_ok(seller_id, photos));

-- Which columns members may fill in or change. seller_id, created_at and updated_at are
-- set by the system, so nobody can post as someone else or backdate a listing.
revoke insert, update on public.listings from authenticated, anon;
grant insert (title, description, price_cents, category, city, pickup_area, photos)
  on public.listings to authenticated;
grant update (title, description, price_cents, category, city, pickup_area, photos, status)
  on public.listings to authenticated;

-- Keep updated_at current on every edit.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists listings_touch_updated_at on public.listings;
create trigger listings_touch_updated_at
  before update on public.listings
  for each row execute function public.touch_updated_at();

-- Photo storage. Photos are shrunk in the browser before upload (which also strips hidden
-- location data from phone pictures), so 3 MB and JPEG/WebP are plenty.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 3145728, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Members upload only into their own folder (named after their account id)...
drop policy if exists "Members upload their own listing photos" on storage.objects;
create policy "Members upload their own listing photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ...can look up their own photos (Supabase needs this before it will delete one)...
drop policy if exists "Members see their own listing photos" on storage.objects;
create policy "Members see their own listing photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ...and can delete only their own photos.
drop policy if exists "Members delete their own listing photos" on storage.objects;
create policy "Members delete their own listing photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
