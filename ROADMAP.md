# Friendly — Remaining Product Roadmap

**Owner/brand:** Developer By Borhan  
**Repository:** `borhanuddinsafi0-max/Friendly`

This roadmap separates implemented code from features that still need development and live testing. A visible control is not considered complete until its database rules, failure states, and real-account behavior are tested.

## Current baseline
- [x] Username + password + six-digit PIN authentication flow (live signup/login still needs end-to-end retest).
- [x] Public feed, posts, likes, comments, follow/unfollow.
- [x] Profile bio/avatar and 24-hour photo stories.
- [x] Private/public chat foundation; owner message deletion UI added in this phase.
- [x] Notifications, saved posts, user reports.
- [x] Local mini-games (not online multiplayer).
- [x] Role-guarded Friendly Control moderation overview.
- [x] Image compression and bounded image uploads.

## Priority 1 — reliability and security
- [ ] Run end-to-end tests with two real accounts on mobile browsers.
- [ ] Verify private conversation creation and membership visibility under RLS.
- [ ] Verify chat read/send/delete and realtime updates.
- [ ] Enable leaked-password protection in Supabase Auth settings.
- [ ] Add secure account recovery; do not add a PIN bypass.
- [ ] Add server-side rate limiting and audit events for sensitive operations.
- [ ] Add block enforcement across feed, search, and messaging.

## Priority 2 — product experience
- [ ] Redesign the app shell and feed as a polished React + TypeScript experience only after behavior parity is tested.
- [ ] Add complete profile pages and follower/following lists.
- [ ] Add post edit/delete, replies, and richer feed filters.
- [ ] Add group conversations and group membership management.
- [ ] Add message reactions, replies, typing status, and presence.
- [ ] Add a clear theme selector with accessible contrast and persisted preference.

## Priority 3 — advanced features
- [ ] Add real online multiplayer game rooms, invitations, and server-validated scores.
- [ ] Add voice notes with a strict duration/size limit and storage cleanup.
- [ ] Evaluate 1:1 and group audio calling using WebRTC, signaling, and TURN costs before implementation.
- [ ] Add admin role management, moderation actions, announcements, feature flags, and audit logs with server-side authorization.
- [ ] Add privacy controls, notification preferences, and data export/account deletion workflows.

## Release gates
- [ ] Automated checks pass on GitHub Actions.
- [ ] No secret/service-role key is shipped to the browser.
- [ ] RLS and Storage policies are reviewed for every new feature.
- [ ] Two-account mobile smoke tests pass.
- [ ] Cloudflare deployment is verified after merge.
- [ ] Supabase backup/recovery and usage limits are understood before public launch.

**Important:** Audio calling, online multiplayer, secure account recovery, and a complete admin control center are not implemented yet. Free-tier limits apply; do not promise unlimited storage or usage.
