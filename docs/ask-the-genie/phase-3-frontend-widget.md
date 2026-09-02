# Phase 3 — Frontend Genie Widget

## Objective

Add a global floating chat widget that talks to the `ask-the-genie` edge function, renders whitelisted deep links, and matches existing site UX patterns.

## Files to Create

| File | Purpose |
|---|---|
| `src/components/feature/genie/GenieWidget.tsx` | Floating launcher button (pattern like `CartDrawer` / `CookieConsent`); open/close state |
| `src/components/feature/genie/GenieChatPanel.tsx` | Panel shell: header + disclaimer, scrollable message list, typing indicator; owns conversation state (`{ role, content }[]`) |
| `src/components/feature/genie/GenieMessage.tsx` | Bubble component: user vs. genie styling; renders whitelisted deep links as internal links; disclaimer line under genie replies |
| `src/components/feature/genie/GenieInput.tsx` | Textarea + send button; Enter-to-send; max-length enforcement mirroring backend; disabled while pending |
| `src/components/feature/genie/GenieSuggestions.tsx` | Starter question chips (e.g., "How does the divorce process work?", "What does it cost?", "How do I get started?") |
| `src/components/feature/genie/genieService.ts` | Typed fetch wrapper to `/functions/v1/ask-the-genie` using `VITE_PUBLIC_SUPABASE_URL`; history trimming; error mapping (network / 429 / 5xx → i18n keys) |

## Files to Modify

| File | Change |
|---|---|
| `src/App.tsx` | Mount `<GenieWidget />` once at app root (global availability); verify z-index stacking vs. `CartDrawer`, `CookieConsent`, `NewsletterPopup` |

## Main Tasks

1. **State management** — Local state only (`useState`); keep client history ≤ backend conversation limit
2. **Deep links** — Parse replies for whitelisted URLs (mirrored client-side route list from Phase 1) and render as router-safe internal links
3. **Accessibility** — ARIA roles (`dialog`, `log`), focus management on open/close, Esc to close
4. **Responsive behavior**
   - Mobile: full-height bottom sheet
   - Desktop: anchored panel above the launcher

## Expected Result

Floating "Ask the Genie" launcher available on all pages with a working, styled chat panel connected to the edge function.
