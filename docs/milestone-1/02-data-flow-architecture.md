# M1 — Data Flow Architecture: Clio → Supabase → AI Provider

> **Milestone 1, Deliverable 2** — Define the approved data flow, identifying which information can leave Clio and which must remain exclusively in Clio.

---

## 1. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  EN Website   │  │  ES Website   │  │  Genie Chat Widget   │  │
│  │  (React/Vite) │  │  (React/Vite) │  │  (6 components)      │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │              │
│         └─────────────────┼──────────────────────┘              │
│                           │ fetch() + anon key                  │
└───────────────────────────┼─────────────────────────────────────┘
                            │
                            ▼
┌───────────────────────────────────────────────────────────────┐
│                     SUPABASE PROJECT                           │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │                   Edge Functions                         │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │  │
│  │  │ ask-the-genie │  │ auth-handler │  │ shopify-store │  │  │
│  │  │ (AI chat)     │  │ (login/signup)│  │ (products)   │  │  │
│  │  └──────┬───────┘  └──────────────┘  └──────────────┘  │  │
│  │         │                                                │  │
│  │  ┌──────┴───────────────────────────────────────────┐   │  │
│  │  │              _shared/ modules                     │   │  │
│  │  │  ai/provider.ts  genie/prompt.ts  logger.ts      │   │  │
│  │  │  auth/middleware.ts  secrets.ts  rate-limit.ts    │   │  │
│  │  └──────────────────────┬───────────────────────────┘   │  │
│  │                         │                                │  │
│  │  ┌──────────────────────┴───────────────────────────┐   │  │
│  │  │              Postgres Database                    │   │  │
│  │  │  genie_knowledge_base  (pgvector)                │   │  │
│  │  │  genie_conversations / genie_messages             │   │  │
│  │  │  genie_escalations                               │   │  │
│  │  │  clients / matters / journey_stages / milestones  │   │  │
│  │  │  tasks / communications / missing_information     │   │  │
│  │  │  ai_prompts                                      │   │  │
│  │  │  ──── Row Level Security on ALL tables ────      │   │  │
│  │  └──────────────────────────────────────────────────┘   │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                               │
│  ┌─────────────────────┐  ┌──────────────────────────────┐   │
│  │  Supabase Auth       │  │  Supabase Secrets             │   │
│  │  (JWT tokens,        │  │  GEMINI_API_KEY               │   │
│  │   sessions, roles)   │  │  GROQ_API_KEY                 │   │
│  │                      │  │  CLIO_API_KEY (future)        │   │
│  └─────────────────────┘  └──────────────────────────────┘   │
└───────────────┬──────────────────────────┬─────────────────────┘
                │                          │
                ▼                          ▼
┌───────────────────────┐  ┌───────────────────────────────┐
│    AI PROVIDER         │  │     MAKE.COM AUTOMATIONS       │
│  ┌─────────────────┐  │  │  ┌─────────────────────────┐  │
│  │ Gemini 2.5 Flash │  │  │  │ Clio → Supabase sync    │  │
│  │ (dev environment)│  │  │  │ Shopify → Supabase sync │  │
│  └─────────────────┘  │  │  │ HubSpot → Supabase sync │  │
│  ┌─────────────────┐  │  │  │ Escalation → Clio task  │  │
│  │ Claude Haiku 4   │  │  │  └─────────────────────────┘  │
│  │ (production)     │  │  │                                │
│  └─────────────────┘  │  │                                │
│                        │  │                                │
│  Receives ONLY:        │  │  Syncs ONLY:                   │
│  - System prompt       │  │  - Matter status               │
│  - RAG KB chunks       │  │  - Journey milestones          │
│  - User message        │  │  - Client name/email           │
│  - Minimized context   │  │  - Service tier                │
│                        │  │  - Matter type                 │
│  NEVER receives:       │  │                                │
│  - Full client record  │  │  NEVER syncs:                  │
│  - Legal documents     │  │  - Legal documents             │
│  - Financial data      │  │  - Intake forms                │
│  - Other clients' data │  │  - Financial data              │
│                        │  │  - Court filings               │
└───────────────────────┘  └───────────────────────────────┘
                │                          │
                ▼                          ▼
┌───────────────────────┐  ┌───────────────────────────────┐
│       CLIO             │  │       SHOPIFY                  │
│  System of Record      │  │  Commerce Platform             │
│  - Legal documents     │  │  - Product catalog             │
│  - Client intake       │  │  - Cart / checkout             │
│  - Matter management   │  │  - Order history               │
│  - Court filings       │  │  - Payment processing          │
│  - Sensitive PII       │  │                                │
│                        │  │                                │
│  Source of truth for:  │  │  Source of truth for:          │
│  - Client identity     │  │  - Product catalog             │
│  - Matter details      │  │  - Pricing                     │
│  - Document status     │  │  - Orders                      │
│  - Court deadlines     │  │  - Payments                    │
└───────────────────────┘  └───────────────────────────────┘
```

---

## 2. Data Flow Paths

### Flow 1: Public Chat (No Auth)

```
Client visits website
  → Types question in Genie widget
  → Frontend sends POST /functions/v1/ask-the-genie { messages }
  → Edge Function:
      1. Rate limit check (IP-based)
      2. Input validation (max 10 messages, 1000 chars each)
      3. Build system prompt (persona + rules + KB context)
      4. Retrieve relevant KB chunks via pgvector search
      5. Call AI provider with minimized context
      6. Return reply to frontend
  → No client data involved — T4 (Public) only
```

**Data touched:** Public KB content only
**AI receives:** System prompt + KB chunks + user message + chat history
**Client data:** None

### Flow 2: Personal Genie (Authenticated)

```
Client logs in via Supabase Auth
  → JWT token stored in httpOnly cookie
  → Types question in Genie widget
  → Frontend sends POST /functions/v1/ask-the-genie 
      { messages, auth_token }
  → Edge Function:
      1. Authenticate JWT → extract user_id, role
      2. Look up client_id from auth.users
      3. Verify client can only access own data (RLS)
      4. Fetch MINIMIZED context:
         - client.first_name
         - matter.matter_type
         - current_journey_stage
         - pending_milestones (titles only)
         - missing_information items
      5. Build system prompt + retrieve KB chunks
      6. Assemble context window (hard cap: 9,250 chars)
      7. Call AI provider with minimized context
      8. Log interaction (client_id, message summary, response)
      9. Return reply
```

**Data touched:** T2 (Confidential) + T4 (Public)
**AI receives:** Minimized client context + KB chunks + user message
**Client data:** Only the specific fields needed for the query

### Flow 3: Data Sync (Clio → Supabase via Make.com)

```
Event in Clio (matter status change, new client, etc.)
  → Make.com webhook triggers
  → Make.com automation:
      1. Receives Clio webhook payload
      2. Maps Clio fields → Supabase schema
      3. Applies data minimization:
         - Strips sensitive PII (SSN, DOB, financials)
         - Keeps only: name, email, matter_type, status, tier
      4. Calls Supabase REST API to upsert:
         - POST /rest/v1/clients (upsert by external_id)
         - POST /rest/v1/matters (upsert by external_id)
         - POST /rest/v1/journey_stages (append)
  → Supabase RLS policies enforce access control
```

**Data synced:** T2 (Confidential) — minimized
**Data NOT synced:** T1 (Restricted) — stays in Clio
**Sync frequency:** Near real-time (webhook-triggered)

### Flow 4: Escalation (Genie → Care Team)

```
Client asks question outside Genie scope OR requests human
  → Genie detects escalation trigger:
      - Legal advice requested
      - Complex/sensitive situation
      - Client frustration detected
      - Explicit "talk to a human" request
  → Edge Function:
      1. Generates conversation summary (not full transcript)
      2. Creates escalation record in Supabase
      3. Calls Make.com webhook → creates task in Clio
      4. Notifies Care Team via existing Clio workflow
  → Care Team receives:
      - Client name
      - Matter type + current stage
      - Conversation summary (2-3 sentences)
      - Link to Clio matter
  → Care Team picks up conversation
```

**Data touched:** T2 (Confidential) — summary only
**AI receives:** None (escalation is a handoff, not an AI response)
**Clio receives:** Task with summary + client reference

### Flow 5: Authentication Flow

```
Client visits /login or /signup
  → Frontend calls Supabase Auth:
      - POST /auth/v1/signup (email + password)
      - POST /auth/v1/token?grant_type=password (login)
      - POST /auth/v1/magiclink (magic link)
  → Supabase Auth:
      1. Creates/authenticates user in auth.users
      2. Sets raw_user_meta_data.role = 'client'
      3. Returns JWT access_token + refresh_token
  → Frontend stores tokens in httpOnly cookie
  → Subsequent requests include Authorization: Bearer <token>
  → Edge Functions verify JWT and extract role
```

**Data touched:** Auth credentials only
**AI receives:** Never — auth is a frontend/Supabase concern
**Clio receives:** Nothing — auth is internal to Supabase

---

## 3. What Can Leave Clio (Approved)

| Data Element | Can Sync to Supabase | Can Be Sent to AI Provider | Conditions |
|---|---|---|---|
| Client first name | ✅ | ✅ | Only when relevant to query |
| Client last name | ✅ | ❌ | Supabase only |
| Client email | ✅ | ❌ | Supabase only (auth + contact) |
| Matter ID (Clio reference) | ✅ | ❌ | Internal reference only |
| Matter type | ✅ | ✅ | Core journey context |
| Matter status | ✅ | ✅ | Core journey context |
| Service tier | ✅ | ✅ | Determines journey variant |
| Current journey stage | ✅ | ✅ | Personal Genie context |
| Next steps | ✅ | ✅ | Personal Genie context |
| Milestones completed | ✅ | ✅ | Summary only |
| Milestones pending | ✅ | ✅ | Titles + due dates only |
| Communication summaries | ✅ | ⚠️ | Summarized, not full transcripts |
| Preferred language | ✅ | ✅ | For bilingual responses |

## 4. What Must NEVER Leave Clio (Prohibited)

| Data Element | Can Sync to Supabase | Can Be Sent to AI Provider | Reason |
|---|---|---|---|
| Social Security numbers | ❌ | ❌ | T1 Restricted — sensitive PII |
| Dates of birth | ❌ | ❌ | T1 Restricted — sensitive PII |
| Financial records | ❌ | ❌ | T1 Restricted — sensitive PII |
| Full legal documents | ❌ | ❌ | T1 Restricted — legal privilege |
| Court filings | ❌ | ❌ | T1 Restricted — legal documents |
| Intake forms | ❌ | ❌ | T1 Restricted — contains PII + case details |
| Bank account information | ❌ | ❌ | T1 Restricted — financial data |
| Case strategy notes | ❌ | ❌ | T1 Restricted — attorney work product |
| Full communication transcripts | ❌ | ❌ | T2 Confidential — summary only in Supabase |
| Internal Clio notes | ❌ | ❌ | T3 Internal — staff only |
| Other clients' data | ❌ | ❌ | Cross-client isolation — non-negotiable |

---

## 5. Sync Mechanism Details

### Make.com Webhook Configuration

```json
{
  "webhook_name": "Clio Matter Update → Supabase",
  "trigger": "Clio Matter Status Changed",
  "actions": [
    {
      "step": "Receive Clio webhook",
      "payload_fields": ["matter_id", "client_id", "status", "type", "updated_at"]
    },
    {
      "step": "Map to Supabase schema",
      "field_mapping": {
        "clio_matter_id": "external_id",
        "client_name": "first_name + last_name",
        "client_email": "email",
        "matter_type": "matter_type",
        "matter_status": "matter_status",
        "service_tier": "service_tier"
      }
    },
    {
      "step": "Data minimization filter",
      "strip_fields": ["ssn", "dob", "bank_info", "full_address", "case_notes"]
    },
    {
      "step": "Supabase REST API upsert",
      "endpoint": "https://lemdvacgqrccjehwvvaz.supabase.co/rest/v1/",
      "auth": "service_role key (server-side only)"
    }
  ]
}
```

### Sync Frequency & Conflict Resolution

| Trigger | Sync Type | Frequency | Conflict Resolution |
|---|---|---|---|
| New client created in Clio | Full upsert | Real-time (webhook) | Clio wins — source of record |
| Matter status changed | Targeted update | Real-time (webhook) | Clio wins — latest timestamp |
| Client info updated | Targeted update | Real-time (webhook) | Clio wins — latest timestamp |
| Matter closed/archived | Status update | Real-time (webhook) | Supabase marks as archived |
| Manual staff update in dashboard | Supabase write | Real-time | Staff edit wins for journey data only |

**Conflict rule:** For client identity and matter data, Clio is always the source of truth. For journey tracking and Genie-specific data (notes, escalations), the Supabase dashboard is the source of truth.

---

## 6. API Key & Credential Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    SECRETS (Never Exposed)                    │
│                                                              │
│  Supabase Secrets (Edge Function env):                       │
│    GEMINI_API_KEY ──────→ AI Provider (Gemini)               │
│    GROQ_API_KEY ────────→ AI Provider (Groq fallback)        │
│    CLIO_API_KEY ────────→ Clio API (future sync)             │
│    SHOPIFY_STOREFRONT──→ Shopify Storefront API              │
│    ALLOWED_ORIGINS ─────→ CORS configuration                 │
│                                                              │
│  Supabase Service Role Key:                                  │
│    Used by Make.com for DB writes (server-side only)         │
│    NEVER sent to browser or AI provider                      │
│                                                              │
│  Supabase Anon Key:                                          │
│    Used by frontend for API calls                            │
│    Limited permissions: can call Edge Functions only          │
│    Cannot bypass RLS for direct table access                 │
│                                                              │
│  JWT Tokens:                                                 │
│    Generated by Supabase Auth                                │
│    Stored in httpOnly cookies (not localStorage)             │
│    Verified by Edge Functions on each request                │
│    Contains: user_id, role, expiry                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Sign-Off Checklist

- [ ] Data flow diagram reviewed and approved by stakeholder
- [ ] Clio → Supabase sync fields confirmed (approved list above)
- [ ] Prohibited data list confirmed (nothing from "Never Leave Clio" table)
- [ ] AI provider context window limits approved (9,250 chars)
- [ ] Make.com webhook trigger events confirmed with operations team
- [ ] Conflict resolution rule accepted (Clio wins for identity/matter data)
- [ ] Secrets management approach approved (Supabase Secrets, not env files)
- [ ] Anon key permissions verified (Edge Functions only, cannot bypass RLS)
- [ ] Service role key usage limited to Make.com and admin operations

---

**Document Status:** Draft — Pending Stakeholder Review
**Owner:** Engineering Lead
**Review By:** End of Week 1
