# Study Duel — starter project

This is the first runnable foundation: responsive Persian/English interface, Supabase email-link authentication, room creation/joining, and server-side AI generation of exactly five multiple-choice questions from pasted study text.

## 1) Requirements
- Node.js 20+
- A Supabase project
- An OpenAI API key (API usage may cost money; ChatGPT subscription does not include API credits)

## 2) Configure Supabase
1. Create a project at https://supabase.com
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Project Settings > API, copy the Project URL and anon/public key.
4. In Authentication > URL Configuration, set your local Site URL to `http://localhost:3000` while developing. Add your deployed domain later.

## 3) Configure the app
1. Copy `.env.example` to `.env.local`.
2. Fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `OPENAI_API_KEY`.
3. Keep `OPENAI_API_KEY` server-only. Never rename it to `NEXT_PUBLIC_OPENAI_API_KEY`.

## 4) Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

## 5) Deploy
Push the project to GitHub and import it into Vercel. Add the same environment variables in Vercel Project Settings > Environment Variables, then deploy.

## Important current scope
This starter implements the UI, email OTP login, room create/join, and AI quiz generation endpoint. It is NOT yet the complete production multiplayer game: realtime room subscriptions, PDF/image extraction, readiness synchronization, private answer submission, server-authoritative scoring, simultaneous result reveal, and robust room membership limits still need implementation and security testing before public launch. The SQL policies intentionally keep each player's material and quiz private. Do not expose service-role keys in the browser.

For a production release, move room joining and quiz generation/submission into authenticated server routes or Supabase Edge Functions, validate membership and round state server-side, and use database RPC/transactions to prevent race conditions.
