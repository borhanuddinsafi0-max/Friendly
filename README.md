# Friendly

**Developer By Borhan**

Friendly is being built as a modular social and messaging application using vanilla JavaScript, Supabase, and Netlify.

## Current foundation

- Supabase client configuration using a publishable key (never a service-role key in the browser).
- Existing Supabase email/password sign-in.
- Public post feed with text and HTTPS photo URLs.
- Post likes and comments data operations.
- Follow/unfollow data operations.
- Stories, follows, posts, likes, and comments tables with Row Level Security.
- Existing chat tables are preserved and were not modified.

## Important status

This is the first backend foundation, not the finished Friendly product. Username/password alias sign-in with a server-verified 6-digit PIN, actual photo uploads, complete comments/story screens, private/group chat UI, audio calls, games, and Friendly Control are not yet implemented. They must be built and tested as separate modules before being called ready.

## Supabase

The migration `supabase/migrations/202612080001_social_feed.sql` has been applied to the connected Supabase project.

## Netlify

The repository includes `netlify.toml`. Connect this GitHub repository to Netlify and use the repository root as the publish directory.

## Security

- Keep Row Level Security enabled.
- Never expose Supabase secret or service-role keys in browser code.
- Configure Auth providers and production redirect URLs in Supabase before public launch.
