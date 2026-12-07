ALTER TABLE public.calendly_bookings
  ADD COLUMN IF NOT EXISTS cancel_url text,
  ADD COLUMN IF NOT EXISTS reschedule_url text;

DROP FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text
);

CREATE FUNCTION public.upsert_calendly_booking(
  p_event_uri text,
  p_invitee_uri text,
  p_invitee_email text,
  p_invitee_name text,
  p_event_name text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_status text,
  p_cancellation_reason text,
  p_cancel_url text,
  p_reschedule_url text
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
    cancellation_reason,
    cancel_url,
    reschedule_url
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
    p_cancellation_reason,
    CASE WHEN p_status = 'scheduled' THEN p_cancel_url ELSE NULL END,
    CASE WHEN p_status = 'scheduled' THEN p_reschedule_url ELSE NULL END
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
    cancel_url = CASE
      WHEN EXCLUDED.status = 'canceled' THEN NULL
      ELSE COALESCE(EXCLUDED.cancel_url, public.calendly_bookings.cancel_url)
    END,
    reschedule_url = CASE
      WHEN EXCLUDED.status = 'canceled' THEN NULL
      ELSE COALESCE(EXCLUDED.reschedule_url, public.calendly_bookings.reschedule_url)
    END,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text, text, text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text, text, text
) TO service_role;
