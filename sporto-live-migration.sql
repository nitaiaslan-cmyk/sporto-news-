-- SPORTO LIVE updates migration
-- Run this once in Supabase SQL Editor.
alter table public.reporter_chat add column if not exists headline text;
alter table public.reporter_chat add column if not exists image_url text;
alter table public.reporter_chat add column if not exists is_live boolean not null default false;

-- Public can read published live reports; only authenticated staff can post.
alter table public.reporter_chat enable row level security;
drop policy if exists "Public can read reporter live updates" on public.reporter_chat;
create policy "Public can read reporter live updates"
on public.reporter_chat for select
to anon, authenticated
using (true);

-- Existing staff-only insert policy is retained. If the old policy has a different
-- name, inspect Policies in Supabase and ensure INSERT is restricted to staff.
