-- ═══════════════════════════════════════════════════════════════
-- TRIGGER + FUNCTION SNAPSHOT — WHAT RUNS TODAY
--
-- ⚠️ REFERENCE / PARITY FILE. Captured from a live dump of
--    information_schema.triggers / pg_trigger and pg_get_functiondef().
--
-- Covers three groups, clearly separated below:
--   1. APP-OWNED triggers on public.* tables      -> recreated verbatim.
--   2. APP-OWNED functions on public.*            -> recreated verbatim.
--   3. SUPABASE / EXTENSION-MANAGED objects       -> listed only, NEVER
--      recreated from here (auth, realtime, storage triggers; auth.*
--      helpers; the pgvector `vector` extension functions).
--
-- This file does NOT change behaviour. DROP TRIGGER IF EXISTS + CREATE
-- TRIGGER and CREATE OR REPLACE FUNCTION make it idempotent — re-running
-- is a no-op.
--
-- Dependencies:
--   - Tables from Updated_Workflow/ALL_TABLE.sql
--   - Role helpers is_staff_mfa / is_staff_or_admin / is_admin
--   - Functions are ordered so callees exist before callers where it
--     matters (all bodies here are only validated at call time, except the
--     ones noted, so order is not strictly load-bearing).
--
-- ── TRIGGER INVENTORY (all enabled = 'O' / ORIGIN) ─────────────
--   PUBLIC.APP-OWNED (15)
--     auth.users             on_auth_user_created              AFTER INSERT
--     callback_requests      trg_callback_requests_updated_at  BEFORE UPDATE
--     clients                clients_genie_id_immutable        BEFORE UPDATE
--     clients                trg_clients_updated_at            BEFORE UPDATE
--     consumer_status        trg_consumer_status_updated_at   BEFORE UPDATE
--     documents              trg_documents_updated_at          BEFORE UPDATE
--     genie_conversations    trg_genie_convs_updated_at        BEFORE UPDATE
--     journey_stages         journey_stages_set_updated_by     BEFORE INSERT
--     journey_stages         trg_sync_consumer_status          AFTER INSERT/UPDATE OF stage,status,details
--     make_order_tracking    sync_client_name_from_order_tracking  AFTER INSERT/UPDATE OF customer_name,genie_id (WHEN)
--     make_order_tracking    trg_make_order_tracking_updated_at BEFORE UPDATE
--     make_order_tracking    trg_sync_make_order_to_matter     AFTER INSERT/UPDATE OF genie_id,status
--     matters                trg_init_consumer_status          AFTER INSERT
--     matters                trg_matters_updated_at            BEFORE UPDATE
--     missing_information    trg_sync_missing_count            AFTER INSERT/DELETE/UPDATE
--     staff                  trg_staff_updated_at              BEFORE UPDATE
--
--   SUPABASE / EXTENSION-MANAGED (9) — do NOT recreate
--     realtime.subscription  tr_check_filters
--     storage.buckets        enforce_bucket_name_length_trigger
--     storage.buckets        protect_bucket_control_insert
--     storage.buckets        protect_bucket_control_update
--     storage.buckets        protect_bucket_control_update_role
--     storage.buckets        protect_buckets_delete
--     storage.objects        protect_objects_delete
--     storage.objects        update_objects_updated_at
--
-- ── FUNCTION INVENTORY ─────────────────────────────────────────
--   APP-OWNED public.* (25) — full bodies in §3.
--   SUPABASE auth.* (4) + pgvector extension fns — documented only in §4.
-- ═══════════════════════════════════════════════════════════════


-- ═══════════════════════════════════════════════════════════════
-- §1. APP-OWNED TRIGGERS ON public.*
-- ═══════════════════════════════════════════════════════════════

-- ── callback_requests ──────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_callback_requests_updated_at ON public.callback_requests;
CREATE TRIGGER trg_callback_requests_updated_at
  BEFORE UPDATE ON public.callback_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ── clients ────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS clients_genie_id_immutable ON public.clients;
CREATE TRIGGER clients_genie_id_immutable
  BEFORE UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_clients_genie_id();

DROP TRIGGER IF EXISTS trg_clients_updated_at ON public.clients;
CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ── consumer_status ────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_consumer_status_updated_at ON public.consumer_status;
CREATE TRIGGER trg_consumer_status_updated_at
  BEFORE UPDATE ON public.consumer_status
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ── documents ──────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ── genie_conversations ────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_genie_convs_updated_at ON public.genie_conversations;
CREATE TRIGGER trg_genie_convs_updated_at
  BEFORE UPDATE ON public.genie_conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ── journey_stages ─────────────────────────────────────────────
DROP TRIGGER IF EXISTS journey_stages_set_updated_by ON public.journey_stages;
CREATE TRIGGER journey_stages_set_updated_by
  BEFORE INSERT ON public.journey_stages
  FOR EACH ROW
  EXECUTE FUNCTION public.journey_stages_set_updated_by();

DROP TRIGGER IF EXISTS trg_sync_consumer_status ON public.journey_stages;
CREATE TRIGGER trg_sync_consumer_status
  AFTER INSERT OR UPDATE OF stage, status, details ON public.journey_stages
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_consumer_status();

-- ── make_order_tracking ────────────────────────────────────────
DROP TRIGGER IF EXISTS sync_client_name_from_order_tracking ON public.make_order_tracking;
CREATE TRIGGER sync_client_name_from_order_tracking
  AFTER INSERT OR UPDATE OF customer_name, genie_id ON public.make_order_tracking
  FOR EACH ROW
  WHEN (new.genie_id IS NOT NULL AND new.customer_name IS NOT NULL)
  EXECUTE FUNCTION public.sync_client_name_from_order_tracking();

DROP TRIGGER IF EXISTS trg_make_order_tracking_updated_at ON public.make_order_tracking;
CREATE TRIGGER trg_make_order_tracking_updated_at
  BEFORE UPDATE ON public.make_order_tracking
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_sync_make_order_to_matter ON public.make_order_tracking;
CREATE TRIGGER trg_sync_make_order_to_matter
  AFTER INSERT OR UPDATE OF genie_id, status ON public.make_order_tracking
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_make_order_to_matter();

-- ── matters ────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_init_consumer_status ON public.matters;
CREATE TRIGGER trg_init_consumer_status
  AFTER INSERT ON public.matters
  FOR EACH ROW
  EXECUTE FUNCTION public.init_consumer_status();

DROP TRIGGER IF EXISTS trg_matters_updated_at ON public.matters;
CREATE TRIGGER trg_matters_updated_at
  BEFORE UPDATE ON public.matters
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ── missing_information ────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_sync_missing_count ON public.missing_information;
CREATE TRIGGER trg_sync_missing_count
  AFTER INSERT OR DELETE OR UPDATE ON public.missing_information
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_missing_count();

-- ── staff ──────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS trg_staff_updated_at ON public.staff;
CREATE TRIGGER trg_staff_updated_at
  BEFORE UPDATE ON public.staff
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();


-- ═══════════════════════════════════════════════════════════════
-- §2. APP-OWNED TRIGGER ON auth.users
-- Created by the app, but lives in Supabase's auth schema. Requires an
-- elevated role; normally applied once when the project is provisioned.
-- ═══════════════════════════════════════════════════════════════
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ═══════════════════════════════════════════════════════════════
-- §3. APP-OWNED FUNCTIONS (public.*)
-- Bodies reproduced verbatim from pg_get_functiondef().
-- ═══════════════════════════════════════════════════════════════

-- ── role helpers ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_user_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT raw_app_meta_data ->> 'role' FROM auth.users WHERE id = auth.uid()),
    'client'
  );
$function$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.get_user_role() = 'admin';
$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT public.is_staff_or_admin(); $function$;

CREATE OR REPLACE FUNCTION public.is_staff_mfa()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.is_staff_or_admin()
     AND coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$function$;

CREATE OR REPLACE FUNCTION public.get_client_id_for_user()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (SELECT user_id FROM public.clients WHERE user_id = auth.uid());
$function$;

CREATE OR REPLACE FUNCTION public.client_has_shopify_purchase()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.clients AS c
    JOIN public.make_order_tracking AS tracking
      ON tracking.genie_id = c.genie_id
    WHERE c.user_id = auth.uid()
  );
$function$;

-- ── trigger functions: timestamps + immutability ───────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$function$;

CREATE OR REPLACE FUNCTION public.protect_clients_genie_id()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.genie_id IS DISTINCT FROM NEW.genie_id THEN
    RAISE EXCEPTION
      'clients.genie_id is immutable (user_id=%, old=%, new=%)',
      OLD.user_id, OLD.genie_id, NEW.genie_id
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.journey_stages_set_updated_by()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.updated_by := auth.uid()::text;
  END IF;
  RETURN NEW;
END;
$function$;

-- ── trigger functions: on sign-up ──────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_lang text := lower(btrim(coalesce(NEW.raw_user_meta_data ->> 'preferred_language', '')));
BEGIN
  IF v_lang NOT IN ('en', 'es') THEN
    v_lang := 'en';
  END IF;

  -- display_name is not set here: the real name comes from the Shopify purchase.
  INSERT INTO public.clients (user_id, email, preferred_language)
  VALUES (NEW.id, NEW.email, v_lang)
  ON CONFLICT (user_id) DO UPDATE
    SET email = COALESCE(clients.email, EXCLUDED.email),
        updated_at = NOW();

  RETURN NEW;
END;
$function$;

-- ── trigger functions: journey / consumer_status sync ──────────
CREATE OR REPLACE FUNCTION public.init_consumer_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.consumer_status (
    client_id,
    matter_id,
    current_stage,
    service_tier,
    last_status,
    details,
    updated_at
  )
  VALUES (
    NEW.client_id,
    NEW.id,
    'Genie Welcome',
    NEW.service_tier,
    'Order received',
    '{}'::jsonb,
    NOW()
  )
  ON CONFLICT (matter_id) WHERE matter_id IS NOT NULL
  DO NOTHING;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_consumer_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_stages CONSTANT text[] := ARRAY[
    'Genie Welcome', 'Genie Discovery', 'Genie Received', 'Genie Gold Review',
    'Genie Follow-Up', 'Genie Workshop', 'Genie Final Check',
    'Genie Portal', 'Wish Granted'
  ];
  v_stage   text;
  v_details jsonb;
  v_label   text;
BEGIN
  -- Furthest recorded stage for this matter. status is deliberately ignored:
  -- the append-only log records "reached", not "currently here".
  SELECT js.stage, js.details
    INTO v_stage, v_details
  FROM public.journey_stages js
  WHERE js.matter_id = NEW.matter_id
  ORDER BY array_position(v_stages, js.stage) DESC NULLS LAST,
           js.entered_at DESC
  LIMIT 1;

  -- A matter with no stage rows keeps whatever init_consumer_status wrote.
  IF v_stage IS NULL THEN
    RETURN NEW;
  END IF;

  v_label := CASE v_stage
    WHEN 'Genie Welcome'     THEN 'Order received'
    WHEN 'Genie Discovery'   THEN 'Intake in progress'
    WHEN 'Genie Received'    THEN 'Intake received'
    WHEN 'Genie Gold Review' THEN 'Quality review started'
    WHEN 'Genie Follow-Up'   THEN 'Additional information needed'
    WHEN 'Genie Workshop'    THEN 'Documents being prepared'
    WHEN 'Genie Final Check' THEN 'Final quality review'
    WHEN 'Genie Portal'      THEN 'Documents ready for delivery'
    WHEN 'Wish Granted'      THEN 'Matter completed'
    ELSE v_stage
  END;

  INSERT INTO public.consumer_status (
    client_id, matter_id, current_stage, service_tier, last_status, details, updated_at
  )
  SELECT
    m.client_id,
    m.id,
    v_stage,
    m.service_tier,
    v_label,
    v_details,
    NOW()
  FROM public.matters m
  WHERE m.id = NEW.matter_id
  ON CONFLICT (matter_id) WHERE matter_id IS NOT NULL
  DO UPDATE SET
    current_stage = EXCLUDED.current_stage,
    service_tier  = EXCLUDED.service_tier,
    last_status   = EXCLUDED.last_status,
    details       = EXCLUDED.details,
    updated_at    = NOW();

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.recompute_consumer_status(p_matter_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_stages CONSTANT text[] := ARRAY[
    'Genie Welcome', 'Genie Discovery', 'Genie Received', 'Genie Gold Review',
    'Genie Follow-Up', 'Genie Workshop', 'Genie Final Check',
    'Genie Portal', 'Wish Granted'
  ];
  v_client  uuid;
  v_stage   text;
  v_details jsonb;
  v_label   text;
BEGIN
  IF p_matter_id IS NULL THEN
    RETURN;
  END IF;

  SELECT m.client_id INTO v_client
  FROM public.matters m
  WHERE m.id = p_matter_id;

  -- Matter gone or unknown: nothing to recompute.
  IF v_client IS NULL THEN
    RETURN;
  END IF;

  SELECT js.stage, js.details
    INTO v_stage, v_details
  FROM public.journey_stages js
  WHERE js.matter_id = p_matter_id
  ORDER BY array_position(v_stages, js.stage) DESC NULLS LAST,
           js.entered_at DESC
  LIMIT 1;

  -- No stage rows yet: leave the init_consumer_status defaults alone.
  IF v_stage IS NULL THEN
    RETURN;
  END IF;

  v_label := CASE v_stage
    WHEN 'Genie Welcome'     THEN 'Order received'
    WHEN 'Genie Discovery'   THEN 'Intake in progress'
    WHEN 'Genie Received'    THEN 'Intake received'
    WHEN 'Genie Gold Review' THEN 'Quality review started'
    WHEN 'Genie Follow-Up'   THEN 'Additional information needed'
    WHEN 'Genie Workshop'    THEN 'Documents being prepared'
    WHEN 'Genie Final Check' THEN 'Final quality review'
    WHEN 'Genie Portal'      THEN 'Documents ready for delivery'
    WHEN 'Wish Granted'      THEN 'Matter completed'
    ELSE v_stage
  END;

  INSERT INTO public.consumer_status (
    client_id, matter_id, current_stage, service_tier, last_status, details, updated_at
  )
  SELECT
    m.client_id,
    m.id,
    v_stage,
    m.service_tier,
    v_label,
    v_details,
    NOW()
  FROM public.matters m
  WHERE m.id = p_matter_id
  ON CONFLICT (matter_id) WHERE matter_id IS NOT NULL
  DO UPDATE SET
    current_stage = EXCLUDED.current_stage,
    service_tier  = EXCLUDED.service_tier,
    last_status   = EXCLUDED.last_status,
    details       = EXCLUDED.details,
    updated_at    = NOW();
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_missing_count()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  affected_matter UUID;
BEGIN
  IF TG_OP = 'INSERT' THEN
    affected_matter := NEW.matter_id;

    UPDATE public.consumer_status cs
    SET missing_items_count = (
      SELECT COUNT(*)
      FROM public.missing_information mi
      WHERE mi.matter_id = affected_matter
        AND mi.status = 'pending'
    )
    WHERE cs.matter_id = affected_matter;

    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    affected_matter := OLD.matter_id;

    UPDATE public.consumer_status cs
    SET missing_items_count = (
      SELECT COUNT(*)
      FROM public.missing_information mi
      WHERE mi.matter_id = affected_matter
        AND mi.status = 'pending'
    )
    WHERE cs.matter_id = affected_matter;

    RETURN OLD;

  ELSE
    -- UPDATE may also move an item between matters.
    UPDATE public.consumer_status cs
    SET missing_items_count = (
      SELECT COUNT(*)
      FROM public.missing_information mi
      WHERE mi.matter_id = cs.matter_id
        AND mi.status = 'pending'
    )
    WHERE cs.matter_id IN (OLD.matter_id, NEW.matter_id);

    RETURN NEW;
  END IF;
END;
$function$;

-- ── trigger functions: Make / Shopify reconciliation ───────────
CREATE OR REPLACE FUNCTION public.sync_make_order_to_matter()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_client_id uuid;
  v_matter_id uuid;
  v_error    text;
BEGIN
  -- Updates issued by this AFTER trigger fire it again; process only the
  -- original order event, not that nested update.
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  -- ── Sole duplicate-prevention guard ────────────────────────────────────
  -- matters.shopify_order_id's unique index is gone. The only remaining
  -- protection against creating a second matter for the same Shopify order
  -- is: order_id's own UNIQUE constraint (make_order_tracking_order_id_key)
  -- combined with this condition. A row whose supabase_matter_id is already
  -- set has been reconciled; re-firing is a safe no-op.
  IF NEW.genie_id IS NULL OR NEW.supabase_matter_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  BEGIN
    SELECT c.user_id
    INTO v_client_id
    FROM public.clients AS c
    WHERE c.genie_id = NEW.genie_id;

    -- genie_id was sent but no matching client exists — do not create a
    -- matter; fail loudly and let an operator investigate.
    IF v_client_id IS NULL THEN
      UPDATE public.make_order_tracking
      SET status = 'failed',
          failed_module = 'genie_id_not_found',
          error_message = format('No client found for genie_id "%s".', NEW.genie_id)
      WHERE id = NEW.id;
      RETURN NEW;
    END IF;

    -- matter_type is a fixed placeholder; service_name carries the real
    -- package name. intake_status, status, intake_url, intake_submitted_at
    -- are left unset so their column defaults apply.
    INSERT INTO public.matters (
      client_id,
      service_name,
      matter_type,
      clio_matter_created_at
    )
    VALUES (
      v_client_id,
      COALESCE(NULLIF(btrim(NEW.package_name), ''), 'Purchased service'),
      'Purchased service',
      COALESCE(NEW.processed_at, now())
    )
    RETURNING id INTO v_matter_id;

    -- Only write clio_contact_id if currently NULL — never overwrite a value
    -- from an earlier purchase. No shopify_customer_id: no source column exists.
    UPDATE public.clients
    SET clio_contact_id = CASE
          WHEN NULLIF(btrim(clio_contact_id), '') IS NULL
            THEN NULLIF(btrim(NEW.contact_id), '')
          ELSE clio_contact_id
        END
    WHERE user_id = v_client_id;

    INSERT INTO public.journey_stages (
      matter_id,
      stage,
      status,
      updated_by
    )
    VALUES (
      v_matter_id,
      'Genie Welcome',
      'completed',
      'system:make_order_tracking'
    );

    UPDATE public.make_order_tracking
    SET supabase_matter_id = v_matter_id,
        status = 'processed',
        failed_module = NULL,
        error_message = NULL
    WHERE id = NEW.id;

    RETURN NEW;

  EXCEPTION WHEN OTHERS THEN
    -- Any failure in the block above rolls back the matter insert, the
    -- clients update, and the journey_stages insert atomically. Record the
    -- failure on the tracking row; do not retry automatically.
    v_error := SQLERRM;
    UPDATE public.make_order_tracking
    SET status = 'failed',
        failed_module = 'supabase_reconciliation',
        error_message = left(v_error, 2000)
    WHERE id = NEW.id;
    RETURN NEW;
  END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_client_name_from_order_tracking()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_name  text;
  v_pos   int;
  v_first text;
  v_last  text;
  v_parts text[];
BEGIN
  IF NEW.genie_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Trim and collapse any whitespace runs
  v_name := pg_catalog.regexp_replace(
              pg_catalog.btrim(COALESCE(NEW.customer_name, '')),
              '\s+', ' ', 'g');

  IF v_name = '' THEN
    RETURN NEW;
  END IF;

  v_pos := pg_catalog.strpos(v_name, '-');

  IF v_pos > 0 THEN
    -- New format: Firstname-Lastname (split on the FIRST hyphen only)
    v_first := pg_catalog.btrim(pg_catalog.substr(v_name, 1, v_pos - 1));
    v_last  := pg_catalog.btrim(pg_catalog.substr(v_name, v_pos + 1));
  ELSE
    -- Legacy format: FirstnameLastname (PascalCase) or "Firstname Lastname"
    v_name  := pg_catalog.regexp_replace(
                 v_name, '([[:lower:]])([[:upper:]])', '\1 \2', 'g');
    v_parts := pg_catalog.string_to_array(v_name, ' ');
    v_first := v_parts[1];
    v_last  := pg_catalog.array_to_string(v_parts[2:], ' ');
  END IF;

  v_first := NULLIF(v_first, '');
  v_last  := NULLIF(v_last, '');

  IF v_first IS NULL AND v_last IS NULL THEN
    RETURN NEW;
  END IF;

  -- Fill only when the client has no name yet (never overwrite manual edits)
  UPDATE public.clients AS c
  SET first_name = v_first,
      last_name  = v_last
  WHERE c.genie_id = NEW.genie_id
    AND pg_catalog.btrim(COALESCE(c.first_name, '')) = ''
    AND pg_catalog.btrim(COALESCE(c.last_name,  '')) = '';

  RETURN NEW;
END;
$function$;

-- ── client-facing RPCs (journey / intake) ──────────────────────
CREATE OR REPLACE FUNCTION public.record_journey_stage(
  p_matter_id uuid,
  p_stage text,
  p_details jsonb DEFAULT '{}'::jsonb,
  p_intake_url text DEFAULT NULL::text,
  p_clear_intake_url boolean DEFAULT false
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_now      timestamptz := now();
  v_user     uuid        := auth.uid();
  v_affected integer;
BEGIN
  -- 1. Authorisation. RLS would already reject a non-staff caller; checking here
  --    turns a vague RLS error into a message the workbench can show.
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You must be signed in to record a stage.');
  END IF;

  IF NOT public.is_staff_mfa() THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Admin access requires two-factor verification. Complete MFA and try again.'
    );
  END IF;

  -- 2. Stage vocabulary. Also enforced by the CHECK constraint in
  --    SUPABASE_RLS_JOURNEY.sql, for anything else that writes.
  IF p_stage IS NULL OR p_stage <> ALL (ARRAY[
    'Genie Welcome', 'Genie Discovery', 'Genie Received', 'Genie Gold Review',
    'Genie Follow-Up', 'Genie Workshop', 'Genie Final Check',
    'Genie Portal', 'Wish Granted'
  ]) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', format('"%s" is not a Genie Journey stage.', coalesce(p_stage, '(null)'))
    );
  END IF;

  -- 3. Genie Discovery needs a full https URL. The host allowlist is a
  --    per-deployment app concern (src/lib/intake-url.ts); this is the floor.
  --    A clear is exempt: p_intake_url is NULL on purpose there, and the
  --    validation below is about the shape of a URL being STORED.
  IF p_stage = 'Genie Discovery' AND NOT coalesce(p_clear_intake_url, false) THEN
    IF p_intake_url IS NULL OR btrim(p_intake_url) = '' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'Paste the Clio Draft questionnaire link first.'
      );
    END IF;

    -- Reject relative values up front rather than as a Postgres cast error.
    IF btrim(p_intake_url) !~* '^https://[^[:space:]]+$' THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'Questionnaire links must be a full https:// address.'
      );
    END IF;
  END IF;

  -- 4. Update the matter. The caller's privileges and the column GRANT both
  --    apply; 0 rows affected means missing or no access, so bail before
  --    inserting a stage that points at nothing.
  -- 4a. Retracting a sent questionnaire link.
  --     Two ways in, and they compose:
  --       • explicit — p_clear_intake_url, staff hit "delete" on a link that
  --         went to the wrong client or the wrong matter.
  --       • automatic — recording Genie Received. Once the answers are in, the
  --         form is spent: leaving the link on the matter would keep a live
  --         third-party form one click away in the client portal for the rest
  --         of the case, and a resubmission would look like an unlogged
  --         correction.
  --     The stage row is still appended, carrying intake_url_cleared in
  --     details, so the log records that the link existed and was retracted
  --     rather than silently losing it. journey_stages stays append-only; this
  --     never deletes history.
  UPDATE public.matters
     SET intake_url          = CASE
                                 WHEN coalesce(p_clear_intake_url, false)
                                   THEN NULL
                                 -- Automatic retraction. Must sit ABOVE the
                                 -- Genie Discovery branch so the two can never
                                 -- both match, and must exist at all: without
                                 -- it the link survives submission, while the
                                 -- stage row below still claims it was cleared.
                                 WHEN p_stage = 'Genie Received'
                                   THEN NULL
                                 WHEN p_stage = 'Genie Discovery'
                                   THEN btrim(p_intake_url)
                                 ELSE intake_url END,
         intake_submitted_at = CASE WHEN p_stage = 'Genie Received'
                                       AND intake_submitted_at IS NULL
                                    THEN v_now
                                    ELSE intake_submitted_at END,
         updated_at          = v_now
   WHERE id = p_matter_id;

  GET DIAGNOSTICS v_affected = ROW_COUNT;

  IF v_affected = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not update the matter. It may not exist or you may not have access.'
    );
  END IF;

  -- 5. Append the stage row. updated_by is stamped by the trigger from
  --    auth.uid(), never from anything the browser sends.
  INSERT INTO public.journey_stages (matter_id, stage, status, details, updated_by)
  VALUES (
    p_matter_id,
    p_stage,
    'completed',
    coalesce(p_details, '{}'::jsonb) || jsonb_build_object('recorded_at', v_now)
      || CASE
           -- Flag the retraction so the workbench history can show "link
           -- removed" rather than reading as a fresh send.
           WHEN coalesce(p_clear_intake_url, false) OR p_stage = 'Genie Received'
             THEN jsonb_build_object('intake_url_cleared', true)
           ELSE '{}'::jsonb
         END,
    v_user::text
  );

  RETURN jsonb_build_object('ok', true, 'stage', p_stage, 'recorded_at', v_now);

EXCEPTION
  WHEN insufficient_privilege THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Not permitted to record this stage.');
  WHEN check_violation THEN
    -- The intake_url CHECK. The shape test above already passed, so this is a
    -- genuine data fault, not user error.
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'That questionnaire link was rejected by the database. Check it is a working https address.'
    );
  WHEN others THEN
    -- Never swallow silently. SQLERRM is safe here: the caller already passed
    -- the is_staff_mfa() gate, and an unreadable error is how stage gaps appear.
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not record the stage: ' || SQLERRM
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.clear_intake_url(p_matter_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_now      timestamptz := now();
  v_user     uuid        := auth.uid();
  v_affected integer;
  v_existing text;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You must be signed in to remove the questionnaire link.');
  END IF;

  IF NOT public.is_staff_mfa() THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Admin access requires two-factor verification. Complete MFA and try again.'
    );
  END IF;

  SELECT intake_url INTO v_existing
  FROM public.matters
  WHERE id = p_matter_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Could not find that matter.');
  END IF;

  -- Already clear is success, not an error: the staff member's intent — no
  -- live questionnaire link on this matter — already holds.
  IF v_existing IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'already_clear', true);
  END IF;

  UPDATE public.matters
     SET intake_url = NULL,
         updated_at = v_now
   WHERE id = p_matter_id;

  GET DIAGNOSTICS v_affected = ROW_COUNT;

  IF v_affected = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not update the matter. It may not exist or you may not have access.'
    );
  END IF;

  -- No journey_stages insert, and intake_submitted_at is deliberately left
  -- alone. Retracting the link is not the same event as the client submitting
  -- the form, and the timestamp records the latter.
  RETURN jsonb_build_object('ok', true, 'cleared_at', v_now);

EXCEPTION
  WHEN others THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not remove the questionnaire link: ' || SQLERRM
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.correct_intake_url(p_matter_id uuid, p_intake_url text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_now      timestamptz := now();
  v_user     uuid        := auth.uid();
  v_affected integer;
  v_existing text;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You must be signed in to change the questionnaire link.');
  END IF;

  IF NOT public.is_staff_mfa() THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Admin access requires two-factor verification. Complete MFA and try again.'
    );
  END IF;

  -- Same shape test as record_journey_stage, so the two entry points cannot
  -- disagree about what a stored questionnaire link looks like. The per-host
  -- allowlist is a build-time app concern (src/lib/intake-url.ts) and is
  -- enforced in the workbench before this is ever called.
  IF p_intake_url IS NULL OR btrim(p_intake_url) !~* '^https://[^[:space:]]+$' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Questionnaire links must be a full https:// address.'
    );
  END IF;

  SELECT intake_url INTO v_existing
  FROM public.matters
  WHERE id = p_matter_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not find that matter.'
    );
  END IF;

  -- Correction is defined as replacing a link that is already out. Sending one
  -- for the first time is record_journey_stage('Genie Discovery'), which is
  -- also the only thing that may create that stage row. Refusing here keeps
  -- "first send creates the stage" true by construction rather than by
  -- convention.
  IF v_existing IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'No questionnaire link has been sent for this matter yet. Send it instead.'
    );
  END IF;

  UPDATE public.matters
     SET intake_url = btrim(p_intake_url),
         updated_at = v_now
   WHERE id = p_matter_id;

  GET DIAGNOSTICS v_affected = ROW_COUNT;

  IF v_affected = 0 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not update the matter. It may not exist or you may not have access.'
    );
  END IF;

  -- No journey_stages insert here, by design. The correction is visible in the
  -- matters row and in updated_at; the stage log stays a record of when the
  -- link was FIRST sent, which is what a reader of that log is asking.
  RETURN jsonb_build_object(
    'ok', true,
    'intake_url', btrim(p_intake_url),
    'corrected_at', v_now
  );

EXCEPTION
  WHEN check_violation THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'That questionnaire link was rejected by the database. Check it is a working https address.'
    );
  WHEN others THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not correct the questionnaire link: ' || SQLERRM
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.mark_intake_submitted(p_matter_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_now      timestamptz := now();
  v_user     uuid        := auth.uid();
  v_client   uuid;
  v_submitted timestamptz;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You must be signed in.');
  END IF;

  SELECT client_id, intake_submitted_at
  INTO v_client, v_submitted
  FROM public.matters
  WHERE id = p_matter_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Could not find that matter.');
  END IF;

  -- The client's own matter, and nothing else. This is the whole authorisation
  -- surface of the function.
  IF v_client IS DISTINCT FROM v_user THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Not permitted.');
  END IF;

  -- Nothing to submit if no link was ever sent.
  IF NOT EXISTS (
    SELECT 1 FROM public.matters WHERE id = p_matter_id AND intake_url IS NOT NULL
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'There is no questionnaire link on this matter yet.'
    );
  END IF;

  IF v_submitted IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'already_submitted', true,
      'intake_submitted_at', v_submitted
    );
  END IF;

  UPDATE public.matters
     SET intake_submitted_at = v_now,
         updated_at = v_now
   WHERE id = p_matter_id
     AND intake_submitted_at IS NULL;

  RETURN jsonb_build_object('ok', true, 'intake_submitted_at', v_now);

EXCEPTION
  WHEN others THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Could not record your submission: ' || SQLERRM
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_client_missing_info(p_item_id uuid, p_client_response text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id UUID := auth.uid();
  v_item RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You must be signed in.');
  END IF;

  IF p_client_response IS NULL OR btrim(p_client_response) = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter your response before submitting.');
  END IF;

  -- Verify the item exists and belongs to a matter owned by the client
  SELECT mi.*, m.client_id INTO v_item
  FROM public.missing_information mi
  JOIN public.matters m ON m.id = mi.matter_id
  WHERE mi.id = p_item_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Missing information item not found.');
  END IF;

  IF v_item.client_id <> v_user_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You do not have access to this matter.');
  END IF;

  IF v_item.status = 'received' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This item has already been marked as complete.');
  END IF;

  -- Update client response and transition status to 'submitted'
  UPDATE public.missing_information
  SET 
    client_response = btrim(p_client_response),
    submitted_at = now(),
    status = 'submitted'
  WHERE id = p_item_id;

  RETURN jsonb_build_object('ok', true);
END;
$function$;

-- ── Personal Genie context + supporting RPCs ───────────────────
CREATE OR REPLACE FUNCTION public.get_genie_context()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT jsonb_build_object(
    'language', c.preferred_language,
    'matters', (
      SELECT coalesce(
        jsonb_agg(
          jsonb_build_object(
            'service',            coalesce(m.service_name, m.matter_type),
            'matter_type',        m.matter_type,
            'service_tier',       m.service_tier,
            'intake_status',      m.intake_status,
            'intake_submitted',   (m.intake_submitted_at IS NOT NULL),
            'latest_stage', (
              SELECT js.stage
                FROM public.journey_stages js
               WHERE js.matter_id = m.id
               ORDER BY array_position(
                          ARRAY['Genie Welcome', 'Genie Discovery', 'Genie Received',
                                'Genie Gold Review', 'Genie Follow-Up', 'Genie Workshop',
                                'Genie Final Check', 'Genie Portal', 'Wish Granted']::text[],
                          js.stage
                        ) DESC NULLS LAST,
                       js.entered_at DESC
               LIMIT 1
            ),
            'pending_items', (
              SELECT coalesce(jsonb_agg(mi.item), '[]'::jsonb)
                FROM public.missing_information mi
               WHERE mi.matter_id = m.id
                 AND mi.status = 'pending'
            ),
            'awaiting_review_items', (
              SELECT coalesce(jsonb_agg(mi.item), '[]'::jsonb)
                FROM public.missing_information mi
               WHERE mi.matter_id = m.id
                 AND mi.status = 'submitted'
            ),
            'documents', (
              SELECT coalesce(
                       jsonb_agg(jsonb_build_object('name', d.name, 'status', d.status)),
                       '[]'::jsonb
                     )
                FROM public.documents d
               WHERE d.matter_id = m.id
            )
          )
          ORDER BY m.created_at
        ),
        '[]'::jsonb
      )
      FROM public.matters m
      WHERE m.client_id = c.user_id
    )
  )
  FROM public.clients c
  WHERE c.user_id = auth.uid()
    AND coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
$function$;

CREATE OR REPLACE FUNCTION public.admin_make_order_references(p_supabase_matter_ids uuid[])
 RETURNS TABLE(supabase_matter_id uuid, shopify_order_id text, clio_matter_id text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff_mfa() THEN
    RAISE EXCEPTION 'Admin access requires verified MFA.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
  SELECT DISTINCT ON (tracking.supabase_matter_id)
    tracking.supabase_matter_id,
    tracking.order_id,
    tracking.matter_id
  FROM public.make_order_tracking AS tracking
  WHERE tracking.supabase_matter_id = ANY(p_supabase_matter_ids)
  ORDER BY tracking.supabase_matter_id, tracking.created_at DESC, tracking.id;
END;
$function$;

-- ── knowledge base (genie_knowledge_base) ──────────────────────
CREATE OR REPLACE FUNCTION public.match_knowledge_base(
  query_embedding text,
  match_count integer DEFAULT 5,
  match_threshold double precision DEFAULT 0.5,
  filter_language text DEFAULT 'en'::text
)
 RETURNS TABLE(id uuid, topic text, subtopic text, title text, content text, source_path text, similarity double precision)
 LANGUAGE plpgsql
AS $function$
DECLARE
  embedding_vec VECTOR(1536);
BEGIN
  -- Parse the JSON array into a vector
  embedding_vec := query_embedding::vector;

  RETURN QUERY
  SELECT
    kb.id,
    kb.topic,
    kb.subtopic,
    kb.title,
    kb.content,
    kb.source_path,
    1 - (kb.embedding <=> embedding_vec) AS similarity
  FROM genie_knowledge_base kb
  WHERE kb.language = filter_language
    AND 1 - (kb.embedding <=> embedding_vec) > match_threshold
  ORDER BY kb.embedding <=> embedding_vec
  LIMIT match_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_kb_timestamp()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;


-- ═══════════════════════════════════════════════════════════════
-- §4. SUPABASE / EXTENSION-MANAGED — DOCUMENTED ONLY, DO NOT RECREATE
-- ═══════════════════════════════════════════════════════════════

-- ── auth.* helpers (Supabase built-ins) ────────────────────────
--   auth.email()  RETURNS text  — JWT email claim
--   auth.jwt()    RETURNS jsonb — full JWT claims (used by every policy/helper)
--   auth.role()   RETURNS text  — JWT role claim
--   auth.uid()    RETURNS uuid  — JWT sub claim (the signed-in user id)

-- ── pgvector `vector` extension functions ──────────────────────
--   Live in public.* because the extension is installed there. They are owned
--   by the extension, not by this app. Never CREATE OR REPLACE these by hand —
--   reinstall/upgrade the extension instead (supabase/migrations/extensions.sql).
--   Not recreated here; listed for completeness:
--
--   array_to_halfvec, array_to_sparsevec, array_to_vector, binary_quantize,
--   cosine_distance, halfvec, halfvec_accum, halfvec_add, halfvec_avg,
--   halfvec_cmp, halfvec_combine, halfvec_concat, halfvec_eq, halfvec_ge,
--   halfvec_gt, halfvec_in, halfvec_l2_squared_distance, halfvec_le,
--   halfvec_lt, halfvec_mul, halfvec_ne, halfvec_negative_inner_product,
--   halfvec_out, halfvec_recv, halfvec_send, halfvec_spherical_distance,
--   halfvec_sub, halfvec_to_float4, halfvec_to_sparsevec, halfvec_to_vector,
--   halfvec_typmod_in, hamming_distance, hnsw_bit_support,
--   hnsw_halfvec_support, hnsw_sparsevec_support, hnswhandler, inner_product,
--   ivfflat_bit_support, ivfflat_halfvec_support, ivfflathandler,
--   jaccard_distance, l1_distance, l2_distance, l2_norm, l2_normalize,
--   sparsevec, sparsevec_cmp, sparsevec_eq, sparsevec_ge, sparsevec_gt,
--   sparsevec_in, sparsevec_l2_squared_distance, sparsevec_le, sparsevec_lt,
--   sparsevec_ne, sparsevec_negative_inner_product, sparsevec_out,
--   sparsevec_recv, sparsevec_send, sparsevec_to_halfvec, sparsevec_to_vector,
--   sparsevec_typmod_in, subvector, vector, vector_accum, vector_add,
--   vector_avg, vector_cmp, vector_combine, vector_concat, vector_dims,
--   vector_eq, vector_ge, vector_gt, vector_in, vector_l2_squared_distance,
--   vector_le, vector_lt, vector_mul, vector_ne, vector_negative_inner_product,
--   vector_norm, vector_out, vector_recv, vector_send,
--   vector_spherical_distance, vector_sub, vector_to_float4, vector_to_halfvec,
--   vector_to_sparsevec, vector_typmod_in

-- ── auth / realtime / storage triggers ─────────────────────────
--   Supabase-managed. Listed for completeness only:
--     realtime.subscription  tr_check_filters
--     storage.buckets        enforce_bucket_name_length_trigger
--     storage.buckets        protect_bucket_control_insert
--     storage.buckets        protect_bucket_control_update
--     storage.buckets        protect_bucket_control_update_role
--     storage.buckets        protect_buckets_delete
--     storage.objects        protect_objects_delete
--     storage.objects        update_objects_updated_at
--
--   NOTE: on_auth_user_created (auth.users) is NOT Supabase-managed — it is
--   the app's own trigger and is recreated in §2 above.


-- ── VERIFY (read-only) ─────────────────────────────────────────
-- 1. App-owned triggers are present and enabled:
--      SELECT event_object_schema, event_object_table, trigger_name,
--             event_manipulation, action_timing
--        FROM information_schema.triggers
--       WHERE trigger_schema = 'public'
--       ORDER BY event_object_table, trigger_name;
-- 2. Functions and their security mode:
--      SELECT p.proname, n.nspname, p.prosecdef, p.provolatile
--        FROM pg_proc p
--        JOIN pg_namespace n ON n.oid = p.pronamespace
--       WHERE n.nspname = 'public'
--         AND p.proname IN (
--           'handle_new_user','set_updated_at','protect_clients_genie_id',
--           'journey_stages_set_updated_by','init_consumer_status',
--           'sync_consumer_status','recompute_consumer_status','sync_missing_count',
--           'sync_make_order_to_matter','sync_client_name_from_order_tracking',
--           'record_journey_stage','clear_intake_url','correct_intake_url',
--           'mark_intake_submitted','submit_client_missing_info','get_genie_context',
--           'admin_make_order_references','match_knowledge_base','update_kb_timestamp',
--           'get_user_role','is_staff_or_admin','is_admin','is_staff_mfa',
--           'get_client_id_for_user','client_has_shopify_purchase')
--       ORDER BY p.proname;
--    Expect 25 rows.
