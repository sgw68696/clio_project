## Ask the Genie – AI Assistant & Journey Tracking System

Project Recommendation & Implementation Plan

## Executive Summary

Ask the Genie is a bilingual (English/Spanish) AI assistant for the Legal Document Genie client journey. It launches in two connected stages: a public assistant that answers general questions on both websites, and an authenticated Personal Genie that gives each logged-in client answers based on their own matter's real status.

The assistant is built to stay strictly within procedural guidance, journey status, and document questions — it never gives legal advice — and hands off to the Genie Care Team seamlessly, with full context, whenever a conversation needs a human.

This plan is scoped to launch both the public assistant and the core Personal Genie experience within a 12- week delivery window, organized around 10 delivery milestones, building on your existing React websites, Supabase, and Make.com. Security is validated at three internal checkpoints along the way, and the final milestone is an independent third-party security review and final launch gate, so the Personal Genie is validated by an outside reviewer — with buffer time built in for remediation — before real clients begin using it.

## What This Delivers

- A 24/7 bilingual assistant on both the English and Spanish websites.

- A personalized client portal experience where logged-in clients see their real journey status, milestones, and next steps.

- A seamless handoff to your team whenever a conversation needs a human — with no client ever repeating themselves.

- A foundation built to grow, on infrastructure you already use, so nothing here is thrown away as the product matures.

## Recommended Technology Approach

The approach is intentionally built on your current stack — two React websites and Supabase — rather than introducing new vendors. Make.com continues to run the automations it already does well; it is not used to power live conversation.

| Layer | Recommendation | Why |
| --- | --- | --- |
| AI model — build phase | Google Gemini 2.5 Flash | Free/low-cost tier keeps development spend near zero while prompts and logic are refined |
| AI model — production | Anthropic Claude Haiku 4 | Stronger guardrail adherence and reliable English/Spanish quality for live client support |
| Chat backend | Supabase Edge Functions | Already connected to both sites; low latency; no new vendor |
| Knowledge & conversation storage | Supabase Postgres + pgvector | One database for FAQ search, journey context, and conversation logs |


| Layer | Recommendation | Why |
| --- | --- | --- |
| Authentication (Phase 2) | Supabase Auth | Single login across both websites and the future Genie Portal |
| Automation & escalation actions | Make.com (existing) | Already integrated with Clio and Shopify — reused for task creation and notifications only |
| Chat widget | Shared React component | One build, embedded on both existing sites, consistent experience |
| Care Team operational view | Genie Journey Dashboard (React) | Built on the same stack; gives staff live visibility with one-click links into Clio, Shopify, HubSpot |

## A cost-conscious, flexible AI choice

Development uses Google Gemini 2.5 Flash, which is free or near free to run, so building and refining the assistant costs very little. Production switches to Anthropic Claude Haiku 4, chosen for its reliability at holding the line on "no legal advice" and its strong English/Spanish quality — the priority once real clients are talking to it. The assistant is built so this switch (or any future model change) is a configuration change only, with no impact on the websites, the database, or the business logic.

## Supabase as the Backend Foundation

Supabase is recommended as the single backend for the database, the client login system, and — per the update below — the Journey Tracking System, since it is already connected to the English website and Spanish site.

## Available now, at no additional cost

The Supabase Free Plan comfortably covers development, testing, and the initial launch — including the database, the chat backend, authentication, and the knowledge-base search. There is no new subscription required to begin.

## Scales without a rebuild

If client volume later requires more capacity, the only change needed is upgrading to the Supabase Pro plan. It is the same project, the same data, and the same code — a plan upgrade, not a migration or a re-platform.

## What will be set up in Supabase

| Component | Purpose |
| --- | --- |
| Authentication | Email/password or magic-link login, shared across both websites and the future portal |
| Edge Functions | Chat backend, AI provider adapter, and escalation handler |
| genie_knowledge_base | Bilingual FAQ and procedural content, with vector search enabled |
| genie_conversations / genie_messages | Conversation and message history |
| genie_escalations | Structured record of every handoff to the Care Team |


| Component | Purpose |
| --- | --- |
| journey_stages | Synced client journey status for the Personal Genie (Phase 2) |
| ai_prompts | Versioned system prompts, editable without a code deployment |
| Storage bucket | For client documents referenced in conversation, once needed |
| pgvector extension | Powers knowledge-base and journey-context search |
| Row Level Security policies | Guarantees each client can only ever see their own data |

## Client Login: Closing an Existing Gap

Neither website currently has a working login system. This is a real, necessary piece of new work for Phase 2 — not something that can simply be switched on — and it is accounted for directly in the delivery plan below.

- Public assistant (Week 1–3): works for every visitor with no login required.

- Personal Genie (Week 4 onward): requires a client to be logged in, so the system can safely show only their own information.

- One login for everything: Supabase Auth becomes the single sign-on for both websites and the future Genie Portal, so a client's journey, documents, and conversation history are all reachable under one secure account.

## Journey Tracking: Also Built From Scratch

## Journey Tracking System

I previously recommended Airtable as the Journey Tracking System. Now that Ask the Genie is built on Supabase, and the Personal Genie reads live client journey data directly from it, we recommend against Airtable. Keeping tracking data in a separate system would create two sources of truth — one for the team, one for the AI — with a constant sync between them and a constant risk of drift. This plan consolidates journey tracking into Supabase, the same database the AI already uses.

## Why This Update Is the Right Call

Airtable was recommended for its native Make.com integration, a simple operational dashboard, powerful filtering and reporting, and fast setup. That was the right call before the AI assistant was scoped. With Ask the Genie now built on Supabase, four reasons argue against Airtable as the tracking system:

- It would become a second source of truth. The AI must read journey data from Supabase; if that data lives in Airtable, it has to be copied over, creating a sync dependency and the risk that staff and the AI see different versions of the same client's status.

- Client-level security is weak. Airtable permissions are coarse and cannot guarantee that each client can only ever see their own data, the way the client portal and Personal Genie require.

- It does not scale well. Airtable has record limits and slower API performance as volume grows — the opposite direction from where this platform is headed.

- It adds a vendor and a cost. One more subscription to manage, for a layer that a system you already run can provide better.

The principle that decides this is simple: one journey, one source of truth.


## The Recommended Design

- Data layer — Supabase (Postgres) holds every client's journey record. This is the single source of truth, read by both the Genie Care Team and the AI.

- Human layer — a lightweight Genie Journey Dashboard built on the same React stack as your existing websites, giving the Care Team full visibility and control.

- Integration layer — Make.com and Supabase Edge Functions synchronize data from Shopify, Clio Grow, Clio Manage, and HubSpot into that one system.

## Comparing the Options

| Capability | Supabase + React Dashboard | Airtable | Clio Only |
| --- | --- | --- | --- |
| AI (Personal Genie) access | Reads the same tables directly — no sync, no drift | Needs a second sync to Supabase | Not suited for AI access |
|   | Human team access Full dashboard + one-click deep links into Clio, Shopify, HubSpot | Good grid/kanban UI Weak operational | dashboard |
| Security (client isolation) | Postgres Row Level Security — enforced at the database level | Coarse, not client-level | Partial |
| Reuses current stack | Yes — React + Supabase already in use | No — new vendor | Already paid for |
| Cost | Free to start; single plan upgrade later | New subscription | Already paid for |
| Scales without rebuild | Yes | Record caps, slower API N/A |   |

The final answer: Supabase as the Journey Tracking System, with a React dashboard for the team. It is the only option where the same database serves the AI and the humans with zero duplication, true per-client security, and no new vendor.

## Keeping the Assistant on Task

The assistant is scoped, in every conversation, to procedural guidance, journey status, document questions, and platform navigation. It is explicitly instructed to never answer questions that require legal interpretation or advice, and to redirect those, warmly and clearly, to the Genie Care Team or a licensed attorney.

When a conversation needs a human — a direct request, a question outside its scope, or a client who seems unhappy with the answers it's giving — it prepares a clear summary and hands the conversation to your team automatically, through the Clio and Make.com workflow you already use. The client is never asked to repeat themselves.

## 12-Week Delivery Plan — 10 Milestones

This timeline reflects a focused, parallel-track build: workstreams for the public assistant, client login, journey data, and security run alongside each other rather than one after another. It assumes a small dedicated team (roughly two engineers and one content/QA owner) working throughout. The 12 weeks are organized around 10 delivery milestones — including three internal security checkpoints and an independent third-party review


— with two weeks (4 and 10) reserved as dedicated build and hardening time ahead of the next milestone, rather than compressing that work into the surrounding weeks.

## Delivery Milestones at a Glance

| # | Milestone | Week | Description |
| --- | --- | --- | --- |
| M1 | Security Architecture & Data Flow Approved | 1 | Security architecture, client data classification, and the approved Clio → Supabase → AI Provider data flow are signed off before backend build work begins. |
| M2 | Secure AI Backend Foundation Live | 2 | AI backend answering English FAQs accurately in the development environment, running on a credential- protected, secure backend. |
| M3 | Authentication & Journey Tracking Foundation Complete | 3 | Supabase Auth, Row Level Security, and role-based permissions are in place, and the Journey Tracking schema is ready for integrations. |
| M4 | Security Checkpoint 1 Passed — Real Data Sync Enabled | 4 -5 | Data mapping, minimization, authentication, RLS, secrets protection, and Client A/B isolation are verified before real client data is synchronized into Supabase. |
| M5 | Bilingual Assistant Live with Journey Sync | 6 | The fully bilingual assistant is running on staging with live Journey Tracking synchronization from real client data. |
| M6 | Escalation & Journey Dashboard Operational | 7 | The escalation workflow and Care Team dashboard are live, with staff and administrator access validated and separated from client access. |
| M7 | Security Checkpoint 2 Passed — Personal Genie Cleared for Real Data | 8 | Cross-client access, prompt-injection, session, and data- minimization testing are passed before the Personal Genie is allowed to touch real client-specific data. |
| M8 | Personal Genie Live for Internal Testing | 9 | The authenticated Personal Genie is delivering personalized, journey-aware responses in a controlled internal test environment. |
| M9 | Security Checkpoint 3 Passed — Release Candidate Approved | 10-11 | The final internal security review is complete and a production-ready release candidate is approved for submission to independent review. |
|   | M10 Final Launch Gate Passed — System Launched | 12 | The independent third-party security review is complete, required findings are remediated, and Ask the Genie, the Personal Genie, and the Genie Journey Dashboard are launched to real clients. |

## Week-by-Week Plan

|   | Week Focus | Key Activities | Deliverable |
| --- | --- | --- | --- |
| 1 | Discovery, Foundation & | • Finalize bilingual FAQ content and escalation criteria with the Care Team. | Milestone 1 — Security Architecture & Data Flow Approved. Approved |


|   | Week Focus | Key Activities | Deliverable |
| --- | --- | --- | --- |
|   | Security Architecture M1 | • Provision Supabase project (database, pgvector, Edge Functions). • Define Journey Tracking taxonomy, milestones, service tiers, and outreach rules. • Review current Shopify, Clio, and Make.com architecture. • Define security architecture and client data classification. • Define the approved Clio → Supabase → AI Provider data flow, identifying which information can leave Clio and which must remain exclusively in Clio. • Define the authentication/authorization model, and Client/Staff/Administrator roles. • Define data-minimization requirements and the initial security testing strategy. | content, finalized architecture, Journey taxonomy, and a fully provisioned Supabase environment. |
| 2 | Core AI Backend & Secure Backend Foundation M2 | • Build AI provider abstraction layer. • Integrate development model (Gemini 2.5 Flash). • Implement RAG pipeline for FAQ knowledge base. • Create initial API endpoints and logging. • Build secure server-side functions with secrets management and AI Provider credential protection. • Establish secure API architecture, a logging approach, and AI data-minimization controls. • Confirm no API keys, Clio credentials, or Supabase service-role keys are ever exposed to frontend/browser code. | Milestone 2 — Secure AI Backend Foundation Live. AI backend answering English FAQs accurately on the development environment, built on a secure backend foundation. |
| 3 | Authentication, Authorization & Journey Tracking Foundation M3 | • Implement Supabase Auth for both websites. • Create Journey Tracking schema (clients, matters, stages, milestones, communications, missing information, tasks). • Configure Row Level Security (RLS). • Define and enforce role-based permissions for Client, Staff, and Administrator, backed by server- side authorization. • Begin Client A vs. Client B access-control testing to confirm client-data isolation before integrations begin. | Milestone 3 — Authentication & Journey Tracking Foundation Complete. Secure authentication and role- based permissions working, and Journey Tracking database ready for integrations. |
| 4 | Bilingual Build & Data-Sync Preparation | • Load and QA the Spanish knowledge base against the approved content. • Add automatic language detection and a manual language switch on staging. • Embed the chat widget into both websites. • Build the Shopify, Clio, and Make.com synchronization logic, running only against synthetic/test client data. | Bilingual assistant and data-sync pipeline built and verified against synthetic data, ready for Security Checkpoint 1 testing. |


|   | Week Focus | Key Activities | Deliverable |
| --- | --- | --- | --- |
|   |   | • Prepare the Security Checkpoint 1 test plan and test data set. |   |
| 5 | Security Checkpoint 1 & Data Synchronization M4 | • Execute Security Checkpoint 1: verify approved data mapping, data minimization, authentication, authorization, RLS, role permissions, secrets/API protection, encryption in transit, session security, logging, backup/recovery configuration, and Client A vs. Client B isolation. • Remediate any findings and retest before proceeding. • Enable Shopify, Clio, and Make.com synchronization of real client data into Supabase once the checkpoint has passed. • Real client data is not synchronized until Security Checkpoint 1 has passed. | Milestone 4 — Security Checkpoint 1 Passed. Real client data synchronization enabled for the first time. |
| 6 | Bilingual Experience Rollout & Journey Sync Live M5 | • Finalize the bilingual assistant on staging with full English/Spanish switching. • Confirm Journey Tracking data is synchronizing correctly from real client records. • Regression-test client-data isolation now that real data is flowing through the system. | Milestone 5 — Bilingual Assistant Live with Journey Sync. Fully bilingual assistant running on staging with live Journey Tracking synchronization. |
| 7 | Escalation & Journey Dashboard M6 | • Connect the AI escalation flow to the existing Make.com → Clio workflow. • Validate synchronized Journey data. • Develop the Care Team dashboard for client progress tracking. • Implement the notification workflow. • Validate staff access, administrator access, journey-data access, and client-data permissions. • Test for unauthorized access attempts and dashboard/API authorization to confirm staff/admin access is appropriately separated from client access. | Milestone 6 — Escalation & Journey Dashboard Operational. Working escalation process with a live Journey Tracking dashboard for internal teams. |
| 8 | Personal Genie Build & Security Checkpoint 2 M7 | • Build the authenticated Personal Genie experience and the Personalized Context Engine: User → Personal Genie → Authentication/Authorization → Approved Client/Matter Data → AI Context → AI Provider → Response. • Retrieve only the minimum approved information required for the current request — the Personal Genie never receives the entire client record. • Test for Client A attempting to access Client B, manipulated client/matter IDs, unauthorized API requests, session manipulation, expired/invalid sessions, cross-client database access, prompt- injection attempts, data leakage, and AI Provider payload/data minimization. | Milestone 7 — Security Checkpoint 2 Passed. The Personal Genie is approved to access real client-specific information. |


|   | Week Focus | Key Activities | Deliverable |
| --- | --- | --- | --- |
|   |   | • Execute Security Checkpoint 2; remediate and retest as needed. |   |
| 9 | Personal Genie Experience Complete M8 | • Complete client-specific conversation flows and journey/milestone retrieval. • Run internal testing of the Personal Genie against real, checkpoint-approved client data in a controlled environment. • Refine response quality and bilingual behavior specifically for the Personal Genie. | Milestone 8 — Personal Genie Live for Internal Testing. Logged-in Personal Genie delivering personalized, security- validated responses based on each client's journey. |
| 10 | Production Readiness & Internal Security Testing | • Switch the production AI model to Claude Haiku 4. • Perform legal guardrail validation. • Run expanded security regression testing: authentication, authorization, RLS, client-data isolation, API security, session security, permission testing, Personal Genie access controls, AI data-flow validation, and data leakage testing. • Optimize AI responses and performance. • Begin client acceptance testing (UAT). | Production-ready system validated for security, performance, and legal compliance, with UAT underway and buffer time reserved for remediation. |
| 11 | Internal Security Review & Release Candidate M9 | • Conduct the final internal security review: production secrets review, environment configuration review, logging and monitoring review, backup/recovery review, data- minimization review, and RLS/authorization review. • Perform Client A vs. Client B isolation regression testing and Personal Genie security regression testing. • Complete bilingual regression testing and deploy the monitoring dashboard (usage, escalations, unanswered questions, AI performance). • Finalize production configuration and remediate any internally identified findings. • Prepare the production-ready release candidate. | Milestone 9 — Security Checkpoint 3 Passed. Production-ready release candidate approved for submission to the independent third-party security review. |
| 12 | Independent Third-Party Security Review & Final Launch Gate M10 | • An independent, qualified third-party security professional reviews and tests the production- ready system: authentication, authorization, client- data isolation, API security, Supabase/RLS configuration, session security, secrets exposure, Personal Genie access controls, AI/data-flow security, data leakage scenarios, and common application security vulnerabilities. • Document any findings, remediate required issues, and retest the applicable fixes. • Obtain final launch approval. | Milestone 10 — Final Launch Gate Passed. Independently reviewed, security-validated production system launched to real clients. |


|   | Week Focus | Key Activities | Deliverable |
| --- | --- | --- | --- |
|   |   | • Deploy Ask the Genie, the Personal Genie, and the Genie Journey Dashboard to production, with post-launch monitoring and support in place. |   |

Scope note: to hit this 12-week window, the Personal Genie launches with its core experience — real journey status, milestones, documents, and contextual escalation — activated for real clients only after Milestones 4, 7, and 9 (Security Checkpoints 1–3) and Milestone 10 (the independent third-party security review) have been passed. Proactive reminders and expanded personalization are recommended as a fast-follow enhancement in the weeks immediately after launch, once real usage data is available to prioritize them.

## Security & Privacy

## Data Architecture: Three Layers of Trust

Clio — System of Record. Clio remains the secure system of record for actual legal documents, client files, sensitive source information, and complete legal/matter records.

Supabase — Controlled Genie Data Layer. Supabase stores only the minimum information required for Genie journey tracking, Personal Genie functionality, approved client/matter context, and conversation functionality where required.

AI Provider — Limited Processing Layer. The AI Provider receives only the minimum approved context required for generating a response. Complete client records, legal documents, or unnecessary sensitive information are never sent to the AI Provider.

## Core Security Controls

- Every client's data is isolated at the database level via Row-Level Security, so one client can never see another's information.

- Role-based permissions separate Client, Staff, and Administrator access, enforced with least-privilege principles and server-side authorization.

- Only the minimum information needed to answer a question is ever sent to the AI provider.

- All provider credentials, Clio credentials, and Supabase service-role keys are stored securely in the backend and are never exposed on either website.

- All traffic is encrypted in transit (TLS), with secure session handling throughout.

- Logging and monitoring are in place across the AI backend, authentication, and escalation workflows.

- Backup and recovery configurations are established and validated as part of the security checkpoints.

- Conversation records are retained according to your data retention policy, to be confirmed with your team.

- The Genie Care Team has full access to all client records through the dashboard; the AI and the Personal Genie can only ever fetch data belonging to the logged-in client.

- The Personal Genie carries dedicated authorization checks and is tested against prompt-injection and data-leakage scenarios, in addition to standard access-control testing.

## Client A vs. Client B: A Non-Negotiable Requirement

Client A must never be able to access Client B's information. This is an explicit acceptance and security requirement, tested at the database level, the API level, the authentication/session level, the dashboard level, the Personal Genie level, and the AI context/data-retrieval level. Changing a client ID, matter ID, URL


parameter, request payload, or similar identifier must never allow one client to retrieve another client's information.

## Development and Test Data

Synthetic/test client data will be used during development and security testing. Real client data is only introduced after the applicable security controls have been implemented and validated at the checkpoint below — production client data is not used for testing ahead of those checkpoints.

## Security Release Sequence

Security Architecture & Data Classification (Milestone 1)

↓

Security Controls Implemented Throughout Development (Milestones 2–3)

↓

Security Checkpoint 1 — Before Real Client Data Sync (Milestone 4)

↓

Security Checkpoint 2 — Before Personal Genie Accesses Real Client Data (Milestone 7)

↓

Internal Security & Production Readiness Testing (Week 10)

↓

Security Checkpoint 3 — Internal Production Approval (Milestone 9)

↓

Independent Third-Party Security Review (Milestone 10)

↓

Remediation & Retesting if Required

↓

Final Launch Approval

↓

Personal Genie Activated for Real Clients

Final launch condition: Real clients cannot use the Personal Genie until the internal security checkpoints are passed AND the independent third-party security review is completed AND any required remediation has been addressed.

## Success Metrics

- 24/7 assistant availability in both English and Spanish.

- A measurable drop in repetitive questions reaching the Genie Care Team.

- Every escalation handed off with full context — no client repeats themselves.

- Zero confirmed legal-advice responses in production.

- Clients report clearer visibility into where they stand in their journey.

- Independent third-party security review completed, with all required findings remediated prior to launch.


## Assumptions & Confirmations Needed

- Conversation data retention period, to be confirmed with your privacy/legal requirements.

- Final bilingual FAQ content is available for review at the start of Week 1.

- Availability and engagement of an independent third-party security reviewer for Week 12 (Milestone 10), to be identified and confirmed with the client.
