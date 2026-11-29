# Phase 0.1 security and QA audit

Audit date: 2026-11-27; final QA cleanup update: 2026-11-28. Scope: active v2.2 app at the repository root. The nested `egypt-tour/` v2.1 Foundation snapshot was identified and preserved. Work is on `fix/phase-0-final-verification`; existing uncommitted source was preserved.

## Initial condition

- Existing Next.js App Router, Prisma 6, PostgreSQL migration/seed, API routes, dashboards, auth flows and unit tests were present.
- A persistent PostgreSQL 16 app container and database already existed. The migration was applied. No volume reset or deletion was performed.
- Source review confirmed transactional risks in bookings/suggestion selection, implicit multi-agency workspace behavior, an inverted cancellation date predicate, missing Origin enforcement, and rate limiting based on client-controlled forwarding headers.

## Findings and fixes

| Severity | Finding and evidence | Fix |
| --- | --- | --- |
| Critical | Booking transitions used stale state and could race. | Re-read state in serializable transaction; conditional updates, same-transaction audit, 409 race/constraint responses. PostgreSQL overlap rules remain authoritative. |
| Critical | Two concurrent suggestion choices could select different guides for one request. | Atomically claim the request, create the booking, mark the suggestion and add an audit event in one transaction. Three simultaneous HTTP race repetitions each returned exactly one 201 and one 409. |
| High | Future tourist cancellations were rejected due to an inverted Cairo date predicate. API reproduction returned 400 before and 200 after fix. | Use future Cairo date comparison for the tourist cancellation cutoff. |
| High | Dashboard/admin approval controls used implicit or incorrect workspace/method behavior. Playwright observed admin approvals returning 405 because the UI sent POST while the route accepted PATCH. | Send PATCH for agency, guide and user administration; use explicit agency workspace selection and server membership checks. |
| High | Missing Origin was allowed and IP forwarding headers were trusted by the in-memory rate limiter. | Require same-origin `Origin` or validated same-origin `Referer`; compare to `APP_ORIGIN`, ignore forwarded IP headers, and enforce account plus endpoint limits. Production requires a valid HTTPS `APP_ORIGIN`. |
| High | Password reset hashed arbitrary input before token validation. | Validate token hash, type, expiry/use state and optional email before bcrypt; recheck and claim transactionally, update password and delete every session in the same transaction. |
| High | Verification tokens needed practical replacement and correct single-use behavior. | Added rate-limited verification resend; replacement marks old outstanding links used. Verification is hash-backed, expiring and one-use. Client avoids duplicate Strict Mode submissions and can request a replacement link. |
| High | Browser test could not load review pages cleanly due to dynamic rendering errors; unverified dashboards also called verified-only APIs. | Mark dynamic routes as blocking, defer tourist-only data calls until verified, and test the resulting browser flow without console/page errors. |
| High | Private upload response returned the storage key. | Return only document metadata; keep files outside public paths. Upload/record creation now shares cleanup helper, and real PostgreSQL insert-failure cleanup is tested. |
| Medium | PNG IEND signature validation used a wrong byte offset. Reproduced by storage tests. | Validate the correct terminal signature; PDF/JPG/PNG fixture checks pass, spoofing/oversize/path traversal fail. |
| Medium | Ordinary Vitest discovery included Playwright specs. | Restrict Vitest to unit/integration tests; Playwright has a separate runner and command. |
| Medium | Some result sets were unbounded or exposed extra fields. | Bound agency/admin results, reduce public selections and avoid returning private storage keys. |
| Medium | E2E server log was written under the Next.js project tree and triggered dev-server refreshes during browser form interaction. | Move the runner log to the OS temporary directory; keep only screenshots/traces and private test uploads under ignored `test-results/`. |

## Evidence collected

- PostgreSQL 16 reports `btree_gist`, the inclusive confirmed-booking exclusion constraint, composite agency foreign keys and date/group-size/price/USD constraints.
- Existing app DB migration was already current. A separate `egypt_tour_test` database was used for integration/E2E work; seed ran there. No application volume was reset.
- PostgreSQL tests cover booking constraints/concurrency, auth expiry/single use/session invalidation/suspension, and actual database failure cleanup of a stored file. Exact counts are in [TEST_REPORT.md](TEST_REPORT.md).
- Playwright Chromium ran registration/verification, password reset/session revocation, owner/staff/admin permission routes, role escalation attempts, approval/rejection/suspension, guide/tour management, public search, booking/confirmation/cancellation, multi-workspace, tenant/document access, CSRF/rate limits and three HTTP suggestion races. See [RBAC_MATRIX.md](RBAC_MATRIX.md).
- Final browser assertions also confirmed a Tourist cannot read another Tourist's booking, unverified users cannot create bookings/suggestions, a client cannot promote a new Staff member to Owner, and Super Admin can perform the documented platform operations.
- Existing application records were preserved. E2E creates uniquely identified QA rows in the isolated test database and cleans them afterward.

## Remaining risks and scope limits

- Rate limiting remains process-local memory. It is not shared across instances or a production-grade distributed abuse control.
- Email is a development console preview; production mail delivery is not configured.
- The permission matrix covers every permissioned API route family and its role/tenant boundary. Tests use representative valid payloads; they do not enumerate every possible malformed payload permutation.
- The API has no agency, guide, tour or booking delete operations; direct DELETE probes for those entities return 405. Staff-removal is an owner-only operation.
- Super Admin membership CRUD is not present. Existing documented role policy assigns routine membership administration to Agency Owners and contains no platform-admin membership workflow; adding a new policy was out of scope.
- One Playwright test orchestrates the multi-step journey and direct API matrix. Verification and password-reset forms are now covered in Chromium; other UI form/error/loading states are not all separately enumerated.
- No migration was added. No schema change was necessary; the previously applied migration remained untouched.
- Before public deployment, configure shared rate limits, monitoring, backups, production mail, HTTPS `APP_ORIGIN`, and obtain an external security review.

## v2.2.2.1 – Final QA cleanup

| Cleanup item | Review finding | Implemented fix and evidence |
| --- | --- | --- |
| A – Booking creation audit | Direct `POST /api/bookings` atomically created a Booking and agency Notifications but did not record booking creation. The guide-suggestion selection route already recorded `GUIDE_SUGGESTION_SELECTED`. | Added `createBookingWithAudit` and used it in both booking paths. `BOOKING_CREATED` is inserted with notifications inside the booking transaction and records actor, Booking, owning Agency and non-sensitive metadata (`guideId`, optional `tourId`, dates, currency, estimate and source). PostgreSQL integration tests prove exact event count, actor/agency/entity correctness, Tour/no-Tour behavior, suggestion source, and rollback of Booking/Notification when the real AuditLog FK insert fails. Existing selection audit behavior remains, verified by E2E. |
| B – Test database safety | Prior guards primarily inspected the database pathname, accepted a remote host with the expected name, and some suites could silently use Prisma's default application URL. | Added a shared URL guard for PostgreSQL protocol, exact database/schema and `localhost`/loopback hosts, with safe custom-port support and credential-free errors. All three PostgreSQL suites, Playwright config/spec and `scripts/run-e2e.mjs` use it. `DATABASE_URL_TEST` is mandatory when enabled; E2E validates before migration, seed, build, app startup and browser execution, then explicitly sets the application URL to the verified test URL. Unit guard tests and an actual remote-host runner rejection passed. Fixture cleanup remains uniquely scoped; there is no table reset or volume deletion. |
| C – Test documentation | README incorrectly described a global reset of test tables and did not describe host/schema checks or explicit test URL routing for migrations. | README now distinguishes unique-fixture cleanup for PostgreSQL integration from migration/seed plus unique QA cleanup for Playwright, documents a safe PowerShell create/configure/migrate/run/restore sequence, and states that application DB rows and Docker volumes are retained. |
| D – Auth page UI coverage | Verification and password-reset behaviors were asserted through direct API requests, leaving their actual Chromium pages/forms untested. | Added browser journeys through the real registration, verification, forgot-password and reset-password forms; checks visible success/validation/reuse errors, PostgreSQL verification state and password hash, and browser/API session invalidation. Existing API assertions and the full booking/tenant workflow remain. The preview-token bridge is temporary, server console output is redacted, and Playwright trace/video capture is disabled. |

No schema or migration change was required. See [TEST_REPORT.md](TEST_REPORT.md) for actual final counts and test commands.
