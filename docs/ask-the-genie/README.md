# Ask the Genie — Public Chatbot Implementation Plan

**Project:** The Legal Document Genie (thelegaldocumentgenie.com)

## Overview

"Ask the Genie" is a public, informational-only chatbot embedded in the website. It answers questions about the site's services, pricing, process, FAQs, store/products, policies, and contact information. It must refuse legal advice, case-specific legal questions, and unrelated questions, redirecting users to Contact Us when appropriate.

## Existing Project Context

| Item | Value |
|---|---|
| Frontend | React 19 + Vite + TypeScript + Tailwind CSS |
| Routing | React Router v7 (`src/router/config.tsx`) |
| i18n | i18next — English & Spanish (`src/i18n/`) |
| Backend | Supabase Edge Functions (existing: `shopify-store-products`) |
| Commerce | Shopify products/pricing/carts · Stripe checkout |
| AI chatbot | None today (greenfield) |

## Scope

- **In scope:** public informational assistant grounded on website content only; deep links to whitelisted routes; EN/ES UI.
- **Out of scope:** vector database, RAG, authentication, Clio integration.

## Phases

| Phase | Document | Focus |
|---|---|---|
| 1 | [phase-1-knowledge-base.md](./phase-1-knowledge-base.md) | Knowledge base, persona, refusal rules, controlled routes |
| 2 | [phase-2-supabase-backend.md](./phase-2-supabase-backend.md) | `ask-the-genie` Supabase Edge Function |
| 3 | [phase-3-frontend-widget.md](./phase-3-frontend-widget.md) | React chat widget components |
| 4 | [phase-4-i18n-ux.md](./phase-4-i18n-ux.md) | EN/ES strings, loading/error states, branding |
| 5 | [phase-5-testing-deployment.md](./phase-5-testing-deployment.md) | Functional/guardrail/security testing, deployment |

## Target File Map

```
supabase/
└── functions/
    ├── _shared/genie/
    │   ├── knowledge.ts        # Phase 1
    │   ├── prompt.ts           # Phase 1
    │   └── routes.ts           # Phase 1
    └── ask-the-genie/
        └── index.ts            # Phase 2
src/
├── components/feature/genie/
│   ├── GenieWidget.tsx         # Phase 3
│   ├── GenieChatPanel.tsx      # Phase 3
│   ├── GenieMessage.tsx        # Phase 3
│   ├── GenieInput.tsx          # Phase 3
│   ├── GenieSuggestions.tsx    # Phase 3
│   └── genieService.ts         # Phase 3
├── App.tsx                     # Phase 3 (modify)
└── i18n/local/                 # Phase 4 (modify)
```
