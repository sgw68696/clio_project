# M1 — Authentication & Authorization Model

> **Milestone 1, Deliverable 3** — Define the auth/authorization model, roles, session lifecycle, and cross-site login behavior.

---

## 1. Authentication Provider

**Choice:** Supabase Auth (already part of the Supabase project)

**Why:**
- Already connected to both websites via the same Supabase project
- Native JWT support for Edge Function authorization
- Built-in email/password, magic link, and OAuth providers
- Session management handled by the Supabase client library
- RLS integration — JWT claims directly inform database access policies

---

## 2. User Roles

### Role Definitions

| Role | Description | Access Level | Count (est.) |
|---|---|---|---|
| **client** | A person who has purchased or is inquiring about services | Own data only | Hundreds-thousands |
| **staff** | Genie Care Team member — handles escalations, manages client matters | All client data + dashboard + tasks | 2-5 |
| **admin** | System administrator — manages prompts, config, staff accounts | All staff capabilities + system config | 1-2 |

### Role Assignment Rules

- **Default role:** Every new signup gets `role = 'client'` automatically
- **Staff/Admin roles:** Assigned manually by an admin via the Supabase dashboard or a protected Edge Function
- **Role changes:** Only admins can promote/demote users
- **Role storage:** Stored in `auth.users.raw_user_meta_data.role`

```sql
-- How roles are stored in Supabase Auth
UPDATE auth.users 
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin"}'::jsonb
WHERE email = 'admin@thelegaldocumentgenie.com';

UPDATE auth.users 
SET raw_user_meta_data = raw_user_meta_data || '{"role": "staff"}'::jsonb
WHERE email = 'careteam@thelegaldocumentgenie.com';
```

### Role Capability Matrix

| Capability | Client | Staff | Admin |
|---|---|---|---|
| Browse public site | ✅ | ✅ | ✅ |
| Use public Genie (no auth) | ✅ | ✅ | ✅ |
| Sign up / Log in | ✅ | ✅ | ✅ |
| View own profile | ✅ | ✅ | ✅ |
| View own matters | ✅ | ✅ | ✅ |
| View own journey status | ✅ | ✅ | ✅ |
| View own conversations | ✅ | ✅ | ✅ |
| Use Personal Genie | ✅ | ✅ | ✅ |
| View all clients | ❌ | ✅ | ✅ |
| View all matters | ❌ | ✅ | ✅ |
| Manage escalations | ❌ | ✅ | ✅ |
| Create/update tasks | ❌ | ✅ | ✅ |
| View dashboard | ❌ | ✅ | ✅ |
| Edit AI prompts | ❌ | ❌ | ✅ |
| Manage staff accounts | ❌ | ❌ | ✅ |
| View system logs | ❌ | ❌ | ✅ |
| Configure system settings | ❌ | ❌ | ✅ |

---

## 3. Authentication Methods

### 3.1 Email + Password

```
Client → /signup
  → Enter email + password + confirm password
  → Accept Terms & Conditions checkbox
  → POST /auth/v1/signup
  → Supabase Auth creates user
  → Confirmation email sent
  → Client clicks link → email confirmed
  → Redirect to /login

Client → /login
  → Enter email + password
  → POST /auth/v1/token?grant_type=password
  → Returns access_token + refresh_token
  → Tokens stored in httpOnly cookie
  → Redirect to dashboard or previous page
```

**Password requirements:**
- Minimum 8 characters
- At least 1 uppercase, 1 lowercase, 1 number
- Enforced by Supabase Auth config

### 3.2 Magic Link (Passwordless)

```
Client → /login
  → Click "Send Magic Link"
  → Enter email
  → POST /auth/v1/magiclink
  → Supabase Auth sends magic link email
  → Client clicks link in email
  → Authenticated session created
  → Redirect to dashboard
```

**Use case:** Clients who don't want to remember a password; also serves as the password reset flow.

### 3.3 Session Lifecycle

```
┌─────────────────────────────────────────────────────┐
│                  SESSION LIFECYCLE                    │
│                                                      │
│  Signup ──→ Email Confirm ──→ Login ──→ Active       │
│                                          │           │
│                                          ▼           │
│                                    Token Refresh     │
│                                    (auto, before     │
│                                     expiry)          │
│                                          │           │
│                                          ▼           │
│                                    Session Valid     │
│                                    (up to 7 days     │
│                                     with "remember   │
│                                     me")             │
│                                          │           │
│                                          ▼           │
│                                    Logout OR          │
│                                    Token Expires      │
│                                          │           │
│                                          ▼           │
│                                    Session Destroyed  │
│                                    Redirect to /login │
└─────────────────────────────────────────────────────┘
```

**Token details:**

| Token | Lifetime | Storage | Refresh |
|---|---|---|---|
| Access token (JWT) | 1 hour | httpOnly cookie | Auto before expiry |
| Refresh token | 7 days | httpOnly cookie | Used to get new access token |
| Session | 7 days (configurable) | Supabase managed | Auto-extending on activity |

**Logout:**
- Client calls `supabase.auth.signOut()`
- Both tokens invalidated
- httpOnly cookie cleared
- Redirect to `/`

---

## 4. Cross-Site Login

Both the English and Spanish websites share the **same Supabase project** → the **same auth system** → the **same user accounts**.

```
┌──────────────────┐     ┌──────────────────┐
│  EN Website       │     │  ES Website       │
│  thelegaldoc...   │     │  (same domain     │
│  .com             │     │   or subdomain)   │
└────────┬─────────┘     └────────┬─────────┘
         │                        │
         └───────────┬────────────┘
                     │
                     ▼
         ┌───────────────────┐
         │  Supabase Auth     │
         │  (same project)    │
         │                    │
         │  One login works   │
         │  on BOTH sites     │
         └───────────────────┘
```

**How it works:**
- Supabase project URL: `https://lemdvacgqrccjehwvvaz.supabase.co`
- Both sites use the same `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_ANON_KEY`
- Auth cookies are scoped to the Supabase domain
- Login on EN site → session works on ES site (same Supabase project)
- JWT tokens are identical regardless of which site issued them

**⚠️ CORS consideration:** The `ALLOWED_ORIGINS` env var must include both website domains for Edge Functions to accept requests from either site.

---

## 5. Authorization Flow (Per Request)

```
Request arrives at Edge Function
  │
  ├─ Is it a public endpoint (ask-the-genie without auth)?
  │   └─ YES → Process without auth (rate limit by IP only)
  │
  ├─ Is it a protected endpoint (personal-genie, dashboard, admin)?
  │   │
  │   ├─ Extract Authorization header
  │   │   └─ Missing? → 401 Unauthorized
  │   │
  │   ├─ Verify JWT signature + expiry
  │   │   └─ Invalid? → 401 Unauthorized
  │   │
  │   ├─ Extract role from JWT claims
  │   │   └─ role = user.user_metadata.role
  │   │
  │   ├─ Check required role for this endpoint
  │   │   ├─ client endpoint → role must be 'client', 'staff', or 'admin'
  │   │   ├─ staff endpoint → role must be 'staff' or 'admin'
  │   │   └─ admin endpoint → role must be 'admin'
  │   │   └─ Wrong role? → 403 Forbidden
  │   │
  │   ├─ For client endpoints: extract client_id
  │   │   └─ Look up clients table: auth.users.id → clients.external_id
  │   │
  │   └─ Attach user context to request:
  │       { id, role, client_id }
  │
  └─ Process request with authorized context
```

### Edge Function Authorization Middleware

```typescript
// supabase/functions/_shared/auth/middleware.ts

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface AuthContext {
  userId: string;
  role: 'client' | 'staff' | 'admin';
  clientId?: string; // Only populated for client role
}

export async function authorize(
  req: Request,
  requiredRole?: 'client' | 'staff' | 'admin'
): Promise<AuthContext> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AuthError('Missing or invalid authorization header', 401);
  }

  const token = authHeader.replace('Bearer ', '');

  // Use service role client to verify the JWT
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const { data: { user }, error } = await supabase.auth.getUser(token);
  
  if (error || !user) {
    throw new AuthError('Invalid or expired token', 401);
  }

  const role = (user.user_metadata?.role as string) || 'client';

  // Check role requirement
  if (requiredRole) {
    const roleHierarchy = { admin: 3, staff: 2, client: 1 };
    if ((roleHierarchy[role] || 0) < (roleHierarchy[requiredRole] || 0)) {
      throw new AuthError('Insufficient permissions', 403);
    }
  }

  // For clients, look up their client_id
  let clientId: string | undefined;
  if (role === 'client') {
    const { data } = await supabase
      .from('clients')
      .select('id')
      .eq('external_id', user.id)
      .single();
    clientId = data?.id;
  }

  return { userId: user.id, role: role as AuthContext['role'], clientId };
}

export class AuthError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}
```

---

## 6. Client ↔ Account Mapping

Each client in the `clients` table is linked to exactly one Supabase Auth user:

```
auth.users (Supabase Auth)
  id: uuid (Supabase-generated)
  email: string
  raw_user_meta_data: { role: 'client' }
       │
       │  external_id = auth.users.id
       ▼
clients table (Journey Tracking)
  id: uuid (Supabase-generated, PK)
  external_id: string (UNIQUE, references auth.users.id)
  email: string
  first_name: string
  last_name: string
  preferred_language: 'en' | 'es'
```

**Mapping rule:** `clients.external_id = auth.users.id`

This means:
- One auth user → one client record
- One client record → one auth user
- A staff/admin user has NO client record (they don't appear in the clients table)
- A client cannot create multiple accounts to bypass isolation

---

## 7. Frontend Auth Integration Points

| Component | Auth Integration | Notes |
|---|---|---|
| `App.tsx` | Wrap with `<AuthProvider>` | Provides auth context to entire app |
| `Navbar` | Show login/logout based on auth state | Conditional rendering |
| `GenieWidget` | Pass auth token to Edge Function | For Personal Genie context |
| `Login page` | Email/password + magic link forms | New page at `/login` |
| `Signup page` | Email/password + confirm + terms | New page at `/signup` |
| `Protected routes` | Redirect to `/login` if unauthenticated | New wrapper component |
| Router (`config.tsx`) | Mark routes as protected/public | Add `requiresAuth` flag |

### Protected Routes

```typescript
// src/components/feature/auth/ProtectedRoute.tsx

function ProtectedRoute({ children, requiredRole }: Props) {
  const { isAuthenticated, role } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredRole && role !== requiredRole && role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  
  return children;
}
```

### Route Protection Map

| Route | Requires Auth | Required Role |
|---|---|---|
| `/` (home) | No | — |
| `/services` | No | — |
| `/divorces` | No | — |
| `/store` | No | — |
| `/faqs` | No | — |
| `/login` | No (redirect if already auth) | — |
| `/signup` | No (redirect if already auth) | — |
| `/my-account` | Yes | client |
| `/my-matters` | Yes | client |
| `/dashboard` | Yes | staff OR admin |
| `/admin/prompts` | Yes | admin |

---

## 8. i18n Keys for Auth

### English (`src/i18n/local/en/genie.ts`)

```typescript
'auth.login': 'Log In',
'auth.signup': 'Sign Up',
'auth.logout': 'Log Out',
'auth.email': 'Email',
'auth.password': 'Password',
'auth.confirmPassword': 'Confirm Password',
'auth.forgotPassword': 'Forgot Password?',
'auth.sendMagicLink': 'Send Magic Link',
'auth.magicLinkSent': 'Check your email for the login link',
'auth.welcomeBack': 'Welcome back!',
'auth.createAccount': 'Create your account',
'auth.alreadyHaveAccount': 'Already have an account?',
'auth.noAccount': "Don't have an account?",
'auth.termsAccept': 'I agree to the Terms & Conditions',
'auth.error.invalidCredentials': 'Invalid email or password',
'auth.error.emailTaken': 'An account with this email already exists',
'auth.error.passwordMismatch': 'Passwords do not match',
'auth.error.emailNotConfirmed': 'Please confirm your email first',
'auth.error.tooManyRequests': 'Too many attempts. Please try again later.',
'auth.dashboard': 'My Dashboard',
'auth.myMatters': 'My Matters',
```

### Spanish (`src/i18n/local/es/genie.ts`)

```typescript
'auth.login': 'Iniciar Sesión',
'auth.signup': 'Registrarse',
'auth.logout': 'Cerrar Sesión',
'auth.email': 'Correo Electrónico',
'auth.password': 'Contraseña',
'auth.confirmPassword': 'Confirmar Contraseña',
'auth.forgotPassword': '¿Olvidaste tu contraseña?',
'auth.sendMagicLink': 'Enviar Enlace Mágico',
'auth.magicLinkSent': 'Revisa tu correo para el enlace de acceso',
'auth.welcomeBack': '¡Bienvenido de vuelta!',
'auth.createAccount': 'Crea tu cuenta',
'auth.alreadyHaveAccount': '¿Ya tienes una cuenta?',
'auth.noAccount': '¿No tienes una cuenta?',
'auth.termsAccept': 'Acepto los Términos y Condiciones',
'auth.error.invalidCredentials': 'Correo o contraseña inválidos',
'auth.error.emailTaken': 'Ya existe una cuenta con este correo',
'auth.error.passwordMismatch': 'Las contraseñas no coinciden',
'auth.error.emailNotConfirmed': 'Por favor confirma tu correo primero',
'auth.error.tooManyRequests': 'Demasiados intentos. Inténtalo más tarde.',
'auth.dashboard': 'Mi Panel',
'auth.myMatters': 'Mis Asuntos',
```

---

## 9. Security Considerations

### Token Security
- ✅ JWT stored in httpOnly cookie (not localStorage — XSS safe)
- ✅ Short-lived access tokens (1 hour)
- ✅ Refresh tokens rotate on use
- ✅ Tokens invalidated on logout

### Password Security
- ✅ Hashed by Supabase Auth (bcrypt)
- ✅ Never stored in plaintext
- ✅ Minimum 8 characters enforced
- ✅ Rate-limited login attempts (Supabase built-in)

### Session Security
- ✅ Sessions tied to IP + user agent (Supabase built-in)
- ✅ Configurable session timeout
- ✅ Concurrent session limit (configurable)

### Cross-Site Security
- ✅ Same Supabase project = same auth domain
- ✅ CORS configured per-site
- ✅ JWT validation on every protected request

---

## 10. Sign-Off Checklist

- [ ] Three roles defined and approved (client, staff, admin)
- [ ] Role capability matrix reviewed
- [ ] Authentication methods confirmed (email/password + magic link)
- [ ] Session lifetime approved (7 days default)
- [ ] Cross-site login behavior confirmed (one login for both sites)
- [ ] Client ↔ auth user mapping approach approved
- [ ] Protected routes list confirmed
- [ ] i18n keys for auth approved (EN + ES)
- [ ] Token storage approach approved (httpOnly cookie)
- [ ] Initial admin/staff accounts identified

---

**Document Status:** Draft — Pending Stakeholder Review
**Owner:** Engineering Lead
**Review By:** End of Week 1
