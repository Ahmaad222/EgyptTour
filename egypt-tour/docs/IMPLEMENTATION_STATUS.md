# Egypt Tour v2.2.2.1 – Final QA implementation status

Updated 2026-11-28. Active application: repository root on `fix/phase-0-final-verification`. The nested `egypt-tour/` directory is preserved as the v2.1 reference snapshot.

## PASS – Phase 0.1 acceptance

- Authentication expiry, invalidation, replacement, account binding and one-use rules passed PostgreSQL integration tests with controlled timestamps. E2E verified a too-short reset password is rejected and both existing browser and API sessions lose protected access after password reset.
- Suspended users cannot log in or continue using existing browser/API sessions; Super Admin restoration is verified.
- The API-by-role/tenant matrix in [RBAC_MATRIX.md](RBAC_MATRIX.md) covers every permissioned route family. Browser HTTP assertions verify public, unverified/verified Tourist, Owner, Staff and Super Admin allowed/denied paths, workspace-specific membership roles, direct cross-tenant requests, and unavailable delete methods.
- Document download/upload authorization, file validation and real PostgreSQL insert-failure cleanup passed.
- Three real concurrent HTTP suggestion-selection races passed; each yielded one winner, one conflict, one linked booking and one selection audit record without a partial second selection.
- Same-origin checks, account/endpoint login rate limiting, forwarding-header resistance and limit reset behavior passed.
- The real browser journey passed for registration/verification, agency and guide approval, guide/tour publication and search, booking pricing/confirmation/refresh/cancellation, admin intervention and session suspension/reset. Final run reported no console/page exceptions, non-navigation API request failures or API 5xx responses.
- Required regression passed: 33 unit tests, 11 PostgreSQL integration tests, 1 full Playwright E2E test, lint, typecheck, Prisma format/validation/generation and production build.

## v2.2.2.1 cleanup tasks

- **PASS – Task A, booking creation audit:** Direct and guide-suggestion booking paths create one `BOOKING_CREATED` event in the booking transaction. PostgreSQL verifies actor, Booking/Agency identifiers, Tour/no-Tour metadata, source and rollback of Booking/Notification if the AuditLog insert fails.
- **PASS – Task B, test database guard:** All PostgreSQL integration files, Playwright config/spec and the E2E runner share the local URL validator. It requires explicit `DATABASE_URL_TEST`, PostgreSQL protocol, `egypt_tour_test`, `public` and a trusted loopback host. Guard tests passed and a real runner attempt against a remote host exited before migration, seed, build or app startup.
- **PASS – Task C, documentation:** README now documents unique test fixtures without a global table reset, explicitly routes migrations to the isolated test database, describes E2E seed/cleanup, and preserves/restores PowerShell environment variables.
- **PASS – Task D, auth UI coverage:** Chromium exercises real verification and reset pages/forms, visible success and rejection messages, one-time link reuse rejection, verification/hash persistence and browser/API session invalidation. Existing full booking E2E and direct API checks remain passing.

## IMPLEMENTED – local prototype limits

- Rate limiting is process-local memory keyed by endpoint/account. It protects this single-instance local prototype but is not distributed or production-grade.
- Verification/reset mail uses the development console preview; no external mail provider is configured.
- Entity DELETE operations for Agencies, Guides, Tours, Bookings and Documents are not implemented. Direct HTTP DELETE probes return 405; staff removal is implemented as an Owner-only membership operation.
- No Super Admin membership CRUD exists because the documented policy assigns membership management to Agency Owners and does not specify platform membership changes.
- No external penetration test or production security approval was performed.
- The E2E-only HTTP origin and local mail-preview exception requires the validated local test URL plus explicit runner flags and is not intended for deployment.

## BLOCKED / NOT DONE

- BLOCKED: none. Docker, PostgreSQL 16 and Chromium were available.
- NOT DONE: no schema change or migration was needed; no Phase 1 work was started.

## Data and schema safety

- Integration/E2E checks use a separate `egypt_tour_test` database. The shared guard refuses remote hosts, wrong database/schema/protocol and missing URLs; E2E cleans only uniquely marked QA rows and private files.
- The existing app database, Docker volume and nested v2.1 snapshot were preserved. Existing uncommitted workspace changes were retained; the working tree was not reset or cleaned.
- No Prisma migration was added.

See [PHASE_0_COMPLETION.md](PHASE_0_COMPLETION.md), [PHASE_0_AUDIT.md](PHASE_0_AUDIT.md) and [TEST_REPORT.md](TEST_REPORT.md) for acceptance evidence and commands.


## 2026-11-29 — Approved Marketplace Blueprint / Phase 5 workstream

**Branch:** `feat/email-verification-custom-trips`  
**Reference:** [GoWithGuide Egypt Guides](https://gowithguide.com/egypt/guides) and its public Guides/Tours discovery experience.  
**Scope:** Phase 5 marketplace and destination content foundation. This workstream does not claim the full booking/payment roadmap is complete.

### Implemented in the branch

- Added additive Prisma schema and migration for destination regions, publication/featured ordering, English/Arabic destination translations, tour pricing model, private-only flag, category, party-size limit, meeting point, inclusions/exclusions, cancellation policy, tour translations and itinerary stops.
- Expanded the seed destination catalogue across Greater Cairo, Upper Egypt, Aswan/Nubia, Nile Valley, Alexandria, Red Sea, Fayoum, Western Desert and South Sinai.
- Added English and Arabic destination names/descriptions to seed content.
- Added a persistent English/Arabic locale switch and localized destination index/detail rendering.
- Added protected destination CMS APIs and an Admin CMS page for creating, editing, publishing and unpublishing destinations.
- Added tour catalogue moderation to the Super Admin dashboard.
- Added private tour discovery filters and per-person/per-group price labels.
- Added guide discovery filters for destination, language, date, experience and daily fee.
- Added tour detail sections for itinerary, meeting point, capacity, inclusions/exclusions and cancellation notes.
- Updated agency tour publishing/editing forms to capture private pricing and service details.

### Not yet implemented / not verified

- Independent guide provider accounts and guide-owned provider workspaces remain Phase 6.
- Cars and Transfers are included in the target service scope but their dedicated provider/catalogue/booking models are not implemented yet.
- Direct checkout, full payment, 24-hour provider response automation, payment webhooks, refunds and provider payouts remain Phase 7–8.
- Gmail OAuth credentials and live transactional email delivery are intentionally skipped for this development workstream.
- No live production payment transaction has been attempted.
- GitHub Actions now passes for the current branch head. The latest run includes Prisma validation, migration deployment to an isolated PostgreSQL service, client generation, ESLint, TypeScript, tests and production build. Database migrations have not been applied to a shared production database.
- Vercel has not produced a preview for the latest head because the team deployment API allowance is exhausted (Vercel returned a 402 resource-limit response for more than 100 deployments in 24 hours).



## 2026-11-29 — Phase 6 provider account foundation

**Branch:** `feat/email-verification-custom-trips`

### Implemented

- Added `ProviderType` so agency accounts and independent guide providers are distinct in the data model.
- Added optional user ownership on guide profiles. One user can hold multiple linked guide profiles, allowing multiple provider relationships without creating a mutually exclusive user role.
- Added an independent guide registration flow with email OTP verification, licence/contact details, experience, languages, service cities, daily fee and working days.
- Added a Guide area in the dashboard that returns only the current user's linked guide profiles and bookings assigned to those profiles.
- Added self-service profile updates and availability management. Agency-linked guides cannot change the agency-controlled daily fee through their guide account.
- Added expiring single-use invitations from agency owners to existing verified accounts, with email delivery, matching-email acceptance and audit events.
- Updated Super Admin provider applications to distinguish agencies from independent guides.

### Remaining / not yet verified

- GitHub Actions validation for the current Phase 6 head passed: Prisma validate, `prisma migrate deploy` on isolated CI PostgreSQL, Prisma generate, ESLint, TypeScript, 43 tests passed (11 integration tests skipped), and Next.js production build.
- Add automated API and E2E coverage for registration, invitations, multi-profile access and cross-provider isolation.
- Invitation resend/revoke controls and invitation monitoring in Admin are not yet implemented.
- Cars and Transfers remain future dedicated service models.
- No shared production database migration has been applied. Apply migrations only after the final schema review and deployment environment check.
- The current Vercel preview is blocked by the team's 24-hour deployment API resource limit; retry after the allowance resets or after the team resolves the limit.



## 2026-11-29 — Phase 6/7 private mobility workstream

**Branch:** `feat/email-verification-custom-trips`  
**Scope:** Driver onboarding, fleet records, transport listings, guide-owned vehicle add-ons and private transport request flow. This is not a payment launch.

### Implemented in the branch

- Added `TRANSPORT_PROVIDER` alongside agency and independent-guide provider types.
- Added independent driver registration with email verification, driving licence reference, service areas, languages, vehicle details, capacity and initial service listings.
- Added agency-managed driver profiles and provider-scoped driver/vehicle/listing editing.
- Added Vehicle, TransportOffering and TransportBooking data models with tenant-scoped relations and database constraints for vehicle ownership and service-mode owner combinations.
- Added the three approved service modes: driver only, driver + guide, and guide as driver.
- Added initial service types: airport transfer, hotel transfer, city transfer, intercity transfer and guided day with car.
- Added per-trip, per-hour and per-day transport pricing.
- Added optional guide-owned car registration and an optional vehicle add-on in the guide booking form. The guide fee and car supplement are stored separately in the booking estimate.
- Added public Cars & Transfers search and service detail pages.
- Added private ride requests with pickup/drop-off, date/time, passenger/luggage counts and optional flight details.
- Added availability conflict checks across driver, guide and vehicle assignments for both transport requests and guide bookings.
- Added provider/admin review flows for drivers, vehicles and transport listings, and booking actions for confirm/reject/cancel.
- Added transport booking records to tourist, provider and admin dashboards.

### Validation and remaining work

- GitHub Actions passed for branch head `a4b7fbbe45c618b911237d4d99f925f667454731`: Prisma validation, all 9 migrations against isolated PostgreSQL, Prisma generation, ESLint, TypeScript, 14 test files / 67 tests passed with no skipped tests, and Next.js production build passed.
- Added PostgreSQL integration coverage for active transport resource conflicts and database-level booking constraints. Cross-provider API permission tests and browser E2E journeys remain outstanding.
- Added 7-day, single-use driver invitations for existing verified accounts, acceptance/revocation routes and a dedicated Driver workspace. Driver licence and vehicle documents use private storage and are surfaced to provider/admin workspaces.
- Added driver working days and blocked dates plus vehicle blocked-date calendars. Geographic route coverage and advanced time-slot availability remain outstanding.
- Added cross-table advisory locks and PostgreSQL exclusion constraints for active guide, driver and vehicle reservations. Added the authenticated `/api/cron/expire-bookings` endpoint and 15-minute Vercel schedule; set `CRON_SECRET` in the target deployment environment before the scheduled job can run.
- No payment gateway, checkout capture, payment webhooks, refund automation or provider payout flow has been added. The commission-ledger foundation is documented below.
- No live production database migration or production deployment has been attempted.
- Vercel preview has not been created for this branch. The connected stakeholder-preview project currently scopes its Preview environment variables to `phase-3/preview-deployment`, not this feature branch, and previously returned a 402 daily deployment resource-limit response. A branch-specific Preview database/environment must be configured before testing this branch on Vercel.
- Vercel preview availability remains subject to the team's deployment API allowance.



## 2026-11-29 — Commission foundation (no payment collection)

**Branch:** `feat/email-verification-custom-trips`

### Implemented
- Added configurable commission rules for private tour/guide bookings and Cars & Transfers, with optional provider-type overrides.
- Rules are inactive by default; there is no hardcoded platform percentage. Super Admin can create, activate, edit and deactivate rules.
- Added immutable commission snapshots on provider confirmation, including the rule name, provider type, rate, calculation base, earning trigger, gross amount, platform commission and provider net.
- Added exact decimal arithmetic with half-up currency rounding and database checks for valid rates, non-negative amounts and booking-reference integrity.
- Added configurable earning triggers: provider confirmation or trip completion.
- Pending commissions are voided on cancellation; already-earned commissions are flagged for reversal review rather than silently retained or automatically refunded.
- Added an Admin commission rules page and a booking-level ledger with totals grouped by currency and status.
- Added unit coverage for commission arithmetic and rounding.
- Custom-trip quotes also snapshot the active tour commission percentage and amount as a provider-only estimate; no earned ledger entry is created before payment-backed booking confirmation.

### Explicitly not implemented
- No payment gateway, card collection, payment webhook, refund execution, provider balance settlement or payout transfer is connected.
- An accepted custom-trip quote is not yet converted into a payment-backed booking or an earned commission-ledger entry; the quote-level estimate remains informational until checkout is implemented.
- The calculation base currently uses the booking's final agreed price because taxes and separate platform fees are not itemized in the existing booking schema. This remains a product-owner decision before activating any live commercial rule.
- No commission rule is activated by migration or seed data. The owner must approve the rate, scope, calculation base and earning trigger before enabling a rule.
- Cancellation of an already-earned commission creates a `REVERSAL_REQUIRED` ledger state for later refund-policy review; no automatic refund or commission reversal is claimed.
