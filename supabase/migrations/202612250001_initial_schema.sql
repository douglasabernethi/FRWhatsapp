create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'agent');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role public.app_role not null default 'agent',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  chat_id text not null unique,
  display_name text,
  phone_number text,
  avatar_url text,
  contact_type text not null default 'user',
  metadata jsonb not null default '{}'::jsonb,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  chat_id text not null unique,
  title text,
  contact_type text not null default 'user',
  archived boolean not null default false,
  unread_count integer not null default 0 check (unread_count >= 0),
  last_message_at timestamptz,
  last_message_preview text,
  metadata jsonb not null default '{}'::jsonb,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  provider_message_id text not null unique,
  chat_id text not null references public.chats(chat_id) on update cascade on delete cascade,
  direction text not null check (direction in ('incoming','outgoing')),
  message_type text not null,
  text_content text,
  media_url text,
  media_mime_type text,
  sender_id text,
  sender_name text,
  status text,
  provider_timestamp timestamptz,
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index messages_chat_time_idx on public.messages(chat_id, provider_timestamp desc);
create index chats_last_message_idx on public.chats(last_message_at desc nulls last);
create index messages_text_search_idx on public.messages using gin (to_tsvector('simple', coalesce(text_content,'')));

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();
create trigger contacts_updated_at before update on public.contacts
for each row execute procedure public.set_updated_at();
create trigger chats_updated_at before update on public.chats
for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.webhook_events enable row level security;
alter table public.audit_logs enable row level security;

create policy "authenticated users can read profiles" on public.profiles
for select to authenticated using (true);
create policy "users can update own profile" on public.profiles
for update to authenticated using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "authenticated users can read contacts" on public.contacts
for select to authenticated using (true);
create policy "authenticated users can read chats" on public.chats
for select to authenticated using (true);
create policy "authenticated users can read messages" on public.messages
for select to authenticated using (true);
create policy "admins can read webhook events" on public.webhook_events
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);
create policy "admins can read audit logs" on public.audit_logs
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);

grant usage on schema public to authenticated;
grant select on public.profiles, public.contacts, public.chats, public.messages to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
grant select on public.webhook_events, public.audit_logs to authenticated;

-- Realtime is used by authenticated clients; RLS remains enabled on every table.
alter publication supabase_realtime add table public.chats;
alter publication supabase_realtime add table public.messages;
