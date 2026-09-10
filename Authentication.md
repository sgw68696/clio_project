# Genie Client Portal – Secure Authentication

## Problem Statement

The Genie Client Portal handles sensitive legal/client information. The client has approved **Email + Password + TOTP Authenticator MFA**.

The main security requirement is:

> Access to the client's email account alone must NOT be enough to access the Genie Portal.

## Approved Flow

Email + Password
→ TOTP Authenticator Code
→ MFA/AAL2 Verification
→ Genie Client Portal
→ Authorized Client Data / Clio

## Requirements

### 1. Login
- Use existing Supabase Auth.
- Login with Email + Password.
- If MFA is enabled, require a 6-digit TOTP code.
- Only allow protected portal access after successful MFA/AAL2 verification.
- Incorrect/missing MFA must deny protected access.

### 2. MFA Setup
- Allow users to enroll TOTP using Supabase MFA.
- Display QR code.
- User scans QR using Google Authenticator, Microsoft Authenticator, Apple Passwords/Keychain, 1Password, etc.
- Verify the 6-digit code before activating MFA.
- Support a backup TOTP factor where possible.

### 3. Forgot Password
Password reset must NOT bypass MFA.

Flow:

Email password-reset link
→ Set new password
→ TOTP verification required
→ AAL2
→ Portal access

Do NOT allow:

Email reset → New password → Automatic portal access.

Do NOT provide an email-only MFA bypass.

### 4. Account Recovery
If the user loses access to the authenticator:
- Allow backup TOTP factor.
- If all MFA factors are lost, use a controlled/manual recovery process.
- Do not bypass MFA using email alone.

### 5. Backend Security
- Enforce MFA/AAL2 at backend/API level, not only frontend.
- Protected APIs must verify authenticated user + MFA + authorization.
- Client A must never access Client B's data.
- Never expose Supabase service-role keys or secrets in frontend.
- Do not hardcode API keys/TOTP secrets.
- Keep sensitive secrets in Supabase Secrets/Environment Variables.
- Preserve existing Clio integration and authorization logic.

## Cost

Use **TOTP MFA**, not SMS/WhatsApp MFA.

- TOTP MFA: no additional SMS/OTP messaging cost.
- Avoid introducing SMS MFA unless specifically approved later.

## Acceptance Criteria

- Email + Password + valid TOTP → Access granted.
- Email + Password + invalid/missing TOTP → Access denied.
- Password reset alone → No protected portal access.
- Password reset + valid TOTP → Access granted.
- Backup MFA works.
- Lost MFA → Controlled recovery.
- Client A cannot access Client B data.
- MFA is enforced server-side/API-side.
- Existing authentication and Clio functionality continues working.

## Important

Before coding:
1. Inspect the existing Supabase Auth implementation.
2. Inspect login/signup/password-reset flows.
3. Inspect protected routes and API/Edge Functions.
4. Inspect RLS and client-data authorization.
5. Reuse existing architecture where possible.
6. Do not make unnecessary changes to Clio integration.

Build this as a production-ready implementation with security as the priority.