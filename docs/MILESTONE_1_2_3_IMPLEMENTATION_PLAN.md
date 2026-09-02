# Ask the Genie — Milestones 1, 2 & 3 Implementation Plan

> Detailed implementation breakdown based on the existing codebase state and the project recommendation document.

---

## Current Codebase State (Before M1)

| Layer | Status |
|---|---|
| React frontend (Vite + TS + Tailwind) | ✅ Complete |
| Bilingual i18n (EN/ES) | ✅ Complete |
| Genie chatbot widget (6 components) | ✅ Complete |
| Genie Edge Function (Gemini + Groq fallback) | ✅ Complete |
| Knowledge base (12 topic files) | ✅ Complete |
| Shopify commerce flow | ✅ Complete |
| Supabase project (linked, no DB schema) | ⚠️ No tables, no auth, no RLS |
| Database / migrations | ❌ Not started |
| Authentication / login | ❌ Not started |
| Journey Tracking schema | ❌ Not started |
| AI provider abstraction layer | ❌ Not started |
| RAG pipeline (pgvector) | ❌ Not started |
| Security architecture docs | ❌ Not started |

---

## Milestone 1 — Security Architecture & Data Flow Approved (Week 1)

**Goal:** Finalize all architectural decisions, security design, and data flow before any backend build begins.

### 1.1 Security Architecture & Client Data Classification

**What to do:**

- Document which data fields belong to each trust layer:
  - **Clio (System of Record):** Full legal documents, case files, source client information, complete legal/matter records
  - **Supabase (Controlled Genie Data Layer):** Minimum journey status, milestones, next steps, approved client/matter context, conversation logs
  - **AI Provider (Limited Processing Layer):** Only the specific context window needed for the current question — never the full client record

- Create a formal data classification table:

| Data Element | Stored In | Sent to AI | Notes |
|---|---|---|---|
| Full legal documents | Clio only | Never | System of record |
| Client name | Supabase + Clio | Only when relevant | Minimized |
| Matter type & status | Supabase | Yes | Core journey context |
| Journey milestones | Supabase | Yes | Next steps context |
| Conversation history | Supabase | Never sent raw | Summarized for escalation only |
| API keys / secrets | Supabase Secrets | Never exposed | Server-side only |
| Payment data | Shopify | Never to AI | Shopify-hosted |

### 1.2 Clio → Supabase → AI Provider Data Flow

**What to do:**

- Map the approved data flow:
  ```
  Clio (source) 
    → Make.com / Edge Function (sync, transform, minimize) 
    → Supabase (stored, RLS-protected) 
    → Edge Function (fetch only approved fields for current query) 
    → AI Provider (receives minimized context window)
  ```

- Document which information can leave Clio and which must remain exclusively in Clio
- Define the Make.com automation triggers (webhook from Clio on matter update → sync to Supabase)
- Define which Supabase tables the AI can read vs. which are staff-only

### 1.3 Authentication & Authorization Model

**What to do:**

- Define three roles:

| Role | Access | Auth Method |
|---|---|---|
| **Client** | Own data only (own matters, own conversations) | Supabase Auth (email/password or magic link) |
| **Staff (Care Team)** | All client data + dashboard + escalation management | Supabase Auth + staff role flag |
| **Administrator** | All staff capabilities + system config + prompt management | Supabase Auth + admin role flag |

- Define session lifecycle: login, token refresh, logout, session expiry
- Define the auth flow for both websites (English and Spanish share one Supabase project → one login)

### 1.4 Journey Tracking Taxonomy

**What to do:**

- Define the journey lifecycle stages. Example based on legal document prep:

| Stage | Description | Possible Next Stages |
|---|---|---|
| `inquiry` | Initial contact / quiz completed | `consultation_scheduled`, `abandoned` |
| `consultation_scheduled` | Appointment booked | `documents_requested`, `abandoned` |
| `documents_requested` | Client needs to provide docs | `documents_received`, `follow_up_sent` |
| `documents_received` | All docs in hand | `in_preparation` |
| `in_preparation` | Documents being prepared | `review_pending`, `corrections_needed` |
| `review_pending` | Client reviewing draft | `approved`, `corrections_needed` |
| `corrections_needed` | Revisions required | `review_pending` |
| `approved` | Client signed off | `filed`, `delivered` |
| `filed` | Filed with court/agency | `completed` |
| `delivered` | Documents delivered to client | `completed` |
| `completed` | Matter closed | — |

- Define service tiers and their journey variants (divorce vs. eviction vs. business formation may have slightly different stages)
- Define outreach rules: when the Genie should proactively suggest next steps vs. wait for client question

### 1.5 Supabase Project Provisioning

**What to do:**

- Enable required Supabase extensions:
  - `pgvector` (for vector search / RAG)
  - `uuid-ossp` (for UUID generation)
- Create a Supabase migration folder structure:
  ```
  supabase/
    migrations/
      001_security_architecture.sql
      002_journey_tracking_schema.sql
      003_rls_policies.sql
      004_auth_and_roles.sql
  ```
- Plan but do NOT execute production data syncs yet (synthetic/test data only)

### 1.6 Deliverables Checklist — M1

- [ ] Data classification document (what lives where, what goes to AI)
- [ ] Clio → Supabase → AI Provider data flow diagram (approved)
- [ ] Auth/authorization model document (3 roles, session lifecycle)
- [ ] Journey Tracking taxonomy (stages, service tiers, outreach rules)
- [ ] Supabase extensions enabled (pgvector, uuid-ossp)
- [ ] Migration folder structure created
- [ ] Security testing strategy outline (what to test at each checkpoint)
- [ ] Review current Shopify, Clio, Make.com architecture (gap analysis)

---

## Milestone 2 — Secure AI Backend Foundation Live (Week 2)

**Goal:** Refactor the existing edge function into a secure, abstracted AI backend with RAG pipeline, proper logging, and secrets protection — answering English FAQs accurately in the dev environment.

### 2.1 AI Provider Abstraction Layer

**What to do:**

The current `ask-the-genie/index.ts` has Gemini and Groq hardcoded inline. Refactor into a provider abstraction:

- Create `supabase/functions/_shared/ai/provider.ts`:

```typescript
// Abstract interface — any provider implements this
interface AIProvider {
  generate(systemPrompt: string, messages: Message[]): Promise<string>;
}

// Gemini provider
class GeminiProvider implements AIProvider { ... }

// Groq provider  
class GroqProvider implements AIProvider { ... }

// Claude provider (for production switch)
class ClaudeProvider implements AIProvider { ... }

// Factory — reads env to pick provider
function getAIProvider(): AIProvider { ... }
```

- The model switch (Gemini → Claude for production) becomes a config change in env vars, not a code change
- Move the retry logic, timeout, and error handling into the abstraction layer

### 2.2 RAG Pipeline (pgvector-based Knowledge Base)

**What to do:**

Currently the entire knowledge base is embedded as a string in the system prompt. This works for a small KB but won't scale. Implement pgvector-based retrieval:

- Create Supabase table `genie_knowledge_base`:

```sql
CREATE TABLE genie_knowledge_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic TEXT NOT NULL,           -- e.g., 'services', 'pricing', 'faqs'
  subtopic TEXT,                 -- e.g., 'divorce_packages', 'refund_policy'
  content TEXT NOT NULL,         -- the actual FAQ/article text
  embedding VECTOR(1536),        -- OpenAI/Gemini embedding dimension
  metadata JSONB DEFAULT '{}',   -- source file, language, last_updated
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX ON genie_knowledge_base 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 10);
```

- Create a seed script that:
  - Reads all 12 KB topic files from `_shared/genie/kb/`
  - Chunks them into embeddings (use Gemini's embedding API or a lightweight local approach)
  - Inserts into the table
- Create a retrieval function in Edge Function:

```typescript
async function retrieveRelevantContext(
  query: string, 
  topK: number = 5
): Promise<string> {
  // 1. Embed the user query
  // 2. Vector similarity search against genie_knowledge_base
  // 3. Return top-K matching chunks as grounded context
}
```

- Update the system prompt builder to use retrieved context instead of the full static KB

### 2.3 Secure Server-Side Functions & Secrets Management

**What to do:**

- Audit current env usage in `ask-the-genie/index.ts`:
  - `GEMINI_API_KEY` — ✅ already in Supabase Secrets, not exposed to client
  - `GROQ_API_KEY` — ✅ same
  - `GEMINI_MODEL` — ✅ same
  - `ALLOWED_ORIGINS` — ✅ same

- Ensure NO API keys, Clio credentials, or Supabase service-role keys are ever exposed to frontend code:
  - The frontend uses `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_ANON_KEY` — these are safe (anon key, public by design)
  - Verify the anon key has minimal permissions (only can call Edge Functions, cannot read/write tables directly)
  - Create a Supabase RLS policy that denies direct table access from the anon key for sensitive tables

- Add a `supabase/functions/_shared/secrets.ts` helper:

```typescript
// Validates required secrets are present at startup
function requireSecrets(...keys: string[]): void {
  for (const key of keys) {
    if (!Deno.env.get(key)) {
      throw new Error(`Missing required secret: ${key}`);
    }
  }
}
```

### 2.4 API Endpoints & Logging

**What to do:**

Create structured logging for the AI backend:

- Create `supabase/functions/_shared/logger.ts`:

```typescript
interface LogEntry {
  timestamp: string;
  function: string;
  action: string;
  userId?: string;
  ip?: string;
  status: 'success' | 'error' | 'rate_limited';
  duration_ms?: number;
  error_code?: string;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry)); // Supabase logs this
}
```

- Add logging to the existing `ask-the-genie` function:
  - Log each request (timestamp, IP, message count)
  - Log AI provider calls (provider, model, duration, token usage)
  - Log errors with error codes
  - Log rate-limit hits
- Create an API endpoint for admin log viewing (staff-only, M3)

### 2.5 Data-Minimization Controls

**What to do:**

- Implement a context window limiter in the Edge Function:

```typescript
// Never send more than X characters of client context to the AI
const MAX_CONTEXT_CHARS = 2000;

function minimizeContext(fullContext: string, query: string): string {
  // Extract only the most relevant portions for this specific query
  // Return truncated, relevant context only
}
```

- Add a guard that prevents the Personal Genie (once built) from ever receiving the full client record
- Document the minimization rules in the prompt builder

### 2.6 Refactor ask-the-genie Index.ts

**What to do:**

The current 274-line monolithic function needs refactoring:

```
supabase/functions/
  ask-the-genie/
    index.ts              → Thin HTTP handler (validation, CORS, rate limit, dispatch)
  _shared/
    ai/
      provider.ts         → AI provider abstraction (Gemini, Groq, Claude)
      retry.ts            → Retry/backoff logic
    genie/
      prompt.ts           → System prompt builder (existing, updated)
      knowledge.ts        → KB barrel (existing, updated to use pgvector retrieval)
      routes.ts           → Route whitelist (existing, unchanged)
      kb/                 → 12 topic files (existing, unchanged)
    logger.ts             → Structured logging
    secrets.ts            → Secrets validation
    rate-limit.ts         → Extract rate limiting from index.ts
```

### 2.7 Deliverables Checklist — M2

- [ ] AI provider abstraction layer (provider.ts with Gemini, Groq interfaces)
- [ ] `genie_knowledge_base` table created with pgvector
- [ ] KB seed script (reads 12 topic files → embeds → inserts)
- [ ] RAG retrieval function (query → embedding → similarity search → top-K)
- [ ] Updated system prompt builder using retrieved context
- [ ] Structured logging implemented
- [ ] Secrets validation helper
- [ ] Rate limiting extracted to shared module
- [ ] `ask-the-genie/index.ts` refactored (thin handler pattern)
- [ ] Frontend env vars audited (no secrets exposed)
- [ ] Anon key permissions verified (cannot bypass RLS)
- [ ] English FAQ accuracy verified in dev environment

---

## Milestone 3 — Authentication & Journey Tracking Foundation Complete (Week 3)

**Goal:** Supabase Auth working on both websites, Journey Tracking schema live, RLS enforced, role-based permissions operational, Client A vs. Client B isolation validated.

### 3.1 Supabase Auth Implementation

**What to do:**

- Create Supabase Auth configuration:
  - Enable email/password authentication
  - Enable magic link authentication (passwordless)
  - Configure email templates (welcome, password reset, email confirmation)
  - Set session timeout (e.g., 7 days for remember me, 24 hours default)

- Create the auth Edge Function `supabase/functions/auth-handler/index.ts`:
  - POST `/signup` — create account with email/password
  - POST `/login` — authenticate and return JWT
  - POST `/login-magic` — send magic link
  - POST `/logout` — invalidate session
  - POST `/refresh` — refresh JWT token
  - GET `/me` — return current user profile + role

- Create frontend auth module:
  ```
  src/
    lib/
      supabase.ts          → Supabase client initialization
      auth.ts              → Auth helper functions (login, signup, logout, getCurrentUser)
      auth-context.tsx     → React context provider for auth state
    hooks/
      useAuth.ts           → Hook to access auth state in components
    pages/
      login/               → Login page (email/password + magic link)
      signup/              → Signup page
      forgot-password/     → Password reset page
  ```

- Wire auth into the existing router:
  - Protected routes redirect to `/login` if not authenticated
  - Add login/signup links to Navbar
  - Store JWT in httpOnly cookie or Secure localStorage

### 3.2 Journey Tracking Database Schema

**What to do:**

Create the core Journey Tracking tables:

```sql
-- ============================================
-- JOURNEY TRACKING SCHEMA
-- ============================================

-- Clients table (synced from Clio via Make.com)
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id TEXT UNIQUE,           -- Clio client ID
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  phone TEXT,
  preferred_language TEXT DEFAULT 'en', -- 'en' or 'es'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Matters table (one client can have multiple matters)
CREATE TABLE matters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  external_id TEXT UNIQUE,           -- Clio matter ID
  matter_type TEXT NOT NULL,         -- 'divorce', 'eviction', 'business_formation', etc.
  matter_status TEXT DEFAULT 'inquiry',
  service_tier TEXT,                 -- 'basic', 'standard', 'premium'
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Journey stages (tracks progression through each matter)
CREATE TABLE journey_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  stage TEXT NOT NULL,               -- matches taxonomy from M1
  entered_at TIMESTAMPTZ DEFAULT NOW(),
  exited_at TIMESTAMPTZ,
  notes TEXT,                        -- staff notes about this stage transition
  triggered_by TEXT                  -- 'client', 'staff', 'system', 'auto'
);

-- Milestones (specific achievements within a matter)
CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  milestone_type TEXT NOT NULL,      -- 'documents_submitted', 'draft_ready', 'filed', etc.
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  completed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending',     -- 'pending', 'in_progress', 'completed', 'overdue'
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Communications log (tracks all interactions for a matter)
CREATE TABLE communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,             -- 'chat', 'email', 'phone', 'in_person'
  direction TEXT NOT NULL,           -- 'inbound', 'outbound'
  summary TEXT NOT NULL,
  full_content TEXT,
  ai_generated BOOLEAN DEFAULT FALSE,
  staff_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Missing information tracker
CREATE TABLE missing_information (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  item_description TEXT NOT NULL,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  received_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending'      -- 'pending', 'received', 'waived'
);

-- Tasks (for Care Team)
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  assigned_to UUID,                  -- staff user ID
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'medium',    -- 'low', 'medium', 'high', 'urgent'
  status TEXT DEFAULT 'todo',        -- 'todo', 'in_progress', 'done'
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Conversation storage (for escalation context)
CREATE TABLE genie_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id),
  matter_id UUID REFERENCES matters(id),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active',      -- 'active', 'escalated', 'closed'
  language TEXT DEFAULT 'en'
);

CREATE TABLE genie_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES genie_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,                -- 'user', 'assistant', 'system'
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Escalation records
CREATE TABLE genie_escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES genie_conversations(id),
  client_id UUID REFERENCES clients(id),
  matter_id UUID REFERENCES matters(id),
  reason TEXT NOT NULL,              -- 'legal_advice_requested', 'unhappy_client', 'complex_issue', 'manual_request'
  summary TEXT NOT NULL,
  assigned_to UUID,
  status TEXT DEFAULT 'open',        -- 'open', 'in_progress', 'resolved'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Versioned system prompts (editable without code deployment)
CREATE TABLE ai_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,         -- 'public_genie', 'personal_genie', 'escalation'
  system_prompt TEXT NOT NULL,
  version INT DEFAULT 1,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_matters_client_id ON matters(client_id);
CREATE INDEX idx_matters_status ON matters(matter_status);
CREATE INDEX idx_journey_stages_matter_id ON journey_stages(matter_id);
CREATE INDEX idx_milestones_matter_id ON milestones(matter_id);
CREATE INDEX idx_communications_matter_id ON communications(matter_id);
CREATE INDEX idx_tasks_matter_id ON tasks(matter_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_genie_conversations_client_id ON genie_conversations(client_id);
CREATE INDEX idx_genie_messages_conversation_id ON genie_messages(conversation_id);
CREATE INDEX idx_genie_escalations_status ON genie_escalations(status);
```

### 3.3 Row Level Security (RLS) Policies

**What to do:**

This is the most critical security piece. Every table with client data needs RLS:

```sql
-- ============================================
-- RLS POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE matters ENABLE ROW LEVEL SECURITY;
ALTER TABLE journey_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE missing_information ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE genie_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE genie_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE genie_escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_prompts ENABLE ROW LEVEL SECURITY;

-- ============================================
-- HELPER FUNCTIONS (check user role)
-- ============================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    (SELECT raw_user_meta_data->>'role' FROM auth.users WHERE id = auth.uid()),
    'client'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_staff_or_admin()
RETURNS BOOLEAN AS $$
  SELECT get_user_role() IN ('staff', 'admin');
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_client_id_for_user()
RETURNS UUID AS $$
  SELECT id FROM clients WHERE external_id = auth.uid()::text LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================
-- CLIENTS TABLE
-- ============================================

-- Clients can only see their own record
CREATE POLICY "clients_select_own" ON clients
  FOR SELECT USING (
    id = get_client_id_for_user() OR is_staff_or_admin()
  );

-- Staff/admin can update client records
CREATE POLICY "clients_update_staff" ON clients
  FOR UPDATE USING (is_staff_or_admin());

-- Staff/admin can insert clients (for sync)
CREATE POLICY "clients_insert_staff" ON clients
  FOR INSERT WITH CHECK (is_staff_or_admin());

-- ============================================
-- MATTERS TABLE
-- ============================================

CREATE POLICY "matters_select_own" ON matters
  FOR SELECT USING (
    client_id = get_client_id_for_user() OR is_staff_or_admin()
  );

CREATE POLICY "matters_update_staff" ON matters
  FOR UPDATE USING (is_staff_or_admin());

CREATE POLICY "matters_insert_staff" ON matters
  FOR INSERT WITH CHECK (is_staff_or_admin());

-- ============================================
-- JOURNEY STAGES, MILESTANCES, COMMUNICATIONS
-- (Same pattern: client sees own matter data, staff sees all)
-- ============================================

CREATE POLICY "journey_stages_select" ON journey_stages
  FOR SELECT USING (
    matter_id IN (SELECT id FROM matters WHERE client_id = get_client_id_for_user())
    OR is_staff_or_admin()
  );

CREATE POLICY "milestones_select" ON milestones
  FOR SELECT USING (
    matter_id IN (SELECT id FROM matters WHERE client_id = get_client_id_for_user())
    OR is_staff_or_admin()
  );

CREATE POLICY "communications_select" ON communications
  FOR SELECT USING (
    matter_id IN (SELECT id FROM matters WHERE client_id = get_client_id_for_user())
    OR is_staff_or_admin()
  );

CREATE POLICY "missing_info_select" ON missing_information
  FOR SELECT USING (
    matter_id IN (SELECT id FROM matters WHERE client_id = get_client_id_for_user())
    OR is_staff_or_admin()
  );

-- ============================================
-- TASKS (Staff only — clients don't see internal tasks)
-- ============================================

CREATE POLICY "tasks_select_staff" ON tasks
  FOR SELECT USING (is_staff_or_admin());

CREATE POLICY "tasks_insert_staff" ON tasks
  FOR INSERT WITH CHECK (is_staff_or_admin());

CREATE POLICY "tasks_update_staff" ON tasks
  FOR UPDATE USING (is_staff_or_admin());

-- ============================================
-- GENIE CONVERSATIONS & MESSAGES
-- ============================================

CREATE POLICY "conversations_select" ON genie_conversations
  FOR SELECT USING (
    client_id = get_client_id_for_user() OR is_staff_or_admin()
  );

CREATE POLICY "conversations_insert" ON genie_conversations
  FOR INSERT WITH CHECK (
    client_id = get_client_id_for_user() OR client_id IS NULL
  );

CREATE POLICY "messages_select" ON genie_messages
  FOR SELECT USING (
    conversation_id IN (
      SELECT id FROM genie_conversations 
      WHERE client_id = get_client_id_for_user() OR client_id IS NULL
    ) OR is_staff_or_admin()
  );

CREATE POLICY "messages_insert" ON genie_messages
  FOR INSERT WITH CHECK (true);  -- Edge functions use service role, bypass RLS

-- ============================================
-- ESCALATIONS
-- ============================================

CREATE POLICY "escalations_select" ON genie_escalations
  FOR SELECT USING (
    client_id = get_client_id_for_user() OR is_staff_or_admin()
  );

CREATE POLICY "escalations_insert" ON genie_escalations
  FOR INSERT WITH CHECK (is_staff_or_admin() OR client_id = get_client_id_for_user());

CREATE POLICY "escalations_update_staff" ON genie_escalations
  FOR UPDATE USING (is_staff_or_admin());

-- ============================================
-- AI PROMPTS (Staff/Admin only)
-- ============================================

CREATE POLICY "prompts_select" ON ai_prompts
  FOR SELECT USING (is_staff_or_admin());

CREATE POLICY "prompts_insert_admin" ON ai_prompts
  FOR INSERT WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "prompts_update_admin" ON ai_prompts
  FOR UPDATE USING (get_user_role() = 'admin');
```

### 3.4 Role-Based Permissions (Server-Side)

**What to do:**

- Create a role-checking middleware for Edge Functions:

```typescript
// supabase/functions/_shared/auth.ts

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface AuthUser {
  id: string;
  role: 'client' | 'staff' | 'admin';
  client_id?: string; // For clients, their client record ID
}

async function authenticateRequest(req: Request): Promise<AuthUser> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) throw new Error('No authorization header');

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Invalid token');

  const role = user.user_metadata?.role || 'client';
  
  // For clients, look up their client_id
  let client_id: string | undefined;
  if (role === 'client') {
    const { data } = await supabase
      .from('clients')
      .select('id')
      .eq('external_id', user.id)
      .single();
    client_id = data?.id;
  }

  return { id: user.id, role: role as AuthUser['role'], client_id };
}

function requireRole(user: AuthUser, ...roles: string[]): void {
  if (!roles.includes(user.role)) {
    throw new Error('Insufficient permissions');
  }
}
```

- Create the admin setup script to assign initial roles:

```sql
-- Initial admin user setup (run once)
-- UPDATE auth.users 
-- SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin"}'::jsonb
-- WHERE email = 'admin@thelegaldocumentgenie.com';

-- Initial staff user setup
-- UPDATE auth.users 
-- SET raw_user_meta_data = raw_user_meta_data || '{"role": "staff"}'::jsonb
-- WHERE email = 'careteam@thelegaldocumentgenie.com';
```

### 3.5 Client A vs. Client B Access-Control Testing

**What to do:**

Write and run isolation tests BEFORE any real data syncs:

- Create test users for Client A and Client B (synthetic data)
- Test matrix:

| Test Case | Expected Result |
|---|---|
| Client A queries own matters | ✅ Returns own data |
| Client A queries Client B's matter by ID | ❌ Returns empty / 403 |
| Client A manipulates URL param to access B's data | ❌ RLS blocks |
| Client A queries own conversations | ✅ Returns own data |
| Client A queries Client B's conversations | ❌ Returns empty / 403 |
| Staff user queries any client | ✅ Returns data |
| Unauthenticated request | ❌ 401 Unauthorized |
| Client A sends B's client_id in request body | ❌ RLS blocks |

- Create a test script that runs all isolation scenarios
- Document results and any findings

### 3.6 Frontend Auth Integration

**What to do:**

- Create login page (`src/pages/login/`):
  - Email + password form
  - Magic link option
  - Forgot password link
  - Bilingual (EN/ES) via i18n

- Create signup page (`src/pages/signup/`):
  - Email + password + confirm password
  - Terms acceptance checkbox
  - Bilingual

- Create auth context provider (`src/lib/auth-context.tsx`):
  - Wraps the app, provides `user`, `login()`, `logout()`, `signup()`, `isAuthenticated`, `isStaff`, `isAdmin`
  - Persists session via Supabase built-in token management
  - Redirects unauthenticated users from protected routes

- Update `src/App.tsx`:
  - Wrap routes with `AuthProvider`
  - Add protected route wrapper component

- Update Navbar:
  - Show "Login" / "Sign Up" for unauthenticated users
  - Show user name + "Logout" for authenticated users
  - Show "Dashboard" link for staff/admin

### 3.7 i18n Updates for Auth

**What to do:**

Add auth-related translations to both locale files:

```typescript
// src/i18n/local/en/genie.ts additions
'auth.login': 'Log In',
'auth.signup': 'Sign Up',
'auth.logout': 'Log Out',
'auth.email': 'Email',
'auth.password': 'Password',
'auth.confirmPassword': 'Confirm Password',
'auth.forgotPassword': 'Forgot Password?',
'auth.magicLink': 'Send Magic Link',
'auth.magicLinkSent': 'Check your email for the login link',
'auth.welcomeBack': 'Welcome back!',
'auth.createAccount': 'Create your account',
'auth.alreadyHaveAccount': 'Already have an account?',
'auth.noAccount': "Don't have an account?",
'auth.termsAccept': 'I agree to the Terms & Conditions',
'auth.error.invalidCredentials': 'Invalid email or password',
'auth.error.emailTaken': 'An account with this email already exists',
'auth.error.passwordMismatch': 'Passwords do not match',
```

Same keys in `src/i18n/local/es/genie.ts` with Spanish translations.

### 3.8 Deliverables Checklist — M3

- [ ] Supabase Auth configured (email/password + magic link)
- [ ] Auth Edge Function created (signup, login, logout, refresh, me)
- [ ] Frontend auth module (supabase.ts, auth.ts, auth-context.tsx, useAuth.ts)
- [ ] Login page (bilingual)
- [ ] Signup page (bilingual)
- [ ] Forgot password page
- [ ] Protected route wrapper component
- [ ] Navbar updated with auth state
- [ ] Journey Tracking schema (all 11 tables created via migration)
- [ ] RLS policies on all tables
- [ ] Helper functions (get_user_role, is_staff_or_admin, get_client_id_for_user)
- [ ] Role-based auth middleware for Edge Functions
- [ ] Client A vs. Client B isolation tests (all passing)
- [ ] i18n keys added for auth flows (EN + ES)
- [ ] `supabase/lib/auth.ts` — shared auth helper for Edge Functions

---

## File Structure After M3

```
supabase/
  migrations/
    001_extensions.sql              -- pgvector, uuid-ossp
    002_journey_tracking.sql        -- All 11 tables
    003_rls_policies.sql            -- All RLS policies
    004_auth_and_roles.sql          -- Helper functions, role setup
  functions/
    ask-the-genie/
      index.ts                      -- Refactored thin handler
    auth-handler/
      index.ts                      -- Auth endpoints
    shopify-store-products/
      index.ts                      -- Existing (unchanged)
    _shared/
      ai/
        provider.ts                 -- AI provider abstraction
        retry.ts                    -- Retry/backoff logic
      auth/
        middleware.ts               -- authenticateRequest(), requireRole()
      genie/
        prompt.ts                   -- Updated (uses pgvector context)
        knowledge.ts                -- Updated (retrieval-based)
        routes.ts                   -- Unchanged
        kb/                         -- 12 topic files (unchanged)
      logger.ts                     -- Structured logging
      secrets.ts                    -- Secrets validation
      rate-limit.ts                 -- Extracted rate limiting

src/
  lib/
    supabase.ts                     -- Supabase client init
    auth.ts                         -- Auth helper functions
    auth-context.tsx                -- React auth context provider
  hooks/
    useAuth.ts                      -- Auth hook
  pages/
    login/
      index.tsx                     -- Login page (bilingual)
    signup/
      index.tsx                     -- Signup page (bilingual)
    forgot-password/
      index.tsx                     -- Password reset page
  components/
    feature/
      auth/
        ProtectedRoute.tsx          -- Route guard component
      genie/                        -- Existing 6 files (unchanged)
  i18n/local/
    en/genie.ts                     -- Updated with auth keys
    es/genie.ts                     -- Updated with auth keys
```

---

## Dependency Map

```
M1 (Architecture & Design)
  ↓
M2 (AI Backend Foundation)
  ├── depends on: M1 approved data flow
  ├── creates: AI provider abstraction
  ├── creates: pgvector KB table
  └── creates: logging + secrets infrastructure
  ↓
M3 (Auth & Journey Tracking)
  ├── depends on: M1 auth model definition
  ├── depends on: M2 auth middleware pattern
  ├── creates: Supabase Auth integration
  ├── creates: 11 DB tables + RLS
  ├── creates: Frontend auth pages
  └── creates: Client A/B isolation tests
  ↓
M4 (Security Checkpoint 1 — next document)
```

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| pgvector extension not available on Supabase Free tier | Verify during M1; upgrade to Pro if needed ($25/mo) |
| Auth migration on existing site breaks current flow | Auth is additive — public site works without login; login pages are new routes |
| RLS policies too permissive | Test with Client A/B isolation in M3 before any real data |
| Gemini embedding API rate limits during KB seed | Batch inserts, add delays, seed during off-hours |
| Supabase Free tier limits (500MB DB, 1GB storage) | Monitor during M2; plan Pro upgrade before M4 (real data sync) |

---

## Success Criteria for M1-M3 Completion

- [ ] Security architecture document signed off by stakeholders
- [ ] AI backend answers English FAQs accurately in dev environment
- [ ] Model provider can be switched via env var (no code change)
- [ ] pgvector search returns relevant KB chunks for common questions
- [ ] Client can sign up, log in, and see a "My Account" placeholder
- [ ] All 11 Journey Tracking tables created and queryable
- [ ] RLS blocks Client A from seeing Client B's data (tested)
- [ ] Staff/Admin roles can access all client data (tested)
- [ ] No secrets exposed to frontend bundle (audited)
- [ ] Both EN and ES auth flows working
