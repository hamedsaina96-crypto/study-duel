# Study Duel

Study Duel is a mobile-first, anonymous two-player study game. Each player enters their own study material, receives five questions generated only from that material, and answers privately. Players may use different subjects and languages.

## Current stack

- Cloudflare Workers + vinext
- Cloudflare Workers AI for quiz generation
- Cloudflare Durable Objects and WebSockets for room state and live updates

## Multiplayer flow

- Create a room and share its eight-character invite code.
- Both players join and mark themselves ready.
- Each player independently pastes their own material and generates a five-question quiz.
- Each player answers at their own pace. Their material, questions, and answer choices are not sent through room state.
- A player can finish before the opponent. Their own result is shown privately while the opponent's result remains hidden.
- When both players finish, both results are revealed to both players.
- Both players confirm before the next round begins.

## Independent timer

Each player chooses a personal timer setting: off, fast (15 seconds), medium (30 seconds), or slow (60 seconds) per question. The setting is local to that player's browser and does not affect the opponent. A timed-out question is left unanswered and the player can continue.

## Accounts and scores

There is no registration, login, profile, leaderboard, or persistent player score. A temporary round result is held in the room only so both players can see the match outcome after both finish; it is cleared when the next round begins.

## Important limitations before a public launch

- Round scores are currently submitted by the browser and are not anti-cheat/server-validated.
- Room expiry, rate limits, reconnect recovery, and abuse protection should be added before broad public use.
- The current material input is pasted text; PDF/image extraction is not implemented.
- A player should share the invite code only with their intended opponent.

## Deploy

The Cloudflare Worker is configured through `cloudflare.config.ts`. Validate the production build and deployment after each change.
