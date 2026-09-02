# M1 — Data Classification & Trust Layer Document

> **Milestone 1, Deliverable 1** — Define which data lives where, what can leave each system, and what is never sent to the AI provider.

---

## 1. Three-Layer Trust Architecture

Every piece of data in the Ask the Genie system belongs to exactly one trust layer. The rules below are non-negotiable — they define what each system stores, who can access it, and whether the AI provider ever sees it.

### Layer 1: Clio — System of Record

Clio remains the authoritative source for all legal matter data. Nothing in Supabase or the AI provider replaces or duplicates Clio's role as the legal system of record.

| Data Element | Stored in Clio | Sent to Supabase | Sent to AI Provider | Notes |
|---|---|---|---|---|
| Full legal documents (petitions, agreements, filings) | ✅ | ❌ | ❌ | Never leave Clio |
| Client intake forms (SSN, DOB, financial details) | ✅ | ❌ | ❌ | Sensitive PII — Clio portal only |
| Attorney-client communications | ✅ | ❌ | ❌ | Privileged — never duplicated |
| Court filing receipts / case numbers | ✅ | ⚠️ Minimized | ❌ | Case reference ID only in Supabase |
| Matter status (open, in prep, filed, closed) | ✅ | ✅ Synced | ✅ Summary | Status enum — not full matter notes |
| Matter type (divorce, eviction, etc.) | ✅ | ✅ Synced | ✅ Yes | Used for journey context |
| Client name & email | ✅ | ✅ Synced | ⚠️ Only when relevant | Minimized per query |
| Service tier purchased | ✅ | ✅ Synced | ✅ Yes | Determines journey variant |

### Layer 2: Supabase — Controlled Genie Data Layer

Supabase stores only what the Genie needs for journey tracking, conversation management, and the Personal Genie's context engine. It is a **subset** of Clio data — never a superset.

| Data Element | Stored in Supabase | Sent to AI Provider | Notes |
|---|---|---|---|
| Client profile (name, email, language preference) | ✅ | ⚠️ Only relevant fields | Minimized per query |
| Matter reference (ID, type, status, service tier) | ✅ | ✅ Yes | Core journey context |
| Journey stage & milestones | ✅ | ✅ Yes | Current stage + next steps |
| Missing information items | ✅ | ✅ Yes | For proactive Genie prompts |
| Communication summaries (not full content) | ✅ | ⚠️ Summaries only | Full content stays in Supabase |
| Conversation history (Genie chats) | ✅ | ❌ Never raw | Only summarized for escalation |
| Escalation records | ✅ | ❌ | Staff-only via dashboard |
| Tasks (Care Team) | ✅ | ❌ | Staff/Admin only |
| Knowledge base (FAQ, procedures) | ✅ | ✅ Yes | Public — same for all clients |
| AI prompts (versioned) | ✅ | ✅ System prompt | Staff/Admin editable |
| Conversation embeddings (for search) | ✅ | ❌ | Vector DB — internal use only |

### Layer 3: AI Provider — Limited Processing Layer

The AI provider (Gemini in dev, Claude in production) receives only a **context window** — a small, query-specific slice of information. It never receives:

- Full client records
- Legal documents or filings
- Financial details (SSN, DOB, bank info)
- Conversation history dumps
- Other clients' data
- System prompts or internal architecture details

**What the AI provider DOES receive per request:**

| Data Element | Included in AI Context | Max Size | Notes |
|---|---|---|---|
| Current system prompt | ✅ | ~3,000 chars | Persona + rules + KB context |
| Retrieved KB chunks (RAG) | ✅ | ~2,000 chars | Top 3-5 relevant FAQ/procedure chunks |
| User's current message | ✅ | 1,000 chars | Max message length enforced |
| Chat history (last N messages) | ✅ | ~3,000 chars | Max 10 messages, 1,000 chars each |
| Client's current journey stage | ⚠️ Personal Genie only | ~200 chars | Stage name + next step + milestones |
| Client's matter type | ⚠️ Personal Genie only | ~50 chars | e.g., "divorce" |
| Client's first name | ⚠️ Personal Genie only | ~30 chars | For personalization |
| **Total max context per request** | | **~9,250 chars** | Hard cap enforced in Edge Function |

---

## 2. Data Sensitivity Classification

Every data element is classified into one of four sensitivity tiers:

| Tier | Label | Examples | Storage Rules | AI Provider Rules |
|---|---|---|---|---|
| **T1 — Restricted** | Never leave Clio | SSN, DOB, financial records, legal documents, court filings, full intake forms | Clio only. Encrypted at rest. No sync to Supabase. | **NEVER** sent to AI provider. Period. |
| **T2 — Confidential** | Synced to Supabase, minimized for AI | Client name, email, matter details, journey status, communication summaries | Supabase with RLS. Encrypted in transit (TLS). | **Only when relevant** to the current query. Truncated. Never full record. |
| **T3 — Internal** | Supabase only, staff-access | Escalation records, tasks, internal notes, full conversation logs | Supabase with RLS (staff/admin only). | **NEVER** sent to AI provider. |
| **T4 — Public** | Shared freely | KB content, service info, pricing, policies, route whitelist | Supabase (readable by anon key for KB search). | **Yes** — this is the grounding knowledge. |

---

## 3. Data Minimization Rules

The Personal Genie must follow strict data minimization — it never receives the entire client record. The rules:

### Rule 1: Query-Only Context
The AI receives only the data needed to answer the **specific question asked**. If a client asks "What's next in my process?" the AI gets their current stage and next step — not their entire matter history.

### Rule 2: Field-Level Selection
When building the AI context, the Edge Function selects specific fields, not whole records:

```typescript
// CORRECT — field-level selection
const context = {
  firstName: client.first_name,
  matterType: matter.matter_type,
  currentStage: currentStage.stage,
  nextStep: currentStage.next_step,
  milestonesPending: pendingMilestones.map(m => m.title),
};

// WRONG — full record dump
const context = { ...client, ...matter, ...allStages, ...allMilestones };
```

### Rule 3: Conversation History Limits
- Max 10 messages in context window
- Max 1,000 characters per message
- Messages older than the current session are summarized, not forwarded raw

### Rule 4: No Cross-Client Data
At no point does the AI context contain data from Client A when Client B is asking a question. This is enforced at the database level (RLS) and the application level (context builder).

### Rule 5: No Sensitive PII in AI Context
The following are **never** included in any AI context, even for the correct client:
- Social Security numbers
- Dates of birth
- Bank account or credit card numbers
- Full addresses (city/state OK for journey context)
- Case numbers (internal reference IDs only)

---

## 4. Data Retention Rules

| Data Type | Retention Period | Deletion Method | Notes |
|---|---|---|---|
| Conversation history (Genie chats) | 90 days | Auto-purge via scheduled Edge Function | Configurable — confirm with legal team |
| Escalation records | 1 year | Manual review + delete | For quality assurance |
| Journey tracking data | Duration of matter + 1 year | Archive then delete | Matches Clio matter lifecycle |
| Knowledge base | Indefinite | Manual update | Public content — no PII |
| AI prompts (versioned) | Indefinite | Manual cleanup | Configuration data |
| Auth sessions | 7 days (default) | Supabase auto-expires | Configurable per role |
| Audit logs | 1 year | Auto-purge | For security review |

**⚠️ ACTION REQUIRED:** Confirm retention periods with your privacy/legal team before M4 (Security Checkpoint 1).

---

## 5. Encryption & Transmission Rules

| Layer | In Transit | At Rest |
|---|---|---|
| Browser → Supabase | TLS 1.2+ (HTTPS) | N/A |
| Supabase → AI Provider | TLS 1.2+ (HTTPS) | N/A (stateless processing) |
| Supabase Database | TLS (internal) | Supabase-managed encryption |
| Supabase → Clio (via Make.com) | TLS 1.2+ (HTTPS) | N/A |
| Supabase → Shopify (storefront) | TLS 1.2+ (HTTPS) | N/A |

---

## 6. Sign-Off Checklist

Before proceeding to M2, the following must be reviewed and approved:

- [ ] This data classification document reviewed by stakeholder
- [ ] T1 (Restricted) data elements confirmed — nothing accidentally synced to Supabase
- [ ] T2 (Confidential) data elements confirmed — minimization rules accepted
- [ ] T3 (Internal) data elements confirmed — staff-only access validated
- [ ] T4 (Public) data elements confirmed — KB content approved for AI grounding
- [ ] Data retention periods confirmed with legal/privacy team
- [ ] AI context size limits approved (9,250 chars per request)
- [ ] Cross-client isolation requirement confirmed as non-negotiable
- [ ] Sensitive PII exclusion list confirmed (no SSN, DOB, financials in AI context)

---

**Document Status:** Draft — Pending Stakeholder Review
**Owner:** Engineering Lead
**Review By:** End of Week 1
