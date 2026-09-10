# Personal Genie — Connection Specification

> **Purpose:** Define exactly what is needed to connect the **Admin/Care Team panel** to real-time client journey data, so the team can track every client's stage, status, service tier, missing information, and Care Team assignments — all powered by Make.com orchestrating Shopify → Clio → Supabase.
>
> **Phase 1 focus:** Admin panel tracking (this document). Client panel + Personal Genie comes next.

---

## How Your Client's Data Travels — Simple Version

**Think of it like this:**

```
CLIENT BUYS ON SHOPIFY
        │
        │  "Maria bought a Divorce package (Concierge tier)"
        │
        ▼
   MAKE.COM (the traffic cop)
   Catches the order, does 4 things at once:
        │
        ├──► SENDGRID → Sends welcome email to Maria
        │
        ├──► SUPABASE → Creates Maria's record: name, email, what she bought, her tier
        │
        ├──► CLIO GROW → Sets up her intake form
        │
        └──► SUPABASE → Updates her status: "Welcome stage"
```

```
MARIA FILLS OUT INTAKE FORM (Clio Grow)
        │
        │  "Maria submitted all her information"
        │
        ▼
   MAKE.COM (catches this too)
        │
        ├──► SENDGRID → Sends "We got your intake!" email
        │
        ├──► SUPABASE → Updates Maria's status: "Intake Received"
        │
        └──► CLIO → Staff creates her matter file
```

```
STAFF REVIEWS IN CLIO MANAGE
        │
        │  "Sarah reviews Maria's file, approves it, starts preparing documents"
        │
        ▼
   MAKE.COM (watches Clio for changes)
        │
        ├──► SUPABASE → Status changes: "Gold Review" → "Workshop" → "Final Check"
        │
        ├──► SENDGRID → Each stage sends Maria an email:
        │       "Quality review started" →
        │       "Documents being prepared" →
        │       "Final review done" →
        │       "Documents ready — log into your portal"
        │
        └──► SUPABASE → If Concierge: creates a task "Call Maria — documents ready"
                        Assigned to: Sarah (her dedicated Concierge)
```

---

### The 4 Providers — What Each One Does

| Provider | Role | Think of it as... |
|---|---|---|
| **Shopify** | Client buys | The cash register |
| **Make.com** | Catches every change, pushes data everywhere | The traffic cop / coordinator |
| **Clio** | Staff does legal work here | The filing cabinet + work desk |
| **SendGrid** | Sends all the branded emails | The postman |
| **Supabase** | Stores Maria's journey status so the admin panel and future AI can read it | The single scoreboard everyone looks at |

---

### The Key Insight

**Make.com is the only thing that connects them all.** It watches Shopify, watches Clio, and pushes updates into Supabase. The admin panel then just reads Supabase — it never talks to Shopify or Clio directly.

**Supabase is the single source of truth.** If you want to know Maria's status, you look at Supabase. Not Clio. Not Shopify. One place, one answer.

---

## 1. Data Flow Overview

```
TRIGGER SOURCES
  Shopify (order completed)
  Clio Grow (intake submitted)
  Clio Manage (staff actions: matter created, review done, docs uploaded)

        │
        ▼
  Make.com ORCHESTRATION LAYER
  Watches every trigger, writes/updates Supabase

        │
        ▼
  Supabase (Postgres) — SINGLE SOURCE OF TRUTH
  All client journey data, stage, tier, assignments

        │
        ▼
  ADMIN PANEL (React)
  Reads directly from Supabase via Edge Functions
  Full visibility into every client's journey
```

### Why this flow works

| Component | Role |
|---|---|
| **Shopify** | Capture order: client name, email, purchased service, service tier, preferred language |
| **Clio Grow** | Intake form submission triggers journey update |
| **Clio Manage** | Staff actions (matter creation, review, document delivery) update journey tracking |
| **Make.com** | Watches Shopify/Clio webhooks, writes/updates Supabase via API — the ONLY bridge between external systems and the tracking database |
| **Supabase** | Single source of truth. Admin panel reads here. AI (future Personal Genie) reads here. No second system needed. |
| **SendGrid** | Sends branded journey-stage emails triggered by Make.com when stages change |

---

## 2. What Make.com Must Sync Into Supabase

Every Make.com scenario writes to Supabase tables. Here's what each trigger syncs:

### 2.1 Shopify Order Completed → Supabase

```
Make.com watches: Shopify webhook "orders/create"
        │
        ▼
  Write to Supabase:
  ├─ clients table:        name, email, preferred_language, shopify_order_id
  ├─ matters table:        matter_type (from product), service_tier (Standard/Mid-Tier/Concierge)
  ├─ journey_stages table: stage = "Genie Welcome", timestamp = NOW()
  ├─ consumer_status table: last_status = "welcome", next_step = "Complete your intake form"
  │
        ▼
  SendGrid: Welcome email with intake link
```

### 2.2 Clio Grow Intake Submitted → Supabase

```
Make.com watches: Clio Grow webhook (intake submitted)
        │
        ▼
  Write to Supabase:
  ├─ journey_stages table: stage = "Genie Received", timestamp = NOW()
  ├─ consumer_status table: last_status = "intake_received", next_step = "Team reviewing your intake"
  ├─ matters table:        intake_status = "submitted"
  │
        ▼
  SendGrid: Intake confirmation email
```

### 2.3 Clio Manage Staff Actions → Supabase

| Staff Action in Clio | Make.com writes to Supabase | SendGrid email |
|---|---|---|
| Matter created | journey_stages: "Genie Gold Review" | — |
| QA review completed | journey_stages: "Genie Workshop" | Documents being prepared |
| Missing info identified | missing_information table + journey_stages: "Genie Follow-Up" | Missing information request |
| Draft completed | journey_stages: "Genie Final Check" | Final review update |
| Documents approved | journey_stages: "Genie Portal" | Documents ready |
| Matter marked complete | journey_stages: "Wish Granted" | Thank-you + survey |

### 2.4 Proactive Task Creation via Make.com

Make.com also creates tasks in Supabase for the Care Team:

| Trigger | Task Created | Assigned To |
|---|---|---|
| New Concierge purchase | "Welcome call" | Dedicated Genie Concierge |
| Intake not started (24h) | "Follow-up call" | Care Team |
| Intake started, not completed (48h) | "Guidance call" | Care Team |
| Missing info during Gold Review | "Request info" | Assigned staff |
| Documents ready | "Document-ready call" (Concierge) | Dedicated Genie Concierge |
| Matter complete | "Thank-you call" (Concierge) | Dedicated Genie Concierge |

---

## 3. Supabase Schema — Admin Tracking Tables

These are the tables the admin panel reads from. All are created in Supabase.

### 3.1 Core Tables

```sql
-- ============================================
-- CLIENTS — every person who has purchased
-- ============================================
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id TEXT UNIQUE,                     -- Shopify customer ID
  first_name TEXT NOT NULL,
  last_name TEXT,
  email TEXT NOT NULL,
  preferred_language TEXT DEFAULT 'en',        -- 'en' | 'es'
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_clients_email ON clients(email);

-- ============================================
-- MATTERS — one per application/case
-- ============================================
CREATE TABLE matters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  matter_number TEXT UNIQUE,                   -- e.g. "M-4421"
  matter_type TEXT NOT NULL,                   -- e.g. "Divorce", "Name Change"
  service_tier TEXT DEFAULT 'Standard',        -- 'Standard' | 'Mid-Tier' | 'Concierge'
  status TEXT DEFAULT 'pending',
  clio_matter_id TEXT,                         -- Clio Manage matter ID
  clio_grow_id TEXT,                           -- Clio Grow intake ID
  shopify_order_id TEXT,                       -- Shopify order ID
  assigned_staff_id TEXT,                      -- Genie Concierge or assigned team member
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_matters_client ON matters(client_id);
CREATE INDEX idx_matters_status ON matters(status);

-- ============================================
-- JOURNEY_STAGES — stage history per matter
-- ============================================
CREATE TABLE journey_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  stage TEXT NOT NULL,                         -- one of the 9 journey stages
  status TEXT DEFAULT 'current',               -- 'completed' | 'current' | 'upcoming'
  entered_at TIMESTAMPTZ DEFAULT NOW(),
  exited_at TIMESTAMPTZ,
  notes TEXT,
  updated_by TEXT                              -- 'make_com' | staff member name
);
CREATE INDEX idx_journey_stages_matter ON journey_stages(matter_id);
CREATE INDEX idx_journey_stages_stage ON journey_stages(stage);

-- ============================================
-- MILESTONES — trackable events within stages
-- ============================================
CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  type TEXT NOT NULL,                          -- e.g. 'intake_submitted', 'qa_reviewed'
  status TEXT DEFAULT 'pending',               -- 'pending' | 'completed' | 'overdue'
  due_date DATE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_milestones_matter ON milestones(matter_id);

-- ============================================
-- MISSING_INFORMATION — outstanding items
-- ============================================
CREATE TABLE missing_information (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  item TEXT NOT NULL,                          -- e.g. "Marriage certificate"
  status TEXT DEFAULT 'pending',               -- 'pending' | 'received' | 'waived'
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  received_at TIMESTAMPTZ,
  notes TEXT
);
CREATE INDEX idx_missing_info_matter ON missing_information(matter_id);

-- ============================================
-- TASKS — internal Care Team to-dos
-- ============================================
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID REFERENCES matters(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to TEXT,                            -- staff member name or ID
  status TEXT DEFAULT 'todo',                  -- 'todo' | 'in_progress' | 'done'
  priority TEXT DEFAULT 'normal',              -- 'low' | 'normal' | 'high' | 'urgent'
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status);

-- ============================================
-- COMMUNICATIONS — contact history
-- ============================================
CREATE TABLE communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID REFERENCES matters(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  type TEXT NOT NULL,                          -- 'email' | 'phone' | 'chat' | 'callback'
  direction TEXT DEFAULT 'outbound',           -- 'inbound' | 'outbound'
  subject TEXT,
  summary TEXT,
  staff_member TEXT,
  sent_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_comms_matter ON communications(matter_id);

-- ============================================
-- CONSUMER_STATUS — denormalized snapshot
-- for fast reads (admin panel + future AI)
-- ============================================
CREATE TABLE consumer_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE SET NULL,
  current_stage TEXT,                          -- "Genie Workshop", etc.
  service_tier TEXT,                           -- 'Standard' | 'Mid-Tier' | 'Concierge'
  preferred_language TEXT DEFAULT 'en',
  total_matters INT DEFAULT 0,
  active_matters INT DEFAULT 0,
  last_status TEXT,                            -- human-readable status line
  next_step TEXT,                              -- what the client needs to do
  next_step_due TIMESTAMPTZ,
  missing_items_count INT DEFAULT 0,
  last_contact_at TIMESTAMPTZ,
  assigned_concierge TEXT,                     -- dedicated Genie Concierge name
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_consumer_status_client ON consumer_status(client_id);
```

### 3.2 Journey Stage Names (ENUM-like constants)

These are the 9 stages every client moves through. Make.com updates `journey_stages` and `consumer_status.current_stage` whenever a stage changes.

| Stage | Triggered By | Next Step Generated |
|---|---|---|
| Genie Welcome | Shopify order completed | "Complete your intake form" |
| Genie Discovery | Client starts intake | "Finish submitting your intake" |
| Genie Received | Intake submitted | "Team is reviewing your information" |
| Genie Gold Review | Matter created in Clio | "Quality review in progress" |
| Genie Follow-Up | Missing info identified | "Upload the requested document" |
| Genie Workshop | Review completed | "Documents are being prepared" |
| Genie Final Check | Draft completed | "Final quality review before delivery" |
| Genie Portal | Documents approved | "Access your documents in the portal" |
| Wish Granted | Matter completed | "Thank you — your matter is complete" |

---

## 4. Admin Panel — What It Shows

The admin panel reads directly from Supabase (via Edge Functions or Supabase client). No Make.com needed for reads — only for writes (sync from Shopify/Clio).

### 4.1 Admin Dashboard — All Active Clients

Endpoint: `GET /functions/v1/admin-context/clients`

Returns a list of every active client with:

```jsonc
{
  "clients": [
    {
      "id": "uuid",
      "name": "Maria Torres",
      "email": "maria.t@email.com",
      "matter_number": "M-4421",
      "matter_type": "Divorce",
      "service_tier": "Concierge",
      "preferred_language": "es",
      "current_stage": "Genie Workshop",
      "status_summary": "Documents being prepared",
      "next_step": "Awaiting draft completion",
      "missing_items_count": 0,
      "assigned_concierge": "Sarah Garcia",
      "last_contact_at": "2026-08-28T14:00:00Z",
      "updated_at": "2026-08-30T10:00:00Z"
    }
    // ... more clients
  ]
}
```

**Filters the admin can apply:**
- By stage (e.g., show all clients at "Genie Follow-Up")
- By service tier (e.g., show only Concierge clients)
- By assigned staff member
- By language (English / Spanish)
- By overdue tasks or missing information

### 4.2 Admin Client Detail View

Endpoint: `GET /functions/v1/admin-context/clients/{client_id}`

Returns full detail for one client:

```jsonc
{
  "client": {
    "id": "uuid",
    "name": "Maria Torres",
    "email": "maria.t@email.com",
    "phone": "(555) 123-4567",
    "preferred_language": "es"
  },
  "matters": [
    {
      "id": "uuid",
      "matter_number": "M-4421",
      "matter_type": "Divorce",
      "service_tier": "Concierge",
      "clio_matter_id": "clio-12345",
      "shopify_order_id": "shop-67890",
      "assigned_concierge": "Sarah Garcia",
      "journey_stages": [
        { "stage": "Genie Welcome", "status": "completed", "entered_at": "2026-08-15" },
        { "stage": "Genie Discovery", "status": "completed", "entered_at": "2026-08-17" },
        { "stage": "Genie Received", "status": "completed", "entered_at": "2026-08-17" },
        { "stage": "Genie Gold Review", "status": "completed", "entered_at": "2026-08-20" },
        { "stage": "Genie Workshop", "status": "current", "entered_at": "2026-08-28" },
        { "stage": "Genie Final Check", "status": "upcoming" },
        { "stage": "Genie Portal", "status": "upcoming" },
        { "stage": "Wish Granted", "status": "upcoming" }
      ],
      "missing_information": [],
      "tasks": [
        { "title": "Document-ready call", "assigned_to": "Sarah Garcia", "status": "todo", "due_date": "2026-09-01" }
      ],
      "communications": [
        { "type": "email", "subject": "Documents being prepared", "sent_at": "2026-08-28" }
      ]
    }
  ],
  "escalations": []
}
```

### 4.3 Admin Escalations View

Endpoint: `GET /functions/v1/admin-context/escalations?status=open`

Returns open escalations with full handoff context (for future Personal Genie integration):

```jsonc
{
  "escalations": [
    {
      "id": "uuid",
      "client_name": "Maria Torres",
      "matter_number": "M-4421",
      "status": "open",
      "reason": "client_request",
      "summary": "Client asked about filing timeline for divorce documents.",
      "conversation_summary": "Client was asking about when documents will be filed...",
      "created_at": "2026-08-30T11:00:00Z"
    }
  ]
}
```

### 4.4 Admin Callback Requests

Endpoint: `GET /functions/v1/admin-context/callbacks?status=pending`

Returns pending callback requests (from the client panel or AI escalation):

```jsonc
{
  "callbacks": [
    {
      "id": "uuid",
      "client_name": "Maria Torres",
      "matter_number": "M-4421",
      "phone": "(555) 123-4567",
      "preferred_date": "2026-09-01",
      "preferred_time": "afternoon",
      "reason": "Question about document preparation timeline",
      "service_tier": "Concierge",
      "status": "pending",
      "created_at": "2026-08-30T11:00:00Z"
    }
  ]
}
```

---

## 5. Edge Functions — API Layer

All admin panel data comes through Edge Functions that query Supabase using the service role (bypassing RLS for admin access).

### 5.1 `admin-context` — Core admin endpoint

**GET** `{SUPABASE_URL}/functions/v1/admin-context/clients`

- Role-gated to `staff` or `admin`
- Queries `consumer_status` joined with `matters`, `journey_stages`, `missing_information`, `tasks`
- Returns the full client list with current stage, service tier, missing items, assigned concierge

**GET** `{SUPABASE_URL}/functions/v1/admin-context/clients/{client_id}`

- Full detail for one client
- Includes all journey stages, tasks, communications, missing information, escalations

**GET** `{SUPABASE_URL}/functions/v1/admin-context/escalations?status=open`

- Open escalations with snapshot summaries (for future Personal Genie handoff)

**GET** `{SUPABASE_URL}/functions/v1/admin-context/callbacks?status=pending`

- Pending callback requests

### 5.2 Reuse from existing codebase

- `_shared/auth/middleware.ts` — `authenticateRequest`, `requireRole` (staff/admin)
- `_shared/cors.ts` — CORS headers
- `_shared/rate-limit.ts` — rate limiting

### 5.3 Frontend API calls (admin panel)

| Function | Purpose |
|---|---|
| `fetchAdminClients(filters?)` | List all clients with journey status |
| `fetchAdminClientDetail(clientId)` | Full detail for one client |
| `fetchOpenEscalations()` | Open escalations with handoff context |
| `fetchPendingCallbacks()` | Pending callback requests |

---

## 6. Make.com → Supabase Sync Details

### 6.1 Scenario Structure

Each Make.com scenario follows this pattern:

```
Trigger (Shopify/Clio webhook)
        │
        ▼
  Make.com HTTP Module
  POST/PUT to Supabase REST API
  {SUPABASE_URL}/rest/v1/{table}
  Authorization: Bearer {service_role_key}
        │
        ▼
  Update consumer_status snapshot
  (denormalized row for fast reads)
        │
        ▼
  Trigger SendGrid email (if stage changed)
```

### 6.2 Supabase REST API Calls from Make.com

| Action | Method | Endpoint |
|---|---|---|
| Create client | `POST` | `/rest/v1/clients` |
| Create matter | `POST` | `/rest/v1/matters` |
| Add journey stage | `POST` | `/rest/v1/journey_stages` |
| Update consumer_status | `PATCH` | `/rest/v1/consumer_status?client_id=eq.{id}` |
| Add missing information | `POST` | `/rest/v1/missing_information` |
| Create task | `POST` | `/rest/v1/tasks` |
| Log communication | `POST` | `/rest/v1/communications` |
| Update matter status | `PATCH` | `/rest/v1/matters?id=eq.{id}` |

### 6.3 Consumer Status Update Rule

Every time Make.com writes a new `journey_stages` row, it also updates the `consumer_status` snapshot for that client. This keeps the denormalized row fresh so the admin panel never needs to join 5 tables.

```sql
-- Make.com runs this via HTTP POST after each stage change:
UPDATE consumer_status
SET
  current_stage = 'Genie Workshop',
  last_status = 'Documents are being prepared',
  next_step = 'Awaiting draft completion',
  updated_at = NOW()
WHERE client_id = '{client_id}';
```

---

## 7. Authentication & Security

### 7.1 Admin Panel Access

- Admin/Care Team users authenticate via Supabase Auth (email/password or magic link)
- Their JWT contains `role: 'staff'` or `role: 'admin'`
- Edge Functions check `requireRole(['staff', 'admin'])` before returning data
- Admin can see ALL clients; no per-client isolation for staff

### 7.2 Supabase Key Security

- Make.com uses the **service_role key** to write data (bypasses RLS for inserts/updates)
- Admin panel Edge Functions use the **service_role key** to query (bypasses RLS for admin reads)
- The **anon key** is only used for client-facing features (future)
- Service role key is stored in Make.com as a scenario variable, NOT in the frontend

---

## 8. Database Triggers (Optional — for consumer_status sync)

Instead of relying solely on Make.com to update `consumer_status`, Supabase can auto-sync via database triggers:

```sql
-- Auto-update consumer_status when a new journey_stage is added
CREATE OR REPLACE FUNCTION update_consumer_status()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE consumer_status
  SET
    current_stage = NEW.stage,
    last_status = CASE
      WHEN NEW.stage = 'Genie Welcome' THEN 'Welcome email sent'
      WHEN NEW.stage = 'Genie Discovery' THEN 'Intake in progress'
      WHEN NEW.stage = 'Genie Received' THEN 'Intake submitted'
      WHEN NEW.stage = 'Genie Gold Review' THEN 'Quality review started'
      WHEN NEW.stage = 'Genie Follow-Up' THEN 'Additional information needed'
      WHEN NEW.stage = 'Genie Workshop' THEN 'Documents being prepared'
      WHEN NEW.stage = 'Genie Final Check' THEN 'Final quality review'
      WHEN NEW.stage = 'Genie Portal' THEN 'Documents ready for delivery'
      WHEN NEW.stage = 'Wish Granted' THEN 'Matter completed'
      ELSE last_status
    END,
    updated_at = NOW()
  WHERE matter_id = NEW.matter_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_consumer_status
  AFTER INSERT ON journey_stages
  FOR EACH ROW
  EXECUTE FUNCTION update_consumer_status();
```

This means Make.com writes the `journey_stages` row, and Supabase automatically keeps `consumer_status` in sync — reducing Make.com complexity and ensuring consistency.

---

## 9. Implementation Checklist

### Phase 1: Admin Panel Tracking (NOW)

- [ ] Create Supabase project with tables: `clients`, `matters`, `journey_stages`, `milestones`, `missing_information`, `tasks`, `communications`, `consumer_status`
- [ ] Set up RLS policies (admin can read all, client reads own only)
- [ ] Create `admin-context` Edge Function with `/clients`, `/clients/{id}`, `/escalations`, `/callbacks` endpoints
- [ ] Admin panel frontend: consume `admin-context` endpoints
- [ ] Admin panel pages: Dashboard (all clients list), Client Detail, Escalations, Callbacks
- [ ] Make.com Scenario 1: Shopify order → create client + matter + journey_stage + consumer_status
- [ ] Make.com Scenario 2: Clio Grow intake → update journey_stage + consumer_status
- [ ] Make.com Scenario 3: Clio Manage actions → update journey_stage + consumer_status
- [ ] Make.com Scenario 4: Stage change → trigger SendGrid email
- [ ] Make.com Scenario 5: Concierge purchase → create Care Team task
- [ ] Database trigger: auto-sync consumer_status from journey_stages

### Phase 2: Client Panel + Personal Genie (NEXT)

- [ ] Client authentication (Supabase Auth)
- [ ] Client panel pages (mock → real data from Supabase)
- [ ] Personal Genie Edge Function (authenticated, context-aware chat)
- [ ] Escalation flow (AI → Care Team handoff with snapshot)
- [ ] Callback request flow (client → admin panel)

---

## 10. Data Classification Rules

| Data | Visible to Admin | Visible to Client (future) | Sent to AI Provider |
|---|---|---|---|
| Client name, email | ✅ | ✅ (own) | ✅ (minimized) |
| Matter type, status | ✅ | ✅ (own) | ✅ (minimized) |
| Current journey stage | ✅ | ✅ (own) | ✅ (minimized) |
| Next step | ✅ | ✅ (own) | ✅ (minimized) |
| Missing information | ✅ | ✅ (own) | ✅ (minimized) |
| Assigned concierge | ✅ | ✅ (own) | ❌ |
| Internal tasks | ✅ | ❌ | ❌ |
| Communication history | ✅ | ❌ | ❌ |
| Legal documents | ✅ | ❌ | ❌ |
| Financial data | ✅ | ❌ | ❌ |

**Key rule:** the AI provider receives only *minimized* context (matter type, current stage, pending milestones, next steps) — never legal documents, financial data, or full transcripts.

---

## 11. Open Questions

1. **Shopify product → service tier mapping** — which Shopify products map to Standard, Mid-Tier, and Concierge?
2. **Clio field mapping** — which Clio Manage custom fields represent journey stage and service tier?
3. **Concierge assignment logic** — how are Concierge clients assigned to a specific Genie Concierge? Round-robin? By practice area? By language?
4. **Email template ownership** — who maintains the SendGrid templates? Are they already built for English/Spanish?
5. **Staff authentication** — do existing Care Team members have Supabase Auth accounts, or is this new?

---

## 12. Definition of Done (Phase 1 — Admin Panel)

- [ ] Admin can log in and see a live list of all active clients with their current journey stage, service tier, missing items, and assigned concierge
- [ ] Admin can click into any client and see full journey history, tasks, communications, and missing information
- [ ] Admin can view open escalations with handoff summaries
- [ ] Admin can view pending callback requests
- [ ] Make.com scenarios sync Shopify orders and Clio actions into Supabase within 60 seconds
- [ ] Consumer status snapshot stays in sync (via trigger or Make.com)
- [ ] All data is isolated: admin sees all, future client sees only own (RLS enforced)
- [ ] `npm run build` passes on admin panel with zero errors
