<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cursor Cloud specific instructions

**Stack:** Next.js 16 (App Router, Turbopack) frontend + API routes, backed by a
local **Supabase** stack (Postgres + Auth + PostgREST via the Supabase CLI, which
needs Docker) and **OpenAI** for the AI chat. Standard scripts live in
`package.json` (`dev`, `build`, `lint`, `start`). The VM snapshot already has
Docker, the Supabase CLI, and node modules installed; the startup update script
only refreshes npm deps.

**Bring the environment up (order matters):**
1. Ensure the Docker daemon is running and the socket is usable, e.g.
   `sudo service docker start` then `sudo chmod 666 /var/run/docker.sock`
   (needed each fresh boot; the `ubuntu` user is in the `docker` group but a new
   login shell may be required for that to take effect).
2. `supabase start` (from repo root) — boots the local stack and, on a fresh DB,
   applies `supabase/migrations/` then the `[db.seed]` files. Prints the API URL
   and keys. `supabase status -o env` re-prints them.
3. `npm run dev` — serves on `http://localhost:3000`. The root redirects to
   `/dashboard`; unauthenticated users are bounced to `/login` (email
   confirmations are disabled locally, so signup logs you in immediately).

**`.env.local`** (git-ignored, required for the app to see Supabase) uses the
Supabase CLI's fixed local demo keys:
```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key from `supabase status`>
SUPABASE_SERVICE_ROLE_KEY=<service_role key from `supabase status`>
NEXT_PUBLIC_APP_URL=http://localhost:3000
OPENAI_API_KEY=          # only needed for the AI chat page; leave blank otherwise
OPENAI_MODEL=gpt-4o-mini
```
The seeded org id matches the app's `DEFAULT_ORG` constant, so seed data shows up
immediately after signup.

**Non-obvious gotchas:**
- `supabase/local_dev_setup.sql` (wired into `config.toml` `[db.seed].sql_paths`,
  runs before `seed.sql`) exists purely to reconcile local-vs-managed Supabase.
  Managed Supabase grants the `anon`/`authenticated`/`service_role` roles DML on
  new `public` tables and lets the `handle_new_user()` signup trigger resolve
  `public` tables; the local CLI image does neither, which otherwise causes
  "permission denied for table ..." on every query and "Database error saving new
  user" on signup. Do **not** delete this file. It re-applies automatically on
  `supabase db reset`.
- The app degrades gracefully when Supabase is unconfigured (dashboard shows a
  "Setup Required" card, data APIs return empty) — if you see that, `.env.local`
  is missing/unread or the stack isn't up.
- AI chat (`/dashboard/chat`, `POST /api/chat`) returns HTTP 500
  "OPENAI_API_KEY is not configured" without a real OpenAI key; the rest of the
  CRM (dashboard, leads, quotes, jobs, customers) works fully without it.
- `npm run lint` currently emits one pre-existing unused-var warning in
  `src/components/quotes/quote-builder.tsx` (not an error).
