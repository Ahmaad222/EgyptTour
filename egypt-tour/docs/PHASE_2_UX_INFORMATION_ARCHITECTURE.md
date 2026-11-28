# Egypt Tour — Phase 2 UX Research & Information Architecture

**Status:** Draft v0.2 — English-default/Arabic-switch decision approved; not validated with representative users.  
**Planning baseline:** 2026-11-28.  
**Source of truth:** `PRODUCT_REQUIREMENTS.md`, `PRODUCT_DECISIONS.md`, `PROJECT_BASELINE.md`, `RBAC_MATRIX.md`, the approved `DEVELOPMENT_ROADMAP.md`, and the current App Router implementation.  
**Scope:** Information architecture, personas/top tasks, route map, role workspaces, critical journeys, research plan and open decisions. This document does not authorize schema, payment, permission or high-fidelity UI changes.

## 1. Executive direction

Egypt Tour is a bilingual tourism marketplace for international travellers planning a visit to Egypt, while also supporting domestic travellers. The public experience should help visitors move from destination inspiration to a clear, trustworthy booking request with an approved local guide or agency.

The IA must preserve the approved request-first booking model: the tourist submits a request, the owning agency reviews it and sets the final price when confirming. A pending request does not reserve dates, and the current flow does not collect payment. Do not design the initial release as instant booking or imply that a request is confirmed.

The first geographic catalogue is Cairo & Giza, Luxor, Aswan and the Red Sea. The exact Red Sea launch areas remain undecided. English and Arabic are required from the start of the redesigned experience. English is the approved default; visitors can switch to Arabic through a persistent language selector, and Arabic uses a true RTL layout.

A visual refresh already exists in the supplied baseline. Phase 2 defines what users need to find and do; it is not a claim that the future brand, bilingual routing or final dashboard redesign has been implemented.

## 2. Evidence and constraints

### Approved product decisions

- Primary audience: international tourists; domestic travellers are also supported.
- Initial regions: Cairo & Giza, Luxor, Aswan and the Red Sea.
- Initial languages: English and Arabic, with real RTL/LTR layouts. English is the approved default and the visitor can switch to Arabic at any time.
- Initial booking model: request-first, reviewed by the agency.
- Platform revenue includes booking commission, but the rate and financial rules are not approved.
- Every guide should ultimately have an independent account and dashboard.
- A new Egypt-tourism visual identity is allowed and expected.

### Existing behavior to preserve until explicitly changed

- Public discovery currently exists for destinations, tours and guides.
- Public catalogues expose approved guides and agencies' active tours.
- A tour detail page leads the visitor to choose a guide; the guide detail page contains the booking request form.
- The guide fee is calculated per requested day; a selected tour fee is fixed once per booking.
- The server checks guide eligibility and availability and creates a `PENDING_AGENCY` booking.
- Agency Owner/Staff can confirm or reject requests for their own agency; confirmation requires a final price. The tourist can cancel an eligible own booking.
- Guide suggestions are requested by a verified tourist using destination, language, dates, group size and interests. Selecting a suggestion creates a booking request for agency review.
- A person may have tourist capability and one or more agency memberships. Do not replace this with one mutually exclusive role.
- Guide profiles are currently agency-managed; there is no independent guide sign-in/dashboard in the baseline.
- Payment collection, commission ledger, refunds, reviews and a full notification centre are not implemented.

### Content limitations

The current destination/tour records do not provide full day-by-day itineraries, inclusions/exclusions, meeting points or accessibility data. The IA must not imply those details are available until the data and content are supplied. Do not invent ratings, reviews, popularity, response-time promises, awards or supplier availability.

## 3. Personas and top tasks

| Persona | Primary need | Top tasks |
|---|---|---|
| International traveller (primary) | Plan a reliable Egypt experience before arrival | Explore regions; compare approved journeys and guides; understand guide/tour price basis; submit a booking request; track the agency response |
| Domestic traveller (secondary) | Find relevant local experiences in Arabic or English | Switch language; discover nearby launch regions; compare guides/journeys; request a booking |
| Agency Owner | Operate one or more agency workspaces | Maintain agency details; manage staff; create guides and journeys; maintain guide availability; review and respond to booking requests; manage private documents |
| Agency Staff | Perform assigned day-to-day agency operations | View the permitted agency workspace; maintain guides/availability and journeys; review requests within that agency; access permitted agency documents |
| Independent guide (target persona; not implemented) | Access their own guide work without sharing an agency login | Sign in independently; view their linked profile and permitted schedule/assigned booking information; manage only owner-approved fields |
| Super Admin | Protect marketplace quality and oversee platform operations | Review agency applications and guide listings; manage users; intervene in bookings; inspect audit history |

The guide persona is a product target, not an existing account capability. Its exact edit, availability and booking-decision permissions remain open.

## 4. Public-site sitemap

| Section | Route | Purpose / primary action | Access |
|---|---|---|---|
| Home | `/` | Explain the offer; route visitors to destinations, journeys or guides; expose the main discovery search | Public |
| Destination index | `/destinations` | Browse destination guides grouped by region | Public |
| Destination brochure | `/destinations/[slug]` | Read the place overview, highlights, planning notes and related approved listings | Public |
| Journey index | `/tours` | Browse active agency-listed tours and cruises; filter by destination | Public |
| Journey detail | `/tours/[id]` | Understand the available tour facts and fee; choose a guide from the same agency | Public |
| Guide directory | `/guides` | Discover approved guides; filter by destination and language | Public |
| Guide profile | `/guides/[id]` | Review guide bio, experience, languages, operating areas and daily fee; start a booking request | Public |
| Tourist registration | `/register` | Create a tourist account | Public |
| Agency registration | `/register/agency` | Submit an agency application | Public |
| Sign in | `/login` | Authenticate an existing account | Public |
| Email verification | `/verify` | Complete account verification | Token-based |
| Password recovery | `/forgot-password`, `/reset-password` | Request and complete password reset | Public / token-based |
| Workspace | `/dashboard` | Open the signed-in user's permitted workspace(s) | Authenticated |

### Public navigation model

Recommended hierarchy for the redesigned public header:

1. Destinations — inspiration and regional exploration.
2. Journeys — bookable agency inventory.
3. Local guides — people, languages and expertise.
4. Language control — English / العربية, persistent across the experience.
5. Account action — Sign in / Create account when signed out; Dashboard when signed in.
6. Agency-partner entry — visible as a secondary action, with the full application form at `/register/agency`.

This is a proposed hierarchy for review, not a change to the current navigation. Keep the three catalogue sections reachable from every public page and make the current section clear.

## 5. Dashboard information architecture

The current application uses one `/dashboard` route and switches the displayed workspace by platform role, agency membership and selected context. The redesign may split the visual modules, but must not weaken server-side authorization or tenant isolation.

### Tourist workspace

- Overview: next action and account/verification status.
- My bookings: request status, dates, selected guide/journey, estimate and agency response.
- Saved guides: favourites and return links to guide profiles.
- Find a guide: submit a guide-matching request and review suggestions.
- Account summary and email-verification state. Profile editing and session controls are not yet separate dashboard modules in the baseline.

### Agency Owner workspace

- Overview: agency status and operational counts.
- Agency profile: agency information and public identity.
- Team: staff membership management (Owner-only actions remain Owner-only).
- Guides: guide profiles, working days, blocked dates and private documents.
- Journeys: create, edit and activate agency listings.
- Booking requests: review incoming requests; confirm with final price or reject with a reason.
- Documents: private agency files.

### Agency Staff workspace

- Agency-scoped overview.
- Guide and availability operations permitted by the current RBAC matrix.
- Journey listing operations permitted by the current RBAC matrix.
- Incoming booking request review for the same agency.
- Permitted agency-document access.
- No Owner-only team-management or agency-profile mutation controls.

### Independent Guide workspace — target, pending policy approval

Proposed information areas only:

- Overview.
- My guide profile.
- My availability.
- Assigned bookings (only the linked guide's permitted information).
- Account and security.

Do not implement this workspace until the product owner resolves whether a guide may edit profile fields, whether guides can accept/decline assignments, and whether a guide may be linked to one or multiple agencies. The recommended starting point in `PRODUCT_DECISIONS.md` is agency-retained booking decisions and commercial pricing, but this remains a recommendation rather than an approved rule.

### Super Admin workspace

- Agency applications and approval status.
- Guide review and status.
- Platform users and access status.
- Platform bookings and permitted intervention.
- Audit log.

Future CMS, financial ledger, payout and analytics areas are outside the current baseline and should appear only when their supporting modules and policies are approved.

## 6. Critical user journeys

### Journey A — Discover and request a journey

1. Visitor lands on Home.
2. Visitor chooses a destination, journey or guide entry point.
3. Visitor filters the relevant catalogue and opens a destination, tour or guide detail.
4. If starting from a tour, visitor selects an eligible guide from that tour's agency.
5. Visitor reviews the guide daily fee and optional fixed tour fee, then enters dates, group size and notes.
6. If signed out, the intended UX should route through sign-in/registration while preserving the selected guide, tour and form context. **This is a UX requirement to design; the current form/API does not yet provide a complete preserved-context login gate.**
7. A verified tourist submits the request.
8. The request appears as pending agency review. The visitor is told clearly that dates are not reserved and no payment is collected at this step.
9. The agency confirms with a final price or rejects with a reason.
10. The tourist sees the resulting state in My bookings.

### Journey B — Request guide suggestions

1. Verified tourist opens the guide-matching area in the dashboard.
2. Tourist supplies destination, language, start/end dates, group size and interests.
3. The system returns eligible approved guides based on the existing matching and availability rules, or explains that no match was found.
4. Tourist chooses one suggestion.
5. The system creates a booking request linked to that suggestion.
6. The owning agency reviews it using the same request-first response flow.

### Journey C — Agency onboarding

1. Agency applicant opens the agency-partner CTA and completes `/register/agency`.
2. The system creates a pending agency application and Owner membership.
3. The Owner verifies their email.
4. Super Admin reviews the application and approves or rejects it.
5. Only approved agency listings and guides become public.
6. The Owner enters the agency workspace and completes the profile, team, guides, availability and journey setup.

### Journey D — Agency responds to a booking

1. Verified Owner/Staff opens the correct agency workspace.
2. The member reviews a request belonging to that agency.
3. The member checks guide/date availability and the booking estimate.
4. To confirm, the member enters the agency's final price; to reject, the member supplies a reason.
5. The booking status and audit event are updated.
6. The tourist sees the response in their own bookings.

### Journey E — Multi-capability account

1. A signed-in user with tourist capability and one or more agency memberships opens the dashboard.
2. The user chooses the Tourist area or a specific agency workspace.
3. Data and actions remain scoped to the selected context and the caller's actual permissions.
4. The account must not lose its tourist capability when agency membership is added.

### Journey F — Future guide account

1. Agency issues an approved, expiring invitation to the guide.
2. Guide securely links/signs into the account associated with their guide profile.
3. The guide sees only their own profile, availability and permitted assigned-booking information.
4. Agency retains any commercial and booking authority that the owner approves.

This journey is intentionally a target flow only. Invitation lifecycle, multi-agency association and guide edit/decision permissions must be approved and designed before implementation.

## 7. Search, content and localization behavior

- Keep destination, journey and guide directories as distinct browse tasks; connect them with contextual links rather than merging all results into one ambiguous catalogue.
- Preserve shareable filter state. The current guide directory supports destination and language query parameters; the journey directory supports destination.
- The current homepage search offers tour/guide modes, destination selection and guide language selection. Do not claim that date, group-size or price filters exist on public search until implemented.
- Destination brochures are editorial planning pages; clearly distinguish informational ideas from live supplier inventory.
- Tour and guide details must disclose the existing price basis: guide daily fee versus one-time tour fee per booking.
- English and Arabic require equivalent navigation, content hierarchy, forms, validation, status labels and help text. RTL must change layout behavior, not only text alignment.
- The approved language policy is English by default with an explicit Arabic switch. The preference persists between visits; switching to Arabic changes document direction to RTL.
- Use localized, descriptive empty, loading, error, verification and booking-state messages. Avoid blank panels when no listings or matches exist.

## 8. UX research plan — not yet conducted

The following is a proposed validation plan. No interviews, usability sessions or representative-user sign-off are claimed by this document.

### Suggested participant mix

- 5 international travellers who are considering or have recently planned an Egypt trip.
- 3 domestic travellers, including Arabic-first participants.
- 2 agency owners or staff who handle tour enquiries and booking decisions.
- 2 local guides who currently work with an agency.

Recruitment should be adjusted to access and availability; this is a target sample, not evidence already collected.

### Research questions

1. What information makes an international visitor trust a local agency or guide enough to send a request?
2. Can visitors explain the difference between the guide's daily fee and the fixed tour fee?
3. Do visitors understand that submitting a request does not reserve dates or charge a payment?
4. Can visitors move naturally between destination inspiration, a tour listing and guide selection?
5. What information do Arabic-first visitors expect to find first, and does the proposed hierarchy work in RTL?
6. Which agency tasks are performed by Owners versus Staff in practice?
7. What information does a guide need to see, and which actions should remain under agency control?

### Moderated usability tasks

- Find a suitable experience in Cairo & Giza and explain what is and is not included in the published information.
- Find an English-speaking guide in Luxor and explain the daily fee.
- Start a request from a tour page and explain the next step if not signed in.
- Review a pending request as an agency member and decide what information is needed before responding.
- Switch to Arabic and complete the same discovery task in RTL.
- As a guide, describe what information is needed in a private workspace without assuming unapproved edit or booking permissions.

### Evidence to capture

- Task completion and abandonment points.
- Misunderstood labels, fee explanations and booking-state messages.
- Navigation dead ends and backtracking.
- Mobile layout and Arabic RTL issues.
- Role/permission expectations that conflict with the current RBAC matrix.
- Decisions or open questions requiring product-owner approval.

## 9. Open decisions blocking final IA sign-off

These items are copied from the approved decision register. OPEN-002 has since been resolved by the product owner: English is the default locale, with an explicit persistent Arabic switch and full RTL behavior. Other items remain open.

| ID | Open decision | IA impact |
|---|---|---|
| OPEN-001 | Which Red Sea areas launch first? | Region navigation, destination index and launch content |
| OPEN-002 | English default or browser-preference locale? | **Resolved:** English is the default; users can switch to Arabic. Persist the selection and apply document-level RTL for Arabic. |
| OPEN-003 | Can guides edit their own profile, or only request changes? | Guide workspace navigation and actions |
| OPEN-004 | Can guides accept/decline assignments, or does the agency retain exclusive booking authority? | Guide booking queue and status actions |
| OPEN-005 | Can a guide work with one agency or multiple agencies? | Guide account linking and workspace context |
| OPEN-006–010 | Commission base/rate, earning trigger, payment collection, currencies and cancellation/refund/no-show policy | Financial and booking UI; defer implementation until approved |

## 10. Phase 2 acceptance checklist

- [x] Current public routes and existing role workspaces inventoried from the codebase.
- [x] Approved personas and top tasks translated into a draft IA.
- [x] Public sitemap and role-specific dashboard areas documented.
- [x] Critical tourist, agency and multi-capability flows documented against current behavior.
- [x] Current behavior separated from target guide-account behavior and unresolved policy.
- [x] English/Arabic and RTL/LTR requirements included as foundational constraints.
- [ ] Product owner reviews and approves the sitemap and role-specific workspace boundaries.
- [ ] Representative-user interviews/usability sessions are conducted and findings recorded.
- [ ] Remaining open decisions affecting launch navigation and guide permissions are resolved or explicitly deferred.
- [ ] Product owner signs off the flows before Phase 3 high-fidelity UI work.

**Phase 2 status: Draft prepared; acceptance gate is not yet met.** Do not begin high-fidelity redesign or schema/permission changes solely on the basis of this draft.
