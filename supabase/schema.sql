-- Paste all of this into Supabase > SQL Editor and press Run. It is safe to run again.

create table if not exists public.items (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 80),
  category      text not null check (category in ('hat','top','layer','dress','bottom','shoes','bag','accessory')),
  brand         text not null default '',
  colors        text[] not null default '{}',
  pattern       text not null default '',
  material      text not null default '',
  tags          text[] not null default '{}',
  occasions     text[] not null default '{}',
  notes         text not null default '',
  in_laundry    boolean not null default false,
  picture       text not null default 'original' check (picture in ('ironed','cutout','original')),
  original_path text not null,
  shown_path    text,
  created_at    timestamptz not null default now()
);
create index if not exists items_by_owner on public.items (user_id, created_at desc);

-- Everyone sees and changes only their own clothes.
alter table public.items enable row level security;
drop policy if exists "own items" on public.items;
create policy "own items" on public.items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.items from anon;
grant select, insert, update, delete on public.items to authenticated;

-- Counts AI use per person per day, so one person cannot use up the shared free allowance.
create table if not exists public.ai_use (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  kind    text not null check (kind in ('iron','tag')),
  used    integer not null default 0,
  primary key (user_id, day, kind)
);
alter table public.ai_use enable row level security;
revoke all on public.ai_use from anon, authenticated;

create or replace function public.use_ai(p_kind text, p_limit integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.ai_use as a (user_id, day, kind, used)
  values (auth.uid(), (now() at time zone 'utc')::date, p_kind, 1)
  on conflict (user_id, day, kind) do update set used = a.used + 1
  returning used into n;
  return n <= p_limit;
end $$;
revoke all on function public.use_ai(text, integer) from public, anon;
grant execute on function public.use_ai(text, integer) to authenticated;

-- A tiny daily write that keeps a free project from being paused.
create table if not exists public.heartbeat (id boolean primary key default true check (id), at timestamptz not null default now());
alter table public.heartbeat enable row level security;
revoke all on public.heartbeat from anon, authenticated;
create or replace function public.heartbeat() returns void
language sql security definer set search_path = '' as $$
  insert into public.heartbeat (id, at) values (true, now()) on conflict (id) do update set at = now();
$$;
revoke all on function public.heartbeat() from public;
grant execute on function public.heartbeat() to anon, authenticated;

-- Private photo storage. Each person's pictures live in a folder named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('closet', 'closet', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "own photos" on storage.objects;
create policy "own photos" on storage.objects for all to authenticated
  using (bucket_id = 'closet' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'closet' and (storage.foldername(name))[1] = (select auth.uid())::text);
