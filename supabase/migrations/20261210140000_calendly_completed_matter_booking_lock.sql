BEGIN;

CREATE OR REPLACE FUNCTION public.prevent_calendly_booking_after_matter_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'scheduled'
     AND NEW.matter_id IS NOT NULL
     AND EXISTS (
       SELECT 1
         FROM public.calendly_bookings AS completed
        WHERE completed.matter_id = NEW.matter_id
          AND completed.status = 'completed'
     ) THEN
    RAISE EXCEPTION 'This matter already has a completed Calendly meeting.'
      USING ERRCODE = 'PT409';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_calendly_booking_after_matter_completion()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS calendly_bookings_prevent_completed_matter_insert
  ON public.calendly_bookings;
CREATE TRIGGER calendly_bookings_prevent_completed_matter_insert
  BEFORE INSERT ON public.calendly_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_calendly_booking_after_matter_completion();

DROP TRIGGER IF EXISTS calendly_bookings_prevent_completed_matter_update
  ON public.calendly_bookings;
CREATE TRIGGER calendly_bookings_prevent_completed_matter_update
  BEFORE UPDATE OF status, matter_id ON public.calendly_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_calendly_booking_after_matter_completion();

COMMIT;
