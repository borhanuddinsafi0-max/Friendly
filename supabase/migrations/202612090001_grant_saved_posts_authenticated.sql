-- Restore the least-privilege client grants required by the saved-posts UI.
-- Row-level policies continue to restrict each user to their own saved rows.
grant select, insert, delete on table public.saved_posts to authenticated;
