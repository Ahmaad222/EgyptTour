# Egypt Tour v2.2.2.1 – Final QA test report

Run date: 2026-11-28. Active app: repository root. PostgreSQL integration and browser E2E use PostgreSQL 16 and the isolated `egypt_tour_test` database. The app database and its Docker volume were not reset.

## Required regression commands

| Check | Command | Latest outcome |
| --- | --- | --- |
| Prisma formatting | `npx prisma format` | PASS |
| Prisma schema | `npx prisma validate` | PASS |
| Prisma Client | `npx prisma generate` | PASS, Prisma Client 6.19.3 |
| ESLint | `npm run lint` | PASS |
| TypeScript | `npm run typecheck` | PASS |
| Default tests | `npm test` | PASS; 33 passed, 11 PostgreSQL-only tests skipped; 5 files passed, 3 skipped |
| PostgreSQL tests | Set `DATABASE_URL_TEST`, copy it to `DATABASE_URL`, set `RUN_PG_INTEGRATION=true`, run `npx prisma migrate deploy` and `npm run test:integration` | PASS; 11 passed across 3 files on local PostgreSQL 16 |
| Browser E2E | `npm run test:e2e` with explicit local `DATABASE_URL_TEST` | PASS; 1 complete Playwright test passed in Chromium (45.1 seconds) |
| Production build | `npm run build` | PASS; 35 page entries and all API routes compiled |
| Local runtime smoke | PowerShell `Invoke-WebRequest` for `/` and `/api/destinations` at `http://localhost:3000` | PASS; both returned HTTP 200; local dev server is running |

Prisma CLI prints a warning that `package.json#prisma` configuration is deprecated for Prisma 7. This project intentionally uses Prisma 6; the configuration and seed commands passed under Prisma 6.19.3.

## PostgreSQL integration coverage

`tests/integration/postgres.test.ts` (7): inclusive confirmed-booking overlap exclusion; rejection of cross-agency composite-key mismatch; concurrent confirmations allow exactly one winner; direct `BOOKING_CREATED` event actor/entity/agency correctness and exact event count; Tour metadata and no-Tour booking; guide-suggestion creation source; and real transaction rollback when the AuditLog actor FK insert fails after Booking and Notification writes.

`tests/integration/auth-security.test.ts` (3): hash-backed verification and expiry/reuse/replacement/wrong-account behavior; invalid/expired/reused/mismatched password-reset token behavior; existing session revocation and inactive-user rejection. Timestamps are controlled in the tests; no arbitrary sleeps are used.

`tests/integration/document-cleanup.test.ts` (1): real PostgreSQL document-record insert failure removes the newly saved file, leaves no record and preserves an unrelated file in a temporary test directory.

## Unit test coverage

33 passed: Cairo date conversion/boundaries; whole-day and availability rules; fixed tour/guide pricing; origin/Referer/forwarded-header behavior; production-only E2E HTTP exception guard; rate-limit response, account normalization, forwarding-header resistance and controlled reset; private file validation and failed-record cleanup; and 15 test-database guard cases covering local hosts, remote rejection, protocol/name/schema validation, missing/malformed URLs, custom ports, credential-safe errors and no command callback before validation.

The default test command skips 11 PostgreSQL-dependent tests unless `RUN_PG_INTEGRATION=true` and a safe `DATABASE_URL_TEST` are both set. All 11 passed in the separate integration command above.

## Playwright browser and HTTP coverage

Final command: `npm run test:e2e`  
Result: **1 passed** (`tests/e2e/core-workflow.spec.ts`, 45.1 seconds, Chromium). Before any migration, seed, build, app startup or Playwright command, the runner requires a PostgreSQL URL with an exact local host, `egypt_tour_test` database and `public` schema. It applies the existing migration and seeds without clearing data, then removes its uniquely marked fixture rows and private files.

The browser journey and its direct HTTP checks cover:

- Logged-out dashboard; same-origin rejection; 11 login requests with changing forwarding headers (ten 401, one 429).
- Tourist signup, verification-link replacement, old-link rejection, new-link success, and protected-action rejection while unverified.
- Separate Chromium verification UI scenario: register through the real form, open the local preview link, verify success and the database timestamp, then verify same-token reuse and an invalid link show errors. Existing direct API verification checks remain.
- Chromium password-reset UI scenario: submit the actual forgot-password form, open the local reset link, check visible short-password validation, submit a valid password, verify its PostgreSQL bcrypt hash and invalidation of existing browser/API sessions, then reject link reuse. Existing direct API reset checks remain.
- Direct booking HTTP/UI flows assert exactly one `BOOKING_CREATED` audit with the Tourist, Booking and owning Agency, including Tour metadata; guide-suggestion selection also records source `GUIDE_SUGGESTION` while retaining its existing `GUIDE_SUGGESTION_SELECTED` event.
- Public role-escalation probe (signup cannot set `SUPER_ADMIN`), unverified booking/suggestion rejection and Owner request with `role: OWNER` being stored as `STAFF`.
- Agency signup/verification, Admin agency and guide approval, Owner profile/member/guide/availability/tour actions, Staff guide/availability/tour/booking actions, and Owner-only rejection for Staff.
- Super Admin global agency read/profile update, guide/tour create/update and schedule actions, approval/rejection/suspension, user suspension/restoration, private document upload/download, booking intervention and audit overview.
- User with OWNER in Agency A and STAFF in Agency B; explicit workspace switch, per-agency restrictions, and continued Tourist-area access.
- Cross-tenant agency, guide, availability, tour, booking, member and document reads/writes/uploads; a second Tourist's booking excluded from the caller's list; guessed document IDs; 405 checks where DELETE is not implemented.
- Owner/Staff/Admin private document upload/download access, Tourist/anonymous/other-tenant denial, and no storage-key disclosure.
- Three rounds of two concurrent HTTP suggestion-selection requests; each has one 201 and one 409 and exactly one chosen suggestion, related booking and audit record. Another Tourist cannot select the request.
- Public guide/tour search; Tourist booking with server-calculated estimate; Tourist cannot confirm; agency owner confirmation; persisted final price after refresh; Tourist cancellation; Super Admin booking intervention and overview/audit access.
- User suspension while logged in, failed login/protected API/browser access, Admin restoration; password reset and short-password rejection, plus revocation of simultaneous existing browser and API sessions.
- Console/page exceptions, non-navigation API request failures and API 5xx responses were collected; the final run observed none. Only generic browser-console 400 messages paired with the expected verification/reset validation responses are filtered; the API response and visible form assertions still verify each rejection. Chromium `net::ERR_ABORTED` caused by page navigation is excluded as an expected cancelled request.

Failure screenshots, HTML reports and private test uploads stay under ignored `test-results/` and `playwright-report/`. Playwright traces and videos are disabled because auth URLs contain one-time tokens. The E2E server log is written to the OS temporary directory with verification/reset URL tokens redacted. The private preview bridge file is also in the OS temporary directory and is deleted at runner exit.

## Intermediate E2E failures and fixes

- A run after adding a second confirmed booking hit a Playwright strict-mode selector because the page contained two `CONFIRMED` cells. The assertion was narrowed to the intended tour row; a subsequent full run passed.
- A cross-user suggestion probe was first asserted as 403, but the handler intentionally returns 404 for both missing and non-owned suggestions to conceal ownership. The test now asserts the implemented 404 behavior; the subsequent full run passed.
- One browser-monitoring run surfaced `net::ERR_ABORTED` for a Favorites fetch cancelled during page navigation. The monitor now excludes only that browser navigation cancellation while still collecting all other request failures and API 5xx responses.
- One dev-server run timed out waiting for `networkidle` on the registration page despite the form being rendered. The test now waits for the form's visible name field, and the final complete run passed.
- When the local app was running on port 3000, Next.js refused to start the E2E server because one project cannot hold two `next dev` locks. The local server started for the user was stopped during Playwright, the E2E run passed, and the local server was restarted after verification.
- Dev-mode hot refreshes could clear a live registration form. The runner now builds after validating the test DB and runs the built app on port 3100; the complete Chromium workflow passes without source-watch refreshes.
- A password-reset assertion initially matched both the form's alert and Next's route-announcer alert. It now scopes the check to the reset form. Expected 400 validation responses are also correlated with the browser's generic console message; unexpected console errors remain failures.
- The first transaction rollback assertion counted prior successful events for the same fixture user. It now checks the unique rollback date and still independently asserts that the Booking and Notification rows are absent after a real PostgreSQL FK failure.
- These were harness/assertion-scope fixes; final full regression passed.

## Data and migration safety

- No Prisma migration was added. The existing `20261116_init` migration remains unchanged and applied; E2E reported no pending migrations.
- No existing application rows or Docker volume were deleted. Test cleanup uses unique marker emails/agency identifiers and a dedicated isolated database. Temporary uploads use `test-results/private-documents`.
- Every integration suite and Playwright config validates an explicit test URL. The E2E runner rejects malformed, non-PostgreSQL, remote-host, wrong-database and wrong-schema targets before migrations, seed, build, server startup or browser tests. The application receives the verified URL as both `DATABASE_URL_TEST` and `DATABASE_URL`.
- Unit tests prove the E2E command callback is not reached on a rejected database target; an actual runner invocation with a remote host also exited before migration/seed/build and did not print the target.
- The production-mode E2E server allows local HTTP origin and mail previews only when the same validated local test URL and explicit E2E bridge flags are present. Do not set those E2E flags in a deployed application.

See [PHASE_0_AUDIT.md](PHASE_0_AUDIT.md) for security findings and [PHASE_0_COMPLETION.md](PHASE_0_COMPLETION.md) for acceptance status.
