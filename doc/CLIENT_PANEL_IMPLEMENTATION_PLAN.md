# Client/User Panel – Implementation Plan

## Goal

Mirror the existing **admin panel** pattern exactly — mock localStorage login, all page data hardcoded inline as static arrays/objects, same Tailwind styling conventions, same layout structure (sidebar + topbar + outlet). Every page works out of the box with zero backend calls.

---

## 0. Constraint — Do NOT Touch

| File | What stays |
|------|-----------|
| `src/components/feature/Navbar.tsx` | `<a href="https://clients.clio.com/login" ...>` unchanged |
| `src/components/feature/Footer.tsx` | "Customer Portal" link unchanged |

The new `/client/login` route is **additive** — not a replacement.

---

## 1. Files to Create

All paths under `readdy-c9713e/src/`.

### 1a. Auth (mirrors `admin/lib/session.ts` pattern exactly)

| New file | Mirrors |
|----------|---------|
| `pages/client/lib/session.ts` | `admin/lib/session.ts` — same structure: `ClientUser` type, `getClientSession()`, `setClientSession()`, `clearClientSession()`, localStorage key `genie_client_session` |

```ts
// client/lib/session.ts
export interface ClientUser {
  name: string;
  email: string;
  matterNumber: string;
  service: string;
  serviceTier: 'Standard' | 'Mid-Tier' | 'Concierge';
  assignedTo: string;
}
// Same getSession / setSession / clearSession pattern as admin
```

### 1b. Layout (mirrors `admin/layout/` files exactly)

| New file | Mirrors | Structure |
|----------|---------|-----------|
| `pages/client/layout/RequireClient.tsx` | `admin/layout/RequireAdmin.tsx` | Same guard: `getSession()` → if null, `<Navigate to="/client/login" replace />`, else render children |
| `pages/client/layout/ClientLayout.tsx` | `admin/layout/AdminLayout.tsx` | `<Sidebar>` + `<div flex-1><TopBar /><Outlet /></div>`, same `useState(false)` sidebar toggle |
| `pages/client/layout/Sidebar.tsx` | `admin/layout/Sidebar.tsx` | Same mobile overlay + sticky aside pattern. Brand header "Genie Client" with G badge. Nav groups: **Main** (Dashboard, My Journey, Documents), **Support** (Care Team, Ask Genie, Callback Requests), **Account** (Settings). Bottom: "View Live Site" link + user pill + Sign Out button calling `clearSession()` then `window.location.href = '/client/login'` |
| `pages/client/layout/TopBar.tsx` | `admin/layout/TopBar.tsx` | Same structure: hamburger (mobile) + page title (from pathname map) + notification bell + user avatar pill. No search bar (client doesn't search conversations) |

### 1c. Login Page (mirrors `admin/login/page.tsx` exactly)

| New file | Mirrors |
|----------|---------|
| `pages/client/login/page.tsx` | `admin/login/page.tsx` |

Same dark background (`bg-gray-900`), same layout with decorative circles, same form pattern:
- "Back to site" link → `/`
- "Client Portal" link → `https://clients.clio.com/login` (opens Clio in new tab)
- Brand badge "G" + title "Genie Client Portal" + subtitle "Sign in to track your case"
- Email field + Password field (no role selector — clients don't have roles)
- On submit: mock auth (`setTimeout 400ms`), derive name from email, call `setSession(...)`, navigate to `/client/dashboard`
- Footer: "Demo only — accepts any credentials. Supabase auth coming soon."

### 1d. Pages — All Hardcoded Mock Data (matches admin dashboard pattern)

Every page has its mock data as `const` arrays/objects defined at the top of the file, same as `admin/dashboard/page.tsx` and `admin/clients/page.tsx`.

#### `pages/client/dashboard/page.tsx` — §9.1 Client Genie Dashboard

Mock data at top of file:

```ts
const clientProfile = {
  name: 'Maria Torres',
  email: 'maria.t@email.com',
  matterNumber: 'M-4421',
  service: 'Divorce – Confident',
  serviceTier: 'Concierge' as const,
  language: 'ES' as const,
};

const currentJourneyStage = 'Genie Workshop';
const nextStep = 'Documents are being prepared by your Care Team';
const intakeStatus = 'Completed';
const assignedCareTeam = { name: 'Sarah G.', role: 'Genie Concierge', phone: '(555) 123-4567', email: 'sarah@thelegaldocumentgenie.com' };
const estimatedNextUpdate = 'Within 2 business days';
const missingInformation: string[] = [];

const completedStages = [
  'Genie Welcome', 'Genie Discovery', 'Genie Received',
  'Genie Gold Review', 'Genie Follow-Up',
];
```

Page layout (matching admin dashboard card pattern):
- **Top stat row**: 4 `StatCard`-style boxes: Current Stage, Intake Status, Service Tier, Assigned To
- **Main content**: Two-column grid:
  - Left (2 cols): "Journey Progress" — horizontal step indicator showing 9 stages with current highlighted; "Next Steps" card with description + "Ask the Genie" CTA button → `/client/genie`
  - Right (1 col): "Missing Information" card (empty — "None at this time" with green check); "Quick Actions" card with buttons: Ask the Genie, Request a Call (→ `/client/callback`), View Documents → `/client/documents`, Open Clio Portal (external link)
- **Bottom**: "Your Care Team" mini card with Sarah G. info + "Contact" button → `/client/care-team`

#### `pages/client/journey/page.tsx` — §6 Client Journey Stages

```ts
const journeyStages = [
  { id: 1, name: 'Genie Welcome',     status: 'completed' as const, description: 'Welcome email and intake link sent.', date: 'Aug 15, 2025' },
  { id: 2, name: 'Genie Discovery',   status: 'completed' as const, description: 'Intake form completed.', date: 'Aug 17, 2025' },
  { id: 3, name: 'Genie Received',    status: 'completed' as const, description: 'Intake submitted, confirmation sent.', date: 'Aug 17, 2025' },
  { id: 4, name: 'Genie Gold Review', status: 'completed' as const, description: 'Quality assurance review completed.', date: 'Aug 20, 2025' },
  { id: 5, name: 'Genie Follow-Up',   status: 'completed' as const, description: 'Additional information provided.', date: 'Aug 22, 2025' },
  { id: 6, name: 'Genie Workshop',    status: 'current' as const,   description: 'Documents are being prepared.', date: undefined },
  { id: 7, name: 'Genie Final Check', status: 'upcoming' as const,  description: 'Final quality review before delivery.', date: undefined },
  { id: 8, name: 'Genie Portal',      status: 'upcoming' as const,  description: 'Documents delivered through Client Portal.', date: undefined },
  { id: 9, name: 'Wish Granted',      status: 'upcoming' as const,  description: 'Matter completed, thank-you sent.', date: undefined },
];
```

Page layout: Vertical timeline with left-side line, status icons (checkmark for completed, blue dot for current, gray dot for upcoming), stage name, description, date. Current stage card has cyan border highlight.

#### `pages/client/documents/page.tsx` — §9.1 Document Status

```ts
const documents = [
  { name: 'Intake Form',              type: 'Form',       status: 'Completed' as const, lastUpdated: 'Aug 17, 2025' },
  { name: 'Government-Issued ID',     type: 'Verification', status: 'Completed' as const, lastUpdated: 'Aug 18, 2025' },
  { name: 'Proof of Residence',       type: 'Verification', status: 'Completed' as const, lastUpdated: 'Aug 20, 2025' },
  { name: 'Divorce Petition Draft',   type: 'Document',    status: 'In Progress' as const, lastUpdated: 'Aug 28, 2025' },
  { name: 'Final Divorce Documents',  type: 'Document',    status: 'Pending' as const, lastUpdated: undefined },
];
```

Page layout: Table matching admin clients table pattern — columns: Document Name, Type, Status (colored badge), Last Updated. Status badge colors: Completed → green, In Progress → amber, Pending → gray.

#### `pages/client/care-team/page.tsx` — §9.1 + §8

```ts
const careTeamMember = {
  name: 'Sarah Garcia',
  role: 'Genie Concierge',
  phone: '(555) 123-4567',
  email: 'sarah@thelegaldocumentgenie.com',
  languages: ['English', 'Spanish'],
};
```

Page layout: Card with avatar circle (initials "SG"), name, role badge, contact info, language tags. Two action buttons: "Request a Callback" → `/client/callback`, "Send Message" → `/client/genie`.

#### `pages/client/genie/page.tsx` — §5.2 Personal Genie

```ts
const initialMessages = [
  {
    id: 1,
    sender: 'genie' as const,
    text: 'Hello Maria! I\'m your personal Genie. I can see you\'re currently at the Genie Workshop stage — your divorce documents are being prepared. How can I help you today?',
    timestamp: '10:30 AM',
  },
];
```

Page layout: Full-height flex column. Header bar with back arrow → `/client/dashboard`, title "Ask the Genie", green online dot. Message list area (scrollable). Input bar at bottom with text field + send button. Messages styled as chat bubbles (genie on left with G avatar, user on right with initials avatar). Mock send: user message appears immediately, genie "typing…" indicator for 1s, then canned response: "Your documents are currently being prepared by our team. The estimated completion is within 2 business days. Is there anything specific you'd like to know?"

#### `pages/client/callback/page.tsx` — §5.2 Callback Request

```ts
const defaultFormData = {
  name: 'Maria Torres',
  phone: '',
  preferredDate: '',
  preferredTime: '',
  reason: '',
};
```

Page layout: Card with form — Name (pre-filled, read-only), Phone input, Preferred Date input, Preferred Time select (Morning/Afternoon/Evening), Reason textarea. Submit button "Request Callback". On submit: show success state (green checkmark + "Your callback has been requested. Our team will reach out within 1 business day." + "Back to Dashboard" button).

#### `pages/client/messages/page.tsx` — §5.2 Placeholder

Simple page: centered card with icon, heading "Messages", description "Your conversations with the Genie are managed through Ask the Genie." Single CTA button → `/client/genie`.

#### `pages/client/settings/page.tsx` — §12

```ts
const profileData = {
  name: 'Maria Torres',
  email: 'maria.t@email.com',
  matterNumber: 'M-4421',
};
```

Page layout: Settings sections in cards — "Profile" (name, email, matter number — read-only with lock icons), "Preferences" (language radio: English / Spanish, notification toggles: Email Updates, SMS Alerts), "Security" (Change Password button — shows placeholder toast "Coming soon with Supabase auth"). Each section is a white card with `border border-gray-100 rounded-xl shadow-sm`.

---

## 2. Route Registration

Edit `src/router/config.tsx` — add client route group **after** the admin group, before the `*` catch-all. Same nesting pattern as admin:

```tsx
import ClientLayout from "../pages/client/layout/ClientLayout";
import RequireClient from "../pages/client/layout/RequireClient";
import ClientLogin from "../pages/client/login/page";
import ClientDashboard from "../pages/client/dashboard/page";
import ClientJourney from "../pages/client/journey/page";
import ClientDocuments from "../pages/client/documents/page";
import ClientCareTeam from "../pages/client/care-team/page";
import ClientGenie from "../pages/client/genie/page";
import ClientMessages from "../pages/client/messages/page";
import ClientCallback from "../pages/client/callback/page";
import ClientSettings from "../pages/client/settings/page";

// ... inside routes array, before the catch-all:

{
  path: "/client/login",
  element: <ClientLogin />,
},
{
  path: "/client",
  element: (
    <RequireClient>
      <ClientLayout />
    </RequireClient>
  ),
  children: [
    { index: true, element: <Navigate to="/client/dashboard" replace /> },
    { path: "dashboard", element: <ClientDashboard /> },
    { path: "journey", element: <ClientJourney /> },
    { path: "documents", element: <ClientDocuments /> },
    { path: "care-team", element: <ClientCareTeam /> },
    { path: "genie", element: <ClientGenie /> },
    { path: "messages", element: <ClientMessages /> },
    { path: "callback", element: <ClientCallback /> },
    { path: "settings", element: <ClientSettings /> },
  ],
},
```

---

## 3. Implementation Order

| Step | What | Creates |
|------|------|---------|
| 1 | Auth + Layout | `session.ts`, `RequireClient.tsx`, `ClientLayout.tsx`, `Sidebar.tsx`, `TopBar.tsx`, `login/page.tsx` |
| 2 | Route registration | Edit `router/config.tsx` |
| 3 | Dashboard page | `dashboard/page.tsx` |
| 4 | Journey timeline | `journey/page.tsx` |
| 5 | Documents table | `documents/page.tsx` |
| 6 | Care Team + Callback | `care-team/page.tsx`, `callback/page.tsx` |
| 7 | Genie chat + Messages stub | `genie/page.tsx`, `messages/page.tsx` |
| 8 | Settings | `settings/page.tsx` |
| 9 | Verify | `npm run build` — zero errors |

---

## 4. Key Pattern References

| Pattern | Admin source file | Client equivalent |
|---------|-------------------|-------------------|
| localStorage session | `admin/lib/session.ts` | `client/lib/session.ts` — identical logic, different key + type |
| Route guard | `admin/layout/RequireAdmin.tsx` | `client/layout/RequireClient.tsx` — identical |
| Auth shell | `admin/layout/AdminLayout.tsx` | `client/layout/ClientLayout.tsx` — identical structure |
| Sidebar nav | `admin/layout/Sidebar.tsx` | `client/layout/Sidebar.tsx` — same mobile overlay + sticky + bottom user pill + logout |
| Top bar | `admin/layout/TopBar.tsx` | `client/layout/TopBar.tsx` — same structure, simpler (no search) |
| Login form | `admin/login/page.tsx` | `client/login/page.tsx` — same dark bg, same form pattern, no role selector |
| Mock data inline | `admin/dashboard/page.tsx` lines 30–100 | Every client page has `const mockData = [...]` at top |
| Badge colors | `admin/dashboard/page.tsx` `stageBadge` record | Reuse same `stageBadge` + add `docStatusBadge` for documents page |

---

## 5. Deferred (Not In Scope)

- Real Supabase auth
- Live API calls for journey/document data
- Real Personal Genie AI responses (mock greeting + canned reply only)
- i18n translation files (pages use hardcoded English strings; i18n can be added later)
- Email notifications
- RLS policies
