-- Supabase exposes the public schema to its anon and authenticated roles. RLS with no policies shuts them out;
-- the app connects as the table owner, which RLS does not apply to.
-- Covers tables that exist now: a later migration that adds a table must enable RLS on it too.
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
