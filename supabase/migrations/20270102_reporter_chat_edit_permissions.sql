-- SPORTO: allow reporters to edit their own chat updates and editors/admins to edit any update.
-- Run this script in Supabase Dashboard -> SQL Editor.
grant update (headline, message, author_name) on public.reporter_chat to authenticated;

drop policy if exists "reporter_chat_update_own_or_editor" on public.reporter_chat;
create policy "reporter_chat_update_own_or_editor"
on public.reporter_chat
for update
to authenticated
using (
  author_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'editor')
  )
)
with check (
  author_id = auth.uid()
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'editor')
  )
);

notify pgrst, 'reload schema';
