The Genie Journey: How Each Step Is Delivered

_The Legal Document Genie: "Making Legal Documents Feel Effortless"_

This document follows the Client Experience Blueprint. It shows how each of the eight Genie Journey Steps works behind the scenes, from the moment a client buys a service to Wish Granted, and which parts are automated and which are handled by the Genie team.

The Journey at a glance

Getting to Step 1: the purchase

Before the Journey starts, the client chooses a service and pays. This part is fully automated.

- The client browses the website freely. No account is needed to explore services, packages and pricing.
- When they click Get Started, they create a secure Genie account and set up multi-factor authentication.
- Their account receives a unique Genie ID, which travels with the Shopify purchase, so the order always reaches the correct account. No email matching is needed.
- After payment, Make.com creates the Contact and Matter in Clio and saves the client's first name, last name, phone, Shopify email, Shopify customer ID and preferred language (English or Spanish, based on the website version they used).

Step by Step

Each Step has a trigger, the work behind it, and what the client experiences.

| **Step**                  | **Trigger**                                       | **How it runs**                                                                                                                                                                   | **Client experience**                                                                                                      |
| ------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **1\. Genie Welcome**     | Client completes the purchase on Shopify          | Make.com matches the order by Genie ID, creates the Clio Contact and Matter, and saves the client's details.                                                                      | Their matter is ready in their Genie portal. Welcome message with next steps and what to gather (content to be finalized). |
| **2\. Genie Discovery**   | Questionnaire link is sent to the client's portal | Genie staff creates the questionnaire in Clio Draft and sends the link from the admin portal. The status is saved as Link sent.                                                   | The client opens the link from their portal and fills in the questionnaire.                                                |
| **3\. Genie Received**    | Client submits the questionnaire                  | Staff review the responses in Clio Draft, set the status to Form Submitted in the admin portal, and send the Form Submitted email with one click.                                 | The client receives confirmation that everything has been received.                                                        |
| **4\. Genie Gold Review** | Responses are ready for review                    | Staff check required information, supporting documents, consistency, signatures, and completeness. If something is missing, staff send a Genie Follow-Up request.                 | The client only hears from us if something is needed, with a friendly request and clear instructions.                      |
| **5\. Genie Workshop**    | Review is complete                                | Staff prepare the document: the right package for the practice area, the company branding, and the English or Spanish version based on the client's language.                     | The client's documents are being prepared by the Genie team.                                                               |
| **6\. Genie Final Check** | Document is prepared                              | Staff run the final review: correct documents, formatting, court forms, attachments, and readiness for delivery.                                                                  | Internal quality step. The client receives a reviewed document.                                                            |
| **7\. Genie Portal**      | Final check is passed                             | Staff click Document Generated. The client is emailed and the status is saved as Document generated. Staff then share the document through the Clio client portal or other means. | The client receives the Documents Ready email and gets their documents securely.                                           |
| **8\. Wish Granted**      | Matter is complete                                | Planned for a later phase: thank you, satisfaction survey, additional services and review request.                                                                                | Not part of the current build.                                                                                             |

Behind the scenes: status tracking

Each stage is recorded in Supabase as a status with a timestamp, so the team can always see where every matter is. Supabase stores only the status. The questionnaire responses stay in Clio Draft.

| **Status**                | **Journey Step**        | **Set by**                         |
| ------------------------- | ----------------------- | ---------------------------------- |
| Link sent                 | Step 2: Genie Discovery | Genie staff, from the admin portal |
| Form submitted            | Step 3: Genie Received  | Genie staff, from the admin portal |
| Form submitted email sent | Step 3: Genie Received  | Genie staff, one click             |
| Document generated        | Step 7: Genie Portal    | Genie staff, one click             |

Delivery notes

- **Questionnaire in Clio Draft.** Because of the current document-generation limitation, the questionnaire is built in Clio Draft for now. The Genie website only tracks the status. This can move to the Clio Grow intake form once the limitation is resolved.
- **One-click staff actions.** The emails and status updates are triggered by a Genie team member from the admin portal. This keeps every message reviewed before it reaches a client, without changing the client's experience.
- **Later phase.** Step 8 (Wish Granted) and the Ask the Genie AI Concierge are planned for a later phase.

Open items

- **Intake questions:** Still needed from the client for each document set.
- **Templates and branding:** English and Spanish templates and company branding are still needed for the document step.








what is implemented
Partly — 3 of your 6 steps are built, and the 3 that aren't are exactly the notification/email parts.
Built
1. Admin sends questionnaire link — done. Recording Genie Discovery requires a link and saves matters.intake_url, validated exact-host HTTPS.
2. Client receives link — done. Portal shows a "Complete your questionnaire" CTA pointing at that link (client/journey/page.tsx:62,90).
3. Admin updates Genie Discovery → Genie Received — done. One button, MFA-gated, appends the stage and stamps intake_submitted_at.
4. Status vocabulary — done. The nine stage names are the statuses; separate keys like link_sent / form_submitted were removed.
Not built
5. Admin notified when client submits — missing. Nothing watches for it; staff must open Clio Draft and check by hand.
6. One-click emails (form submitted, document generated) — missing. Phase 2 SendGrid was deferred by request, not overlooked. recordStage deliberately sends nothing.
7. Make.com welcome message — missing. Phase 4 never started, and there is still no make.json in the repo.
So your flow currently breaks at the handoff: the client submits in Clio, and nothing tells Clio Draft or the admin portal that it happened. Staff discover it manually, then click through the status update that does work.
Updated_Workflow/UPDATED_GENIE_JOURNEY_IMPLEMENTATION_PLAN.md tracks this — Phase 2 (SendGrid) and Phase 4 (Make.com) are the open items, and the plan notes email content is still TBD.
The one design decision that already helps: appendStageEvent() is shaped so Phase 2 can log an email against the same stage without changing the workbench UI. Want me to build the email function now, or the Clio-submission webhook first?