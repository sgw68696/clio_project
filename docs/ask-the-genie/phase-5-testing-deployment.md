# Phase 5 — Testing & Deployment

## Objective

Verify functionality, guardrails, security, and bilingual UX; ship the chatbot to production safely.

## Files to Create

- None (test checklist only)

## Files to Modify

- None

## Main Tasks

1. **Functional testing**
   - Q&A across every supported topic: services, pricing, process, FAQs, store/products, policies, contact
   - Deep links in replies resolve to real pages
2. **Guardrail testing**
   - Legal-advice prompts → refusal + disclaimer
   - Case-specific prompts → refusal + Contact-Us redirect
   - Off-topic prompts → polite refusal
   - Spanish-language prompts handled correctly
3. **Security testing**
   - No API key present in client bundle
   - Malformed payloads rejected with 400
   - Rate limit triggers 429 after threshold
   - Cross-origin requests blocked by CORS
4. **API resilience**
   - Simulate Gemini timeout / 500 → friendly fallback message
   - Oversized inputs rejected or truncated
5. **Mobile / responsive checks**
   - iOS and Android viewports
   - Keyboard interaction with input
   - z-index conflicts with `CartDrawer`, `CookieConsent`, `NewsletterPopup`
6. **English/Spanish verification**
   - Switch languages; verify zero missing keys and correct layouts
7. **Production rollout**
   - Set secrets → deploy function → smoke-test on production domain
   - Monitor Supabase logs for errors and rate-limit hits

## Commands

```bash
# Frontend checks
npm run lint                                   # ESLint (zero-warnings policy)
npm run type-check                             # tsc --noEmit (tsconfig.app.json)
npm run build                                  # production bundle sanity

# Local Supabase Edge Function testing
supabase start                                 # local stack
supabase functions serve ask-the-genie \
  --env-file ./supabase/.env.local             # local edge function test

# Secrets & production deploy
supabase secrets set GEMINI_API_KEY=... \
  ALLOWED_ORIGINS=https://thelegaldocumentgenie.com
supabase functions deploy ask-the-genie        # production deploy
```

## Expected Result

Deployed, verified public chatbot: grounded answers, enforced guardrails, bilingual UI, observable in production.
