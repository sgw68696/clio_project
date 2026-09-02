# Phase 2 — Supabase AI Backend

## Objective

Deploy a hardened `ask-the-genie` Supabase Edge Function that validates requests, enforces limits, calls Google Gemini with the Phase 1 grounding, and returns safe replies.

## Files to Create

| File | Purpose |
|---|---|
| `supabase/functions/ask-the-genie/index.ts` | Deno edge function following existing `shopify-store-products` patterns (CORS preflight, JSON responses) |

## Files to Modify

- None

## Main Tasks

1. **Gemini API integration**
   - `POST` to `{model}:generateContent` on generativelanguage.googleapis.com; model read from env (default `gemini-3.7-flash`)
   - Message assembly: system prompt as `systemInstruction` + client history as alternating `user`/`model` contents
2. **Environment secrets** — set via `supabase secrets set`; never exposed client-side:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (optional, defaults to `gemini-3.7-flash`)
   - `ALLOWED_ORIGINS`
3. **Request validation**
   - POST only; JSON body `{ messages: [{ role, content }] }`
   - Reject missing/malformed fields with 400
4. **Conversation limit**
   - Forward only the last ~10 messages to the model
5. **Input length limit**
   - Max ~1,000 characters per message; truncate or reject beyond
6. **CORS**
   - Allow only production origin(s) from `ALLOWED_ORIGINS`
   - Handle `OPTIONS` preflight (match existing function behavior)
7. **Rate limiting**
   - In-memory per-IP counter (~20 requests / 10 minutes) → 429 with friendly retry copy
   - Per-instance limitation is acceptable for v1
8. **Error handling**
   - Upstream timeout (~30s)
   - Generic 5xx fallback copy pointing to `/contact-us`
   - Never leak internal errors or keys
9. **Optional live Shopify pricing/product data**
   - Service-call the existing `shopify-store-products` function
   - Inject a compact price/product summary into context so pricing answers stay current

## Expected Result

`POST /functions/v1/ask-the-genie` → `{ reply: string }` — validated, rate-limited, CORS-restricted, grounded on app knowledge.
