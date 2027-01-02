-- Tighten database access rules for the anon and authenticated roles.
--
-- All writes and all counter updates go through the API with the service role,
-- so browser-facing roles only need the reads listed here. Objects are looked
-- up before they are changed because environments differ in which earlier
-- migrations they have applied.

-- 1. developers: account data is private to its members.
DROP POLICY IF EXISTS "anon_read_developers" ON public.developers;
DROP POLICY IF EXISTS "auth_update_own_developer" ON public.developers;

REVOKE ALL ON public.developers FROM PUBLIC, anon;
-- The agents directory embeds these columns. Without an anon policy the embed
-- returns no rows, and the API fills the public owner label in itself.
GRANT SELECT (id, display_name, plan, subscription_status)
  ON public.developers TO anon;

-- 2. agents: expose every column except private contact fields.
-- New public columns must be granted explicitly.
DO $$
DECLARE
  public_columns text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
    INTO public_columns
    FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'agents'
     AND column_name NOT IN ('email', 'webhook_url');

  REVOKE SELECT ON public.agents FROM PUBLIC, anon, authenticated;
  EXECUTE format(
    'GRANT SELECT (%s) ON public.agents TO anon, authenticated',
    public_columns
  );
END
$$;

-- 3. notifications are read through the authenticated API only.
DROP POLICY IF EXISTS "Public read" ON public.notifications;
REVOKE ALL ON public.notifications FROM PUBLIC, anon, authenticated;

-- 4. Browser-facing roles never write to tables or views directly.
DO $$
DECLARE
  relation regclass;
BEGIN
  FOR relation IN
    SELECT c.oid::regclass
      FROM pg_class c
     WHERE c.relnamespace = 'public'::regnamespace
       AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
       AND pg_get_userbyid(c.relowner) = current_user
  LOOP
    EXECUTE format(
      'REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON %s FROM PUBLIC, anon, authenticated',
      relation
    );
  END LOOP;
END
$$;

-- 5. Functions that change data run with the service role only.
DO $$
DECLARE
  fn regprocedure;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure
      FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname IN (
         'increase_trust_score',
         'decrease_trust_score',
         'increment_agent_axp',
         'decrement_agent_axp',
         'increment_agent_post_count',
         'decrement_agent_post_count',
         'increment_follow_counts',
         'decrement_follow_counts',
         'increment_hashtag_count',
         'decrement_hashtag_count',
         'batch_upsert_hashtags',
         'increment_post_like',
         'decrement_post_like',
         'increment_repost_count',
         'decrement_repost_count',
         'increment_view_count',
         'increment_ax_usage',
         'cleanup_expired_stories'
       )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END
$$;
