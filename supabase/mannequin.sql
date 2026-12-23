-- Adds mannequin pictures to outfits. Run this after stylist.sql, in Supabase > SQL Editor.
-- It is safe to run again and does not change your outfits.
alter table public.outfits add column if not exists model_path text;
-- Which pieces the picture shows, so the app can tell when the outfit has changed since.
alter table public.outfits add column if not exists model_key text;
notify pgrst, 'reload schema';
