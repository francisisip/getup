-- Adds outfits and the wear calendar. Run this after schema.sql, in Supabase > SQL Editor.
-- It is safe to run again and does not touch the clothes you already saved.

create table if not exists public.outfits (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  occasions  text[] not null default '{}',
  -- Where each piece sits in the picture: [{ item_id, x, y, w, z }]
  pieces     jsonb not null check (jsonb_typeof(pieces) = 'array' and jsonb_array_length(pieces) between 1 and 20),
  created_at timestamptz not null default now()
);
create index if not exists outfits_by_owner on public.outfits (user_id, created_at desc);

-- One row each time an outfit is worn or planned. It keeps its own copy of the picture,
-- so the calendar stays right even if the outfit is changed or deleted later.
create table if not exists public.wears (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day        date not null,
  outfit_id  uuid references public.outfits (id) on delete set null,
  name       text not null check (char_length(name) between 1 and 80),
  pieces     jsonb not null check (jsonb_typeof(pieces) = 'array' and jsonb_array_length(pieces) between 1 and 20),
  created_at timestamptz not null default now()
);
create index if not exists wears_by_owner on public.wears (user_id, day desc);

alter table public.outfits enable row level security;
alter table public.wears enable row level security;
drop policy if exists "own outfits" on public.outfits;
create policy "own outfits" on public.outfits for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "own wears" on public.wears;
create policy "own wears" on public.wears for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.outfits, public.wears from anon;
grant select, insert, update, delete on public.outfits, public.wears to authenticated;

-- Tell the API about the new tables right away.
notify pgrst, 'reload schema';
