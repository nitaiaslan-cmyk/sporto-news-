-- SPORTO live reports: additive schema migration
-- Run once in Supabase Dashboard -> SQL Editor.
alter table public.reporter_chat add column if not exists headline text;
alter table public.reporter_chat add column if not exists image_url text;
alter table public.reporter_chat add column if not exists is_live boolean not null default false;

-- Public live page needs read access to the published reporter feed.
alter table public.reporter_chat enable row level security;
drop policy if exists "Public can read reporter live updates" on public.reporter_chat;
create policy "Public can read reporter live updates"
on public.reporter_chat
for select
to anon, authenticated
using (true);

-- Enable Supabase Realtime for this table (safe to run repeatedly).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'reporter_chat'
  ) then
    alter publication supabase_realtime add table public.reporter_chat;
  end if;
end $$;

-- IMPORTANT SECURITY CHECK:
-- In Supabase -> Table Editor -> reporter_chat -> Policies,
-- make sure INSERT is restricted to authenticated users whose profiles.role
-- is admin, editor, or reporter. Remove any older permissive INSERT policy.
-- Also ensure articles UPDATE (publish/reject) is restricted to admin/editor.
-- Never use the service_role key in browser code.
