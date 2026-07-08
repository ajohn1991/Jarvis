-- Local dev only: reconcile differences between the Supabase CLI local stack and
-- a managed Supabase project. Runs as the postgres superuser after migrations on
-- every `supabase db reset` / first `supabase start` (wired via config.toml
-- [db.seed] sql_paths). The committed migration/seed files are left untouched.

-- 1) API role privileges ---------------------------------------------------
-- The local Postgres image ships restricted default privileges on the `public`
-- schema (only Dxtm, no SELECT/INSERT/UPDATE/DELETE) for the API roles, so the
-- service-role data client used by the app (src/lib/supabase/server.ts) gets
-- "permission denied for table ...". Managed Supabase grants these automatically.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON FUNCTIONS TO anon, authenticated, service_role;

-- 2) Signup trigger search_path --------------------------------------------
-- handle_new_user() is SECURITY DEFINER but references public tables without
-- schema qualification. It fires from an INSERT run by `supabase_auth_admin`,
-- whose search_path is `auth` only, so `organisations`/`profiles` fail to
-- resolve ("Database error saving new user" on signup). Pin the function's own
-- search_path so it resolves public tables regardless of the caller's role.
ALTER FUNCTION public.handle_new_user() SET search_path = public, auth;
