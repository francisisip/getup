-- Tightens the rules on what can be saved. Run this after mannequin.sql, in Supabase > SQL Editor.
-- It is safe to run again. Nothing you already saved is changed or removed: the size limits
-- are "not valid", so they are only checked when a row is added or edited.

-- Text sizes, so a script with someone's login cannot fill the free database.
alter table public.items drop constraint if exists items_sizes;
alter table public.items add constraint items_sizes check (
  char_length(brand) <= 80 and char_length(pattern) <= 80 and char_length(material) <= 80
  and char_length(notes) <= 1000
  and cardinality(colors) <= 20 and cardinality(tags) <= 60 and cardinality(occasions) <= 60
  and char_length(array_to_string(colors || tags || occasions, '')) <= 6000
) not valid;

alter table public.outfits drop constraint if exists outfits_sizes;
alter table public.outfits add constraint outfits_sizes check (
  cardinality(occasions) <= 60 and char_length(array_to_string(occasions, '')) <= 3000
  and pg_column_size(pieces) <= 16000 and char_length(model_key) <= 1000
) not valid;

alter table public.wears drop constraint if exists wears_sizes;
alter table public.wears add constraint wears_sizes check (pg_column_size(pieces) <= 16000) not valid;

-- A piece can only point at pictures in its owner's folder.
alter table public.items drop constraint if exists items_own_pictures;
alter table public.items add constraint items_own_pictures check (
  starts_with(original_path, user_id::text || '/')
  and (shown_path is null or starts_with(shown_path, user_id::text || '/'))
) not valid;
alter table public.outfits drop constraint if exists outfits_own_pictures;
alter table public.outfits add constraint outfits_own_pictures check (
  model_path is null or starts_with(model_path, user_id::text || '/')
) not valid;

-- A calendar day can only point at your own outfit.
drop policy if exists "own wears" on public.wears;
create policy "own wears" on public.wears for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (outfit_id is null or exists (
      select 1 from public.outfits o where o.id = outfit_id and o.user_id = (select auth.uid())
    ))
  );

-- Only the columns the app edits can be edited. Owner, id and date added stay fixed.
revoke update on public.items, public.outfits, public.wears, public.passes from authenticated;
grant update (name, category, brand, colors, pattern, material, tags, occasions, notes, in_laundry, picture, shown_path)
  on public.items to authenticated;
grant update (name, occasions, pieces, model_path, model_key) on public.outfits to authenticated;

notify pgrst, 'reload schema';
