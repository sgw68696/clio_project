CREATE TABLE IF NOT EXISTS public.calendly_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  calendly_event_uri text NOT NULL,
  calendly_invitee_uri text NOT NULL UNIQUE,
  client_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  invitee_email text,
  invitee_name text,
  event_name text NOT NULL DEFAULT 'Calendly meeting',
  starts_at timestamptz,
  ends_at timestamptz,
  status text NOT NULL CHECK (status IN ('scheduled', 'canceled')),
  cancellation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS calendly_bookings_client_status_start_idx
  ON public.calendly_bookings (client_id, status, starts_at DESC);

ALTER TABLE public.calendly_bookings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.calendly_bookings TO authenticated;

DROP POLICY IF EXISTS calendly_bookings_client_read ON public.calendly_bookings;
CREATE POLICY calendly_bookings_client_read ON public.calendly_bookings
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

DROP POLICY IF EXISTS calendly_bookings_admin_read ON public.calendly_bookings;
CREATE POLICY calendly_bookings_admin_read ON public.calendly_bookings
  FOR SELECT
  TO authenticated
  USING (public.is_staff_mfa());

CREATE OR REPLACE FUNCTION public.upsert_calendly_booking(
  p_event_uri text,
  p_invitee_uri text,
  p_invitee_email text,
  p_invitee_name text,
  p_event_name text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_status text,
  p_cancellation_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'service role required';
  END IF;

  IF p_status NOT IN ('scheduled', 'canceled') THEN
    RAISE EXCEPTION 'invalid booking status';
  END IF;

  IF p_invitee_email IS NOT NULL THEN
    SELECT c.user_id
      INTO v_client_id
      FROM public.clients AS c
     WHERE lower(c.email) = lower(p_invitee_email)
     LIMIT 1;
  END IF;

  INSERT INTO public.calendly_bookings (
    calendly_event_uri,
    calendly_invitee_uri,
    client_id,
    invitee_email,
    invitee_name,
    event_name,
    starts_at,
    ends_at,
    status,
    cancellation_reason
  )
  VALUES (
    p_event_uri,
    p_invitee_uri,
    v_client_id,
    p_invitee_email,
    p_invitee_name,
    COALESCE(NULLIF(p_event_name, ''), 'Calendly meeting'),
    p_starts_at,
    p_ends_at,
    p_status,
    p_cancellation_reason
  )
  ON CONFLICT (calendly_invitee_uri) DO UPDATE SET
    calendly_event_uri = EXCLUDED.calendly_event_uri,
    client_id = COALESCE(EXCLUDED.client_id, public.calendly_bookings.client_id),
    invitee_email = COALESCE(EXCLUDED.invitee_email, public.calendly_bookings.invitee_email),
    invitee_name = COALESCE(EXCLUDED.invitee_name, public.calendly_bookings.invitee_name),
    event_name = COALESCE(EXCLUDED.event_name, public.calendly_bookings.event_name),
    starts_at = COALESCE(EXCLUDED.starts_at, public.calendly_bookings.starts_at),
    ends_at = COALESCE(EXCLUDED.ends_at, public.calendly_bookings.ends_at),
    status = EXCLUDED.status,
    cancellation_reason = EXCLUDED.cancellation_reason,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text
) TO service_role;
