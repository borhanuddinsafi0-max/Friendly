-- Friendly social feed foundation. Existing chat tables are intentionally untouched.
-- Apply only after reviewing the migration in Supabase.

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  caption text not null default '' check (char_length(caption) <= 1200),
  image_url text,
  visibility text not null default 'public' check (visibility in ('public','followers')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_content_required check (char_length(btrim(caption)) > 0 or image_url is not null)
);

create table if not exists public.follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_no_self check (follower_id <> following_id)
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 800),
  created_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  image_url text not null,
  caption text not null default '' check (char_length(caption) <= 240),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint stories_expiry check (expires_at > created_at)
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_user_created_idx on public.posts (user_id, created_at desc);
create index if not exists follows_following_idx on public.follows (following_id, created_at desc);
create index if not exists post_likes_user_idx on public.post_likes (user_id, post_id);
create index if not exists comments_post_created_idx on public.post_comments (post_id, created_at);
create index if not exists stories_active_idx on public.stories (expires_at desc) where expires_at > now();

alter table public.posts enable row level security;
alter table public.follows enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.stories enable row level security;

-- Public profile reads are needed to render author names in the feed.
drop policy if exists "profiles are readable by signed-in members" on public.profiles;
create policy "profiles are readable by signed-in members"
on public.profiles for select to authenticated using (true);

drop policy if exists "members can create own posts" on public.posts;
create policy "members can create own posts"
on public.posts for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "public and followed posts are readable" on public.posts;
create policy "public and followed posts are readable"
on public.posts for select to authenticated using (
  visibility = 'public'
  or user_id = (select auth.uid())
  or exists (
    select 1 from public.follows f
    where f.follower_id = (select auth.uid()) and f.following_id = posts.user_id
  )
);

drop policy if exists "authors can update own posts" on public.posts;
create policy "authors can update own posts"
on public.posts for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "authors can delete own posts" on public.posts;
create policy "authors can delete own posts"
on public.posts for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "members can follow others" on public.follows;
create policy "members can follow others"
on public.follows for insert to authenticated with check (
  (select auth.uid()) = follower_id and follower_id <> following_id
);

drop policy if exists "members can view follow graph" on public.follows;
create policy "members can view follow graph"
on public.follows for select to authenticated using (true);

drop policy if exists "members can unfollow themselves" on public.follows;
create policy "members can unfollow themselves"
on public.follows for delete to authenticated using ((select auth.uid()) = follower_id);

drop policy if exists "members can like posts" on public.post_likes;
create policy "members can like posts"
on public.post_likes for insert to authenticated with check (
  (select auth.uid()) = user_id and exists (
    select 1 from public.posts p where p.id = post_id
  )
);

drop policy if exists "members can view likes" on public.post_likes;
create policy "members can view likes"
on public.post_likes for select to authenticated using (true);

drop policy if exists "members can remove own likes" on public.post_likes;
create policy "members can remove own likes"
on public.post_likes for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "members can comment on readable posts" on public.post_comments;
create policy "members can comment on readable posts"
on public.post_comments for insert to authenticated with check (
  (select auth.uid()) = user_id and exists (
    select 1 from public.posts p where p.id = post_id
      and (p.visibility = 'public' or p.user_id = (select auth.uid())
        or exists (select 1 from public.follows f
          where f.follower_id = (select auth.uid()) and f.following_id = p.user_id))
  )
);

drop policy if exists "members can read comments on readable posts" on public.post_comments;
create policy "members can read comments on readable posts"
on public.post_comments for select to authenticated using (exists (
  select 1 from public.posts p where p.id = post_id
    and (p.visibility = 'public' or p.user_id = (select auth.uid())
      or exists (select 1 from public.follows f
        where f.follower_id = (select auth.uid()) and f.following_id = p.user_id))
));

drop policy if exists "authors can delete own comments" on public.post_comments;
create policy "authors can delete own comments"
on public.post_comments for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "members can publish stories" on public.stories;
create policy "members can publish stories"
on public.stories for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "members can view active stories" on public.stories;
create policy "members can view active stories"
on public.stories for select to authenticated using (
  expires_at > now() and (
    user_id = (select auth.uid()) or exists (
      select 1 from public.follows f
      where f.follower_id = (select auth.uid()) and f.following_id = stories.user_id
    )
  )
);

drop policy if exists "authors can delete own stories" on public.stories;
create policy "authors can delete own stories"
on public.stories for delete to authenticated using ((select auth.uid()) = user_id);

grant select on public.posts, public.follows, public.post_likes, public.post_comments, public.stories to authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.follows, public.post_likes, public.post_comments, public.stories to authenticated;

-- No browser role receives access to user_security or privileged auth data.
