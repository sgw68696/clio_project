-- Record the client's optional, complimentary FW-001 request after purchase.
-- The nullable value means the client has not answered yet.
ALTER TABLE public.matters
  ADD COLUMN IF NOT EXISTS fw001_requested boolean;

-- Clients cannot update matters directly. This one-time RPC scopes the write
-- to the caller's own matter and leaves the rest of the case record protected.
CREATE OR REPLACE FUNCTION public.submit_fw001_request(
  p_matter_id uuid,
  p_requested boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR p_requested IS NULL THEN
    RAISE EXCEPTION 'matter unavailable or FW-001 response already recorded'
      USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.matters
     SET fw001_requested = p_requested
   WHERE id = p_matter_id
     AND client_id = auth.uid()
     AND fw001_requested IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'matter unavailable or FW-001 response already recorded'
      USING ERRCODE = 'P0002';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_fw001_request(uuid, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_fw001_request(uuid, boolean)
  TO authenticated;
