# Phase 4 — i18n & UX

## Objective

Deliver a fully bilingual (English/Spanish), branded, and resilient chat UI with clear loading and error states.

## Files to Create

- None

## Files to Modify

| File | Change |
|---|---|
| `src/i18n/local/index.ts` (+ EN/ES locale modules under `src/i18n/local/`) | Add `genie.*` namespace with all widget strings |

## Main Tasks

1. **Strings (EN + ES)**
   - Launcher label / tooltip
   - Panel title & subtitle
   - Input placeholder, send button
   - Suggested starter questions
   - Disclaimer footer ("Not legal advice — LDA #2018007072")
   - Typing indicator text
   - Error messages: network, rate limit, generic
   - Retry and Contact-Us CTAs
2. **Loading state** — Animated typing dots; input disabled during pending request
3. **Error states**
   - Inline banner with Retry action + link to `/contact-us`
   - Rate-limit copy with wait hint
4. **Brand styling**
   - Tailwind theme tokens; cyan accent (`#00cfff`) consistent with Navbar/Footer
   - Rounded panel, shadow, smooth open/close transitions
5. **Responsive polish**
   - Safe-area insets on mobile
   - Keyboard-aware input
   - Auto scroll-to-bottom on new messages

## Expected Result

Language-aware widget with complete EN/ES coverage, zero missing translation keys, clear loading/error feedback, and on-brand visuals.
