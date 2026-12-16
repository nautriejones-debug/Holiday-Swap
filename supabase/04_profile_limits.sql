-- Step 5: sensible limits on profile names and cities.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once.

-- Members can now edit their first name and city on the My profile page.
-- These checks stop anyone saving a giant name that breaks other people's screens.
alter table public.profiles drop constraint if exists profiles_first_name_length;
alter table public.profiles add constraint profiles_first_name_length
  check (char_length(first_name) <= 40);

alter table public.profiles drop constraint if exists profiles_city_length;
alter table public.profiles add constraint profiles_city_length
  check (char_length(city) <= 40);
