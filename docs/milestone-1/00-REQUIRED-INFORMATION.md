# M1 — Required Information From Stakeholder

> These items could not be determined from the codebase. Provide them to complete the M1 documentation for review/approval.

---

## 1. External System Integrations

### Clio
| # | Question | Needed For |
|---|---|---|
| 1 | Which Clio product/plan do you use (Clio Manage, Clio Grow, or both)? | Determines which API is available |
| 2 | What client fields exist in Clio (custom fields, standard fields)? | Sync mapping in 02-data-flow |
| 3 | What matter statuses does Clio use? | Journey stage mapping in 04-taxonomy |
| 4 | Do you have Clio API credentials already configured anywhere? | Provisioning in 05 |
| 5 | Roughly how many active client matters are there? | Database sizing in 05 |

### Make.com
| # | Question | Needed For |
|---|---|---|
| 1 | Which Make.com plan are you on? | Operation limits |
| 2 | What Make.com scenarios already exist (list them)? | Reuse vs. rebuild in 07-review |
| 3 | Is Make.com already connected to Clio, Shopify, and/or HubSpot? | Integration complexity |
| 4 | Approximate monthly operation usage? | Capacity planning |

### Shopify
| # | Question | Needed For |
|---|---|---|
| 1 | Are there existing Shopify webhooks to Make.com? | Purchase → journey sync |
| 2 | Approximate order volume per month? | Sync capacity |
| 3 | Is order data (customer, product, plan) available to store in journey tables? | Journey tracking sync |

### HubSpot
| # | Question | Needed For |
|---|---|---|
| 1 | Is HubSpot actively in use? | Whether to build the integration |
| 2 | If yes, what HubSpot plan and what data is in it? | Sync mapping |

---

## 2. Data & Retention

| # | Question | Needed For |
|---|---|---|
| 1 | What data retention period is required for Genie conversation history? (e.g., 30/90/180 days) | 01-data-classification §4 |
| 2 | What retention is required for escalation records and journey data? | 01-data-classification §4 |
| 3 | Confirm that NO sensitive PII (SSN, DOB, financials, full documents) should ever be sent to the AI provider | 01-data-classification §2 |
| 4 | Is the Spanish website a separate domain or a subdomain of the English site? (affects CORS + auth cross-site login) | 03-auth + 05-provisioning |

---

## 3. Roles & People

| # | Question | Needed For |
|---|---|---|
| 1 | How many staff/admins will the Care Team have (initial count)? | 03-auth role counts |
| 2 | Provide the email(s) for initial admin account(s) | 03-auth setup |
| 3 | Provide the email(s) for initial staff account(s) | 03-auth setup |
| 4 | Who is the named content/QA owner for bilingual FAQ? | 07-review action items |

---

## 4. Journey Tracking / Business Rules

| # | Question | Needed For |
|---|---|---|
| 1 | Confirm the journey stages in 04-taxonomy match how your team works today (inquiry → consultation → docs → prep → review → approved → filed/delivered → completed). Is there a real "filing" step for each service, or only for some? | 04-taxonomy §3 |
| 2 | For which services is court filing included vs. client-managed? (Divorce VIP may be the only filing service.) | 04-taxonomy §3 |
| 3 | Is there an internal task workflow the team uses today that should map to the `tasks` table? | 04-taxonomy |
| 4 | Does the Care Team have a defined SLA for first response to a client? (Jeopardizes outreach rules.) | 04-taxonomy §6 |
| 5 | Confirm that "abandoned after 14 days of no activity" is a reasonable rule. | 04-taxonomy |

---

## 5. Security & Compliance

| # | Question | Needed For |
|---|---|---|
| 1 | Is there a documented data-retention policy (CCPA/CPRA) I should align the retention table with? | 01-data-classification |
| 2 | Do you have a preferred independent third-party security reviewer identified? (Needed for M10, but good to flag early.) | 06-security-testing §5 |
| 3 | Confirm the section in the Privacy Policy about data-sharing is accurate as documented (Shopify, Clio, Zapier, Readdy) — align journey data handling with it. | 07-review |
| 4 | Any requirement to geo-locate data or specific region for backups (California only)? | 05-provisioning |

---

## 6. Scope Confirmations

| # | Question | Needed For |
|---|---|---|
| 1 | Confirm both websites (EN + ES) should share ONE Supabase project and ONE login. | 03-auth cross-site login |
| 2 | Confirm auth methods: email/password + magic link (no Google/Apple OAuth for now). | 03-auth |
| 3 | Confirm the Spanish website domain/URL (for CORS whitelist). | 05-provisioning §8 |
| 4 | Should the Personal Genie (phase 2) read journey data only, or also be able to present documents to the client? (Docs are T1 — likely display-only via Clio link.) | 01-data-classification |

---

## 7. Additional Notes

- The existing `ask-the-genie` function works and will be refactored (not rewritten) in M2.
- The current `.env` `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_ANON_KEY` are confirmed valid.
- No database tables exist yet — all schema work is new.
- The knowledge base is currently static text; moving to pgvector is part of M2.
- Provide the Spanish site URL so CORS and Auth redirect URLs can be correctly configured.

---

## Priority: Items blocking finalization of M1 docs

1. **Spanish website URL** (blocks 05-provisioning CORS + 03-auth cross-site)
2. **Clio matter statuses + API access** (blocks 02-data-flow sync mapping + 04-taxonomy)
3. **Make.com scenario list** (blocks 07-review reuse/rebuild decision)
4. **Data retention confirmations** (blocks 01-data-classification §4 sign-off)
5. **Initial admin/staff emails** (blocks 03-auth role setup)
6. **Journey stage confirmation for each service** (blocks 04-taxonomy sign-off)
