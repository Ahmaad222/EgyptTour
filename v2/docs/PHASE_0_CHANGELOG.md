# Phase 0 changelog

Phase 0.1 date: 2026-11-27  
v2.2.2.1 Final QA Cleanup date: 2026-11-28

- Added Cairo timezone-aware date-only helpers and boundary tests.
- Added same-origin protection and bounded in-process rate limiting to sensitive mutations; normalized registration/login email handling and made auth-token claims single-use.
- Added explicit Tourist/Agency dashboard switching and explicit multi-agency workspace selection with server-side membership checks.
- Made booking transitions transactional and conditional, with consistent conflict responses and audit writes.
- Made guide suggestion selection atomic within a database transaction.
- Added/expanded audit events for agency, membership, guide, tour, document and booking changes.
- Hardened private document signature, MIME, extension, size, filename and key validation; corrected PNG IEND validation and cleanup on failed database writes.
- Limited sensitive fields and unbounded result sets in applicable APIs.
- Added PostgreSQL integration tests for inclusive overlap/exclusion behavior, composite agency FK enforcement and concurrent confirmation races.
- Added private storage validation tests and an `npm run test:integration` command.
- Updated setup, test and status documentation.
- Fixed the reproduced tourist cancellation predicate so eligible future bookings can be cancelled.

No Prisma migration was added. Existing migration history and the nested legacy snapshot were preserved.

## Phase 0.1 – Final verification and security hardening

- Hardened `src/lib/security.ts` with trusted-origin validation, safe Referer fallback, forwarded-host rejection, account/endpoint rate limits and documented process-local scope; added focused security tests.
- Hardened auth operations and routes for token expiry, single-use claims, replacement verification links, password reset, session revocation, suspended-user checks and sensitive-endpoint limits.
- Added the rate-limited verification resend endpoint and a usable resend form on the verification page.
- Expanded role and tenant browser checks for Tourist, Agency Owner, Agency Staff and Super Admin; covered multi-agency workspace switching, cross-tenant denial, staff CRUD-permitted workflows, protected documents, admin intervention and session invalidation.
- Added a route-family RBAC matrix in `docs/RBAC_MATRIX.md` and E2E assertions for role escalation, foreign-Tourist booking privacy, unverified operations, Admin platform routes and tenant-denied writes.
- Added a Playwright runner that only targets `egypt_tour_test`, applies the existing migration, seeds test data and keeps screenshots/traces under ignored `test-results/`.
- Moved the E2E server log to the OS temporary directory after tracing Turbopack refreshes to log writes inside the watched project tree.
- Added PostgreSQL auth/security and failed-document-insert cleanup integration tests; kept suggestion selection races as real concurrent HTTP requests.
- Updated [PHASE_0_AUDIT.md](PHASE_0_AUDIT.md), [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md), [TEST_REPORT.md](TEST_REPORT.md), and added [PHASE_0_COMPLETION.md](PHASE_0_COMPLETION.md).
- No schema change or migration was needed. The v2.1 nested snapshot, application database and Docker volume were preserved.

## v2.2.2.1 – Final QA Cleanup

- Added `src/lib/booking-creation.ts` to create a Booking, optional agency Notifications and `BOOKING_CREATED` AuditLog atomically. Direct requests use source `DIRECT`; the existing suggestion-selection transaction records source `GUIDE_SUGGESTION` while preserving `GUIDE_SUGGESTION_SELECTED`.
- Added real PostgreSQL transaction tests for one audit event, actor/entity/agency references, optional Tour metadata, no-Tour creation, suggestion source and rollback of Booking/Notification when the AuditLog FK insert fails.
- Added a shared test database URL validator in `src/lib/test-database-safety.mjs`, re-exported for Node scripts. It requires an explicit local PostgreSQL target with database `egypt_tour_test`, schema `public`, trusted loopback host and valid port; errors never echo credentials.
- Applied the guard to each PostgreSQL integration suite, the Playwright config/spec and the E2E runner. The runner refuses unsafe targets before migrations, seed, production build, application startup or browser execution, and overrides both database environment variables with the verified URL.
- Changed E2E to build and serve the isolated test app in production mode to avoid dev hot-refresh clearing form inputs. HTTP and local email-preview behavior is allowed only with the validated local test database and explicit E2E bridge variables.
- Added a private, temporary email-preview bridge; console output redacts one-time URL tokens, the bridge/log files are removed after a run, and Playwright trace/video capture is disabled.
- Added real Chromium UI checks for verification/reuse/invalid links and forgot/reset forms, visible short-password feedback, PostgreSQL hash/verification checks, reset session revocation and reset-link reuse rejection. The existing complete journey and direct API checks remain.
- Rewrote README integration/E2E instructions to document unique-fixture cleanup without a global table reset, explicit target-bound migrations, safe local-host requirements and restoration of temporary PowerShell environment variables.
- Updated Phase 0 audit, implementation status, completion and test reports with the cleanup scope and actual final results.

No schema or migration change was required. Existing application rows and the Docker volume remain intact, and `egypt-tour/` remains the untouched v2.1 snapshot.
