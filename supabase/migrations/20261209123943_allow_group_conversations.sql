alter table public.conversations drop constraint if exists conversations_type_check;
alter table public.conversations add constraint conversations_type_check check (type = any (array['public'::text, 'private'::text, 'group'::text]));

drop policy if exists "Create private conversations" on public.conversations;
create policy "Create private or group conversations"
on public.conversations
for insert to authenticated
with check (
  type = any (array['private'::text, 'group'::text])
  and created_by = (select auth.uid())
);
