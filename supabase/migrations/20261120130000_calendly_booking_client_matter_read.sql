DROP POLICY IF EXISTS calendly_bookings_client_matter_read
  ON public.calendly_bookings;

CREATE POLICY calendly_bookings_client_matter_read
  ON public.calendly_bookings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
        FROM public.matters AS matter
       WHERE matter.id = calendly_bookings.matter_id
         AND matter.client_id = auth.uid()
    )
  );
