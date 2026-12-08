# Friendly

**Developer By Borhan**

Friendly is a mobile-first social and messaging app being built in tested modules with vanilla JavaScript, Supabase, and Netlify.

## Current milestone

- Premium purple / blue / pink responsive interface.
- Username + password + six-digit security PIN sign-up and login.
- Username-only account identity; the internal Auth email alias is generated server-side.
- PIN is PBKDF2-SHA-256 hashed with a random salt and verified inside a Supabase Edge Function.
- Five failed password/PIN attempts trigger a temporary account lock.
- Supabase session persistence keeps a user signed in until they sign out or the session expires.
- Public post feed with post creation, like/unlike, live like/comment counts, comment listing, and comment submission UI.\n- Username discovery with Follow/Unfollow controls.\n- Editable profile bio and avatar HTTPS link, with follower/following counts.\n- 24-hour story publishing, active story listing, and owner delete controls.
- Existing chat tables are preserved and were not modified.

## Authentication notes

The Edge Function is deployed as `friendly-auth`. It uses Supabase's server-side Auth Admin API and the project service-role environment variable; no service-role key is shipped to the browser. The function is intentionally public at the transport layer because sign-in and sign-up happen before a session exists; it validates credentials itself and only returns a session after the PIN check.

The PIN is required for each fresh login, including a new device. A still-valid saved session restores automatically without asking again. Do not clear app data if you want to keep that device session.

Account recovery is not enabled yet. Do not add an unverified "forgot PIN" bypass; a secure recovery factor must be designed first.

## Current limitations

This is not yet the finished A-to-Z product. The repository now includes public/private chat UI, compressed image uploads (JPG/PNG/WebP, 8 MB input cap and 3 MB compressed cap), profile/story uploads, playable local mini-games (Tic-Tac-Toe, Rock Paper Scissors vs bot, Connect Four), follow/like/comment notifications, saved posts, post reports, and a role-guarded Friendly Control moderation dashboard. These modules have been statically inspected but still require browser testing with real accounts. The mini-games are local-device games, not online multiplayer. Friendly Control remains locked until the project owner explicitly assigns an admin role in Supabase; no account can self-promote. Audio calls, online multiplayer games, full block enforcement, group management, and secure account recovery are not implemented yet.

## Supabase

- Project: `bthiyguwgolhzkhpugrw`
- Edge Function source: `supabase/functions/friendly-auth/index.ts`
- Social feed migration: `supabase/migrations/202612080001_social_feed.sql`
- Existing chat schema was not changed.

## Netlify

Connect this GitHub repository to Netlify and use the repository root as the publish directory. The repository includes `netlify.toml`.

## Security

- Keep Row Level Security enabled.
- Never expose Supabase secret or service-role keys in browser code.
- Use a strong unique password and do not share the 6-digit PIN.
- Configure production Auth and redirect settings before public launch.


## Recent deployment milestone

- Added a soft blush-pink dark theme while keeping the existing layout direction.
- Added a `friendly-media` public image bucket limited to JPG/PNG/WebP and 3 MB per uploaded object; browser compression scales images to max 1440px before upload.
- Added notifications for follows, post likes, and post comments, with user-scoped reads and read-state updates.
- Added saved posts and user-submitted post reports with RLS.
- Added `admin_roles` and a protected `admin.html` Friendly Control page. The first super-admin must be granted manually by the project owner after the owner account exists; do not create a public self-claim flow.
- Added three playable mini-games. Tic-Tac-Toe and Connect Four are two-player on the same device; Rock Paper Scissors is against a local bot.
