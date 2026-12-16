-- Step 4: messages between buyers and sellers.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- Safe to run more than once.

-- One conversation per buyer per listing. Only the buyer and the seller can see it.
-- Phone numbers and emails are never shared: neighbors talk here instead.
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  -- If the seller deletes the listing, the chat stays so nobody loses pickup plans.
  listing_id uuid references public.listings (id) on delete set null,
  listing_title text not null default '',
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  last_sender_id uuid references public.profiles (id) on delete set null,
  last_message_preview text not null default '',
  buyer_last_read_at timestamptz not null default now(),
  seller_last_read_at timestamptz not null default now(),
  constraint conversations_not_self check (buyer_id <> seller_id),
  constraint conversations_one_per_buyer unique (listing_id, buyer_id)
);

create index if not exists conversations_buyer_idx on public.conversations (buyer_id, last_message_at desc);
create index if not exists conversations_seller_idx on public.conversations (seller_id, last_message_at desc);

alter table public.conversations enable row level security;

-- Only the two people in a conversation can see it.
drop policy if exists "Members see their own conversations" on public.conversations;
create policy "Members see their own conversations"
  on public.conversations for select
  to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));

-- Nobody writes to this table directly. Conversations are started and updated only by the
-- functions below, so nobody can pick the wrong seller or fake who sent the last message.
revoke insert, update, delete on public.conversations from authenticated, anon;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- Between 1 and 1000 characters, and not just spaces or blank lines.
alter table public.messages drop constraint if exists messages_body_length;
alter table public.messages add constraint messages_body_length
  check (char_length(body) <= 1000 and body ~ '\S');

create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

-- True if the signed-in member is the buyer or seller in this conversation.
create or replace function public.in_conversation(conv uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = conv and (select auth.uid()) in (c.buyer_id, c.seller_id)
  );
$$;

drop policy if exists "Members read messages in their conversations" on public.messages;
create policy "Members read messages in their conversations"
  on public.messages for select
  to authenticated
  using (public.in_conversation(conversation_id));

-- Members can only send as themselves, only into their own conversations,
-- and only once their phone is verified.
drop policy if exists "Members send messages in their conversations" on public.messages;
create policy "Members send messages in their conversations"
  on public.messages for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and public.in_conversation(conversation_id)
    and public.is_verified_member()
  );

-- Messages can't be edited or deleted after sending, so nobody can rewrite what was agreed.
revoke insert, update, delete on public.messages from authenticated, anon;
grant insert (conversation_id, body) on public.messages to authenticated;

-- After each message, update the conversation's preview and time for the inbox.
create or replace function public.after_message_sent()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.conversations
  set last_message_at = new.created_at,
      last_sender_id = new.sender_id,
      last_message_preview = left(btrim(new.body), 120),
      buyer_last_read_at = case when new.sender_id = buyer_id then new.created_at else buyer_last_read_at end,
      seller_last_read_at = case when new.sender_id = seller_id then new.created_at else seller_last_read_at end
  where id = new.conversation_id;
  return new;
end;
$$;

-- Slow down spam: at most 20 messages a minute and 200 a day per member.
create or replace function public.limit_message_rate()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20
     or (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '1 day') >= 200 then
    raise exception 'Too many messages. Please wait a bit.' using errcode = '54000';
  end if;
  return new;
end;
$$;

create index if not exists messages_sender_idx on public.messages (sender_id, created_at);

drop trigger if exists limit_message_rate on public.messages;
create trigger limit_message_rate
  before insert on public.messages
  for each row execute function public.limit_message_rate();

drop trigger if exists on_message_sent on public.messages;
create trigger on_message_sent
  after insert on public.messages
  for each row execute function public.after_message_sent();

-- Start (or reopen) a conversation about a listing. Returns the conversation id.
-- The seller is looked up from the listing, so a buyer can't aim it at anyone else.
create or replace function public.start_conversation(listing uuid)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  l record;
  conv uuid;
begin
  if me is null or not public.is_verified_member() then
    raise exception 'Only verified members can send messages' using errcode = '42501';
  end if;

  select id, seller_id, title, status into l from public.listings where id = listing;
  if not found then
    raise exception 'Listing not found' using errcode = 'P0002';
  end if;
  if l.seller_id = me then
    raise exception 'You cannot message yourself' using errcode = '22023';
  end if;

  select id into conv from public.conversations where listing_id = listing and buyer_id = me;
  if conv is not null then
    return conv;
  end if;

  if l.status = 'sold' then
    raise exception 'This item is already sold' using errcode = '22023';
  end if;

  -- Also no more than 30 new chats a day, so nobody can message every seller at once.
  if (select count(*) from public.conversations
      where buyer_id = me and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Too many new conversations today. Please try again tomorrow.' using errcode = '54000';
  end if;

  -- "on conflict" covers a double tap: both taps end up in the same chat.
  insert into public.conversations (listing_id, listing_title, buyer_id, seller_id)
  values (listing, l.title, me, l.seller_id)
  on conflict (listing_id, buyer_id) do nothing
  returning id into conv;
  if conv is null then
    select id into conv from public.conversations where listing_id = listing and buyer_id = me;
  end if;
  return conv;
end;
$$;

-- Mark a conversation as read by the signed-in member.
create or replace function public.mark_conversation_read(conv uuid)
returns void
language sql
security definer set search_path = ''
as $$
  update public.conversations
  set buyer_last_read_at = case when buyer_id = (select auth.uid()) then now() else buyer_last_read_at end,
      seller_last_read_at = case when seller_id = (select auth.uid()) then now() else seller_last_read_at end
  where id = conv and (select auth.uid()) in (buyer_id, seller_id);
$$;

-- Only signed-in members can call these.
revoke execute on function public.start_conversation(uuid) from public, anon;
revoke execute on function public.mark_conversation_read(uuid) from public, anon;
revoke execute on function public.in_conversation(uuid) from public, anon;
grant execute on function public.start_conversation(uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.in_conversation(uuid) to authenticated;
revoke execute on function public.after_message_sent() from public, anon, authenticated;
revoke execute on function public.limit_message_rate() from public, anon, authenticated;
