# Authentication Implementation — Progress Tracker

> **Project:** Genie Client Portal — Secure Authentication  
> **Spec:** `Authentication.md`  
> **Started:** Sep 9, 2026

---

## Phase 1: Supabase Auth Foundation ✅ COMPLETE

| Task | Status | File |
|---|---|---|
| Supabase client initialization | ✅ Done | `src/lib/supabase.ts` |
| Auth helper functions | ✅ Done | `src/lib/auth.ts` |
| React auth context provider | ✅ Done | `src/lib/auth-context.tsx` |
| `useAuth` hook | ✅ Done | `src/hooks/useAuth.ts` |
| Wrap App with `AuthProvider` | ✅ Done | `src/App.tsx` |

**What was built:**
- Supabase client with PKCE flow, auto-refresh, session persistence
- All auth methods: signIn, signUp, signOut, resetPassword, updatePassword
- Full MFA lifecycle: enrollTOTP, verifyTOTP, challengeAndVerify, listMFAMethods, unenrollMFA
- AAL level tracking (`aal1` / `aal2`)
- Auth context providing `user`, `session`, `loading`, `mfaVerified`, `aalLevel` to entire app

---

## Phase 2: Login Flow with MFA ✅ COMPLETE

| Task | Status | File |
|---|---|---|
| Rewrite client login page | ✅ Done | `src/pages/client/login/page.tsx` |
| MFA verification page | ✅ Done | `src/pages/client/mfa/verify/page.tsx` |
| MFA setup page (QR enrollment) | ✅ Done | `src/pages/client/mfa/setup/page.tsx` |
| MFA recovery page | ✅ Done | `src/pages/client/mfa/recovery/page.tsx` |
| Add new routes | ✅ Done | `src/router/config.tsx` |
| Install `qrcode.react` | ✅ Done | `package.json` |

**What was built:**
- Login: Email + Password → Supabase auth → MFA check → redirect
- MFA verify: 6-digit TOTP input, auto-advance, paste, auto-verify
- MFA setup: 4-step wizard (intro → QR code → manual secret → verify & activate)
- MFA recovery: backup codes, another device, contact support (no email bypass)
- Routes: `/client/mfa/setup`, `/client/mfa/verify`, `/client/mfa/recovery`

---

## Phase 3: Password Reset with MFA Enforcement 🔲 NOT STARTED

| Task | Status | File |
|---|---|---|
| Forgot password page | 🔲 Pending | `src/pages/client/forgot-password/page.tsx` |
| Reset password page (new password form) | 🔲 Pending | `src/pages/client/reset-password/page.tsx` |
| Enforce TOTP after password change | 🔲 Pending | Logic in reset-password page |
| Add routes for forgot/reset password | 🔲 Pending | `src/router/config.tsx` |

**What needs to be built:**
- `/client/forgot-password` — Email input → `resetPasswordForEmail()` → "Check your email" confirmation
- `/client/reset-password` — New password + confirm → after change, **require TOTP** before granting access
- Critical rule: password reset must NOT bypass MFA
- Flow: Email reset link → Set new password → TOTP verification → AAL2 → Portal access

---

## Phase 4: Route Guards & Session Management 🔲 NOT STARTED

| Task | Status | File |
|---|---|---|
| Rewrite `RequireClient` with Supabase session | 🔲 Pending | `src/pages/client/layout/RequireClient.tsx` |
| Update `ClientLayout` to use `useAuth()` | 🔲 Pending | `src/pages/client/layout/ClientLayout.tsx` |
| Update Sidebar logout to use `signOut()` | 🔲 Pending | `src/pages/client/layout/Sidebar.tsx` |
| Remove/repurpose localStorage session lib | 🔲 Pending | `src/pages/client/lib/session.ts` |

**What needs to be built:**
- Route guard checks Supabase session + AAL2 level (not localStorage)
- ClientLayout uses `useAuth()` for real user data
- Sidebar logout calls `supabase.auth.signOut()` (not `clearClientSession()`)
- Remove mock session management entirely

---

## Phase 5: Backend Security (Edge Functions + RLS) 🔲 NOT STARTED

| Task | Status | File |
|---|---|---|
| Auth middleware for Edge Functions | 🔲 Pending | `supabase/functions/_shared/auth/middleware.ts` |
| MFA/AAL2 enforcement on protected endpoints | 🔲 Pending | Middleware logic |
| SQL migration — `clients` table + RLS policies | 🔲 Pending | `supabase/migrations/001_auth_rls.sql` |
| Helper functions (`get_user_role`, etc.) | 🔲 Pending | SQL migration |
| Protect existing Edge Functions | 🔲 Pending | `supabase/functions/ask-the-genie/index.ts` |

**What needs to be built:**
- `authorize(req, requiredRole)` middleware: extract JWT → verify → check role → check AAL2 → return `AuthContext`
- SQL: `clients` table, `matters` table, RLS policies, role helper functions
- Client A cannot access Client B data (enforced at DB level)
- Existing Edge Functions get auth middleware for authenticated endpoints

---

## Phase 6: Additional Auth Features 🔲 NOT STARTED

| Task | Status | File |
|---|---|---|
| Client settings — real password change | 🔲 Pending | `src/pages/client/settings/page.tsx` |
| Client settings — MFA management | 🔲 Pending | `src/pages/client/settings/page.tsx` |
| Supabase email templates (welcome, reset, confirm) | 🔲 Pending | Supabase Dashboard |
| i18n keys for MFA (EN + ES) | 🔲 Pending | `src/i18n/local/en/`, `src/i18n/local/es/` |

**What needs to be built:**
- Settings page: "Change Password" → `updateUser({ password })`, MFA status, enroll/unenroll TOTP
- Email templates branded with Genie styling
- Translation keys: `auth.mfa.setup`, `auth.mfa.verify`, `auth.mfa.enterCode`, etc.

---

## Summary

| Phase | Description | Status |
|---|---|---|
| **1** | Supabase Auth Foundation | ✅ Complete |
| **2** | Login Flow with MFA | ✅ Complete |
| **3** | Password Reset with MFA Enforcement | 🔲 Not Started |
| **4** | Route Guards & Session Management | 🔲 Not Started |
| **5** | Backend Security (Edge Functions + RLS) | 🔲 Not Started |
| **6** | Additional Auth Features | 🔲 Not Started |

**Progress: 2/6 phases complete**

---

## Dependencies Installed

| Package | Version | Purpose |
|---|---|---|
| `@supabase/supabase-js` | 2.57.4 | Supabase client (pre-existing) |
| `qrcode.react` | latest | QR code display for TOTP enrollment |

---

## File Change Log

### Created (Phase 1)
- `src/lib/supabase.ts`
- `src/lib/auth.ts`
- `src/lib/auth-context.tsx`
- `src/hooks/useAuth.ts`

### Created (Phase 2)
- `src/pages/client/mfa/setup/page.tsx`
- `src/pages/client/mfa/verify/page.tsx`
- `src/pages/client/mfa/recovery/page.tsx`

### Modified
- `src/App.tsx` — Wrapped with `<AuthProvider>`
- `src/pages/client/login/page.tsx` — Rewritten with real Supabase auth
- `src/router/config.tsx` — Added MFA routes

---

## Security Checklist (from Authentication.md)

- [x] Email + Password + valid TOTP → Access granted
- [x] Email + Password + invalid/missing TOTP → Access denied
- [ ] Password reset alone → No protected portal access
- [ ] Password reset + valid TOTP → Access granted
- [ ] Backup MFA works
- [ ] Lost MFA → Controlled recovery
- [ ] Client A cannot access Client B data
- [ ] MFA enforced server-side/API-side (AAL2 check)
- [ ] Existing Clio integration and functionality preserved
- [x] No secrets exposed in frontend code
- [x] No hardcoded API keys or TOTP secrets
