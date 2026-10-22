-- ═══════════════════════════════════════════════════════════════
-- PRIVILEGES SNAPSHOT — GRANTS / REVOKES ON THE LIVE DATABASE
--
-- ⚠️ REFERENCE / PARITY FILE. RLS filters ROWS; this file captures the
--    table, column and FUNCTION ACLs that sit underneath it. A policy is
--    a dead letter without the matching privilege, and a missing REVOKE
--    is how a client ends up able to rewrite history.
--
-- Consolidated from the files now retired:
--   SUPABASE_RLS_JOURNEY.sql, SUPABASE_JOURNEY_HARDENING.sql,
--   SUPABASE_MAKE_ORDER_TRACKING.sql, and the migrations under migrations/.
--
-- Order matters in two places and is preserved:
--   • A table-level privilege cannot be narrowed by a column grant, so the
--     table grant is REVOKEd BEFORE the column grants are issued.
--   • record_journey_stage is a 5-argument function; grants must name that
--     exact signature (Postgres grants EXECUTE per-signature).
--
-- Idempotent: REVOKE of an absent privilege and GRANT of an existing one
-- are both no-ops. Safe to re-run.
--
-- ── RESULTING ACL, IN ONE PARAGRAPH ────────────────────────────
--   anon:        no table/sequence access in public.* at all.
--   authenticated: SELECT everywhere it needs; INSERT on journey_stages and
--                the genie tables; column-scoped UPDATE on matters
--                (intake_url, intake_submitted_at, updated_at, matter_type)
--                and on genie_conversations (status, updated_at); no UPDATE
--                or DELETE on clients, journey_stages, genie_messages; no
--                INSERT/DELETE on matters; no access at all to
--                make_order_tracking.
--   service_role: untouched here — bypasses RLS; subject only to triggers
--                and CHECK constraints.
-- ═══════════════════════════════════════════════════════════════


-- ═══════════ 1. anon LOSES TABLE / SEQUENCE ACCESS ═══════════
-- No table in src/ is reached with the anon role. DEFAULT PRIVILEGES is
-- included so tables created later do not inherit the grants back.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;


-- ═══════════ 2. FUNCTION EXECUTE — PUBLIC/anon OUT, authenticated IN ═══════════
-- SECURITY DEFINER functions are executable by PUBLIC by default, so anon
-- could otherwise call any of them. Narrow to the roles that need them.

-- ── role helpers ───────────────────────────────────────────────
REVOKE EXECUTE ON FUNCTION public.get_user_role()          FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_staff_or_admin()      FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_staff_mfa()           FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin()               FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_client_id_for_user() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_user_role()          TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_or_admin()      TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_mfa()           TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin()               TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_client_id_for_user() TO authenticated;

-- ── trigger functions: no grantee at all ───────────────────────
-- Fired by triggers (or the auth.users trigger), never called directly.
REVOKE EXECUTE ON FUNCTION public.handle_new_user()              FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.protect_clients_genie_id()     FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.journey_stages_set_updated_by() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.init_consumer_status()         FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_updated_at()               FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.sync_consumer_status()         FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.sync_missing_count()           FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.sync_make_order_to_matter()    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.sync_client_name_from_order_tracking() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_kb_timestamp()          FROM PUBLIC, anon;

-- ── app RPCs callable by signed-in sessions ────────────────────
REVOKE EXECUTE ON FUNCTION public.client_has_shopify_purchase() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.client_has_shopify_purchase() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.admin_make_order_references(uuid[]) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.admin_make_order_references(uuid[]) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.correct_intake_url(uuid, text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.correct_intake_url(uuid, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.clear_intake_url(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.clear_intake_url(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.mark_intake_submitted(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.mark_intake_submitted(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.submit_client_missing_info(uuid, text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.submit_client_missing_info(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_genie_context() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_genie_context() TO authenticated;

-- ── record_journey_stage: 5-arg signature only ─────────────────
-- CREATE OR REPLACE matches on argument TYPES, so a signature change adds a
-- SECOND overload; grants must name the live one or anon keeps the default.
REVOKE EXECUTE ON FUNCTION public.record_journey_stage(uuid, text, jsonb, text, boolean) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.record_journey_stage(uuid, text, jsonb, text, boolean) TO authenticated;

-- Retire the superseded 4-argument overload.
DROP FUNCTION IF EXISTS public.record_journey_stage(uuid, text, jsonb, text);

-- ── admin-only / internal, no authenticated execute ────────────
-- recompute_consumer_status is called by the one-time backfill and repairs
-- only; the trigger does not check EXECUTE at fire time, so revoking it
-- does not break trg_sync_consumer_status.
REVOKE EXECUTE ON FUNCTION public.recompute_consumer_status(uuid) FROM PUBLIC, anon, authenticated;

-- match_knowledge_base / update_kb_timestamp retain the default PUBLIC
-- execute (no grant/revoke was ever recorded for them).


-- ═══════════ 3. TABLE + COLUMN PRIVILEGES ═══════════

-- ── clients: read-only to clients; staff read via RLS ──────────
-- No client-session UPDATE exists in src/, and DELETE would cascade away
-- matters, stages, documents and snapshots. Both are revoked; no column is
-- granted back. A future profile editor would add, exactly:
--     GRANT UPDATE (first_name, last_name, phone, display_name)
--       ON public.clients TO authenticated;
REVOKE UPDATE ON public.clients FROM authenticated;
REVOKE UPDATE ON public.clients FROM anon;
REVOKE DELETE ON public.clients FROM authenticated;
REVOKE DELETE ON public.clients FROM anon;
GRANT  SELECT ON public.clients TO authenticated;

-- ── matters: column-scoped UPDATE only ─────────────────────────
-- Rows come from Make (INSERT) and a matter is a legal record (no DELETE).
REVOKE UPDATE ON public.matters FROM authenticated;
REVOKE UPDATE ON public.matters FROM anon;
REVOKE INSERT ON public.matters FROM authenticated;
REVOKE INSERT ON public.matters FROM anon;
REVOKE DELETE ON public.matters FROM authenticated;
REVOKE DELETE ON public.matters FROM anon;

-- Table grant is gone, so the column grants below are the whole capability.
GRANT UPDATE (intake_url, intake_submitted_at, updated_at) ON public.matters TO authenticated;
-- Added by migrations/20251001_matter_type_and_intake_actions.sql: staff
-- correct a purchase's practice area in place.
GRANT UPDATE (matter_type) ON public.matters TO authenticated;
GRANT SELECT ON public.matters TO authenticated;

-- ── journey_stages: append-only ────────────────────────────────
REVOKE UPDATE ON public.journey_stages FROM authenticated;
REVOKE UPDATE ON public.journey_stages FROM anon;
REVOKE DELETE ON public.journey_stages FROM authenticated;
REVOKE DELETE ON public.journey_stages FROM anon;
GRANT SELECT ON public.journey_stages TO authenticated;
GRANT INSERT ON public.journey_stages TO authenticated;

-- ── genie chat: append-only, client-written ────────────────────
-- SELECT and INSERT stay granted: the Personal Genie reads/writes these on
-- every turn, and chatting is not a privileged action (not AAL2-gated).
REVOKE UPDATE ON public.genie_conversations FROM authenticated;
REVOKE DELETE ON public.genie_conversations FROM authenticated;
REVOKE UPDATE ON public.genie_messages       FROM authenticated;
REVOKE DELETE ON public.genie_messages       FROM authenticated;

-- The one handed-back column grant: lets an admin at aal2 mark a
-- conversation closed (migrations/20261006_genie_admin_policies_parity.sql).
GRANT UPDATE (status, updated_at) ON public.genie_conversations TO authenticated;

-- ── make_order_tracking: service_role only ─────────────────────
-- Make.com holds the service_role key and bypasses RLS. anon/authenticated
-- already held nothing; this is defence-in-depth.
REVOKE ALL ON TABLE public.make_order_tracking FROM PUBLIC, anon, authenticated;


-- ── VERIFY (read-only) ─────────────────────────────────────────
-- 1. anon holds nothing anywhere in public:
--      SELECT relname,
--             has_table_privilege('anon', c.oid, 'INSERT') AS ins,
--             has_table_privilege('anon', c.oid, 'UPDATE') AS upd,
--             has_table_privilege('anon', c.oid, 'DELETE') AS del,
--             has_table_privilege('anon', c.oid, 'SELECT') AS sel
--        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
--       WHERE n.nspname = 'public' AND c.relkind = 'r' ORDER BY relname;
--    EXPECT: false on every row.
-- 2. matters column grants:
--      SELECT column_name,
--             has_column_privilege('authenticated','public.matters',column_name,'UPDATE') AS can_update
--        FROM information_schema.columns
--       WHERE table_schema='public' AND table_name='matters'
--         AND column_name IN ('intake_url','intake_submitted_at','updated_at','matter_type','client_id','id')
--       ORDER BY column_name;
--    EXPECT: true for the first four, false for client_id and id.
-- 3. No table-level UPDATE left on clients:
--      SELECT has_table_privilege('authenticated','public.clients','UPDATE'),
--             has_table_privilege('authenticated','public.clients','DELETE');
--    EXPECT: false, false.
-- 4. Function execute map:
--      SELECT p.proname, has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_exec,
--             has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec
--        FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
--       WHERE n.nspname = 'public' ORDER BY p.proname;
