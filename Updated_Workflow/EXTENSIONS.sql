-- ═══════════════════════════════════════════════════════════════
-- EXTENSIONS — REQUIRED BY THE LIVE SCHEMA
--
-- Migrated out of supabase/migrations/extensions.sql so the whole
-- Supabase picture lives in Updated_Workflow/.
--
-- pgvector: powers the halfvec / sparsevec / vector functions and the
--           embedding columns (see TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql §4).
-- uuid-ossp: UUID generation (gen_random_uuid).
-- pgcrypto:  UUID generation + encryption utilities.
--
-- Idempotent: CREATE EXTENSION IF NOT EXISTS. Safe to re-run.
-- ═══════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
