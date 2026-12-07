CREATE UNIQUE INDEX IF NOT EXISTS calendly_bookings_one_active_per_client_idx
  ON public.calendly_bookings (client_id)
  WHERE client_id IS NOT NULL AND status = 'scheduled';

CREATE TABLE IF NOT EXISTS public.calendly_oauth_states (
  state_hash text PRIMARY KEY,
  code_verifier text NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.calendly_oauth_connection (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  token_ciphertext text NOT NULL,
  token_iv text NOT NULL,
  access_expires_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.calendly_oauth_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendly_oauth_connection ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.calendly_oauth_states FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.calendly_oauth_connection FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.calendly_oauth_states TO service_role;
GRANT ALL ON public.calendly_oauth_connection TO service_role;

CREATE OR REPLACE FUNCTION public.upsert_calendly_oauth_state(
  p_state_hash text,
  p_code_verifier text,
  p_created_by uuid,
  p_expires_at timestamptz
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'service role required';
  END IF;

  DELETE FROM public.calendly_oauth_states
   WHERE expires_at <= now();

  INSERT INTO public.calendly_oauth_states (
    state_hash, code_verifier, created_by, expires_at
  )
  VALUES (p_state_hash, p_code_verifier, p_created_by, p_expires_at);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_calendly_oauth_state(
  text, text, uuid, timestamptz
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_calendly_oauth_state(
  text, text, uuid, timestamptz
) TO service_role;
