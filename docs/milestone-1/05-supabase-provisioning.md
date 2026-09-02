# M1 — Supabase Provisioning & Migration Plan

> **Milestone 1, Deliverable 5** — Provision the Supabase project, enable required extensions, and plan the migration folder structure.

---

## 1. Current Supabase Project Status

| Property | Value |
|---|---|
| **Project Reference** | `lemdvacgqrccjehwvvaz` |
| **Project Name** | Legal Document Genie (via Readdy) |
| **Organization** | `odmueutigswrrinyfhfm` |
| **URL** | `https://lemdvacgqrccjehwvvaz.supabase.co` |
| **Anon Key** | `sb_publishable_RJaO1gbdgY9KnPv-LrjW8Q_0AxgfNl8` |
| **Branch** | `main` |
| **Current Tables** | None (no migrations exist) |
| **Current Extensions** | None enabled for project use |

---

## 2. Required Extensions

| Extension | Purpose | Required For | How to Enable |
|---|---|---|---|
| `pgvector` | Vector similarity search | RAG pipeline — knowledge base semantic search | `CREATE EXTENSION IF NOT EXISTS vector;` |
| `uuid-ossp` | UUID generation | Primary keys for all tables | `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";` |
| `pgcrypto` | Encryption utilities | Password hashing verification (backup) | `CREATE EXTENSION IF NOT EXISTS pgcrypto;` |

### Enable via SQL

```sql
-- Run in Supabase SQL Editor or via migration
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

### Enable via Supabase Dashboard

1. Go to https://supabase.com/dashboard/project/lemdvacgqrccjehwvvaz/database/extensions
2. Search for `vector` → Click Enable
3. Search for `uuid-ossp` → Click Enable
4. Search for `pgcrypto` → Click Enable

---

## 3. Migration Folder Structure

```
supabase/
  migrations/
    00001_extensions.sql              -- pgvector, uuid-ossp, pgcrypto
    00002_genie_knowledge_base.sql    -- KB table with pgvector
    00003_clients.sql                 -- Client profiles
    00004_matters.sql                 -- Matter records
    00005_journey_stages.sql          -- Journey stage tracking
    00006_milestones.sql              -- Milestone checkpoints
    00007_communications.sql          -- Communication logs
    00008_missing_information.sql     -- Missing info tracker
    00009_tasks.sql                   -- Care Team tasks
    00010_genie_conversations.sql     -- Genie chat sessions
    00011_genie_messages.sql          -- Chat message history
    00012_genie_escalations.sql       -- Escalation records
    00013_ai_prompts.sql             -- Versioned system prompts
    00014_rls_policies.sql            -- All RLS policies
    00015_auth_helpers.sql            -- get_user_role(), is_staff_or_admin()
    00016_indexes.sql                 -- Performance indexes
    00017_seed_data.sql              -- Initial data (KB seed, default prompts)
  functions/
    _shared/
      ai/
        provider.ts                   -- AI provider abstraction (M2)
        retry.ts                      -- Retry logic (M2)
      auth/
        middleware.ts                 -- Authorization middleware (M3)
      genie/
        prompt.ts                     -- System prompt builder (existing)
        knowledge.ts                  -- KB barrel (existing)
        routes.ts                     -- Route whitelist (existing)
        kb/                           -- 12 topic files (existing)
      logger.ts                       -- Structured logging (M2)
      secrets.ts                      -- Secrets validation (M2)
      rate-limit.ts                   -- Rate limiting (extract from index.ts)
```

---

## 4. Migration Execution Order

Migrations are numbered and execute in order. Each migration is idempotent (safe to re-run).

```
Step 1: Extensions (00001)
  ↓
Step 2: Tables (00002-00013) — can run in any order after extensions
  ↓
Step 3: RLS Policies (00014) — must run after all tables exist
  ↓
Step 4: Auth Helpers (00015) — must run after RLS
  ↓
Step 5: Indexes (00016) — must run after all tables
  ↓
Step 6: Seed Data (00017) — must run after tables + KB embedding
```

---

## 5. Table Summary (Detailed Schemas in 00002-00013)

| Table | Purpose | Row Count (est.) | Growth Rate |
|---|---|---|---|
| `genie_knowledge_base` | Bilingual FAQ + procedures with embeddings | ~200 rows | Low (manual updates) |
| `clients` | Client profiles (synced from Clio) | Hundreds-thousands | Per new client |
| `matters` | Matter records per client | 1-3 per client | Per new matter |
| `journey_stages` | Stage transition history | 5-12 per matter | Per stage change |
| `milestones` | Achievement checkpoints | 3-8 per matter | Per milestone |
| `communications` | Interaction logs | 5-20 per matter | Per interaction |
| `missing_information` | Outstanding doc requests | 0-5 per matter | Per missing item |
| `tasks` | Care Team work items | 2-10 per matter | Per task |
| `genie_conversations` | Chat sessions | 1-5 per client | Per chat session |
| `genie_messages` | Individual chat messages | 5-50 per conversation | Per message |
| `genie_escalations` | Human handoff records | 0-2 per conversation | Per escalation |
| `ai_prompts` | Versioned system prompts | ~5-10 total | Rare (config changes) |

---

## 6. Storage & Performance Estimates

### Supabase Free Tier Limits

| Resource | Free Tier Limit | Estimated Usage | Headroom |
|---|---|---|---|
| Database size | 500 MB | ~50-100 MB (initial) | ✅ 400+ MB free |
| Storage | 1 GB | ~100 MB (KB + conversations) | ✅ 900 MB free |
| Edge Function invocations | 500K/month | ~50-100K/month | ✅ 400K+ free |
| Auth users | Unlimited | Hundreds-thousands | ✅ No limit |
| Real-time connections | 200 concurrent | ~50 concurrent | ✅ 150+ free |
| Bandwidth | 5 GB/month | ~1-2 GB/month | ✅ 3+ GB free |

### When to Upgrade to Pro ($25/month)

Upgrade when ANY of these thresholds are hit:
- Database size > 400 MB
- Edge Function invocations > 400K/month
- Bandwidth > 4 GB/month
- Need for point-in-time backup
- Need for custom domain on Edge Functions

---

## 7. Supabase Dashboard Configuration

### Auth Settings

| Setting | Value | Notes |
|---|---|---|
| Site URL | `https://thelegaldocumentgenie.com` | For redirect after email confirmation |
| Additional Redirect URLs | Both website domains | For cross-site login |
| JWT Expiry | 3600 (1 hour) | Access token lifetime |
| Refresh Token Rotation | Enabled | Security best practice |
| Enable Email Confirmations | Yes | Required for production |
| Password Minimum Length | 8 characters | Security requirement |

### API Settings

| Setting | Value | Notes |
|---|---|---|
| Anon Key | Current key | Already configured in `.env` |
| Service Role Key | Keep secret | Only for Make.com + admin operations |
| JWT Secret | Auto-generated | Do not change after initial setup |

### Database Settings

| Setting | Value | Notes |
|---|---|---|
| Default Schema | `public` | All tables in public schema |
| Row Level Security | Enabled per table | Must be explicitly enabled |
| Connection Pooler | Transaction mode | For Edge Functions |

---

## 8. Environment Variables

### Supabase Secrets (Edge Function env)

```bash
# AI Provider
GEMINI_API_KEY=<your-gemini-api-key>
GEMINI_MODEL=gemini-3.7-flash
GROQ_API_KEY=<your-groq-api-key>  # Optional fallback

# Shopify
SHOPIFY_DOMAIN=puzzfn-jt.myshopify.com
SHOPIFY_STOREFRONT_ACCESS_TOKEN=<your-storefront-token>

# CORS
ALLOWED_ORIGINS=https://thelegaldocumentgenie.com,https://thelegaldocumentgenie.es

# Future (M4+)
CLIO_API_KEY=<your-clio-api-key>
CLIO_WEBHOOK_SECRET=<your-webhook-secret>
```

### Frontend Environment Variables (`.env`)

```bash
VITE_PUBLIC_SUPABASE_URL=https://lemdvacgqrccjehwvvaz.supabase.co
VITE_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_RJaO1gbdgY9KnPv-LrjW8Q_0AxgfNl8
```

**⚠️ SECURITY:** The anon key is safe to expose in the frontend. It is designed for public use and is restricted by RLS policies. The service role key must NEVER appear in frontend code.

---

## 9. Backup & Recovery

### Supabase Free Tier

- **Daily backups:** Automatic (7-day retention)
- **Point-in-time recovery:** Not available on Free tier
- **Manual backup:** Via `pg_dump` (Supabase CLI or direct)

### Recommended Backup Strategy

| Backup Type | Frequency | Retention | Method |
|---|---|---|---|
| Automatic daily backup | Daily | 7 days | Supabase managed |
| Manual pg_dump | Weekly | 30 days | `supabase db dump` |
| Migration history | Per migration | Indefinite | Git (migration files in repo) |
| KB seed data | Per update | Indefinite | Git (KB files in repo) |

### Recovery Procedure

```bash
# 1. Restore from Supabase dashboard (automatic backup)
# 2. Or restore from manual dump:
supabase db dump --db-url <connection-string> > backup.sql
psql <connection-string> < backup.sql
# 3. Re-run any migrations not in the backup
```

---

## 10. Provisioning Checklist

- [ ] pgvector extension enabled
- [ ] uuid-ossp extension enabled
- [ ] pgcrypto extension enabled
- [ ] Auth settings configured (site URL, redirects, JWT expiry)
- [ ] Password requirements set (min 8 chars)
- [ ] Email confirmations enabled
- [ ] Service role key secured (not in frontend code)
- [ ] CORS configured for both website domains
- [ ] Migration folder structure created
- [ ] First migration (extensions) written and tested
- [ ] Backup strategy documented
- [ ] Environment variables audit complete

---

**Document Status:** Draft — Pending Stakeholder Review
**Owner:** Engineering Lead
**Review By:** End of Week 1
