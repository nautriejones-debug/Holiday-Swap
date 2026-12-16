-- Step 7: feedback from members (ideas, problems, kind words).
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once.
--
-- To read feedback: Supabase > Table Editor > feedback. Newest is at the bottom unless you
-- sort by created_at. Tick "handled" once you've dealt with one, to keep track.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null default 'idea',
  message text not null,
  page text not null default '',
  rating smallint,
  handled boolean not null default false,
  created_at timestamptz not null default now(),
  constraint feedback_kind_ok check (kind in ('idea', 'problem', 'love', 'other')),
  constraint feedback_message_ok check (char_length(message) <= 2000 and message ~ '\S'),
  constraint feedback_page_ok check (char_length(page) <= 200),
  constraint feedback_rating_ok check (rating is null or rating between 1 and 5)
);

create index if not exists feedback_created_idx on public.feedback (created_at desc);

alter table public.feedback enable row level security;

-- Members can send feedback as themselves. They can't read anyone's feedback, including
-- their own, through the app: only you can, in the dashboard.
drop policy if exists "Members send feedback" on public.feedback;
create policy "Members send feedback"
  on public.feedback for insert
  to authenticated
  with check ((select auth.uid()) = member_id);

revoke all on public.feedback from anon, authenticated;
grant insert (kind, message, page, rating) on public.feedback to authenticated;

-- At most 10 a day per member, so nobody can flood your inbox.
create or replace function public.limit_feedback_rate()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select count(*) from public.feedback
      where member_id = new.member_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Too many messages. Please wait a bit.' using errcode = '54000';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_feedback_rate() from public, anon, authenticated;

drop trigger if exists limit_feedback_rate on public.feedback;
create trigger limit_feedback_rate
  before insert on public.feedback
  for each row execute function public.limit_feedback_rate();
