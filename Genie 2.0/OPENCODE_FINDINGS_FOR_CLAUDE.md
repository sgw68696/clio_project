# OpenCode Findings for Claude

Read-only audit of `C:\Users\SGW\source\Clio\clio_project`. No SQL was executed, no database connection was made, no existing file was edited. Only this file was created.

Evidence convention: `path:line`. When a fact could not be established from the repository, the answer is **UNKNOWN** with what would settle it.

Primary ground truth:
- `Updated_Workflow/ALL_TABLE.sql` — live schema, 12 tables.
- `Updated_Workflow/RLS_POLICIES_SNAPSHOT.sql` — live policies, 9 tables with policies.
- `Updated_Workflow/PRIVILEGES_SNAPSHOT.sql` — grants/revokes.
- `Updated_Workflow/TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql` — functions and triggers.
- `Updated_Workflow/DEFERRED_tighten_messages_insert.sql` — the one unapplied security change.

---

## A. Data access map

### A1. Browser client (`.from(...)`) — table usage

Browser code uses the anon key from `src/lib/supabase.ts` (`VITE_PUBLIC_SUPABASE_URL` / `VITE_PUBLIC_SUPABASE_ANON_KEY`).

| Table | Read | Write | Evidence |
|---|---|---|---|
| `callback_requests` | yes | insert (client), update (staff) | `src/lib/admin-requests.ts:33,60`; client insert not found in reviewed files but policy allows it (`RLS_POLICIES_SNAPSHOT.sql:40-43`) |
| `clients` | yes | no UPDATE/DELETE (revoked) | `src/lib/admin-journey-actions.ts:281`; `src/lib/genie-checkout.ts:157`; `src/lib/client-journey.ts:151`; `PRIVILEGES_SNAPSHOT.sql:123-127` |
| `consumer_status` | yes | no direct write | `src/lib/client-journey.ts:202,212` |
| `documents` | yes | no direct write | `src/lib/client-journey.ts:293` |
| `genie_conversations` | yes | insert (client), update status (admin aal2) | `src/lib/admin-journey-actions.ts:428,526`; `src/lib/client-journey.ts:331,341`; `PRIVILEGES_SNAPSHOT.sql:156-163` |
| `genie_messages` | yes | insert | `src/lib/admin-journey-actions.ts:462,507`; `src/lib/client-journey.ts:351,382` |
| `journey_stages` | yes | insert via RPC/`INSERT` | `src/lib/client-journey.ts:229,243`; `PRIVILEGES_SNAPSHOT.sql:150-151` |
| `matters` | yes | column-scoped UPDATE only | `src/lib/admin-journey-actions.ts:154,284,707`; `src/lib/client-journey.ts:174`; `PRIVILEGES_SNAPSHOT.sql:139-143` |
| `missing_information` | yes | via RPC/`ALL` policy | `src/lib/admin-journey-actions.ts:202,723,734,755`; `src/lib/client-journey.ts:253` |
| `intake_submissions` | yes | insert/update | `src/lib/intake-submissions.ts:34,52,74,93,118,142` — **table absent from `ALL_TABLE.sql`** |

Tables in `ALL_TABLE.sql` with **zero** browser `.from(...)` references:
- `staff` (`ALL_TABLE.sql:522-537`) — no code reads it.
- `communications` (`ALL_TABLE.sql:94-126`) — no code reads or writes it.
- `make_order_tracking` (`ALL_TABLE.sql:357-399`) — no code reads it; explicitly `REVOKE ALL ... FROM PUBLIC, anon, authenticated` (`PRIVILEGES_SNAPSHOT.sql:168`), service-role only.
- `documents` is read but never written (`src/lib/client-journey.ts:293` only).

`tasks` is referenced by a SQL file (`SUPABASE_RLS_JOURNEY.sql:400` per `Updated_Workflow/FinalWorkflow.md:525`) but the table does not exist in `ALL_TABLE.sql`. Treat as nonexistent.

### A2. Edge Function table access

Only `personal-genie` touches tables:
- `genie_messages`: rate-limit counts and history reads via user client (`supabase/functions/personal-genie/index.ts:337-346,459-464`); user message insert via user client (`:415-417`); assistant/ack inserts via service role (`:445-447,520-522`).
- `genie_conversations`: select/insert via user client (`:371-405`); escalation/close update via service role (`:436-440,529-533`).
- `matters`: derived matter selection via user client (`:391-394`).

`ask-the-genie` and `shopify-store-products` have **no** `.from(...)` table calls. `ask-the-genie` is pure provider/CORS (`supabase/functions/ask-the-genie/index.ts`); `shopify-store-products` calls the Shopify Storefront API only (`supabase/functions/shopify-store-products/index.ts:37-83`).

### A3. RLS/privilege posture per table

From the RLS snapshot header (`RLS_POLICIES_SNAPSHOT.sql:8,16-18`): all policies are **PERMISSIVE**, **TO authenticated**; `is_admin()` = role admin; `is_staff_or_admin()` = role admin (staff and admin are the same); `is_staff_mfa()` = role admin **AND** aal2.

| Table | Policies | Effective capability |
|---|---|---|
| `callback_requests` | 4 (`:40-62`) | client insert/read own; staff read/update at aal2 |
| `clients` | 3 (`:67-82`) | own read; admin read; staff read. No UPDATE/DELETE (`PRIVILEGES_SNAPSHOT.sql:123-127`) |
| `consumer_status` | 3 (`:87-102`) | own read; staff read at aal2; admin read |
| `documents` | 2 (`:107-123`) | own read via matter; staff `FOR ALL` at aal2 |
| `genie_conversations` | 4 (`:128-150`) | client insert/read own; admin read/update **is_admin() AND aal2** |
| `genie_messages` | 3 (`:155-182`) | client insert/read via own conversation; admin read **is_admin() AND aal2** |
| `journey_stages` | 4 (`:187-214`) | own read; staff insert/read at aal2; admin read |
| `matters` | 4 (`:219-241`) | own read; staff read/update at aal2; admin read; UPDATE only column-granted columns |
| `missing_information` | 3 (`:246-268`) | own read via matter; staff `FOR ALL` at aal2; admin read |

Tables with **no policies and no authenticated grants**:
- `staff` — no policy in the snapshot, no grant in `PRIVILEGES_SNAPSHOT.sql`.
- `communications` — no policy, no grant.
- `make_order_tracking` — no policy; `REVOKE ALL` (`PRIVILEGES_SNAPSHOT.sql:168`).
- `intake_submissions` — **not in any snapshot**; access unknown.

Note the documented redundancy: genie admin policies call `is_admin()` directly instead of `is_staff_mfa()` (`RLS_POLICIES_SNAPSHOT.sql:31-34`), but both require aal2.

### A4. Column / schema drift

- `intake_submissions` is used by `src/lib/intake-submissions.ts` but is **not** in `ALL_TABLE.sql` (12 tables: `callback_requests`, `clients`, `communications`, `consumer_status`, `documents`, `genie_conversations`, `genie_messages`, `journey_stages`, `make_order_tracking`, `matters`, `missing_information`, `staff`). Prior docs already flag this as unverified (`Updated_Workflow/FinalWorkflow.md:526`; `Updated_Workflow/OPENCODE_REVIEW_FINDINGS.md:162`).
- All RPCs called from `src/` and edge functions are present in the functions snapshot: `admin_make_order_references` (`:1201`), `record_journey_stage` (`:716`), `clear_intake_url` (`:865`), `correct_intake_url` (`:929`), `mark_intake_submitted` (`:1022`), `submit_client_missing_info` (`:1088`), `client_has_shopify_purchase` (`:231`), `get_genie_context` (`:1137`).
- `documents` has exactly seven columns and no storage path/URL (`ALL_TABLE.sql:192-214`). There is no file storage in this repo.
- `missing_information` has `attachment_url`, `attachment_name`, `attachment_type` (`ALL_TABLE.sql:487-489`), but they are never written: only type declarations reference them (`src/lib/admin-journey-actions.ts:73-75`, `src/lib/client-journey.ts:89-91`).

---

## B. Admin / MFA

### B1. Gating chain

1. Route-level guard `RequireAdmin` wraps `AALUGuard` with `adminOnly` (`src/pages/admin/layout/RequireAdmin.tsx:1-13`).
2. `AALUGuard` behavior (`src/lib/aal-guard.tsx:48-59`):
   - Unauthenticated → login.
   - Role check: `['admin','staff'].includes(user.app_metadata?.role)` (`:52`).
   - If MFA not satisfied → redirect to setup/verify.
3. MFA state comes from `src/lib/auth.ts:11-20,63,209`; `mfaRequired` is true unless `aal === 'aal2'`, and `'ok'` is returned only for aal2.
4. `isAdminUser` reads `app_metadata.role` (`src/pages/admin/lib/admin-user.ts:13-16`).

So the admin UI is both role-gated and AAL2-gated in the browser.

### B2. Admin page → data layer

| Admin page | Call | Data module |
|---|---|---|
| `clients/page.tsx` | `loadAdminClientDirectory()` (`:80`) | `admin-journey-actions.ts:278` |
| `dashboard/page.tsx` | `loadAdminClientDirectory()` + `loadAdminConversations({ onlyCallbacks: true })` (`:64-65`) | `:278`, `:424` |
| `journey/page.tsx` | `loadAdminJourneyData()` (`:132`) | `:152` |
| `conversations/page.tsx` | `loadAdminConversations()` (`:127`), `fetchAdminMessages()` (`:142`) | `:424`, `:503` |
| `escalations/page.tsx` | `loadAdminConversations({ onlyEscalated: true })` (`:48`) | `:424` |
| `callbacks/page.tsx` | `fetchAdminCallbackRequests()` (`:46`) | `admin-requests.ts:29` |
| `chat/page.tsx` | `askGenie()` (`:69`) | `genieService.ts`; no DB |
| `settings/page.tsx` | none | hardcoded admin identity; no DB write |

Admin settings does **not** write names or roles to the database.

### B3. Do admin queries work under the documented policies?

Yes, at AAL2, for the tables the admin pages touch:
- `clients`, `matters`, `journey_stages`, `missing_information`, `consumer_status`, `callback_requests`, `documents` all have `is_staff_mfa()` (or role-admin) policies (`RLS_POLICIES_SNAPSHOT.sql:52-62,79-82,93-96,119-123,204-208,231-241,264-268`).
- `genie_conversations` / `genie_messages` use `is_admin() AND aal2` (`:131,137,158`).
- `AALUGuard` guarantees the aal2 requirement before these queries run (`src/lib/aal-guard.tsx:48-59`).

Caveats:
- If any admin surface is ever reachable at aal1, genie queries fail (aal2 required) and staff-only queries fail (`is_staff_mfa` requires aal2).
- `staff` and `communications` would fail for every authenticated caller because they have neither policies nor grants.
- `intake_submissions` verdict is UNKNOWN because the table/functions are not in the snapshots.

### B4. Where is `app_metadata.role` set?

**UNKNOWN in this repository.** `src/` only reads it (`src/lib/auth.ts:169,187`; `src/pages/admin/lib/admin-user.ts:14,26`; `src/lib/aal-guard.tsx:52`). No `app_metadata` or `updateUserById` write exists under `src/` or `supabase/` (repo-wide search found only reads and the RLS expressions at `RLS_POLICIES_SNAPSHOT.sql:70,102,214,222,249`).

Documentation says role is set via the Supabase Admin API, never client input (`Updated_Workflow/FinalWorkflow.md:107`). To settle it, inspect the Supabase project's auth users out of band; there is no repo code path.

---

## C. Deferred RLS readiness (`DEFERRED_tighten_messages_insert.sql`)

The deferred policy changes `genie_messages.messages_client_insert` to require `role = 'user'` plus conversation ownership (`DEFERRED_tighten_messages_insert.sql:52-65`). Its stated prerequisite is that the new Personal Genie frontend is deployed and the old browser chat no longer writes assistant rows (`:4-7,24-30`).

### C1. Does any browser code insert assistant messages?

**No.** `appendGenieMessage` is only called with `'user'`:
- `src/lib/client-journey.ts:469,472`.
- The type permits `'assistant'` (`src/lib/client-journey.ts:120`) and `genieService.ts:4`, but no call site uses it.
- `src/pages/client/genie/page.tsx:146` appends the assistant reply to React state only.
- `src/components/feature/genie/GenieChatPanel.tsx:46` does the same in local state.
- `src/pages/admin/chat/page.tsx:24,76` uses hardcoded/mock assistant content; no DB write.

### C2. Spanish / i18n paths

No i18n or Spanish-specific code writes `genie_messages`. The i18n layer is text-only (`src/i18n/local/...`); the only journey assistant-adjacent writes are still `appendGenieMessage(..., 'user', ...)`.

### C3. Verdict

The deferred tightening is **safe to apply once the Personal Genie frontend is confirmed live**, because no repository code depends on browser-authored assistant rows. The Edge Function writes assistant rows with the service role after ownership checks (`supabase/functions/personal-genie/index.ts:520-525`), which bypasses the client policy. If an older deployed frontend still contains assistant inserts, applying it early would break that old client — the file explicitly warns about this (`:4-7,24-30`).

---

## D. Intake link (`matters.intake_url`)

### D1. Every writer

`matters.intake_url` is written only through RPCs / the RLS-scoped UPDATE; no direct `.from('matters').update(...)` with `intake_url` exists.

1. `record_journey_stage(...)` — sets `intake_url` on `Genie Discovery`, auto-nulls on `Genie Received`, explicit null on `p_clear_intake_url` (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:795-814`). Called from `src/lib/admin-journey-actions.ts:577` and UI `JourneyActions.tsx:142-146,160`.
2. `clear_intake_url(...)` — sets `intake_url = NULL` (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:901-904`). Called from `admin-journey-actions.ts:619` / `JourneyActions.tsx:412`.
3. `correct_intake_url(...)` — replaces an existing link (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:985-988`). Called from `admin-journey-actions.ts:669` / `JourneyActions.tsx:167`.
4. Column GRANT allows authenticated UPDATE of `intake_url`, `intake_submitted_at`, `updated_at` (`PRIVILEGES_SNAPSHOT.sql:139`), so any future direct update is possible but none exists in code.

`intake_submitted_at` is written by `record_journey_stage` on `Genie Received` (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:809-812`) and by `mark_intake_submitted` (`:1022`). Client UI calls `markIntakeSubmitted` from `src/pages/client/MarkIntakeDone.tsx` (per `Updated_Workflow/OPENCODE_REVIEW_FINDINGS.md:162`).

### D2. Validation layers

- Browser: `validateIntakeUrl` enforces `https`, max length, and an exact-host allowlist from `VITE_CLIO_DRAFT_HOSTS` (`src/lib/intake-url.ts:15-45,104-113`). If the variable is unset, it degrades to https-only and logs a warning (`:36-45`; also flagged in `Updated_Workflow/OPENCODE_REVIEW_FINDINGS.md:192`).
- Database RPCs: enforce `^https://[^[:space:]]+$` (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:771-776,955-960`) plus the `matters_intake_url_https` CHECK (`ALL_TABLE.sql:442-447`).
- The host allowlist is **not** enforced server-side.

### D3. Stage semantics

- First send appends `Genie Discovery` and is the only action that creates that stage (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:973-983`; UI `JourneyActions.tsx:151-170`).
- Correction does not append a stage row (`:999-1001`).
- Recording `Genie Received` auto-clears the link and stamps `intake_submitted_at` (`:782-814`).

---

## E. Edge Function conventions

### E1. Structure

No `supabase/config.toml`, no `deno.json`/`deno.jsonc`, no import map anywhere (`Test-Path` all false). A root `deno.lock` exists. Each function is a single `index.ts` with inline imports.

Canonical pattern (both genie functions):
- `import { serve } from "https://deno.land/std@0.168.0/http/server.ts"`
- `import { createClient } from "npm:@supabase/supabase-js@2.57.4"`
- `serve(async (req) => { ... })`, CORS preflight, `OPTIONS` short-circuit.

### E2. CORS

- `ask-the-genie`: `ALLOWED_ORIGINS` (`supabase/functions/ask-the-genie/index.ts:18`).
- `personal-genie`: `PERSONAL_GENIE_ALLOWED_ORIGINS`, falling back to `ALLOWED_ORIGINS` (`supabase/functions/personal-genie/index.ts:90-92`).

### E3. `_shared` inventory and env names

`supabase/functions/_shared/`:
- `ai/provider.ts`, `ai/example-usage.ts`
- `genie/knowledge.ts`, `genie/prompt.ts`, `genie/routes.ts`
- `genie/kb/{account,company,faqs,navigation,payments,policies,pricing,products,purchase-flow,services,support}.ts`
- `genie/personal/{escalation,journey-knowledge,prompt,reply}.ts`

The knowledge base is hardcoded TypeScript, not a database table. `genie_knowledge_base` / `match_knowledge_base` / `update_kb_timestamp` exist only in SQL snapshots/docs (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:1224-1257`), with **zero** code references.

All `Deno.env.get` names in `supabase/functions/**`:

| Name | Where |
|---|---|
| `GEMINI_API_KEY` | `_shared/ai/provider.ts:97`; `ask-the-genie/index.ts:100`; `personal-genie/index.ts:171` |
| `GOOGLE_API_KEY` | `_shared/ai/provider.ts:97`; `ask-the-genie/index.ts:100`; `personal-genie/index.ts:172` |
| `GEMINI_MODEL` | `_shared/ai/provider.ts:98`; `ask-the-genie/index.ts:103`; `personal-genie/index.ts:175` |
| `GROQ_API_KEY` | `_shared/ai/provider.ts:134`; `ask-the-genie/index.ts:167,207` |
| `GROQ_MODEL` | `_shared/ai/provider.ts:135`; `ask-the-genie/index.ts:170` |
| `CLAUDE_API_KEY` | `_shared/ai/provider.ts:189` |
| `CLAUDE_MODEL` | `_shared/ai/provider.ts:190` |
| `AI_PROVIDER` | `_shared/ai/provider.ts:252` |
| `SUPABASE_URL` | `shopify-store-products/index.ts:37`; `personal-genie/index.ts:272` |
| `SUPABASE_ANON_KEY` | `shopify-store-products/index.ts:38`; `personal-genie/index.ts:273` |
| `SUPABASE_SERVICE_ROLE_KEY` | `personal-genie/index.ts:274` |
| `ShopifyDomain` | `shopify-store-products/index.ts:82` (mixed-case name as written) |
| `StorefrontAccessToken` | `shopify-store-products/index.ts:83` |
| `ALLOWED_ORIGINS` | `ask-the-genie/index.ts:18`; `personal-genie/index.ts:92` |
| `PERSONAL_GENIE_ALLOWED_ORIGINS` | `personal-genie/index.ts:91` |
| `PERSONAL_GENIE_GEMINI_API_KEY` | `personal-genie/index.ts:170` |

No secret values were read or printed.

### E4. Deploy conventions

No deploy script in `package.json` (`scripts` are only dev/build/preview/lint/type-check/test). Deployment is manual via Supabase CLI, documented as:
- `supabase secrets set GEMINI_API_KEY=… ALLOWED_ORIGINS=…` then `supabase functions deploy ask-the-genie` (`docs/AI_CHATBOT_IMPLEMENTATION_PLAN.md:170`; `docs/ask-the-genie/phase-5-testing-deployment.md:53-59`).
- `supabase functions deploy personal-genie`, with `--no-verify-jwt` only if the platform gateway rejects the anon key; the function verifies the token itself (`docs/personal-genie/TESTING.md:30-38`).

---

## F. Personal Genie structured data

### F1. What is persisted

`personal-genie` persists only:
- `genie_conversations` row (title, language, optional derived `matter_id`, status) — `supabase/functions/personal-genie/index.ts:401-405`.
- `genie_messages` rows for `user` and `assistant` roles — `:415-417,445-447,520-522`.
- Escalation state on the conversation (`status`, `escalation_reason`) — `:436-438,529-531`.

The model output is a JSON object `{ reply, escalate }`, validated by `PERSONAL_REPLY_SCHEMA` in JSON mode (`supabase/functions/_shared/genie/personal/reply.ts:22-38`). There is **no** tool/function calling and no structured domain object (no service/matter/stage update) written back to the database.

### F2. Matter selection

The function never accepts `matter_id` from the request (`supabase/functions/personal-genie/index.ts:389`). It queries the caller's visible `matters`, and if exactly one row is returned, attaches it to the new conversation (`:391-398`). Ownership/scoping is delegated to RLS and to `get_genie_context()` (`:322-331`). Context itself requires aal2: `get_genie_context()` filters on `auth.jwt() ->> 'aal' = 'aal2'` (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:1198`). If the context is missing, the function returns `no_access` (`:323-329`).

### F3. Where a structured write would plug in

The natural insertion point is after reply validation and before/after the assistant row insert, at `supabase/functions/personal-genie/index.ts:507-525`; escalation handling follows at `:527-541`. A structured answer could be persisted:
- via the service-role client already created at `:517-519`, or
- via a new RPC called with the user client, consistent with the existing `get_genie_context` pattern (`:322`).

Any new table must be added to `ALL_TABLE.sql`; any new policy must be added to the RLS snapshot, because the current snapshots are the only live-schema record.

---

## G. Vocabularies and documents

### G1. Attachment references

`attachment_url` / `attachment_name` / `attachment_type` are declared only in types (`src/lib/admin-journey-actions.ts:73-75`; `src/lib/client-journey.ts:89-91`) and exist in the schema (`ALL_TABLE.sql:487-489`). No code writes them, and there is no storage upload/download anywhere.

### G2. Enumerated vocabulary counts

| Vocabulary | Count | Source |
|---|---|---|
| `matters.service_tier` | **3** (`Standard`, `Mid-Tier`, `Concierge`) | CHECK `ALL_TABLE.sql:448-457`; mirrored in `src/pages/client/lib/session.ts:6` and `client-user.ts:14` |
| `matter_type` | **not enumerated** — free text, no CHECK | `ALL_TABLE.sql:418`; reconciliation default literal `'Purchased service'` (`src/lib/admin-journey-actions.ts:49`; `src/lib/client-journey.ts:39`) |
| Journey stages | **9** (`Genie Welcome`, `Genie Discovery`, `Genie Received`, `Genie Gold Review`, `Genie Follow-Up`, `Genie Workshop`, `Genie Final Check`, `Genie Portal`, `Wish Granted`) | `ALL_TABLE.sql:304-320` and `:156-172`; `src/lib/client-journey.ts:3-13`; RPC check `TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:747-751`; `get_genie_context` ordering `:1159-1162` |
| `journey_stages.status` | **3** (`current`, `completed`, `upcoming`) | `ALL_TABLE.sql:321-331` |
| `documents.status` | **4** (`not_started`, `in_progress`, `info_needed`, `prepared`) | `ALL_TABLE.sql:202-213` |
| `missing_information.status` | **4** (`pending`, `submitted`, `received`, `waived`) | `ALL_TABLE.sql:492-503` |
| `genie_conversations.status` | **3** (`open`, `closed`, `escalated`) | `ALL_TABLE.sql:244-250` |
| `genie_messages.role` | **2** (`user`, `assistant`) | `ALL_TABLE.sql:276-280` |
| `clients.preferred_language` | **2** (`en`, `es`) | `ALL_TABLE.sql:60-64` |
| `communications.type` | **4** (`email`, `phone`, `chat`, `callback`) | `ALL_TABLE.sql:112-123` |

`matter_type` values in production are UNKNOWN; a SQL `SELECT DISTINCT matter_type FROM matters` would settle it (not run here).

### G3. Documents model

`documents` holds metadata only: `id`, `matter_id`, `name`, `status`, `last_updated`, `created_at`, `updated_at` (`ALL_TABLE.sql:192-214`). There is no path, bucket, URL or storage object. Client reads join through `matters.client_id` (`RLS_POLICIES_SNAPSHOT.sql:107-116`), and the only app read is `src/lib/client-journey.ts:293`. `get_genie_context` also reads name/status (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:1179-1186`).

---

## SURPRISES

1. **Personal Genie requires AAL2 at the database function, not only in the UI.** `get_genie_context()` filters `coalesce(auth.jwt() ->> 'aal','aal1') = 'aal2'` (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:1198`). A client at aal1 gets `no_access` even though the `genie_messages` INSERT policy itself is not AAL2-gated (`RLS_POLICIES_SNAPSHOT.sql:160-170`). This is stricter than the “chat is not a privileged action” comment in `PRIVILEGES_SNAPSHOT.sql:154-155`.

2. **`is_staff_or_admin()` means “admin only”.** The header states staff and admin are the same (`RLS_POLICIES_SNAPSHOT.sql:17`). There is no distinct staff role in enforcement, so a `staff`-only user cannot pass `is_staff_mfa()` or `is_staff_or_admin()`; only `admin` does.

3. **Table/column drift:** `intake_submissions` is actively used by the cleanup/mark-done code but is absent from the live schema snapshot (`src/lib/intake-submissions.ts`; `ALL_TABLE.sql` has no such table). This is the highest-risk unknown in the data map.

4. **No code sets roles.** `app_metadata.role` is read in four places and written nowhere. Role assignment is entirely out-of-band (dashboard/Admin API), so the repo cannot prove who is an admin.

5. **Knowledge base is dead schema.** `genie_knowledge_base`, `match_knowledge_base`, and `update_kb_timestamp` exist in SQL only (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:1224-1257`) and are referenced by zero application lines. The live “KB” is hardcoded TypeScript under `_shared/genie/kb/`.

6. **The host allowlist is not enforced server-side.** `VITE_CLIO_DRAFT_HOSTS` is browser-only (`src/lib/intake-url.ts:28-45`); the RPCs accept any `https://` URL (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:771-776,955-960`). A direct API call bypasses the allowlist.

7. **`make_order_tracking` is invisible to all app roles.** It is revoked from `PUBLIC`, `anon`, and `authenticated` (`PRIVILEGES_SNAPSHOT.sql:168`), so only service-role/Make can touch it.

8. **No deploy automation.** There is no `supabase/config.toml`, no Deno config, and no deploy script; deploys are manual CLI commands in docs. Edge Functions pin `std@0.168.0` and `npm:@supabase/supabase-js@2.57.4` inline.

9. **The admin chat page is a mock.** `src/pages/admin/chat/page.tsx:24` ships hardcoded assistant text and only calls `askGenie` at `:69`; it does not read or write the admin conversation tables used by the other pages.

10. **`matters.intake_url` is auto-nulled on `Genie Received`.** This is deliberate (`TRIGGERS_AND_FUNCTIONS_SNAPSHOT.sql:782-808`) and must be preserved by any intake-link change.

---

## UNKNOWNs and what would settle them

| Unknown | How to settle |
|---|---|
| Does `intake_submissions` exist in production, and with what RLS? | Query `information_schema.tables` / `pg_policies` for `public.intake_submissions`; compare with `src/lib/intake-submissions.ts`. |
| What values does `matters.matter_type` actually contain? | `SELECT DISTINCT matter_type FROM public.matters;` |
| Where/how is `app_metadata.role` assigned? | Inspect Supabase Auth admin users or the out-of-band provisioning runbook; no repo code. |
| Are the deferred RLS changes already applied? | `SELECT with_check FROM pg_policies WHERE tablename='genie_messages' AND policyname='messages_client_insert';` — look for `role = 'user'`. |
| Is the old Personal Genie frontend still deployed anywhere? | Check the deployed build/commit against `src/pages/client/genie/page.tsx:125,146` (new) vs any build that calls `appendGenieMessage(..., 'assistant', ...)`. |
| Are `staff` / `communications` RLS-enabled with hidden policies? | Snapshot omits them; query `pg_policies` and `pg_class.relrowsecurity` for both tables. |
