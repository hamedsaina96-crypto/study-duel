# Study Duel

Study Duel is a mobile-first study game. Players can create a private two-person room, invite an opponent with an eight-character code, and generate questions from their own study material.

## Accounts and leaderboard

- Email/password authentication is being added with Supabase Auth.
- Public player profiles store a display name, total points, and wins.
- Profile reads are restricted to signed-in users by Row Level Security.
- Clients cannot directly write points or wins. A trusted, server-validated match flow must award points.
- Supabase project URL and publishable key are supplied as build-time environment variables; never expose a service-role key in the browser.

## Current stack

- Cloudflare Workers + vinext
- Cloudflare Workers AI for quiz generation
- Cloudflare Durable Objects with SQLite-backed storage for room state and WebSocket updates
- Supabase Auth + Postgres profiles and leaderboard

## Current status

The app has an initial email/password account panel and SQL schema for profiles and leaderboard. These changes require a Supabase project, environment variables, running `supabase/schema.sql`, and a new deployment before they are live.

The multiplayer milestone currently includes room creation/joining, a live player list, connection status, and a ready check. Private per-player quiz rounds, answer submission, server-authoritative scoring, and synchronized result reveal are not complete yet. Points must not be awarded from browser-side quiz state; scoring needs server-side answer validation first.\n\n## Per-player answer timer (planned)\n\nEach player will choose their own timer setting independently for their private quiz round: off (no time limit), fast (15 seconds per question), medium (30 seconds per question), or slow (60 seconds per question). One player's timer setting and countdown must never change the opponent's timer. The countdown starts separately for each question; when it reaches zero, that question is locked and the round continues. This belongs in the sequential private-question game flow, not the current all-questions-at-once preview.

## Privacy and security notes

- Study material and answer keys must remain private to each player; do not broadcast them in room state.
- An eight-character room code grants access to that room. Share it only with the intended opponent.
- Profile rows are readable only to authenticated users. Clients have no write policy for scores.
- Do not put a Supabase service-role key in client code or public environment variables.
- Add rate limits, room expiry, abuse protection, and stronger validation before a public launch.

## Deploy

The Cloudflare Worker is configured through `cloudflare.config.ts`. Deploy with the project's Cloudflare/vinext deployment workflow after validating the build.
