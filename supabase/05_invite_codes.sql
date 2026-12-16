-- Step 6: invite codes, so only people you invite can sign up while the site is new.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once.
--
-- To make a new code: Supabase > Table Editor > invite_codes > Insert row. Type the code
-- (for example HOLLY-7Q2K), and optionally a note and a max_uses limit.
-- To stop a code working: set its "active" box to false.
-- To open sign-up to everyone: Table Editor > app_settings > set invite_only to false.
-- The codes themselves are never stored in this file, because the code on GitHub is public.

create table if not exists public.invite_codes (
  code text primary key,
  note text not null default '',
  active boolean not null default true,
  max_uses integer,
  uses integer not null default 0,
  created_at timestamptz not null default now(),
  constraint invite_codes_upper check (code = upper(btrim(code)) and char_length(code) between 4 and 40)
);

-- Row-level security on with no policies: nobody can read or change codes through the app.
-- Only you, in the Supabase dashboard, and the sign-up check below can see them.
alter table public.invite_codes enable row level security;
revoke all on public.invite_codes from anon, authenticated;

-- One-row settings table. invite_only = true means a code is required to sign up.
create table if not exists public.app_settings (
  id boolean primary key default true check (id),
  invite_only boolean not null default true
);
insert into public.app_settings (id) values (true) on conflict (id) do nothing;
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;

-- When each code was last used.
alter table public.invite_codes add column if not exists last_used_at timestamptz;

-- Does sign-up need a code right now? The sign-up page asks this to show or hide the box.
create or replace function public.invite_required()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select coalesce((select invite_only from public.app_settings where id), true);
$$;

-- Is this code good? Lets the sign-up page give a clear message before creating the account.
-- Codes are long and random, so guessing one this way isn't practical.
create or replace function public.invite_code_ok(code text)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.invite_codes c
    where c.code = upper(btrim(invite_code_ok.code))
      and c.active
      and (c.max_uses is null or c.uses < c.max_uses)
  );
$$;

revoke execute on function public.invite_required() from public;
revoke execute on function public.invite_code_ok(text) from public;
grant execute on function public.invite_required() to anon, authenticated;
grant execute on function public.invite_code_ok(text) to anon, authenticated;

-- Same as step 2's version, plus the invite check. This is the real lock: even someone who
-- skips the sign-up page and calls Supabase directly can't create an account without a code.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  given text := upper(btrim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')));
begin
  if public.invite_required() then
    update public.invite_codes
    set uses = uses + 1, last_used_at = now()
    where code = given and active and (max_uses is null or uses < max_uses);
    if not found then
      raise exception 'invite code required' using errcode = '42501';
    end if;
  end if;

  insert into public.profiles (id, first_name, city, phone_verified)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'first_name', ''), 40),
    left(coalesce(new.raw_user_meta_data ->> 'city', ''), 40),
    new.phone_confirmed_at is not null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
