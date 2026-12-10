# Commonform — Application for Permission to Be Human

A bureaucratic form that turns into a comedy game. Sign badly, breathe on instruction, and stamp a moving box with a very heavy stamp. Receive a personalised certificate and see how you rank against real applicants.

- **Stack:** Vite + React + TypeScript, Supabase (Postgres + RPC), deployed on Vercel.
- **Persistence:** every completed application is filed in a Supabase table. Statistics, rank and leaderboard are computed live from real rows.
- **Security model:** the `applications` table has RLS enabled with *no* policies and no grants for `anon`/`authenticated`. The browser holds only the public publishable key and can call four narrow `SECURITY DEFINER` RPCs (`submit_application`, `get_certificate`, `get_stats`, `get_leaderboard`). Scoring is computed in the database. See `supabase/migrations/`.
- **Story:** the Department is collapsing; a clerk, a chicken and a photocopier are involved. Copy lives in `src/story.ts`; see `INTEGRATION.md` for the chicken / VFX / soundtrack hooks.
- **Accessibility:** each physical challenge has a keyboard / assistive alternative ("Request accommodation"). Respects `prefers-reduced-motion`. Sound is optional and off by default.

## Run locally

```bash
cp .env.example .env.local   # fill in your Supabase URL + publishable key
npm install
npm run dev
```

Apply `supabase/migrations/*.sql` to your project (e.g. `supabase db query --remote=<ref> -f <file>`).
