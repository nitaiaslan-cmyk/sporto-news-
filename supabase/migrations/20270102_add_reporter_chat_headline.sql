-- SPORTO: ensure all live reporter update fields exist.
-- Run this script in Supabase Dashboard -> SQL Editor -> New query.
ALTER TABLE public.reporter_chat
  ADD COLUMN IF NOT EXISTS headline text,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS is_live boolean NOT NULL DEFAULT false;

-- Refresh PostgREST schema cache so the website recognizes the columns.
NOTIFY pgrst, 'reload schema';
