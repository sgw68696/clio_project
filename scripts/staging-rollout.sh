#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
# Department dashboards — STAGING rollout helper.
#
# Usage (each step is separate on purpose; run them in order):
#   export STAGING_DB_URL='postgresql://postgres:<password>@db.<staging-ref>.supabase.co:5432/postgres'
#   export STAGING_PROJECT_REF='<staging-ref>'
#   scripts/staging-rollout.sh preflight     # local: type-check, tests, build, edge tests
#   scripts/staging-rollout.sh gate-zero     # read-only report on staging
#   scripts/staging-rollout.sh mapping       # read-only staff mapping report (CSV)
#   scripts/staging-rollout.sh dry-run       # shows which migrations would apply
#   scripts/staging-rollout.sh apply         # applies migrations (asks to confirm)
#   scripts/staging-rollout.sh verify        # read-only post-checks
#   scripts/staging-rollout.sh test          # SQL suite, in a transaction that rolls back
#   scripts/staging-rollout.sh functions     # deploys the two edge functions (asks to confirm)
#
# Safety: refuses to run if the target matches the project this repo is
# LINKED to (supabase/.temp/project-ref), which may be production. Never
# uses the linked project implicitly: every command passes the target.
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
STEP="${1:-}"

die() { echo "✖ $*" >&2; exit 1; }
confirm() {
  echo
  echo "About to: $1"
  echo "Target project ref: ${STAGING_PROJECT_REF}"
  read -r -p "Type the staging project ref to continue: " answer
  [[ "$answer" == "$STAGING_PROJECT_REF" ]] || die "Not confirmed. Nothing changed."
}

guard_target() {
  [[ -n "${STAGING_DB_URL:-}" ]] || die "Set STAGING_DB_URL (staging database connection string)."
  [[ -n "${STAGING_PROJECT_REF:-}" ]] || die "Set STAGING_PROJECT_REF."
  [[ "$STAGING_DB_URL" == *"$STAGING_PROJECT_REF"* ]] \
    || die "STAGING_DB_URL does not contain STAGING_PROJECT_REF. Refusing (mismatched target)."
  local linked=""
  [[ -f supabase/.temp/project-ref ]] && linked="$(tr -d '[:space:]' < supabase/.temp/project-ref)"
  if [[ -n "$linked" && ( "$STAGING_PROJECT_REF" == "$linked" || "$STAGING_DB_URL" == *"$linked"* ) ]]; then
    die "Target is the project this repo is LINKED to (possibly production). Refusing."
  fi
  command -v psql >/dev/null || die "psql is required."
}

PSQL() { psql "$STAGING_DB_URL" -X -v ON_ERROR_STOP=1 "$@"; }

case "$STEP" in
  preflight)
    node_major="$(node -p 'process.versions.node.split(".")[0]')"
    (( node_major >= 22 )) || die "Node 22+ is required for the unit tests (jsdom 30). Run: nvm use 22"
    npm run type-check
    npx vitest run
    npm run build
    (cd supabase/functions && deno test --allow-env --no-lock _shared/case-files.test.ts \
      && deno check --no-lock finalize-version-upload/index.ts client-document-download/index.ts)
    echo "✔ preflight passed (lint has 4 known warnings in untouched files)"
    ;;
  gate-zero)
    guard_target
    PSQL -f supabase/manual/20261207110000_gate_zero_check.sql
    echo "→ GO only if section 4 (BLOCKERS) returned 0 rows."
    ;;
  mapping)
    guard_target
    out="staff-mapping-report-${STAGING_PROJECT_REF}.csv"
    PSQL -q --csv -f supabase/manual/20261207120001_staff_mapping_report.sql > "$out"
    echo "✔ wrote $out — contains staff e-mails; do not commit it. Have the Owner fill in the decision columns."
    ;;
  dry-run)
    guard_target
    supabase db push --db-url "$STAGING_DB_URL" --dry-run
    ;;
  apply)
    guard_target
    supabase db push --db-url "$STAGING_DB_URL" --dry-run
    confirm "apply the migrations listed above to STAGING"
    supabase db push --db-url "$STAGING_DB_URL"
    echo "✔ applied. Next: bootstrap the owner (see runbook step 5), then: $0 verify"
    ;;
  verify)
    guard_target
    PSQL -f supabase/manual/20261207130001_verify_dept_dashboards.sql
    echo "→ every row must show ok = t"
    ;;
  test)
    guard_target
    PSQL -q -tA -f supabase/tests/department_workflow_test.sql | tail -1
    ;;
  functions)
    guard_target
    command -v supabase >/dev/null || die "Supabase CLI is required."
    confirm "deploy finalize-version-upload and client-document-download to STAGING"
    supabase functions deploy finalize-version-upload --project-ref "$STAGING_PROJECT_REF"
    supabase functions deploy client-document-download --project-ref "$STAGING_PROJECT_REF"
    echo "✔ deployed (JWT verification on; functions also authorize through the database)."
    ;;
  *)
    sed -n '3,20p' "$0"
    exit 1
    ;;
esac
