-- Care Team replies for Personal Genie conversations.
-- OWNER RUNS MANUALLY in the Supabase SQL editor before deploying this UI.
-- This migration deliberately keeps all authorization in the database: the
-- browser uses its normal authenticated session and never receives a service key.

-- A staff reply is part of the client-visible transcript.
ALTER TABLE public.genie_messages
  DROP CONSTRAINT IF EXISTS genie_messages_role_check;

ALTER TABLE public.genie_messages
  ADD CONSTRAINT genie_messages_role_check
  CHECK (role = ANY (ARRAY['user'::text, 'assistant'::text, 'admin'::text]));

-- Clients may create only their own messages. Assistant and Care Team rows
-- are written by trusted server-side paths, never directly by a browser.
DROP POLICY IF EXISTS messages_client_insert ON public.genie_messages;
CREATE POLICY messages_client_insert ON public.genie_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    role = 'user'
    AND EXISTS (
      SELECT 1
        FROM public.genie_conversations c
       WHERE c.id = genie_messages.conversation_id
         AND c.client_id = (SELECT auth.uid())
    )
  );

-- Every message, including a post-escalation client reply, makes the parent
-- conversation current in the admin queue.
CREATE OR REPLACE FUNCTION public.touch_genie_conversation_on_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.genie_conversations
     SET updated_at = now()
   WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_genie_messages_touch_conversation ON public.genie_messages;
CREATE TRIGGER trg_genie_messages_touch_conversation
  AFTER INSERT ON public.genie_messages
  FOR EACH ROW EXECUTE FUNCTION public.touch_genie_conversation_on_message();

-- Only an MFA-authenticated admin can create a Care Team message. This is a
-- SECURITY DEFINER function because message INSERT RLS is client-only; it
-- validates both the caller and the target conversation before inserting.
CREATE OR REPLACE FUNCTION public.send_genie_admin_message(
  p_conversation_id uuid,
  p_content text
)
RETURNS public.genie_messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_message public.genie_messages;
BEGIN
  IF auth.uid() IS NULL
     OR NOT public.is_admin()
     OR coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;

  IF p_content IS NULL OR char_length(btrim(p_content)) = 0 OR char_length(p_content) > 10000 THEN
    RAISE EXCEPTION 'message must contain 1 to 10000 characters' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.genie_conversations
     WHERE id = p_conversation_id
       AND status IN ('open', 'escalated')
  ) THEN
    RAISE EXCEPTION 'conversation is unavailable' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.genie_messages (conversation_id, role, content)
  VALUES (p_conversation_id, 'admin', btrim(p_content))
  RETURNING * INTO v_message;

  RETURN v_message;
END;
$$;

REVOKE ALL ON FUNCTION public.send_genie_admin_message(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_genie_admin_message(uuid, text) TO authenticated;
