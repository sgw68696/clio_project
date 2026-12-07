DROP FUNCTION IF EXISTS public.upsert_calendly_oauth_state(
  text,
  text,
  uuid,
  timestamptz
);

DROP TABLE IF EXISTS public.calendly_oauth_states;
DROP TABLE IF EXISTS public.calendly_oauth_connection;
