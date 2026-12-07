-- ═══════════════════════════════════════════════════════════════
-- RLS POLICY SNAPSHOT — WHAT EACH TABLE HAS TODAY
--
-- ⚠️ REFERENCE / PARITY FILE. Captured from a live pg_policies dump
--    (schema_name, table_name, policy_name, permissive, roles, operation,
--    using_expression, with_check_expression).
--
-- Every policy below is PERMISSIVE and TO authenticated.
--
-- This file does NOT grant any new privilege and does NOT change intent.
-- It re-creates, by exact name, the policies already running on the live
-- database so the repo matches production. DROP POLICY IF EXISTS + CREATE
-- POLICY makes it idempotent — re-running is a no-op.
--
-- Functions referenced (defined in SUPABASE_RLS_JOURNEY.sql):
--   public.is_admin()            -> role = admin
--   public.is_staff_or_admin()   -> role = admin (staff and admin are the same)
--   public.is_staff_mfa()        -> role = admin AND aal = aal2
--
-- ── SUMMARY, BY TABLE ──────────────────────────────────────────
--   callback_requests   4   client insert/read, staff read/update
--   clients             3   admin read, own read, staff read
--   consumer_status     3   own read, staff read, admin read
--   documents           2   own read (via matters), staff ALL
--   genie_conversations 4   client read/insert, admin read/update (aal2)
--   genie_messages      3   client read/insert (via conversation), admin read
--   journey_stages      4   own read, staff read/insert, admin read
--   matters             4   own read, staff read/update, admin read
--   missing_information 3   own read (via matters), staff ALL, admin read
--
--   NOTE ON REDUNDANCY: for GENIE chat the admin policies call is_admin()
--   directly, whereas the other tables express admin through is_staff_mfa()
--   / is_staff_or_admin(). See migrations/20261006_genie_admin_policies_parity.sql
--   for the genie-specific rationale. Left as-is here to mirror production.
-- ═══════════════════════════════════════════════════════════════


-- ═══════════ callback_requests — client callbacks ═══════════
DROP POLICY IF EXISTS callback_requests_client_insert ON public.callback_requests;
CREATE POLICY callback_requests_client_insert ON public.callback_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (client_id = auth.uid());

DROP POLICY IF EXISTS callback_requests_client_read ON public.callback_requests;
CREATE POLICY callback_requests_client_read ON public.callback_requests
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

DROP POLICY IF EXISTS callback_requests_staff_select ON public.callback_requests;
CREATE POLICY callback_requests_staff_select ON public.callback_requests
  FOR SELECT
  TO authenticated
  USING (public.is_staff_mfa());

DROP POLICY IF EXISTS callback_requests_staff_update ON public.callback_requests;
CREATE POLICY callback_requests_staff_update ON public.callback_requests
  FOR UPDATE
  TO authenticated
  USING (public.is_staff_mfa())
  WITH CHECK (public.is_staff_mfa());


-- ═══════════ clients — client profiles ═══════════
DROP POLICY IF EXISTS clients_admin_read ON public.clients;
CREATE POLICY clients_admin_read ON public.clients
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS clients_client_read ON public.clients;
CREATE POLICY clients_client_read ON public.clients
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS clients_staff_select ON public.clients;
CREATE POLICY clients_staff_select ON public.clients
  FOR SELECT
  TO authenticated
  USING (public.is_staff_or_admin());


-- ═══════════ consumer_status — Personal Genie snapshot ═══════════
DROP POLICY IF EXISTS consumer_status_client_read ON public.consumer_status;
CREATE POLICY consumer_status_client_read ON public.consumer_status
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

DROP POLICY IF EXISTS consumer_status_staff_select ON public.consumer_status;
CREATE POLICY consumer_status_staff_select ON public.consumer_status
  FOR SELECT
  TO authenticated
  USING (public.is_staff_mfa());

DROP POLICY IF EXISTS status_admin_read ON public.consumer_status;
CREATE POLICY status_admin_read ON public.consumer_status
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');


-- ═══════════ documents — metadata only (files live in Clio) ═══════════
DROP POLICY IF EXISTS documents_client_read ON public.documents;
CREATE POLICY documents_client_read ON public.documents
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = documents.matter_id
        AND m.client_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS documents_staff_all ON public.documents;
CREATE POLICY documents_staff_all ON public.documents
  FOR ALL
  TO authenticated
  USING (public.is_staff_mfa())
  WITH CHECK (public.is_staff_mfa());


-- ═══════════ genie_conversations — Personal Genie chat ═══════════
DROP POLICY IF EXISTS conversations_admin_read ON public.genie_conversations;
CREATE POLICY conversations_admin_read ON public.genie_conversations
  FOR SELECT
  TO authenticated
  USING (public.is_admin() AND (SELECT auth.jwt() ->> 'aal') = 'aal2');

DROP POLICY IF EXISTS conversations_admin_update ON public.genie_conversations;
CREATE POLICY conversations_admin_update ON public.genie_conversations
  FOR UPDATE
  TO authenticated
  USING (public.is_admin() AND (SELECT auth.jwt() ->> 'aal') = 'aal2')
  WITH CHECK (public.is_admin() AND (SELECT auth.jwt() ->> 'aal') = 'aal2');

DROP POLICY IF EXISTS conversations_client_insert ON public.genie_conversations;
CREATE POLICY conversations_client_insert ON public.genie_conversations
  FOR INSERT
  TO authenticated
  WITH CHECK (client_id = auth.uid());

DROP POLICY IF EXISTS conversations_client_read ON public.genie_conversations;
CREATE POLICY conversations_client_read ON public.genie_conversations
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());


-- ═══════════ genie_messages — transcript ═══════════
DROP POLICY IF EXISTS messages_admin_read ON public.genie_messages;
CREATE POLICY messages_admin_read ON public.genie_messages
  FOR SELECT
  TO authenticated
  USING (public.is_admin() AND (SELECT auth.jwt() ->> 'aal') = 'aal2');

DROP POLICY IF EXISTS messages_client_insert ON public.genie_messages;
CREATE POLICY messages_client_insert ON public.genie_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.genie_conversations c
      WHERE c.id = genie_messages.conversation_id
        AND c.client_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS messages_client_read ON public.genie_messages;
CREATE POLICY messages_client_read ON public.genie_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.genie_conversations c
      WHERE c.id = genie_messages.conversation_id
        AND c.client_id = auth.uid()
    )
  );


-- ═══════════ journey_stages — journey status event log ═══════════
DROP POLICY IF EXISTS journey_stages_client_read ON public.journey_stages;
CREATE POLICY journey_stages_client_read ON public.journey_stages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = journey_stages.matter_id
        AND m.client_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS journey_stages_staff_insert ON public.journey_stages;
CREATE POLICY journey_stages_staff_insert ON public.journey_stages
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_staff_mfa());

DROP POLICY IF EXISTS journey_stages_staff_select ON public.journey_stages;
CREATE POLICY journey_stages_staff_select ON public.journey_stages
  FOR SELECT
  TO authenticated
  USING (public.is_staff_mfa());

DROP POLICY IF EXISTS stages_admin_read ON public.journey_stages;
CREATE POLICY stages_admin_read ON public.journey_stages
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');


-- ═══════════ matters — the case record ═══════════
DROP POLICY IF EXISTS matters_admin_read ON public.matters;
CREATE POLICY matters_admin_read ON public.matters
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS matters_client_read ON public.matters;
CREATE POLICY matters_client_read ON public.matters
  FOR SELECT
  TO authenticated
  USING (client_id = auth.uid());

DROP POLICY IF EXISTS matters_staff_select ON public.matters;
CREATE POLICY matters_staff_select ON public.matters
  FOR SELECT
  TO authenticated
  USING (public.is_staff_mfa());

DROP POLICY IF EXISTS matters_staff_update ON public.matters;
CREATE POLICY matters_staff_update ON public.matters
  FOR UPDATE
  TO authenticated
  USING (public.is_staff_mfa())
  WITH CHECK (public.is_staff_mfa());


-- ═══════════ missing_information — Step 4 follow-up requests ═══════════
DROP POLICY IF EXISTS missing_info_admin_read ON public.missing_information;
CREATE POLICY missing_info_admin_read ON public.missing_information
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS missing_information_client_read ON public.missing_information;
CREATE POLICY missing_information_client_read ON public.missing_information
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = missing_information.matter_id
        AND m.client_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS missing_information_staff_all ON public.missing_information;
CREATE POLICY missing_information_staff_all ON public.missing_information
  FOR ALL
  TO authenticated
  USING (public.is_staff_mfa())
  WITH CHECK (public.is_staff_mfa());


-- ── VERIFY (read-only) ─────────────────────────────────────────
-- 1. Every policy this file owns, grouped by table:
--      SELECT tablename, policyname, cmd, roles, qual, with_check
--        FROM pg_policies
--       WHERE schemaname = 'public'
--       ORDER BY tablename, policyname;
--    Expect 30 rows total (4+3+3+2+4+3+4+4+3).
-- 2. Any name NOT in this file is not managed here and keeps OR-ing with
--    the replacements above.
