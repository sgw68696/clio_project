CREATE OR REPLACE FUNCTION public.complete_calendly_booking(p_booking_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_matter_id uuid;
  v_status text;
  v_ends_at timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to complete a meeting.'
      USING ERRCODE = '42501';
  END IF;

  SELECT booking.matter_id, booking.status, COALESCE(booking.ends_at, booking.starts_at)
    INTO v_matter_id, v_status, v_ends_at
    FROM public.calendly_bookings AS booking
   WHERE booking.id = p_booking_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Meeting booking not found.'
      USING ERRCODE = 'P0002';
  END IF;

  IF NOT COALESCE(public.has_full_case_access(), false)
     AND NOT COALESCE(public.can_access_matter(v_matter_id), false) THEN
    RAISE EXCEPTION 'You are not authorized to update this meeting.'
      USING ERRCODE = '42501';
  END IF;

  IF v_status <> 'scheduled' THEN
    RAISE EXCEPTION 'Only scheduled meetings can be marked completed.'
      USING ERRCODE = '22023';
  END IF;

  IF v_ends_at IS NULL OR v_ends_at > now() THEN
    RAISE EXCEPTION 'A meeting can only be marked completed after it has ended.'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.calendly_bookings
     SET status = 'completed',
         cancel_url = NULL,
         reschedule_url = NULL,
         updated_at = now()
   WHERE id = p_booking_id;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_calendly_booking(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_calendly_booking(uuid)
  TO authenticated;
