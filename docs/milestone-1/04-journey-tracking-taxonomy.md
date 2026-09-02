# M1 — Journey Tracking Taxonomy

> **Milestone 1, Deliverable 4** — Define journey stages, service tiers, milestones, and outreach rules for each legal service type.

---

## 1. Journey Lifecycle Overview

Every client engagement follows a journey from initial inquiry to matter completion. The journey is tracked at the **matter level** — one client can have multiple matters (e.g., a divorce AND a business formation), each with its own independent journey.

```
┌─────────────────────────────────────────────────────────────────┐
│                     MATTER LIFECYCLE                             │
│                                                                  │
│  INQUIRY ──→ CONSULTATION ──→ DOCUMENTS ──→ PREPARATION        │
│     │        SCHEDULED        REQUESTED      │                   │
│     │                                        │                   │
│     │              ┌─── CORRECTIONS ◄─────────┤                   │
│     │              │     NEEDED               │                   │
│     │              └───► REVIEW ◄─────────────┘                   │
│     │                    PENDING                                  │
│     │                      │                                     │
│     │                      ▼                                     │
│     │                   APPROVED                                  │
│     │                      │                                     │
│     │         ┌────────────┼────────────┐                        │
│     │         ▼            ▼            ▼                        │
│     │      FILED       DELIVERED    COMPLETED                    │
│     │         │            │            │                        │
│     └─────────┴────────────┴────────────┘                        │
│                    (or ABANDONED at any stage)                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Universal Journey Stages

These stages apply to ALL service types. Some services may skip stages or have additional sub-stages (see Section 3).

| Stage | Code | Description | Owner | Duration Target |
|---|---|---|---|---|
| **Inquiry** | `inquiry` | Client has visited the site, taken a quiz, or started checkout — but has not yet purchased | System | — |
| **Consultation Scheduled** | `consultation_scheduled` | Appointment booked or purchase completed; case coordinator assigned | Staff | 1-2 business days |
| **Documents Requested** | `documents_requested` | Intake form sent; client needs to provide required documents/information | System/Staff | Client-dependent |
| **Documents Received** | `documents_received` | All required documents received from client | System | — |
| **In Preparation** | `in_preparation` | Documents are being prepared by the team | Staff | 48 hours (standard) |
| **Review Pending** | `review_pending` | Documents ready; client reviewing draft before filing | Client | 3-5 business days |
| **Corrections Needed** | `corrections_needed` | Client requested changes; documents revised | Staff | 24-48 hours |
| **Approved** | `approved` | Client signed off on final documents | Client | — |
| **Filed** | `filed` | Documents filed with court/agency (where applicable) | Staff | Varies by court |
| **Delivered** | `delivered` | Completed documents delivered to client | System | — |
| **Completed** | `completed` | Matter fully closed; all deliverables fulfilled | System | — |
| **Abandoned** | `abandoned` | Client disengaged or cancelled at any stage | System | After 14 days no activity |

### Stage Transitions (Valid Paths)

```typescript
const VALID_TRANSITIONS: Record<string, string[]> = {
  inquiry:                ['consultation_scheduled', 'abandoned'],
  consultation_scheduled: ['documents_requested', 'abandoned'],
  documents_requested:    ['documents_received', 'follow_up_sent', 'abandoned'],
  documents_received:     ['in_preparation'],
  in_preparation:         ['review_pending', 'corrections_needed'],
  review_pending:         ['approved', 'corrections_needed', 'abandoned'],
  corrections_needed:     ['review_pending'],
  approved:               ['filed', 'delivered', 'completed'],
  filed:                  ['completed', 'delivered'],
  delivered:              ['completed'],
  completed:              [],  // Terminal state
  abandoned:              ['consultation_scheduled'],  // Can re-engage
  follow_up_sent:         ['documents_received', 'abandoned'],
};
```

---

## 3. Service-Specific Journey Variants

### 3.1 Divorce Services

**Packages:** Starter ($1,299) · Confident ($1,799) · VIP ($2,499)

| Stage | Starter | Confident | VIP | Notes |
|---|---|---|---|---|
| inquiry | ✅ | ✅ | ✅ | Quiz at `/divorce-assistant` |
| consultation_scheduled | ✅ | ✅ | ✅ | Case coordinator assigned |
| documents_requested | ✅ | ✅ | ✅ | Intake form |
| documents_received | ✅ | ✅ | ✅ | |
| in_preparation | ✅ | ✅ | ✅ | |
| review_pending | ✅ | ✅ | ✅ | Client reviews petition + MSA |
| corrections_needed | ✅ | ✅ | ✅ | |
| approved | ✅ | ✅ | ✅ | |
| filed | ❌ | ❌ | ✅ | VIP only — court filing included |
| delivered | ✅ | ✅ | ✅ | Documents via Clio portal |
| completed | ✅ | ✅ | ✅ | |

**Milestones specific to divorce:**
- Petition & Summons prepared (FL-100, FL-110)
- Marital Settlement Agreement drafted
- Financial Disclosure Forms completed
- Parenting Plan drafted (if children involved)
- Documents filed with court (VIP only)
- Judgment entered (final)

### 3.2 Eviction Services

**Packages:** Landlord Standard ($499) · Plus ($899) · Full Service ($1,499) · Tenant Response ($399) · Defense ($699) · Full Shield ($999)

| Stage | Landlord | Tenant | Notes |
|---|---|---|---|
| inquiry | ✅ | ✅ | Quiz at `/eviction-assistant` |
| consultation_scheduled | ✅ | ✅ | |
| documents_requested | ✅ | ✅ | |
| documents_received | ✅ | ✅ | |
| in_preparation | ✅ | ✅ | Notices + court docs |
| review_pending | ✅ | ✅ | |
| corrections_needed | ✅ | ✅ | |
| approved | ✅ | ✅ | |
| filed | ✅ | ✅ | Filing instructions provided |
| delivered | ✅ | ✅ | |
| completed | ✅ | ✅ | |

**Milestones specific to eviction:**
- 3-Day/30-Day/60-Day Notice prepared
- Unlawful Detainer Complaint prepared (landlord)
- Tenant Answer & Defense prepared (tenant)
- Summons & Civil Case Cover Sheet prepared

### 3.3 Mediation Services

**Packages:** The Agreement ($499) · Guided Mediation ($799) · Full Resolution ($1,297)

| Stage | Notes |
|---|---|
| inquiry | Via `/mediations` |
| consultation_scheduled | |
| documents_requested | Terms from both parties needed |
| documents_received | |
| in_preparation | Settlement agreement drafted |
| review_pending | Both parties review |
| corrections_needed | May iterate multiple times |
| approved | Both parties sign |
| filed | If stipulated judgment needed |
| delivered | |
| completed | |

**Milestones:**
- Mediation Settlement Agreement drafted
- Confidentiality Agreement prepared
- Parenting Plan drafted (if children)
- Asset Division document prepared
- Stipulated Judgment filed (if needed)

### 3.4 Small Claims Services

**Packages:** The Claim ($199) · Full Case ($349) · Judgment ($449)

| Stage | Notes |
|---|---|
| inquiry | Via `/small-claims` + quiz |
| consultation_scheduled | |
| documents_requested | |
| documents_received | |
| in_preparation | Demand letter + SC-100 |
| review_pending | |
| corrections_needed | |
| approved | |
| filed | Filing instructions provided |
| delivered | |
| completed | |

**Milestones:**
- Demand letter sent
- Plaintiff's Claim (SC-100) prepared
- Proof of Service (POS-020) prepared
- Judgment Enforcement documents prepared (if applicable)
- "Get Paid" collection add-on activated (if purchased)

### 3.5 Business Formation

**Packages:** Foundation ($399) · Full Build ($649) · Empire ($999)

| Stage | Notes |
|---|---|
| inquiry | Entity quiz at `/business-formation` |
| consultation_scheduled | |
| documents_requested | Entity selection confirmed |
| documents_received | |
| in_preparation | Articles + Operating Agreement |
| review_pending | |
| corrections_needed | |
| approved | |
| filed | Filing with CA Secretary of State |
| delivered | |
| completed | |

**Milestones:**
- Entity type confirmed (LLC/S-Corp/C-Corp/DBA)
- Articles of Organization (LLC-1) prepared
- Operating Agreement / Bylaws drafted
- IRS Form 2553 prepared (S-Corp election, if applicable)
- DBA / Fictitious Business Name filed (if applicable)

### 3.6 Restraining Order

**Packages:** Basic Protection ($699) · Urgent ($1,299) · Emergency ($1,999)

| Stage | Basic | Urgent | Emergency | Notes |
|---|---|---|---|---|
| inquiry | ✅ | ✅ | ✅ | Quiz at `/restraining-order-quiz` |
| consultation_scheduled | ✅ | ✅ | ✅ | Priority assignment for urgent/emergency |
| documents_requested | ✅ | ✅ | ✅ | |
| documents_received | ✅ | ✅ | ✅ | |
| in_preparation | ✅ | ✅ | ✅ | 48h / 24h / same-day |
| review_pending | ✅ | ✅ | ⚠️ | Emergency may skip to approved |
| corrections_needed | ✅ | ✅ | ⚠️ | |
| approved | ✅ | ✅ | ✅ | |
| filed | ✅ | ✅ | ✅ | Filing instructions |
| delivered | ✅ | ✅ | ✅ | |
| completed | ✅ | ✅ | ✅ | |

**Milestones:**
- DV-100/CH-100 series forms prepared
- Notice of court hearing prepared
- Service-of-process instructions provided
- Supporting declarations organized

---

## 4. Milestone Definitions

Milestones are specific achievements within a matter. They are **checkpoints** the client and Care Team can see.

| Milestone Code | Title | Applicable Services | Auto-Triggered |
|---|---|---|---|
| `intake_submitted` | Intake Form Submitted | All | Yes (when documents_received) |
| `case_coordinator_assigned` | Case Coordinator Assigned | All | Yes (when consultation_scheduled) |
| `documents_in_review` | Documents In Review | All | Yes (when review_pending) |
| `documents_approved` | Documents Approved by Client | All | Yes (when approved) |
| `court_filed` | Filed with Court | Divorce VIP, Business Formation | Yes (when filed) |
| `payment_confirmed` | Payment Confirmed | All | Yes (at purchase) |
| `client_agreement_signed` | Client Agreement Signed | All | Manual (via Clio webhook) |
| `intake_complete` | Intake Complete | All | Yes (when in_preparation) |

---

## 5. Service Tier Definitions

| Tier | Code | Characteristics | Journey Variant |
|---|---|---|---|
| **Basic** | `basic` | Core documents only, standard turnaround | Standard journey — no filing |
| **Standard** | `standard` | Full support, standard turnaround | Standard journey — no filing |
| **Premium/VIP** | `premium` | White-glove, priority turnaround, filing included | Extended journey — includes filing stage |
| **Emergency** | `emergency` | Fastest turnaround (same-day/24h) | Compressed journey — some stages may be skipped |

### Tier → Turnaround Mapping

| Tier | Document Prep | Client Review | Total Target |
|---|---|---|---|
| Basic/Standard | 48 hours | 3-5 business days | 5-7 business days |
| Premium/VIP | 24-48 hours | 2-3 business days | 3-5 business days |
| Emergency | Same-day to 24 hours | 1 business day | 1-2 business days |

---

## 6. Outreach Rules (Genie Proactive Behavior)

The Genie can proactively suggest next steps based on journey stage. These rules define when and what the Genie says.

### When the Genie Proactively Reaches Out

| Trigger | Action | Message Example |
|---|---|---|
| Client hasn't submitted intake in 3 days | Gentle reminder | "Hi [name]! Just checking in — have you had a chance to complete your intake form? I can help if you have questions." |
| Documents in review for >5 business days | Reminder to review | "Your documents are ready for review! Take a look when you get a chance and let us know if you have any questions." |
| Corrections requested, waiting >48 hours | Status update | "Our team is working on your revisions. You should see an update within 24 hours." |
| Payment confirmed | Confirmation | "Great news — your payment is confirmed! Your case coordinator will reach out within 1 business day." |
| Matter completed | Closing message | "Your matter is complete! If you need anything else, we're here 24/7. Thank you for choosing The Legal Document Genie." |

### When the Genie Does NOT Proactively Reach Out

- During active conversation (let the client lead)
- More than once per day (avoid spam)
- For emergency/restraining order cases (too sensitive — staff handles all outreach)
- If client has opted out of notifications

### Outreach Channels

| Channel | Use Case | Notes |
|---|---|---|
| In-app Genie message | Gentle reminders, status updates | Via Personal Genie context |
| Email (via Make.com) | Formal notifications, document delivery | Existing Clio/Make.com workflow |
| SMS (future) | Urgent notifications | Not in M1-M3 scope |

---

## 7. Data Model for Journey Tracking

```sql
-- Core entity relationships

clients (1) ──── (N) matters
matters (1) ──── (N) journey_stages
matters (1) ──── (N) milestones
matters (1) ──── (N) communications
matters (1) ──── (N) missing_information
matters (1) ──── (N) tasks
matters (1) ──── (N) genie_conversations
genie_conversations (1) ──── (N) genie_messages
genie_conversations (1) ──── (N) genie_escalations
```

**Key relationships:**
- One client → many matters (a client can have divorce + business formation)
- One matter → many journey stages (history of stage transitions)
- One matter → many milestones (parallel achievements)
- One matter → many conversations (client can chat multiple times)

---

## 8. Sign-Off Checklist

- [ ] Universal journey stages reviewed and approved
- [ ] Service-specific variants confirmed for all 6 services
- [ ] Milestone codes and triggers approved
- [ ] Service tier definitions confirmed
- [ ] Outreach rules approved (when Genie proactively messages)
- [ ] Emergency/urgent service journey compression approved
- [ ] Abandonment criteria confirmed (14 days no activity)
- [ ] Stage transition rules validated (valid paths only)
- [ ] Data model relationships confirmed

---

**Document Status:** Draft — Pending Stakeholder Review
**Owner:** Engineering Lead
**Review By:** End of Week 1
