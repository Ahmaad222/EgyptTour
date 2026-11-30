# Egypt Tour — Development Roadmap

**Status:** Approved direction; phase scope is the working plan.  
**Planning baseline:** 2026-11-28.  
**Execution rule:** Every phase has an explicit acceptance gate. Do not start high-risk schema or payment work before the relevant product rules are approved.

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

**Status:** Implemented in code and applied to Preview; Production email-provider configuration and full integration/E2E acceptance remain. See [Phase 4 implementation status](PHASE_4_STATUS.md).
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

**Estimated duration:** 3 weeks.

### Tasks

- Create a region/destination taxonomy for Cairo & Giza, Luxor, Aswan and Red Sea.
- Add approved Red Sea launch areas after product confirmation.
- Review and map current Upper Egypt and Nile cruise entries without destructive data changes.
- Add bilingual destination content and media metadata.
- Improve tour detail structure: itinerary, inclusions/exclusions, duration, meeting point, capacity/availability notes, accessibility, policies and price basis.
- Improve guide profiles and filters by region, language and experience.
- Add SEO metadata, structured data, sitemap and image optimisation.
- Move editorial brochure content toward a CMS-managed model.

### Acceptance gate

- All initial regions have complete, reviewed bilingual content.
- Public listings expose only approved agencies/guides and active tours.
- Search/filter URLs are shareable and validated.
- Seed/demo prices and records are clearly distinguished from real supplier inventory.

## Phase 6 — Agency Workspace & Independent Guide Portal

**Estimated duration:** 3–4 weeks.

### Tasks

- Add the guide account association model through a reviewed Prisma migration.
- Preserve multi-capability users; avoid a mutually exclusive role design.
- Add secure agency invitation and guide account activation.
- Create a dedicated Guide Dashboard and role-aware navigation.
- Allow guides to view their own profile, schedule and assigned booking information.
- Implement only approved guide editing permissions; retain agency control over commercial terms and booking decisions unless changed by product approval.
- Refactor the existing large dashboard into role-specific modules.
- Add agency team permissions and audit events for sensitive changes.

### Acceptance gate

- A guide can access only the linked guide profile and permitted assigned bookings.
- A guide cannot read or mutate another guide's or another agency's records.
- A user may also act as a tourist without losing either capability.
- Agency and Super Admin permissions continue to work.
- All guide/agency permission checks are covered by direct API tests and E2E tests.

## Phase 7 — Booking & Availability Engine

**Estimated duration:** 3–4 weeks.

### Tasks

- Preserve request-first booking as the initial model.
- Document the full booking state machine and transition permissions.
- Improve availability calendar and booking date selection.
- Decide whether capacity and time slots are needed for launch; do not infer from current whole-day guide availability.
- Keep server-side price calculation and immutable price snapshots.
- Add request expiry/agency response SLAs if approved.
- Improve cancellation, reschedule and booking confirmation documents.
- Ensure guide dashboard shows only the relevant assigned bookings.
- Maintain transactional availability rechecks and database-level concurrency protection.

### Acceptance gate

- Every booking transition is authorized and auditable.
- No guide/date or capacity conflict can be confirmed under concurrent requests.
- The tourist, agency, guide and admin views show consistent booking state.
- Pricing shown to the user matches the persisted booking snapshot.

## Phase 8 — Commission, Payments & Financial Ledger

**Estimated duration:** 3–4 weeks after business rules and provider selection.

### Tasks

- Approve commission rate, base, earning trigger, reversal rules and agency settlement policy.
- Design a configurable commission rule model and immutable ledger entries.
- Select a payment provider that supports the operating legal entity, target cards/wallets, settlement currency and Egypt requirements.
- Define full/partial payment, payment deadline, failed-payment and refund flows.
- Add signed/idempotent payment webhooks and reconciliation.
- Add agency balances, statements and payout records.
- Preserve currency and exchange-rate snapshots for each financial event if multiple currencies are approved.

### Acceptance gate

- Commission calculations are deterministic and independently tested.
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

- **Completed:** Phase 0 — baseline audit, product decisions capture, requirements, roadmap and environment-template/README handoff fixes.
- **Verified baseline checks:** `npm ci`, ESLint, TypeScript, Vitest (51 passed, 13 PostgreSQL cases skipped), Prisma schema validation and production build pass on the active application directory. PostgreSQL integration/E2E suites remain skipped because no isolated test database URL was available to the test runner; Phase 4 migration DDL was validated on a separate Neon branch. The dependency audit reports four high Prisma 6 toolchain findings (including with `--omit=dev`); see [Phase 4 status](PHASE_4_STATUS.md).
- **Implemented:** Phase 4 — role-based registration, tourist onboarding, email verification, password/email recovery, administrator email OTP, guide invitation linking, and three separate responsive dashboards for Tourist, Tour Guide and Super Admin. Preview migrations are applied; see [PHASE_4_STATUS.md](PHASE_4_STATUS.md) for remaining release gates.
- **Release gates:** configure Resend and the production secrets, run the isolated PostgreSQL integration suite and full Playwright E2E acceptance, and resolve the remaining Prisma development-toolchain audit findings in a separately tested upgrade.
