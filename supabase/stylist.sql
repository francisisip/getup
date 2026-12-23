-- Adds the AI stylist. Run this after outfits.sql, in Supabase > SQL Editor.
-- It is safe to run again and does not touch your clothes or outfits.

-- Suggestions you turned down, so the stylist stops repeating them.
create table if not exists public.passes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_ids   uuid[] not null check (cardinality(item_ids) between 1 and 20),
  reason     text not null default '' check (char_length(reason) <= 60),
  created_at timestamptz not null default now()
);
create index if not exists passes_by_owner on public.passes (user_id, created_at desc);
alter table public.passes enable row level security;
drop policy if exists "own passes" on public.passes;
create policy "own passes" on public.passes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.passes from anon;
grant select, insert, update, delete on public.passes to authenticated;

-- Lets the daily counter count stylist requests, and mannequin pictures later.
alter table public.ai_use drop constraint if exists ai_use_kind_check;
alter table public.ai_use add constraint ai_use_kind_check check (kind in ('iron', 'tag', 'style', 'model'));

notify pgrst, 'reload schema';
