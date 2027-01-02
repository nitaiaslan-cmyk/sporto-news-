-- SPORTO: add optional headline to live reporter updates
-- Run this script in Supabase Dashboard -> SQL Editor -> New query.
ALTER TABLE public.reporter_chat
ADD COLUMN IF NOT EXISTS headline text;

-- Refresh PostgREST schema cache so the website recognizes the new column.
NOTIFY pgrst, 'reload schema';
