# Ask the Genie – Full Requirements Document

## The Legal Document Genie

---

## 1. Project Overview

**Ask the Genie** is a bilingual (English/Spanish) AI chatbot for The Legal Document Genie. It guides clients from purchase through document delivery, answering questions, providing status updates, and connecting them with human support when needed.

**The chatbot NEVER gives legal advice.** It only provides procedural guidance, process explanations, and status updates.

---

## 2. Two-Phase Approach

### Phase 1: Public Genie
- Works on both English and Spanish websites
- No login required
- Answers general questions about services, pricing, and process
- Routes visitors to purchase or contact the team

### Phase 2: Personal Genie (Authenticated)
- Requires client login
- Shows real-time journey status for their specific matter
- Answers personalized questions about their case
- Shows assigned Care Team member
- Creates callback requests
- Escalates to human with full conversation summary

---

## 3. Implementation Order

1. **Ask the Genie – Public** (Start here)
2. **Journey Tracking System**
3. **Ask the Genie – Private (Personal Genie)**
4. **User Experience Journey**

**Important:** Complete and test current English/Spanish Shopify/Make/SendGrid/Clio workflows first before starting this project.

---

## 4. Technical Requirements

### 4.1 Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| AI Model (Development) | Google Gemini 2.5 Flash | Free/low-cost for building and testing |
| AI Model (Production) | Anthropic Claude Haiku 4 | Better guardrails and bilingual quality |
| Backend | Supabase Edge Functions | Chat backend, API endpoints |
| Database | Supabase Postgres + pgvector | Knowledge base, conversations, journey data |
| Authentication | Supabase Auth | Client login for both websites |
| Automations | Make.com | Task creation, notifications, integrations |
| Chat Widget | Shared React Component | One widget for both websites |

### 4.2 Supabase Setup Required

| Component | Purpose |
|-----------|---------|
| Authentication | Email/password or magic-link login |
| Edge Functions | Chat backend, AI provider adapter, escalation handler |
| genie_knowledge_base | Bilingual FAQ content with vector search |
| genie_conversations / genie_messages | Conversation and message history |
| genie_escalations | Records of every handoff to Care Team |
| journey_stages | Client journey status for Personal Genie |
| ai_prompts | Versioned system prompts (editable without code changes) |
| pgvector extension | Powers knowledge-base search |
| Row Level Security | Each client can only see their own data |

---

## 5. Chatbot Capabilities

### 5.1 Public Genie (No Login)

- Answer questions about services and pricing
- Explain the document preparation process
- Describe required documents
- Guide visitors to purchase
- Route to contact form or phone number
- Available in English and Spanish

### 5.2 Personal Genie (Logged In)

- Show current journey stage
- Explain what has been completed
- Explain what happens next
- Show missing information or documents
- Confirm intake status
- Show assigned Genie Care Team member
- Create callback requests
- Escalate to human with conversation summary

### 5.3 Language Support

- Automatic language detection
- Manual language switch option
- Same knowledge base in both languages
- Bilingual conversation history

---

## 6. Client Journey Stages

Every client follows the same Genie Journey regardless of package:

| Stage | What Happens |
|-------|--------------|
| Genie Welcome | Client purchases, receives welcome email and intake link |
| Genie Discovery | Client completes intake form |
| Genie Received | Intake submitted, confirmation sent |
| Genie Gold Review | Quality assurance review of all information |
| Genie Follow-Up | Missing information requested from client |
| Genie Workshop | Documents being prepared |
| Genie Final Check | Final quality review before delivery |
| Genie Portal | Documents delivered through Client Portal |
| Wish Granted | Matter completed, thank-you sent |

---

## 7. Service Tiers

All clients follow the same journey. The service tier determines the level of human care:

### Standard Package
- Branded automated communications
- Ask the Genie AI support
- Care Team access when client initiates contact
- Standard reminders and progress updates
- Genie Gold Review
- Secure portal delivery

### Mid-Tier Package
- Everything in Standard
- Priority response times
- More proactive follow-up when information is missing
- One scheduled guidance/check-in call
- Additional assistance navigating intake and document preparation

### Concierge Package
- Everything in Mid-Tier
- Personal welcome call after purchase
- Dedicated Genie Concierge (same person throughout journey)
- Proactive calls at important milestones
- Priority callbacks and support
- Personal follow-up when information is missing
- Document-ready call to confirm access and explain next steps
- Completion/thank-you call

---

## 8. Genie Care Team Integration

The Care Team is part of the journey, not just an escalation point.

### Proactive Outreach Triggers
- New Concierge purchase → Welcome call
- Intake not started within configured timeframe → Follow-up call
- Intake started but not completed → Guidance call
- Missing information during Gold Review → Information request call
- Documents approved and ready → Document-ready call
- Matter completed → Thank-you call

### AI-to-Human Handoff
When the AI cannot answer or a client requests a human:
1. AI prepares conversation summary
2. Creates task for appropriate Care Team member
3. Includes client context so client never repeats themselves
4. Seamless warm transfer

### Language-Based Routing
- English clients → English Care Team queue
- Spanish clients → Spanish Care Team queue

---

## 9. Dashboards Required

### 9.1 Client Genie Dashboard (Client-Facing)
- Current journey stage
- Completed stages
- Next step
- Intake status
- Missing information list
- Document status
- Assigned Care Team member
- Estimated next update
- Quick actions: Ask the Genie, Request a Call
- Link to Clio Client Portal

### 9.2 Genie Team Admin Dashboard (Internal)
- All active clients with journey stage and service tier
- Clients needing attention
- Callback requests queue
- Missing information follow-ups
- Concierge and Spanish support queues
- Overdue tasks
- Direct links to Clio matter, Shopify order, HubSpot contact

---

## 10. Email Communications

Branded emails sent at every major journey stage:

| Stage | Email |
|-------|-------|
| Genie Welcome | Welcome email with intake link |
| Intake Started | Reminder to complete intake |
| Intake Received | Confirmation and timeline |
| Genie Gold Review | Review started notification |
| Missing Info | Information request |
| Workshop | Documents being prepared |
| Final Check | Final review update |
| Documents Ready | Delivery notification with portal link |
| Wish Granted | Thank-you and satisfaction survey |

Each email personalized with: client name, service purchased, current stage, next step, support options, estimated next update.

---

## 11. Integration Requirements

### Shopify
- Trigger on order completion
- Capture: client name, email, purchased service, service tier, preferred language
- Create/update journey tracking record

### Clio Grow
- Intake form submission triggers journey update
- Sync intake status to journey tracking

### Clio Manage
- Matter creation triggers Gold Review stage
- Staff actions update journey tracking
- Document delivery through Client Portal

### Make.com
- Orchestrate all workflows
- Trigger stage-based emails
- Create staff tasks for callbacks and follow-ups
- Sync data between Shopify, Clio, and Supabase

### HubSpot
- CRM record updates
- Post-completion marketing
- Communication history logging

### SendGrid
- Deliver all branded journey emails
- Bilingual email templates

---

## 12. Security Requirements

- Client data isolated at database level (Row Level Security)
- Each client can only see their own information
- Only minimum necessary information sent to AI provider
- Conversation records retained per data retention policy
- Provider credentials stored securely in backend
- Care Team has full access to all client records
- AI can only fetch data for the logged-in client

---

## 13. Legal Guardrails

The AI must NEVER:
- Provide legal advice
- Interpret laws or regulations
- Recommend specific legal actions
- Comment on case outcomes
- Explain legal rights or obligations in a advisory manner

The AI SHOULD:
- Explain the process and timeline
- Describe what documents are needed
- Show current status and next steps
- Answer questions about how to use the platform
- Redirect legal questions to Care Team or licensed attorney

---

## 14. Success Metrics

- 24/7 assistant availability in English and Spanish
- Measurable drop in repetitive questions to Care Team
- Every escalation includes full context (no client repeats themselves)
- Zero confirmed legal-advice responses in production
- Clients report clearer visibility into their journey

---

## 15. Prerequisites Before Starting

- [ ] Current English and Spanish Shopify/Make/SendGrid/Clio workflows fully tested and working
- [ ] Final bilingual FAQ content available
- [ ] API access for Shopify, Clio, HubSpot, Make.com
- [ ] Communication templates and branding guidelines
- [ ] Business rules for AI scope (what it can/cannot answer)
- [ ] Data retention policy confirmed
- [ ] Concierge workflow rules confirmed (when to make proactive calls)
- [ ] Genie Care Team member assignments confirmed

---

## 16. Delivery Timeline

| Week | Focus |
|------|-------|
| 1 | Discovery & Foundation (Supabase setup, FAQ content, architecture) |
| 2 | Core AI Backend (AI provider, RAG pipeline, API endpoints) |
| 3 | Authentication & Journey Tracking (Supabase Auth, journey schema, RLS) |
| 4 | Bilingual Experience & Integrations (Spanish KB, language detection, widget embed) |
| 5 | Escalation & Journey Dashboard (Make.com escalation, Care Team dashboard) |
| 6 | Personal Genie Experience (Authenticated personalized responses) |
| 7 | Production Readiness (Claude Haiku 4, security testing, UAT) |
| 8 | QA, Launch & Monitoring (Regression testing, monitoring, deployment) |

---

## 17. Future Enhancements (Post-Launch)

- Proactive reminders and expanded Personal Genie personalization
- Custom operational dashboard (when volume outgrows current setup)
- Dedicated call platform with HubSpot integration
- Automatic call logging and advanced reporting
- Genie character visual representation
- Genie Portal integration with Clio Client Portal
