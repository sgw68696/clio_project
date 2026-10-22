# Updated Genie Journey — Implementation Plan

**Source of truth:** `Updated_Workflow/GENIE_JOURNEY_UPDATED_FLOW.md`
**Stack:** React 19 + Vite + TS + Supabase (Postgres/Auth/Edge Functions/Deno) + Shopify Storefront API
**Build/verify:** `npm run lint`, `npm run type-check`, `npm run build` (no test runner exists in this repo)

---

## 0. Build status

| Phase | Scope | Status |
|-------|-------|--------|
| 0 | Status vocabulary, RLS, site-language capture | **Done** (RLS written, unapplied) |
| 1 | Admin journey workbench (stage writes) | **Done** |
| 2 | SendGrid `send-journey-email` Edge Function | **Deferred** — not built, by request |
| 3 | Client portal rewire + questionnaire deprecation | **Done** |
| 4 | Make.com spec, deployment config, docs drift | **Not started** |

The core decision changed during implementation: **the nine stage names _are_ the
status vocabulary.** There is no separate set of status keys
(`link_sent` / `form_submitted` / `document_generated`) — those are gone. Staff record a
stage name, `journey_stages.stage` stores that name, and the client timeline is derived
from the rows. See §3.

All nine stages are staff-recordable. The workbench writes through
`src/lib/admin-journey-actions.ts`:

| Export | Purpose |
|---|---|
| `loadAdminJourneyData()` | matters + clients + all `journey_stages` in one read |
| `recordStage()` | the single write path for any of the nine stages |
| `appendStageEvent()` | append-only event insert (used by `recordStage`, and reusable by Phase 2 email events) |
| `addMissingItem` / `resolveMissingItem` / `removeMissingItem` | `missing_information` follow-up items |
| `fetchAdminMissingItems()` | follow-up item read |

`recordStage` also writes the matter columns the timeline depends on:

- **`Genie Discovery`** is the one stage that refuses to save without a questionnaire URL; it also
  saves `matters.intake_url`. `STAGE_REQUIRES_LINK` lists the wider set of stages that presuppose
  that link (§3.3).
- **`Genie Received`** stamps `matters.intake_submitted_at`.
- **`Genie Portal`** refreshes `matters.updated_at`.

Because Phase 2 is deferred, the workbench records **stage only — it sends nothing**.

`npm run type-check` and `npm run build` pass. `npm run lint` fails on **two
pre-existing `react-refresh/only-export-components` warnings** in
`src/hooks/useCart.tsx` and `src/lib/auth-context.tsx` (the repo runs
`--max-warnings 0`). Both were verified present before this work and are untouched
by it; none of the new or changed files warn.

---

## 1. Locked decisions

| # | Decision | Consequence |
|---|----------|-------------|
| D1 | **Reuse the existing `journey_stages` table only.** No new table, no new column. | Rows in `journey_stages` (append-only event log). `journey_stages.stage` is free `TEXT`, so stage names need no migration. |
| D2 | **SendGrid** for staff-triggered emails — *provider chosen, implementation deferred.* | No Edge Function in this pass. `appendStageEvent` is shaped so Phase 2 can append an email event against the same stage without changing the UI. |
| D3 | **Deprecate the website-side questionnaire.** It lives in Clio Draft; the portal shows the link and tracks stages. | Removed `/client/intake-forms/*` routes + page code + nav. Client sees a "Complete your questionnaire" CTA pointing at `matters.intake_url`. |
| D4 | **Clio stays manual.** Staff build the questionnaire in Clio and paste the share link. | No Clio OAuth/webhook work. Step 1 (create Clio Contact/Matter) stays in Make.com. |
| D5 | **The nine stage names are the status vocabulary.** The client-facing journey page already describes the client in these terms, so the words the client reads are the words staff write. | `StageName` replaces the old status-key union. Latest row per stage drives the timeline. |
| D6 | **Two deployments, one language each.** English site and Spanish site are separate builds of the same codebase, distinguished by `VITE_SITE_LANGUAGE`. | Language is resolved at build time, not sniffed in the browser. Both the app and Make.com read the same source. |

**Consequence worth calling out:** Step 1 (Genie Welcome) and the Welcome email are owned by
**Make.com**, not this app (doc lines 13–18, 26). This plan covers Steps 2–9 in the app; Step 1
is specified in §6 (Make).

---

## 2. Gap analysis — doc requirement vs. today

| Doc requirement (source line) | Current state | Action |
|---|---|---|
| Genie ID travels with Shopify order; no email matching (line 17) | **Done.** `clients.genie_id`, `handle_new_user` trigger, `createGenieCart` gate + cart/line attributes. | Verify only. |
| Order carries the client's language (line 18, 30) | **Done.** `preferred_language` is written to the cart/line attributes alongside `genie_id`, so Make can read it from the order. | Verify only. |
| Make creates Clio Contact + Matter, saves client details (line 18) | **External** (Make). No code in repo. | Specify scenario (§6). |
| Welcome message / next steps content (line 26) | Content TBD (doc line 54). No email infra. | Out of app scope (Make). Track as open item. |
| Staff create questionnaire in Clio Draft, send link from admin portal (line 27) | `admin/intake-forms` was a **stub** — `handleSave` a no-op, footer said "link sending table not wired up yet." | **Done.** Record **`Genie Discovery`** → saves `matters.intake_url` + stage row. |
| Client opens link from portal, fills questionnaire (line 27) | Portal had a full multi-step questionnaire (`/client/intake-forms`). | **Deprecate** (D3). Portal shows the Clio link CTA. |
| Staff review in Clio, mark Received, send Form Submitted email one click (line 28) | Nothing. No email code at all. | Record **`Genie Received`** (done). Email deferred (Phase 2). |
| Gold Review; if missing, send Genie Follow-Up request (line 29) | `missing_information` table exists; nothing wrote it. | **Done:** `missing_information` rows + record **`Genie Follow-Up`**. Follow-up email deferred. |
| Workshop / Final Check (lines 30–31) | Not tracked. | **Done:** staff record **`Genie Workshop`** / **`Genie Final Check`** like any other stage. |
| Staff confirm documents; client emailed; status Document generated (line 32) | Nothing. | Record **`Genie Portal`** (done). Email deferred. |
| Supabase stores **only** the status; responses stay in Clio Draft (line 37) | Schema is stage-shaped already. | Keep. Do not persist questionnaire answers. |
| Client journey described in the nine stage names (lines 39–50) | No column stored them; `matters.intake_status` was `not_started/in_progress/completed`. | **Done (D5):** stage names are the status. See §3. |
| Bilingual (EN/ES) by client language (line 18, 30) | `clients.preferred_language` existed but was **never written** (trigger left default `'en'`); journey copy hardcoded English. | **Done (D6):** written at signup/login from `VITE_SITE_LANGUAGE`, plus full EN/ES journey copy. Prerequisite for correct email language. |
| One-click staff actions keep every message reviewed (line 49) | Nothing existed. | Workbench buttons are the gate; the email fn will re-check role. |

### Out of scope (per doc)
- **Ask the Genie AI Concierge** (line 50) — later phase.
- Intake question sets, EN/ES document templates, branding (doc line 54) — content dependencies, tracked in §9.

---

## 3. Data model (no table changes)

Per D1, everything rides on the existing `journey_stages` table.

### 3.1 Stage vocabulary (also the status vocabulary)

Stored in `journey_stages.stage` (free `TEXT`). Order is significant — progression is monotonic:

| # | `StageName` | Set by | Link required to record? | Side effect |
|---|---|---|---|---|
| 1 | `Genie Welcome` | Make.com (matter creation) | — | — |
| 2 | `Genie Discovery` | Staff | **Yes** | writes `matters.intake_url` |
| 3 | `Genie Received` | Staff (after reviewing in Clio) | — | writes `matters.intake_submitted_at` |
| 4 | `Genie Gold Review` | Staff | — | — |
| 5 | `Genie Follow-Up` | Staff | — | pairs with `missing_information` rows |
| 6 | `Genie Workshop` | Staff | — | — |
| 7 | `Genie Final Check` | Staff | — | — |
| 8 | `Genie Portal` | Staff | — | — |
| 9 | `Wish Granted` | Staff | — | later phase |

The vocabulary lives in `JOURNEY_STAGES` (`src/lib/data/journey.ts`) and is re-exported as
`JOURNEY_SEQUENCE`. `asStageName()` narrows an arbitrary DB string to a `StageName` or
`null`, so an unrecognised value is dropped rather than rendered as a broken step.

### 3.2 Row shape

```ts
{
  matter_id:  <matter uuid>,
  stage:      'Genie Discovery',   // the StageName — doubles as the status
  status:     'completed',         // rows are terminal events
  entered_at: now(),               // timestamp the doc asks for (line 37)
  updated_by: <staff auth uid>,    // "Set by" (lines 39–44)
  notes:      null,
  details:    {                    // free JSONB, no migration needed
    clio_link:     'https://…',    // Genie Discovery
    missing_items: ['ID', 'proof of address'],  // Genie Follow-Up (informational)
    provider_id:   'sg…',          // Phase 2 email events
    event:         'form_submitted_email'       // Phase 2 discriminator
  }
}
```

The log is **append-only**. The timeline and admin views take the **latest row per stage**
(by `entered_at`) via `latestPerStage`. This keeps full history for audit without a second table.

`STAGE_BADGE` supplies per-stage Tailwind classes for the admin and client timelines.

### 3.3 Timeline derivation (client-facing nine steps)

The client timeline is computed from the log, not read directly. Shared module `src/lib/journey-status.ts`:

```ts
export const JOURNEY_SEQUENCE: readonly StageName[];

export function asStageName(stage: string | null | undefined): StageName | null;
export function latestPerStage(rows: JourneyStageRow[]): Map<StageName, JourneyStageRow>;
export function furthestReached(latest: Map<StageName, JourneyStageRow>): StageName | null;
export function reachedCount(latest: Map<StageName, JourneyStageRow>): number;
export function recordableStages(latest: Map<StageName, JourneyStageRow>): StageName[];

export interface DeriveTimelineOptions {
  matterCreatedAt?: string | null;      // matters.created_at
  hasPendingMissingInfo?: boolean;
}
export interface TimelineStep {
  name: StageName;
  status: 'completed' | 'current' | 'upcoming';
  date?: string;      // only when a row exists for this stage
  implied?: boolean;  // passed only because a later stage was recorded
  awaitingInfo?: boolean;
}

export function deriveTimeline(
  rows: JourneyStageRow[] | null | undefined,
  options?: DeriveTimelineOptions,
): TimelineStep[];
export function currentTimelineStep(timeline: TimelineStep[]): TimelineStep | null;

export function needsQuestionnaire(latest: Map<StageName, JourneyStageRow>): boolean;
export function intakeStatusKey(
  latest: Map<StageName, JourneyStageRow>,
  hasPendingMissingInfo?: boolean,
): string;   // an i18n key, e.g. 'journey.intake.submitted'
export function clientNextStepKey(
  latest: Map<StageName, JourneyStageRow>,
  hasPendingMissingInfo?: boolean,
): string;   // an i18n key

export const PREPARATION_BAND: readonly StageName[];   // Gold Review, Follow-Up, Workshop, Final Check
export const STAGE_REQUIRES_LINK: readonly StageName[];// see below
export const STAGE_SLUG: Record<StageName, string>;
export const STAGE_BADGE: Record<StageName, string>;

// i18n key helpers
export function stageLabelKey(name: StageName): string;
export function stageDescriptionKey(name: StageName): string;
export function stageStaffHintKey(name: StageName): string;
```

`STAGE_REQUIRES_LINK` is every stage from `Genie Discovery` through `Genie Portal` — the steps
that presuppose the Clio link or reviewed material. The workbench prompts for the link rather
than letting staff record a step with nothing behind it.

Derivation rules:

| Stage | completed when | current when | date |
|---|---|---|---|
| Genie Welcome | always (matter exists) | — | `matters.created_at` |
| Genie Discovery | row present | otherwise | row `entered_at` |
| Genie Received | row present | otherwise | row `entered_at` |
| Genie Gold Review | row present | otherwise | row `entered_at` |
| Genie Follow-Up | row present | otherwise | row `entered_at` |
| Genie Workshop | row present | otherwise | row `entered_at` |
| Genie Final Check | row present | otherwise | row `entered_at` |
| Genie Portal | row present | otherwise | row `entered_at` |
| Wish Granted | row present | otherwise | row `entered_at` |

Two deliberate behaviours:

- **Implied steps.** If a later stage is recorded without the earlier ones (staff recorded
  `Genie Portal` first, or a historical matter predates this model), earlier steps are marked
  `completed` with `implied: true` and **no date**, rather than being shown as outstanding.
  Progression is monotonic — a matter cannot go back.
- **`awaitingInfo` is an annotation, not a state.** Pending `missing_information` rows set
  `awaitingInfo: true` on `Genie Follow-Up`; they do not move a step to a fourth status. The
  client sees "we're waiting on X" without the timeline lying about progress.

`PREPARATION_BAND` is **presentation-only**: it groups the four document-preparation stages
into one visual band on the client timeline (matching the doc's Step 5 copy). It does not
gate recording — all four are independently recordable.

### 3.4 Follow-Up (Step 4)

- Staff records **`Genie Follow-Up`** and adds one or more `missing_information` rows
  (`matter_id`, `item`, `status='pending'`). Table already existed; `useClientJourney` already
  surfaced it on the dashboard.
- Staff clicks **Send Follow-Up Request** → Phase 2 email fn, embedding the item list in
  `details.missing_items`.
- Client resolves items → staff sets `missing_information.status='received'`, which clears
  the dashboard's missing-item count and the timeline's `awaitingInfo` flag.
- `consumer_status.missing_items_count` is **not** written; the client dashboard derives from
  `missing_information` rows directly, so no trigger is required. Noted in §9.

### 3.5 `preferred_language` and site language

The signup trigger (`SUPABASE_EXISTING_SCHEMA.sql:211`) leaves `preferred_language` at its
`'en'` default, so it must be written explicitly.

Per D6 the language is a property of the **deployment**, not of the visitor's browser:

- `src/config/site.ts` exports `siteLanguage()`, which reads `import.meta.env.VITE_SITE_LANGUAGE`,
  validates it against `['en','es']`, and falls back to `'en'`.
- `src/i18n/index.ts` initialises i18next with that value. The previous hardcoded `lng: 'en'`
  and the `i18next-browser-languagedetector` import were removed — a Spanish client landing on
  the Spanish site must not be able to flip the UI to English via browser settings.
- Signup and client login call `savePreferredLanguage(siteLanguage())` after auth succeeds, so
  the client row agrees with what the visitor was actually looking at.
- `createGenieCart` writes `preferred_language` to the **cart and every line item** next to
  `genie_id`; `openShopifyProductWithGenie` adds it as a query parameter on the direct-product
  fallback. Make.com therefore reads the language **off the order** (§6) and confirms the
  client row.

`VITE_SITE_LANGUAGE` is declared in `vite-env.d.ts`. The two deployment pipelines must set it;
neither is configured in this repo (§9).

### 3.6 Schema / migration impact

- **No new tables, no new columns.** `clients.preferred_language` already exists
  (`SUPABASE_EXISTING_SCHEMA.sql:36`); `journey_stages.stage` is free text.
- `SUPABASE_RLS_JOURNEY.sql` — RLS is **not yet applied**. Reconcile against the live DB first
  (see §7).
- **Vocabulary guards.** The app narrows unknown stage values away, which means a typo would
  *silently vanish* from a client's timeline rather than erroring. `SUPABASE_RLS_JOURNEY.sql`
  section 8 therefore adds `CHECK` constraints on `journey_stages.stage` and
  `clients.preferred_language`. They are applied defensively: the script preflights existing
  rows and `RAISE WARNING` instead of failing if out-of-vocabulary data already exists. Run it
  separately from sections 1–7.
- **Existing data.** Any live `journey_stages` rows written under the old model (before this
  change) used the retired keys and will no longer resolve to a `StageName`. Backfill them to
  stage names, or archive the table, before go-live. Verify with the query in the SQL file's
  VERIFY block (item 6).
- `intake_submissions` and `SUPABASE_INTAKE_SUBMISSIONS.sql` become unused after D3. Left in
  place (harmless); writes stopped.

---

## 4. Phased work plan

### Phase 0 — Foundation (blocks everything: stage lib, RLS, language)

| # | File | Task |
|---|---|---|
| 0.1 | **done** `src/lib/journey-status.ts` | `JOURNEY_SEQUENCE`, `asStageName`, `latestPerStage`, `furthestReached`, `reachedCount`, `recordableStages`, `deriveTimeline`, `currentTimelineStep`, `clientNextStepKey`, `needsQuestionnaire`, `intakeStatusKey`, `PREPARATION_BAND`, `STAGE_REQUIRES_LINK`, `STAGE_SLUG`, `STAGE_BADGE`, and i18n helpers `stageLabelKey` / `stageDescriptionKey` / `stageStaffHintKey`. |
| 0.2 | **done, unapplied** `SUPABASE_RLS_JOURNEY.sql` | Enable RLS + policies per §7, plus the section 8 vocabulary guards. Helper fns `get_user_role()`, `is_staff_or_admin()`. **Reconcile with the live DB before applying** — the design SQL may be stale vs. the live schema (`clients.user_id` is the PK/FK, not `external_id`). Conversation tables deliberately untouched. |
| 0.3 | **done** `src/config/site.ts` + `src/i18n/index.ts` | `siteLanguage()` reads `VITE_SITE_LANGUAGE`, validates, falls back to `en`. i18next initialised from it; browser language detection removed. |
| 0.4 | **done** `src/pages/client/signup/page.tsx` + `src/pages/client/login/page.tsx` | After auth succeeds, call `savePreferredLanguage(siteLanguage())` to `UPDATE clients SET preferred_language`. RLS allows own-row update via `clients_update_own`. |
| 0.5 | **done** `src/lib/genie-checkout.ts` | `createGenieCart` adds `preferred_language` to the cart and every line attribute beside `genie_id`; `openShopifyProductWithGenie` adds it as a query param. |
| 0.6 | **done** `src/lib/client-journey.ts` | `JourneyStageRow` gains `updated_by`; `Matter` gains `intake_url` and `intake_submitted_at` (already in DB, absent from the TS interface). Added `savePreferredLanguage(language)` and `fetchJourneyStagesForMatters(matterIds)`. |
| 0.7 | **done** `src/hooks/useClientJourney.ts` | Returns the raw log (`journeyStages`, `statusLog`), `timeline`, `currentStep`, `nextStepKey`, `needsQuestionnaire`, and `missingInfo`. |
| 0.8 | **done** `vite-env.d.ts` | Declares `VITE_SITE_LANGUAGE` alongside the existing `__BASE_PATH__` / `__READDY_*` globals. |

**Done when:** a staff user can `INSERT` a `journey_stages` row via RLS; a client can `SELECT`
their own log; a signed-up client's `preferred_language` matches the deployment; `deriveTimeline`
returns the expected nine-step array for synthetic logs. Type-check + lint clean.

---

### Phase 1 — Admin Journey Workbench (stage writes, no email yet)

**Goal:** replace the `intake-forms` stub with a real, matter-keyed console where staff record
any of the nine stages. Email buttons arrive in Phase 2.

**Route/nav:** renamed `intake-forms` → `journey` (the surface is the whole journey, not just intake).

| # | File | Task |
|---|---|---|
| 1.1 | **done** `src/pages/admin/journey/page.tsx` | Matter list from live Supabase: `matters` inner-joined `clients` (name, email, `preferred_language`, service, tier, `intake_url`, `intake_submitted_at`, `created_at`) + all `journey_stages` for those matters via one `loadAdminJourneyData()` read. Status column badge = `STAGE_BADGE[furthestReached]`. Filter by any of the nine stages + free-text search. Dates formatted with the site locale. |
| 1.2 | **done** `src/pages/admin/journey/JourneyActions.tsx` | Per-matter panel driven by `recordableStages`. Every unreached stage is offered as a button with its `stageStaffHintKey` hint. `Genie Discovery` renders a URL input (pre-filled from `matters.intake_url`) and refuses to save without one. Missing-item add/resolve/remove inline. Phase 2 email buttons are **not rendered at all**. |
| 1.3 | **done** `src/pages/admin/journey/StatusHistory.tsx` | Read-only history of all `journey_stages` rows (stage label, timestamp, `updated_by`), so staff see who moved the matter and when. |
| 1.4 | **done** `src/lib/admin-journey-actions.ts` | `recordStage` is the single write path: updates the matter row (link / `intake_submitted_at` / `updated_at`) then appends the stage event. `appendStageEvent` is exported separately for Phase 2. Real `{ code, message }` errors surface to the UI. |
| 1.5 | **done** `src/router/config.tsx` | Added `AdminJourney`; replaced `{ path: "intake-forms" }` with `{ path: "journey" }`; removed the `ClientIntakeForms` / `ClientIntakeForm` imports and both `client/intake-forms` routes. |
| 1.6 | **done** `src/pages/admin/layout/Sidebar.tsx` | `{ to:'/admin/intake-forms', label:'Intake Links' }` → `{ to:'/admin/journey', label:'Journey' }`. |
| 1.7 | **done — deleted** `src/pages/admin/intake-forms/` | Stub superseded. |
| 1.8 | **not done** `src/pages/admin/clients/page.tsx` (mock) | Optional: point "Journey Tracking" at the workbench. Carried into Phase 4. |

**Done when:** staff can, on a real matter: save a Clio link → `Genie Discovery`; mark received
→ `Genie Received`; record any later stage; add/resolve missing items; the list and history
reflect each change live; the client portal reflects the derived timeline. RLS verified: a
**client** session cannot write `journey_stages`.

---

### Phase 2 — SendGrid email function — **DEFERRED, NOT BUILT**

**Goal (not implemented):** staff-triggered, reviewed, bilingual emails, recorded as events
against the stage they notify.

**Why this is now a clean add-on:** the log is stage-keyed, so an email is an *event on a
stage*, not a new stage. `appendStageEvent` already accepts the extra fields needed
(`details.provider_id`, `details.event`).

| # | File | Task |
|---|---|---|
| 2.1 | **deferred** `supabase/functions/send-journey-email/index.ts` | Deno Edge Function mirroring the CORS/auth/retry shape of `ask-the-genie` and its `ALLOWED_ORIGINS` secret. **Authorize:** `Authorization: Bearer <staff JWT>`, `auth.getUser(jwt)`, role ∈ `{staff,admin}` from **`app_metadata.role`** (matches code; the docs' `raw_user_meta_data` is wrong). **Input:** `{ matterId, kind: 'form_submitted'|'documents_ready'|'follow_up', missingItems?: string[] }`. Resolve matter → client (`email`, `preferred_language`, `first_name`, service). Select template by `kind` + language. Send via `POST api.sendgrid.com/v3/mail/send`. **On success only:** `appendStageEvent` for the matching stage with `details.provider_id`, plus a `communications` log row. **On failure:** return non-2xx, write nothing. |
| 2.2 | duplicate-send guard | Refuse if an event of that `kind` already exists for the matter unless `force: true`. Prevents double-clicks (doc: "reviewed before it reaches a client," line 49). |
| 2.3 | **partially done** `src/lib/admin-journey-actions.ts` | The stage and missing-item writes are built. For Phase 2, the email buttons become thin wrappers around the function; `JourneyActions.tsx` stays presentational. |
| 2.4 | **partially done** `src/pages/admin/journey/JourneyActions.tsx` | All nine stage buttons + missing-item actions are done. The three *email* buttons are not in the UI. |
| 2.5 | **deferred** secrets | `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`, `SENDGRID_FROM_NAME`, and `SENDGRID_TEMPLATE_{FORM_SUBMITTED,DOCUMENTS_READY,FOLLOW_UP}_{EN,ES}`. Set via `supabase secrets set`; never in `.env`/repo. |

**Done when:** a staff click on a real (SendGrid sandbox) matter sends the correct EN or ES email
based on `preferred_language`, an event row appears with the provider id, `communications` gets a
log row, and a forced failure leaves the log untouched. A **client** token is rejected.

---

### Phase 3 — Client portal rewire + deprecate the website questionnaire

| # | File | Task |
|---|---|---|
| 3.1 | **done** `src/router/config.tsx` | Removed `{ path:'intake-forms' }` and `{ path:'intake-forms/:code' }` and the related imports. |
| 3.2 | **done — deleted** `src/pages/client/intake-forms/` | `page.tsx`, `form/page.tsx`, `data.ts`, `helpers.ts`, `types.ts`, `FieldInput.tsx`. |
| 3.3 | **done** `src/pages/client/layout/Sidebar.tsx` | Removed the "Intake Forms" nav item. |
| 3.4 | **done** `src/pages/client/journey/page.tsx` | Uses `deriveTimeline`; renders the `PREPARATION_BAND` grouping and the `awaitingInfo` note. All copy from i18n. |
| 3.5 | **done** `src/pages/client/dashboard/page.tsx` | Derives intake state from the log via `intakeStatusKey` / `needsQuestionnaire`; shows the **"Complete your questionnaire in Clio"** CTA when `Genie Discovery` is recorded and `Genie Portal` is not. Opens `activeMatter.intake_url` (external, new tab); hidden if null. |
| 3.6 | **done** `src/pages/client/documents/page.tsx` | `Genie Portal` in the log means documents are ready; surfaces the Clio client-portal link. |
| 3.7 | **done** `src/i18n/local/{en,es}/journey.ts` | Flat key→string maps for all client journey/dashboard/documents copy + stage descriptions. **Prefixed** (`journey.*`) because `src/i18n/local/index.ts` merges every module into one `translation` object per language. |
| 3.8 | **done** `src/i18n/local/{en,es}/adminJourney.ts` | Admin workbench labels/buttons/stage names/staff hints (prefix `adminJourney.*`). |

**Done when:** with no `/client/intake-forms` route, a client who purchased sees a working Clio-link
CTA once staff record `Genie Discovery`; their timeline advances as staff record stages; the portal
renders in EN and ES.

**Verified so far:** `type-check` and `build` pass; the two `lint` warnings are pre-existing and in
untouched files (§8). The behavioural half is **unverified** — it needs the manual matrix in §8, which
is gated on applying `SUPABASE_RLS_JOURNEY.sql`.

---

### Phase 4 — Make.com spec, deployment config, docs

| # | Task |
|---|---|
| 4.1 | Author the Make.com **Step 1** scenario spec into `doc/PLATFORM_CHANGES_REQUIRED.md`, including reading `preferred_language` from the order attributes and writing it to `clients`. External — no code in this repo. |
| 4.2 | Configure both deployment pipelines with `VITE_SITE_LANGUAGE` (`en` for the English site, `es` for the Spanish one). Without this, both sites silently fall back to English. |
| 4.3 | Verify the Make path end-to-end on a sandbox order: `genie_id` **and** `preferred_language` on the order → `clients` matched → Clio Contact/Matter created → `clio_matter_id`/`clio_grow_id` written back. The workbench needs a real `matters` row. |
| 4.4 | Backfill or archive any pre-existing `journey_stages` rows using the retired status keys (§3.6), then apply the vocabulary guards. |
| 4.5 | Fix the docs-vs-code auth drift called out in Phase 0.2: docs say `raw_user_meta_data` + httpOnly cookies; code uses `app_metadata.role` + localStorage. Update `docs/milestone-1/03-auth-authorization-model.md`. |
| 4.6 | Run the full verification matrix (§8). |
| 4.7 | Optional: wire `/admin/clients` (mock) and the admin dashboard to the real stage data. |

---

## 5. File manifest

**New**
- `src/lib/journey-status.ts` — stage vocabulary, timeline derivation, action gating
- `src/lib/admin-journey-actions.ts` — stage writes + missing-item actions
- `src/config/site.ts` — build-time site language resolver
- `src/pages/admin/journey/page.tsx` — workbench list
- `src/pages/admin/journey/JourneyActions.tsx` — stage recording panel
- `src/pages/admin/journey/StatusHistory.tsx` — per-matter history
- `SUPABASE_RLS_JOURNEY.sql` — RLS policies + vocabulary guards. **Written, not applied.**
- `src/i18n/local/{en,es}/journey.ts`, `src/i18n/local/{en,es}/adminJourney.ts`
- `supabase/functions/send-journey-email/index.ts` — **deferred, not created**
- `.env.example` — **deferred**

**Modified**
- `src/router/config.tsx` — add `admin/journey`; remove `client/intake-forms` (+`:code`)
- `src/pages/admin/layout/Sidebar.tsx` — nav → Journey
- `src/pages/client/layout/Sidebar.tsx` — drop "Intake Forms"
- `src/lib/client-journey.ts` — stage-log fetch, widened `Matter`, `savePreferredLanguage`
- `src/hooks/useClientJourney.ts` — stage log + derived timeline
- `src/pages/client/journey/page.tsx` — `deriveTimeline` + i18n
- `src/pages/client/dashboard/page.tsx` — derived intake state + Clio CTA + i18n
- `src/pages/client/documents/page.tsx` — `Genie Portal` documents state + i18n
- `src/pages/client/signup/page.tsx`, `src/pages/client/login/page.tsx` — persist `preferred_language`
- `src/lib/genie-checkout.ts` — carry `preferred_language` on the order
- `src/i18n/index.ts` — initialise from `siteLanguage()`, drop browser detection
- `vite-env.d.ts` — declare `VITE_SITE_LANGUAGE`
- `doc/PLATFORM_CHANGES_REQUIRED.md` — Make spec — **not done** (Phase 4.1)

The new i18n modules needed **no registration** — `src/i18n/local/index.ts:1` does
`import.meta.glob('./*/*.ts', { eager: true })`.

**Deleted**
- `src/pages/client/intake-forms/` (whole dir)
- `src/pages/admin/intake-forms/` (whole dir)

---

## 6. External / non-app work

### Make.com — Step 1 (Genie Welcome), doc lines 13–18
Single scenario, no code in this repo:
1. Trigger: Shopify `orders/paid`.
2. Read the order's **cart/line attributes**: `genie_id` and `preferred_language`, both set by
   `createGenieCart` (`src/lib/genie-checkout.ts`).
3. Supabase: `UPDATE clients SET shopify_email, shopify_customer_id, first_name, last_name,
   phone, preferred_language WHERE genie_id = <value>`. Reading the language off the order and
   writing it back means Make **confirms** what the app recorded at signup; the two agree because
   both read the same deployment flag.
4. Clio: create Contact + Matter; write `clio_matter_id` / `clio_grow_id` back to `matters`.
5. (Optional) Insert a `Genie Welcome` stage row. Until Welcome copy exists, the workbench shows
   the matter at "Welcome reached, awaiting link" — Welcome completes on matter creation (§3.3).

### SendGrid dynamic templates
Six templates: `{form_submitted, documents_ready, follow_up} × {en, es}`. Variables:
`first_name`, `service_name`, `matter_number`, and for follow-up `missing_items[]`. Content is a
content-team deliverable (§9).

---

## 7. Security & RLS detail

`SUPABASE_RLS_JOURNEY.sql` is written but **not applied**; reconcile against the live DB first
(the design SQL looks clients up by `external_id`, but the live PK/FK is `clients.user_id`).

| Table | client (own) | staff / admin |
|---|---|---|
| `journey_stages` | SELECT (via own `matters.client_id`) | SELECT/INSERT/UPDATE/DELETE all |
| `matters` | SELECT own | SELECT/UPDATE all (staff sets `intake_url`, `intake_submitted_at`) |
| `missing_information` | SELECT own | SELECT/INSERT/UPDATE all |
| `clients` | SELECT own; UPDATE own row (`clients_update_own`) | SELECT/UPDATE all |
| `communications` | SELECT own | SELECT/INSERT all |
| `documents` | SELECT own | SELECT/UPDATE all |

`clients_update_own` grants a client UPDATE on their **whole** row — Postgres RLS cannot restrict
to a column list. This is accepted because a client can only ever affect their own record, and it
is what lets the signup/login flow write `preferred_language`.

Defense in depth: a client can never write a stage row (the recording buttons are staff-only), and
the Phase 2 email function will **re-check** the role from the JWT even though RLS would already
block a non-staff write — because the function uses the service-role key to insert the event after
a successful send.

---

## 8. Verification

There is **no test runner** in this repo, so verification is: build gates + a manual end-to-end
matrix, plus an RLS-isolation spot check.

**Build gates:** `npm run lint` · `npm run type-check` · `npm run build`.

| Gate | Result |
|---|---|
| `npm run type-check` | **Pass** |
| `npm run build` | **Pass** — 1817 modules, ~4.1s |
| `npm run lint` | **Fails on 2 pre-existing warnings** — `react-refresh/only-export-components` in `src/hooks/useCart.tsx:124` and `src/lib/auth-context.tsx:289`. Confirmed present on a clean baseline at the same lines. Repo runs `--max-warnings 0`, so any warning is fatal. Not caused by this work; none of the new/changed files warn. Fixing them means splitting non-component exports out of those two files — unrelated cleanup, do it deliberately. |

**Manual matrix — one matter, on each site language.** Build with `VITE_SITE_LANGUAGE=en`, run the
left column, then repeat with `es` and confirm the portal and admin render translated.

| Action (admin workbench) | Expected `journey_stages` row | Expected client portal | Email |
|---|---|---|---|
| Record `Genie Discovery` (with Clio link) | `Genie Discovery` (+`intake_url`) | Welcome ✓, Discovery ✓, Received **current**, Clio CTA visible | — (Phase 2) |
| Record `Genie Received` | `Genie Received` (+`intake_submitted_at`) | Received ✓, Gold Review **current**, CTA hidden | — (Phase 2) |
| Add missing item + record `Genie Follow-Up` | `Genie Follow-Up` (+`missing_information` row) | Follow-Up ✓ w/ "waiting on" note | — (Phase 2) |
| Resolve the missing item | (none) | `awaitingInfo` note clears | — |
| Record `Genie Gold Review` / `Genie Workshop` / `Genie Final Check` | one row each | each flips ✓ in turn; preparation band fills in | — (Phase 2) |
| Record `Genie Portal` | `Genie Portal` | Portal ✓; documents page shows Clio link | — (Phase 2) |
| Record `Wish Granted` | `Wish Granted` | final step ✓ | — (Phase 2) |

Three rules to confirm by hand, because they are the subtlest parts of the derivation and have no
tests:
- **Out-of-order recording implies, it does not reset.** Recording `Genie Portal` with no earlier
  rows must show Welcome…Final Check as completed with **no dates** (`implied`), not as outstanding.
  Progression is monotonic.
- **Implied steps are dated only when actually recorded.** A step has a date iff a row exists for
  it; `matters.created_at` dates Welcome.
- **Zero rows is a valid state.** A brand-new matter must show Welcome ✓ and `Genie Discovery`
  current — never a blank or all-upcoming timeline.

**RLS isolation spot check (blocked until `SUPABASE_RLS_JOURNEY.sql` is reviewed and applied):**
with a **client** session, `INSERT journey_stages` and `UPDATE matters` are rejected; with a
**staff** session they succeed. A client may `UPDATE clients SET preferred_language` on their own
row. With a **client** token, a direct `POST send-journey-email` is rejected (Phase 2).

**Recommend (not in scope now):** adopt Vitest and unit-test `deriveTimeline` against the §3.3
table — it is pure logic and the highest-value thing to cover, since the whole client timeline
depends on it.

---

## 9. Open items, risks, follow-ups

**Content dependencies (block final emails; not code):**
- Welcome message + "what to gather" copy (doc lines 26, 54) — Make-owned.
- Intake question sets per document (doc line 54) — a Clio-side content task.
- EN/ES document templates + company branding (doc lines 30, 54).

**Deployment configuration (blocking, not code):**
- `VITE_SITE_LANGUAGE` must be set on both deployment pipelines (§4.2). Unset, both sites are
  English — a silent failure, so verify at deploy time rather than assuming.
- The `preferred_language` check constraint (§3.6) will refuse anything outside `en`/`es`; confirm
  no historical rows use another value before enabling it.

**Design gaps to confirm with the business:**
1. The source flow's status table (lines 39–44) predates the nine-stage model. D5 supersedes it
   deliberately, on the grounds that the client journey page is already written in stage names. If
   ops needs a status that is *not* a client milestone (e.g. "form submitted email sent"), it
   should be modelled as a `details.event` on a stage, not as a new stage.
2. `Wish Granted` is recordable now, but the source doc places Step 8 later (line 50). Confirm
   whether staff should ever record it from this screen.
3. Monotonic progression means a mis-clicked stage cannot be walked back from the UI — staff would
   need SQL. Confirm whether an admin "reopen stage" affordance is wanted.

**Follow-ups (not blockers):**
- `intake_submissions` table + `SUPABASE_INTAKE_SUBMISSIONS.sql` now unused (D3) — decide whether
  to drop in a cleanup.
- `consumer_status.missing_items_count` stays 0; the client derives from `missing_information`.
- `/admin/clients` and the admin dashboard are still mock data.
- `i18next-browser-languagedetector` is still in `package.json` but no longer imported — remove it
  once nothing else depends on it.

**Risks:**
- **RLS is the gating risk.** If the live DB's policies don't permit staff writes, every stage
  button silently fails. Apply and smoke-test a staff insert before relying on the workbench.
- **Existing stage rows may not survive the model change.** Old-key rows are dropped by
  `asStageName` and vanish from the client timeline rather than erroring. Backfill first (§4.4).
- **The workbench depends on Make having created the `matters` row** (Step 1). If Make isn't live,
  test on a manually seeded matter.
- **Two deployments double the surface.** EN and ES are separate builds, so a fix must ship twice;
  a forgotten `VITE_SITE_LANGUAGE` on the Spanish pipeline produces a fully English site that
  still builds cleanly.
