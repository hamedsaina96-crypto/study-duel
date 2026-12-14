# Study Duel

Study Duel is a mobile-first study game. Players can create a private two-person room, invite an opponent with an eight-character code, and generate questions from their own study material.

## No account required

- No email, password, sign-up, or user profile.
- Each browser creates a random anonymous player ID and keeps it locally.
- The room code is the invitation credential. Share it only with the person you want in the room.
- A room supports two players in this first multiplayer milestone.

## Current stack

- Cloudflare Workers + vinext
- Cloudflare Workers AI for quiz generation
- Cloudflare Durable Objects with SQLite-backed storage for room state and WebSocket updates

## Current status

The first multiplayer milestone includes anonymous room creation/joining, a live player list, connection status, and a ready check. The full duel flow is still being built: private per-player quiz rounds, answer submission, server-authoritative scoring, and synchronized result reveal are not complete yet.

## Privacy and security notes

- Study material and answer keys must remain private to each player; do not broadcast them in room state.
- An eight-character room code grants access to that room. Do not post invite links publicly.
- Anonymous IDs are browser-local. Clearing site data or switching browsers/devices creates a new identity; there is no account recovery.
- Add rate limits, room expiry, abuse protection, and stronger validation before a public launch.

## Deploy

The Cloudflare Worker is configured through `cloudflare.config.ts`. Deploy with the project's Cloudflare/vinext deployment workflow after validating the build.
