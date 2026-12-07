ALTER TABLE public.calendly_bookings
  ADD COLUMN IF NOT EXISTS matter_id uuid REFERENCES public.matters(id) ON DELETE SET NULL;

-- Existing meetings can be attributed safely when the client has exactly one
-- matter and no more than one active Calendly booking. Leave ambiguous legacy
-- bookings unassociated; the client portal treats those as a booking blocker.
WITH one_matter AS (
  SELECT client_id, (array_agg(id ORDER BY id))[1] AS matter_id
    FROM public.matters
   GROUP BY client_id
  HAVING count(*) = 1
), active_counts AS (
  SELECT client_id, count(*) AS active_count
    FROM public.calendly_bookings
   WHERE status = 'scheduled'
     AND client_id IS NOT NULL
   GROUP BY client_id
)
UPDATE public.calendly_bookings AS booking
   SET matter_id = one_matter.matter_id
  FROM one_matter
  LEFT JOIN active_counts USING (client_id)
 WHERE booking.client_id = one_matter.client_id
   AND booking.matter_id IS NULL
   AND coalesce(active_counts.active_count, 0) <= 1;

DROP INDEX IF EXISTS public.calendly_bookings_one_active_per_client_idx;

CREATE UNIQUE INDEX IF NOT EXISTS calendly_bookings_one_active_per_matter_idx
  ON public.calendly_bookings (matter_id)
  WHERE matter_id IS NOT NULL AND status = 'scheduled';

DROP FUNCTION IF EXISTS public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text, text, text
);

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

  IF p_matter_id IS NOT NULL THEN
    SELECT m.client_id
      INTO v_matter_client_id
      FROM public.matters AS m
     WHERE m.id = p_matter_id;

    IF v_matter_client_id IS NULL OR v_matter_client_id IS DISTINCT FROM v_client_id THEN
      RAISE EXCEPTION 'Calendly matter does not belong to the invitee'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  -- Calendly can send the new invitee.created event before the old
  -- invitee.canceled event during rescheduling. Retire the prior appointment
  -- first so the per-matter unique index accepts the replacement atomically.
  IF p_status = 'scheduled'
     AND p_old_invitee_uri IS NOT NULL
     AND p_matter_id IS NOT NULL THEN
    UPDATE public.calendly_bookings
       SET status = 'canceled',
           cancellation_reason = COALESCE(cancellation_reason, 'Rescheduled'),
           cancel_url = NULL,
           reschedule_url = NULL,
           updated_at = now()
     WHERE calendly_invitee_uri = p_old_invitee_uri
       AND client_id = v_client_id
       AND (matter_id = p_matter_id OR matter_id IS NULL)
       AND status = 'scheduled';
  END IF;

  IF p_status = 'scheduled'
     AND p_matter_id IS NOT NULL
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
    p_matter_id,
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
    matter_id = COALESCE(EXCLUDED.matter_id, public.calendly_bookings.matter_id),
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
  text, text, text, text, text, timestamptz, timestamptz, text, text, text, text, uuid, text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.upsert_calendly_booking(
  text, text, text, text, text, timestamptz, timestamptz, text, text, text, text, uuid, text
) TO service_role;
