# Egypt Tour — Development Roadmap

**Status:** Approved direction; phase scope is the working plan.  
**Planning baseline:** 2026-11-28.  
**Execution rule:** Every phase has an explicit acceptance gate. Do not start high-risk schema or payment work before the relevant product rules are approved.

> **Current deployed baseline (2026-11-29):** The current source of truth for the active `feat/email-verification-custom-trips` branch and Vercel Preview is [PHASE_0_DEPLOYED_BASELINE_AUDIT.md](PHASE_0_DEPLOYED_BASELINE_AUDIT.md). Older Phase 0 and implementation-status documents are retained as historical records for earlier v2.1/v2.2 snapshots; use the deployed-baseline audit for EgyptTour 2.0 execution.


## Delivery principles

1. Evolve the supplied v2.4.1 codebase; do not rewrite without evidence.
2. Keep existing booking and tenant-isolation safeguards unless an approved design replaces them.
3. Treat English/Arabic and RTL/LTR as foundational architecture, not a final translation task.
4. Give guides independent accounts without breaking the ability for one person to hold multiple capabilities.
5. Do not store or collect money until commission, payment, refund and payout rules are agreed and tested.
6. Work on a Git branch and keep each phase releasable.
7. A phase is complete only when implementation, tests, documentation and acceptance criteria pass.

## Phase 0 — Product Discovery & Baseline Audit

**Status:** Completed in this delivery.  
**Estimated duration:** 2–3 working days for this first audit/documentation cycle.

### Delivered

- Inspected the supplied ZIP and measured the source/test/API/data inventory.
- Reviewed the Prisma schema, authentication/session logic, guide and booking APIs, dashboard, destination catalogue, CSS, README and existing product/security documentation.
- Recorded the existing prototype rules and gaps against the newly approved product direction.
- Captured the product decisions supplied by the owner.
- Added a forward-looking Product Requirements document and Development Roadmap.
- Added a safe environment template and corrected the README handoff metadata/setup instructions.

### Acceptance

- The current baseline is documented with evidence from the supplied source.
- Existing behaviour is distinguished from future requirements.
- Open business decisions are visible rather than silently assumed.
- No production database or user data is changed.

## Phase 1 — Technical Foundation & Verification

**Estimated duration:** 1–2 weeks.

### Tasks

- Establish a Git repository/branch and commit the untouched v2.4.1 baseline.
- Install dependencies with `npm ci` using the checked-in lockfile.
- Run ESLint, TypeScript, Vitest, Prisma validation/generation and production build; record exact results.
- Run integration and E2E tests against the isolated local `egypt_tour_test` database only.
- Inspect migration consistency and verify the booking exclusion constraint in PostgreSQL.
- Add CI checks for lint, typecheck, unit tests, Prisma validation and build.
- Add environment-variable validation at startup (without logging secrets).
- Prepare a local/staging deployment profile, health endpoint and structured logs.
- Select shared rate limiting (Redis or managed equivalent), durable object storage, mail provider and monitoring provider; do not add vendor-specific code until chosen.

### Acceptance gate

- Baseline checks are green or each remaining failure has an approved remediation ticket.
- Test DB safety guard remains in place.
- No integration/E2E command can fall back to the development or production database.
- Reproducible local setup instructions work from a clean checkout.

## Phase 2 — UX Research & Information Architecture

**Estimated duration:** 1–2 weeks.

### Tasks

- Confirm the primary and secondary personas and their top tasks.
- Confirm exact Red Sea launch areas.
- Produce public-site and dashboard sitemap.
- Produce user flows for tourist, agency owner/staff, guide and Super Admin.
- Define the booking request and agency response flow in detail.
- Define navigation and content hierarchy for English and Arabic.
- Produce responsive low-fidelity wireframes and validate them with representative users.

### Acceptance gate

- All launch routes and role-specific dashboard areas are mapped.
- Critical journeys have no unresolved navigation or permission gaps.
- Arabic RTL and English LTR layouts are represented in the wireframes.
- Product owner signs off on the flows before high-fidelity UI work.

## Phase 3 — Brand, UI Design System & Localization Foundation

**Estimated duration:** 2–3 weeks.

### Tasks

- Define Egypt Tour visual identity and design tokens.
- Define Arabic and Latin typography, spacing, colour, elevation and icon rules.
- Design responsive navigation, buttons, forms, cards, tables, dialogs, feedback and empty/loading/error states.
- Build reusable public-site and dashboard component foundations.
- Choose and implement locale-aware routing/content strategy.
- Implement RTL/LTR direction switching, locale persistence and translated UI message structure.
- Add accessible contrast, focus, keyboard and screen-reader patterns.

### Acceptance gate

- Approved high-fidelity designs exist for the key public and dashboard screens.
- The same component system renders correctly in English and Arabic.
- Layout direction, alignment, form controls, tables and navigation pass RTL review.
- Core components meet the agreed WCAG 2.2 AA target where applicable.

## Phase 4 — Identity, Authentication & Account Lifecycle

**Estimated duration:** 2 weeks.

### Tasks

- Integrate a production email provider for verification, reset and account notifications.
- Improve account settings, password/session management and email change flows.
- Add stronger admin authentication (MFA or approved equivalent).
- Design invitation tokens and secure guide-account linking.
- Keep public signup from granting privileged platform or agency permissions.

### Acceptance gate

- Email links are expiring, single-use and tested.
- Account activation and recovery work end-to-end.
- No public request can self-assign privileged capabilities.
- Guide-account invitation/linking has replay, expiry and account-ownership tests.

## Phase 5 — Marketplace & Content Management

**Status:** In progress on `feat/email-verification-custom-trips`.  
**Reference benchmark:** [GoWithGuide Egypt Guides](https://gowithguide.com/egypt/guides), its guide profiles, private-tour search, service categories and booking discovery patterns. Egypt Tour uses its own brand, copy, content and implementation.

### Delivered in this workstream

- Added region-aware destination catalogue records for Greater Cairo, Upper Egypt, Nubia/Southern Nile, Nile Valley, Mediterranean Coast, Red Sea, Fayoum Oasis, Western Desert and South Sinai.
- Added English/Arabic destination translation records and persistent locale switching.
- Added destination CMS create, edit, publish and unpublish APIs with audit events and a protected Admin CMS page.
- Added private-tour pricing model, party-size limit, category, meeting point, included/excluded items and cancellation policy fields.
- Added private-only tour search filters for destination, category, duration, guide language, party size, price model, price range and sorting.
- Added guide discovery filters for destination, language, date availability, experience and daily guide fee.
- Improved tour detail pages with private-only messaging, price basis, capacity, itinerary, inclusions/exclusions and cancellation information.
- Added tour catalogue moderation controls to the Super Admin dashboard.

### Remaining tasks

- Complete and review Arabic copy for all destination brochure sections, not only names and descriptions.
- Add tour translations, media gallery management and full guide profile media/specialization fields.
- Add SEO metadata, structured data, sitemap and image optimisation.
- Improve editorial destination brochure management so highlights, travel tips and best-time guidance are fully CMS-driven.
- Add provider type labels and independent guide profile support as Phase 6 is implemented.
- Prepare Cars and Transfers as dedicated private service categories, not shared tour inventory.

### Acceptance gate

- All launch regions have reviewed English and Arabic content.
- Public listings expose only approved providers and active private tours.
- Search/filter URLs are shareable and validated.
- Admin can create, edit, publish and unpublish destination content without code changes.
- Seed/demo prices and records are clearly distinguished from real supplier inventory.
- Private group and per-person price bases are visible and unambiguous.
- No shared tour or shared Nile cruise can be published.

## Phase 6 — Agency Workspace & Independent Guide Portal

**Status:** In progress on `feat/email-verification-custom-trips`.  
**Estimated duration:** 3–4 weeks.

### Delivered in the current workstream

- Added a `ProviderType` model that distinguishes agencies from independent guide providers.
- Added guide-profile ownership links to user accounts while allowing one user to be linked to multiple guide profiles.
- Added independent guide registration with professional details, working days, pending provider review and email OTP verification.
- Added a private Guide area showing only the signed-in guide’s linked profiles, availability and assigned bookings.
- Allowed linked guides to update permitted profile details and their own availability; agency-managed guide fees remain controlled by the agency.
- Added expiring, single-use agency invitations for existing verified guide accounts, with email delivery, ownership checks and audit events.
- Added provider-type labels and review actions to the Super Admin workspace.
- Added a transport-provider type and independent driver registration with email OTP verification.
- Added driver profiles, vehicle records and private transport listings for airport, hotel, city and intercity transfers.
- Added driver-only, driver-and-guide and guide-as-driver service modes, with vehicle capacity and per-trip/per-hour/per-day pricing.
- Added optional guide-owned private cars to guide registration and the existing guide booking form; the tourist can choose guide-only or guide-with-car.
- Added the public Cars & Transfers catalogue, service detail pages, filters and private ride request form.
- Added transport booking requests with pickup/drop-off, pickup/end time, passenger/luggage counts and optional flight details.
- Added server-side vehicle/driver/guide overlap checks across tour bookings and transport requests.
- Added driver invitation, acceptance and revocation flows for agency-managed drivers, plus a dedicated linked Driver workspace.
- Added driver working-day/blocked-date and vehicle blocked-date calendars, including self-service controls for linked drivers.
- Added private driver licence and vehicle document uploads and provider/admin review surfaces.
- Added provider dashboard management for drivers, vehicles and transport listings, plus admin approval for driver, vehicle and service records.
- Added transport request review/confirm/reject/cancel actions and included transport requests in tourist, guide, driver, provider and admin workspaces.

### Remaining tasks

- Add direct API and browser E2E coverage for guide/driver registration, invitation acceptance, cross-account isolation and provider permission boundaries.
- Add geographic route/service-area validation and confirm launch requirements for child seats, accessibility and vehicle document types.
- Add driver and vehicle time-slot calendars if launch providers need finer availability than working days and blocked dates.
- Refactor the large dashboard into smaller role-specific modules and complete a security review.

### Acceptance gate

- A guide can access only linked guide profiles and permitted assigned booking information.
- A guide cannot read or mutate another guide's or another agency's records.
- A user may also act as a tourist without losing either capability.
- Agency and Super Admin permissions continue to work.
- All guide, driver, vehicle and agency permission checks are covered by direct API tests and E2E tests. **Not yet accepted:** transport-specific API/E2E coverage and full security review remain outstanding.

## Phase 7 — Booking & Availability Engine

**Status:** Booking/availability foundation implemented; paid checkout and refunds remain blocked on Phase 8 provider and financial decisions.  
**Estimated duration:** 3–4 weeks.

### Implemented in the current workstream

- Added private tour and transport booking requests with server-side pricing snapshots and provider review actions.
- Added the 24-hour provider response deadline for guide and transport requests.
- Added automatic expiry of unanswered requests, notification records and an authenticated scheduled endpoint at `/api/cron/expire-bookings`; the Vercel schedule runs every 15 minutes once `CRON_SECRET` is configured.
- Added guide, driver and vehicle availability rechecks inside serializable booking transactions.
- Added cross-table advisory locks and PostgreSQL exclusion constraints for active guide, driver and vehicle reservations.
- Added PostgreSQL integration coverage for overlapping active transport reservations.

### Remaining tasks

- Implement full payment at checkout before provider review, as already approved; no payment gateway or payment capture is connected yet.
- Connect the 24-hour rejection/timeout transitions to full refunds after payment integration exists.
- Convert accepted custom-trip offers into the same paid checkout flow.
- Confirm cancellation/reschedule rules after provider acceptance and implement the resulting financial adjustments.
- Add API/browser E2E tests for concurrent cross-table bookings, capacity, permissions and all state transitions.

### Acceptance gate

- Every booking transition is authorized and auditable.
- No guide/date or capacity conflict can be confirmed under concurrent requests.
- The tourist, agency, guide, driver and admin views show consistent booking state.
- Pricing shown to the user matches the persisted booking snapshot.

## Phase 8 — Commission, Payments & Financial Ledger

**Status:** Commission foundation implemented on `feat/email-verification-custom-trips`; payment collection and settlement remain blocked on owner decisions and payment-provider selection.  
**Estimated duration:** 3–4 weeks after business rules and provider selection.

### Delivered on the current feature branch
- Added configurable, inactive-by-default commission rules for tour/guide bookings and transport bookings, with provider-type overrides.
- Added immutable commission snapshots and a booking-level ledger containing gross price, commission rate/amount, provider net, currency, rule snapshot and earning trigger.
- Added Super Admin rule management and ledger reporting, plus exact decimal calculation and unit tests.
- Added configurable earning triggers (provider confirmation or trip completion) and conservative cancellation states (void pending commission; flag earned commission for reversal review).
- No payment collection, refund execution or payout movement is enabled.

### Tasks

- Obtain owner approval for the commission rate, calculation base (including tax/fee treatment), earning trigger, cancellation/reversal policy and agency settlement policy.
- Review and extend the implemented configurable commission rules and immutable ledger entries against the approved commercial terms.
- Select a payment provider that supports the operating legal entity, target cards/wallets, settlement currency and Egypt requirements.
- Implement full-payment, payment failure, provider rejection/timeout and full-refund flows.
- Add signed/idempotent payment webhooks and reconciliation.
- Add agency balances, statements and payout records.
- Preserve currency and exchange-rate snapshots for each financial event if multiple currencies are approved.

### Acceptance gate

- Commission calculations are deterministic and independently tested.
- No rule is activated until the owner approves its percentage, scope, calculation base and earning trigger.
- Payment events are idempotent and signature-verified.
- Refunds and cancellations produce correct ledger adjustments.
- No sensitive card data is stored by Egypt Tour.
- Test-mode end-to-end flows pass before live credentials are configured.

## Phase 9 — Communication, Reviews & Trust

**Estimated duration:** 2–3 weeks.

### Tasks

- Build an in-app notification centre and user preferences.
- Add email delivery for key booking and account events.
- Add chat/support only with privacy, moderation and retention policies.
- Add verified reviews after eligible completed bookings.
- Add report, moderation and dispute workflows.
- Record sensitive moderation/support actions in the audit log.

### Acceptance gate

- Notifications are delivered once per event according to preferences.
- Private messages and attachments are access-controlled.
- Only eligible verified bookings can create public reviews.
- Report and moderation workflows are auditable.

## Phase 10 — Super Admin CMS & Business Analytics

**Estimated duration:** 2–3 weeks.

### Tasks

- Build CMS workflows for homepage, destinations, translations, tours, media and SEO.
- Add platform-level booking, agency, guide and user management.
- Add commission/payment/payout views after the financial ledger exists.
- Add dashboards for acquisition, booking conversion, response time, cancellations, revenue and agency performance.
- Add export and retention controls for operational reports.

### Acceptance gate

- Approved content can be edited without code changes or redeployment.
- Admin permissions are least-privilege and audited.
- Analytics definitions match source-of-truth database events and financial ledger entries.

## Phase 11 — Production Hardening & Launch

**Estimated duration:** 2–3 weeks.

### Tasks

- Full unit, integration, E2E, visual regression, accessibility, security and load testing.
- External security review / penetration test.
- Production email, object storage, shared rate limiting, monitoring and alerting.
- Database backup and tested restore procedure.
- Error tracking, uptime checks and incident runbooks.
- Privacy, terms, cancellation, refund and supplier agreements reviewed for the operating business.
- Staging pilot with selected agencies and guides.
- Production rollout with feature flags and rollback plan.

### Acceptance gate

- No unresolved critical/high security issue.
- Critical user journeys pass on supported browsers and mobile sizes.
- Backup restoration is demonstrated.
- Monitoring and incident ownership are active.
- Pilot agencies sign off before public launch.

## Indicative delivery sequence

The phases are sequential where dependencies require it, but content preparation, design and some frontend work can overlap. A small team of two full-stack developers, one product/UI designer and part-time QA/DevOps may target approximately 6–8 months. A solo developer or part-time team should expect longer. This is a planning estimate, not a delivery commitment.

## Current execution position

- **Completed:** Phase 0 — baseline audit and product documentation.
- **In progress:** Phase 5 marketplace catalogue, localized destinations, private tour metadata/search and destination Admin CMS on the existing GitHub feature branch.
- **Pending:** GitHub Actions and Vercel preview verification for the Phase 5 commits.
- **Not started:** independent provider account migration, full direct-booking state machine, real payment gateway, provider settlement, Cars/Transfers booking operations and production launch.
