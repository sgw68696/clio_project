-- ═══════════════════════════════════════════════════════════════
-- DEFERRED — DO NOT RUN UNTIL THE NEW FRONTEND IS LIVE (Phase E done).
--
-- ⚠️  LAST FILE, APPLIED ONLY AFTER THE PERSONAL-GENIE FRONTEND HAS BEEN
--     DEPLOYED AND SMOKE-TESTED. RUNNING IT EARLY BREAKS THE EXISTING
--     CLIENT CHAT, WHICH STILL INSERTS ASSISTANT ROWS FROM THE BROWSER.
--     THE OWNER RUNS THIS MANUALLY. NEVER EXECUTED BY THE APP.
--
-- Migrated out of migrations/20261006_zz_DEFERRED_tighten_messages_insert.sql
-- so this pending security work survives; it is the ONLY object in the whole
-- Supabase picture that is defined but NOT yet applied to the live database.
--
-- Purpose:
--   public.genie_messages.messages_client_insert (RLS_POLICIES_SNAPSHOT.sql)
--   lets a client insert ANY role into their own conversation. The old client
--   page wrote the assistant's reply from the browser, which is why the check
--   was left open — a client could author assistant text and have it shown
--   back to them and to admins as if the Genie had said it.
--
--   The personal-genie Edge Function writes both roles itself (assistant rows
--   go through the service role, after ownership is verified), so the browser
--   only ever needs role = 'user'. This policy says exactly that.
--
-- Dependencies:
--   - Phase E DEPLOYED: src/pages/client/genie/page.tsx must already be
--     calling personal-genie and must no longer call appendGenieMessage(...)
--     with role 'assistant'.
--   - public.genie_conversations / public.genie_messages RLS enabled and
--     table-level INSERT still granted to authenticated (PRIVILEGES_SNAPSHOT.sql
--     revoked only UPDATE/DELETE).
--
-- Idempotent: yes. DROP POLICY IF EXISTS + CREATE POLICY.
--   Re-running is safe, but see the warning above.
--
-- Rollback:
--   Restore the pre-deferred definition from RLS_POLICIES_SNAPSHOT.sql:
--     DROP POLICY IF EXISTS messages_client_insert ON public.genie_messages;
--     CREATE POLICY messages_client_insert ON public.genie_messages
--       FOR INSERT TO authenticated
--       WITH CHECK (
--         EXISTS (
--           SELECT 1 FROM public.genie_conversations c
--            WHERE c.id = genie_messages.conversation_id
--              AND c.client_id = auth.uid()
--         )
--       );
--   Use this only if the new frontend is rolled back.
--
-- Scope note: conversations_client_insert is deliberately untouched.
-- ═══════════════════════════════════════════════════════════════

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


-- ── Verify (read-only) ─────────────────────────────────────────────────────
-- SELECT policyname, cmd, roles, with_check
--   FROM pg_policies
--  WHERE schemaname = 'public'
--    AND tablename = 'genie_messages'
--    AND policyname = 'messages_client_insert';
-- Expect: with_check contains  role = 'user'  and  (SELECT auth.uid()).


-- ═══════════════════════════════════════════════════════════════
-- PENDING / HISTORICAL DATA ACTION (not schema)
--
-- One-time backfill from migrations/20261006_consumer_status_fix.sql,
-- reproduced here because it is a data write the schema snapshots cannot
-- carry. Already run once on the live database; safe to re-run — it
-- recomputes the same values and persists nothing new.
--
--   SELECT public.recompute_consumer_status(id) FROM public.matters;
--
-- Then verify that stages have spread across the nine names rather than
-- every matter sitting at 'Genie Welcome':
--   SELECT cs.current_stage, count(*) FROM public.consumer_status cs
--    GROUP BY cs.current_stage ORDER BY 2 DESC;
-- ═══════════════════════════════════════════════════════════════
