ALTER TABLE public.calendly_bookings
  DROP CONSTRAINT IF EXISTS calendly_bookings_status_check;

ALTER TABLE public.calendly_bookings
  ADD CONSTRAINT calendly_bookings_status_check
  CHECK (status IN ('scheduled', 'canceled', 'completed'));

CREATE OR REPLACE FUNCTION public.upsert_calendly_booking(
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
  p_reschedule_url text,
  p_matter_id uuid,
  p_old_invitee_uri text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client_id uuid;
  v_matter_client_id uuid;
  v_old_client_id uuid;
  v_old_matter_id uuid;
  v_matter_id uuid := p_matter_id;
  v_booking_status text := p_status;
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

  -- Retire the previous invitee first. The replacement may omit matter
  -- tracking, so carry its matter association forward when available.
  IF p_status = 'scheduled' AND p_old_invitee_uri IS NOT NULL THEN
    UPDATE public.calendly_bookings
       SET status = 'canceled',
           cancellation_reason = COALESCE(cancellation_reason, 'Rescheduled'),
           cancel_url = NULL,
           reschedule_url = NULL,
           updated_at = now()
     WHERE calendly_invitee_uri = p_old_invitee_uri
       AND status = 'scheduled'
       AND (v_client_id IS NULL OR client_id IS NULL OR client_id = v_client_id)
    RETURNING client_id, matter_id
         INTO v_old_client_id, v_old_matter_id;

    v_client_id := COALESCE(v_client_id, v_old_client_id);
    v_matter_id := COALESCE(v_matter_id, v_old_matter_id);
  END IF;

  IF v_matter_id IS NOT NULL THEN
    SELECT m.client_id
      INTO v_matter_client_id
      FROM public.matters AS m
     WHERE m.id = v_matter_id;

    IF v_matter_client_id IS NULL OR v_matter_client_id IS DISTINCT FROM v_client_id THEN
      RAISE EXCEPTION 'Calendly matter does not belong to the invitee'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  -- Calendly sends no webhook merely because an event has ended. Retire past
  -- rows when this client next books so they no longer occupy the matter index.
  IF p_status = 'scheduled' AND v_client_id IS NOT NULL THEN
    UPDATE public.calendly_bookings
       SET status = 'completed',
           cancel_url = NULL,
           reschedule_url = NULL,
           updated_at = now()
     WHERE client_id = v_client_id
       AND status = 'scheduled'
       AND COALESCE(ends_at, starts_at) <= now();
  END IF;

  IF p_status = 'scheduled'
     AND COALESCE(p_ends_at, p_starts_at) <= now() THEN
    v_booking_status := 'completed';
  END IF;

  IF p_status = 'scheduled'
     AND v_matter_id IS NOT NULL
     AND EXISTS (
       SELECT 1
         FROM public.calendly_bookings AS legacy
        WHERE legacy.client_id = v_client_id
          AND legacy.matter_id IS NULL
          AND legacy.status = 'scheduled'
     ) THEN
    RAISE EXCEPTION 'an existing Calendly booking needs a matter association or cancellation'
      USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.calendly_bookings (
    calendly_event_uri,
    calendly_invitee_uri,
    client_id,
    matter_id,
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
    v_matter_id,
    p_invitee_email,
    p_invitee_name,
    COALESCE(NULLIF(p_event_name, ''), 'Calendly meeting'),
    p_starts_at,
    p_ends_at,
    v_booking_status,
    p_cancellation_reason,
    CASE WHEN v_booking_status = 'scheduled' THEN p_cancel_url ELSE NULL END,
    CASE WHEN v_booking_status = 'scheduled' THEN p_reschedule_url ELSE NULL END
  )
  ON CONFLICT (calendly_invitee_uri) DO UPDATE SET
    calendly_event_uri = EXCLUDED.calendly_event_uri,
    client_id = COALESCE(EXCLUDED.client_id, public.calendly_bookings.client_id),
    matter_id = COALESCE(EXCLUDED.matter_id, public.calendly_bookings.matter_id),
    invitee_email = COALESCE(EXCLUDED.invitee_email, public.calendly_bookings.invitee_email),
    invitee_name = COALESCE(EXCLUDED.invitee_name, public.calendly_bookings.invitee_name),
    event_name = COALESCE(EXCLUDED.event_name, public.calendly_bookings.event_name),
    starts_at = COALESCE(EXCLUDED.starts_at, public.calendly_bookings.starts_at),
    ends_at = COALESCE(EXCLUDED.ends_at, public.calendly_bookings.ends_at),
    status = CASE
      WHEN public.calendly_bookings.status = 'completed' THEN 'completed'
      ELSE EXCLUDED.status
    END,
    cancellation_reason = COALESCE(
      EXCLUDED.cancellation_reason,
      public.calendly_bookings.cancellation_reason
    ),
    cancel_url = CASE
      WHEN public.calendly_bookings.status = 'completed'
        OR EXCLUDED.status <> 'scheduled' THEN NULL
      ELSE COALESCE(EXCLUDED.cancel_url, public.calendly_bookings.cancel_url)
    END,
    reschedule_url = CASE
      WHEN public.calendly_bookings.status = 'completed'
        OR EXCLUDED.status <> 'scheduled' THEN NULL
      ELSE COALESCE(EXCLUDED.reschedule_url, public.calendly_bookings.reschedule_url)
    END,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text, text, text, uuid, text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text, text, text, uuid, text
) TO service_role;
