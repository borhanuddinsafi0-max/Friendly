-- Friendly feature schema added to Supabase project bthiyguwgolhzkhpugrw
-- This file documents the database objects applied through Supabase.

create table if not exists public.saved_posts (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
alter table public.saved_posts enable row level security;
create policy "Users read own saved posts" on public.saved_posts for select to authenticated using (user_id=(select auth.uid()));
create policy "Users save own posts" on public.saved_posts for insert to authenticated with check (user_id=(select auth.uid()));
create policy "Users unsave own posts" on public.saved_posts for delete to authenticated using (user_id=(select auth.uid()));

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id,blocked_id),
  check (blocker_id<>blocked_id)
);
alter table public.user_blocks enable row level security;
create policy "Users read own blocks" on public.user_blocks for select to authenticated using (blocker_id=(select auth.uid()));
create policy "Users block others" on public.user_blocks for insert to authenticated with check (blocker_id=(select auth.uid()));
create policy "Users unblock others" on public.user_blocks for delete to authenticated using (blocker_id=(select auth.uid()));

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check(target_type in ('post','user','message')),
  target_id text not null,
  reason text not null check(char_length(reason) between 3 and 500),
  status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);
alter table public.content_reports enable row level security;
create policy "Users create own reports" on public.content_reports for insert to authenticated with check(reporter_id=(select auth.uid()));
create policy "Users read own reports" on public.content_reports for select to authenticated using(reporter_id=(select auth.uid()));

create table if not exists public.notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 kind text not null check(kind in ('follow','like','comment','announcement')),
 entity_id text,
 body text not null check(char_length(body) between 1 and 240),
 is_read boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
create policy "Users read own notifications" on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy "Users mark own notifications read" on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create index if not exists notifications_user_created_idx on public.notifications(user_id,created_at desc);

create table if not exists public.admin_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('super_admin','admin','moderator')),
 granted_at timestamptz not null default now(),
 granted_by uuid references auth.users(id)
);
alter table public.admin_roles enable row level security;
create policy "Users read own admin role" on public.admin_roles for select to authenticated using(user_id=(select auth.uid()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('friendly-media','friendly-media',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=3145728,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

-- Notification generation is server-side; clients cannot insert notifications directly.
create schema if not exists private;
revoke all on schema private from public,anon,authenticated;
create or replace function private.notify_follow() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.follower_id<>new.following_id then
  insert into public.notifications(user_id,actor_id,kind,entity_id,body) values(new.following_id,new.follower_id,'follow',new.follower_id::text,'started following you');
 end if; return new;
end; $$;
create or replace function private.notify_like() returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid;
begin
 select user_id into owner_id from public.posts where id=new.post_id;
 if owner_id is not null and owner_id<>new.user_id then
  insert into public.notifications(user_id,actor_id,kind,entity_id,body) values(owner_id,new.user_id,'like',new.post_id::text,'liked your post');
 end if; return new;
end; $$;
create or replace function private.notify_comment() returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid;
begin
 select user_id into owner_id from public.posts where id=new.post_id;
 if owner_id is not null and owner_id<>new.user_id then
  insert into public.notifications(user_id,actor_id,kind,entity_id,body) values(owner_id,new.user_id,'comment',new.post_id::text,'commented on your post');
 end if; return new;
end; $$;
revoke all on function private.notify_follow() from public,anon,authenticated;
revoke all on function private.notify_like() from public,anon,authenticated;
revoke all on function private.notify_comment() from public,anon,authenticated;
drop trigger if exists follows_notify on public.follows;
create trigger follows_notify after insert on public.follows for each row execute function private.notify_follow();
drop trigger if exists post_likes_notify on public.post_likes;
create trigger post_likes_notify after insert on public.post_likes for each row execute function private.notify_like();
drop trigger if exists post_comments_notify on public.post_comments;
create trigger post_comments_notify after insert on public.post_comments for each row execute function private.notify_comment();

drop policy if exists "Friendly media public read" on storage.objects;
create policy "Friendly media public read" on storage.objects for select to public using(bucket_id='friendly-media');
drop policy if exists "Friendly media upload own folder" on storage.objects;
create policy "Friendly media upload own folder" on storage.objects for insert to authenticated with check(bucket_id='friendly-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "Friendly media update own folder" on storage.objects;
create policy "Friendly media update own folder" on storage.objects for update to authenticated using(bucket_id='friendly-media' and (storage.foldername(name))[1]=(select auth.uid())::text) with check(bucket_id='friendly-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "Friendly media delete own folder" on storage.objects;
create policy "Friendly media delete own folder" on storage.objects for delete to authenticated using(bucket_id='friendly-media' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists "Admins read content reports" on public.content_reports;
create policy "Admins read content reports" on public.content_reports for select to authenticated using(reporter_id=(select auth.uid()) or exists(select 1 from public.admin_roles ar where ar.user_id=(select auth.uid()) and ar.role in ('super_admin','admin','moderator')));
drop policy if exists "Admins update content reports" on public.content_reports;
create policy "Admins update content reports" on public.content_reports for update to authenticated using(exists(select 1 from public.admin_roles ar where ar.user_id=(select auth.uid()) and ar.role in ('super_admin','admin','moderator'))) with check(exists(select 1 from public.admin_roles ar where ar.user_id=(select auth.uid()) and ar.role in ('super_admin','admin','moderator')));
revoke update on table public.notifications from authenticated;
grant update(is_read) on table public.notifications to authenticated;
