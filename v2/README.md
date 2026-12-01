# Egypt Tour — Local marketplace prototype

Supplied baseline: **v2.4.1 — Destination image coverage correction**. See [Phase 2 implementation notes](docs/PHASE_2_IMPLEMENTATION.md) and the [project baseline audit](docs/PROJECT_BASELINE.md).

Egypt Tour is a multi-agency marketplace for locally guided trips. The prototype uses Next.js App Router, TypeScript, Prisma 6, PostgreSQL 16, Zod, and server-managed HttpOnly sessions.

The supplied ZIP extracts into the `egypt-tour/` project directory. Run all commands from that directory. The package version in `package.json` (`0.1.0`) is separate from the handoff label `v2.4.1`.

## Project planning

- [Product requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Product decision register](docs/PRODUCT_DECISIONS.md)
- [Development roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Project baseline audit](docs/PROJECT_BASELINE.md)

## Requirements

- Node.js 20.19+ (Node 22 LTS recommended)
- npm
- Docker Desktop with its Linux container engine running

## Run on Windows PowerShell

From the project directory:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Change SEED_ADMIN_PASSWORD in .env before use. The example value is for local development only.
npm ci
docker compose up -d
docker compose ps
# Wait for the db service health to show "healthy".
npx prisma format
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`docker compose down` stops PostgreSQL while preserving its named `pgdata` volume. `docker compose down -v` deletes that local database volume.

## Database migrations

The initial migration is checked in at `prisma/migrations/20261116_init/migration.sql`. It includes the manual PostgreSQL rules from `prisma/manual/booking_rules.sql` exactly once: the `btree_gist` extension, inclusive confirmed-booking exclusion constraint, date and group-size checks, non-negative money constraints, USD-only currency checks, and weekday bounds.

For a new schema change, update `schema.prisma`, then run:

```powershell
npx prisma migrate dev --name describe_change
npx prisma generate
```

If you need to recreate an initial migration from a fresh schema, use `npx prisma migrate dev --create-only --name init`, append `prisma/manual/booking_rules.sql` to the generated SQL once, then apply it with `npx prisma migrate dev`. Do not paste those rules into the existing checked-in migration a second time.

## Account access and seed data

- Public registration supports **Tourist** and **Tour Guide** accounts only. Agency registration remains separate.
- Platform administrators sign in at `/admin/login`. There is no public admin registration. Run `npx prisma db seed -- --first-admin` explicitly to provision the first administrator with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`; production passwords must be at least 12 characters.
- Production administrator sign-in uses a second email code by default (`ADMIN_EMAIL_OTP_REQUIRED=true`). Preview keeps this off by default until Preview email credentials are configured.
- Ordinary `npx prisma db seed` inserts missing destinations only. Demo fixtures require `npx prisma db seed -- --demo`, `SEED_DEMO=true`, and identical application and test URLs for the dedicated local disposable test database. Existing fixture identities and agency trees are skipped.

## Transactional email and account security

Configure these variables in Vercel Production before enabling account activation and security emails:

- `RESEND_API_KEY` — Resend transactional email API key.
- `EMAIL_FROM` — sender address on a domain verified in Resend, for example `Egypt Tour <no-reply@your-domain.com>`.
- `APP_URL` — canonical public application URL used to construct password-reset, email-change and guide-invitation links.
- `AUTH_TOKEN_PEPPER` — unique random secret of at least 32 characters used to HMAC six-digit verification codes. Do not use the `.env.example` placeholder or reuse the secret across environments.
- `EMAIL_VERIFICATION_REQUIRED=true` — production requires verified email before login. Preview defaults off until configured.
- `ADMIN_EMAIL_OTP_REQUIRED=true` — production administrator sign-in requires a second one-time email code. Preview defaults off until configured.

Six-digit codes are single-use, expire after 10 minutes and lock after five failed attempts. Password-reset and email-change links are single-use and expire after one hour. Guide invitations are single-use and expire after seven days. Local development and Vercel Preview can log email previews when credentials are absent; this fallback is never used in Production.

From `/profile`, users can change their password (which signs out other active sessions) and request an email change. The new email becomes active only after its confirmation link is used while signed in to the same account. Platform admins can invite guides from `/admin/guides/invite`; the guide must sign in with the invited email and a Guide account to accept.

## Features in this prototype

- Public destination brochures with image galleries, local highlights, practical visit notes and Aswan Nile-experience discovery cards; approved guide and agency tour listings with city/language filters.
- Tourist registration, login/logout, email verification and password reset. Development verification/reset URLs are printed to the Next.js server console because no paid email provider is configured.
- Agency self-registration, owner/staff membership, guide profiles, working days, blocked dates, tours, booking responses and private documents.
- Super Admin agency/guide approval, user suspension, booking intervention, platform overview and append-only application audit events.
- Guide suggestions matched deterministically by approved status, agency, city, language, every requested working day, blocked dates and confirmed booking conflicts.
- Inclusive multi-day booking dates, USD-only decimal price snapshots, optional fixed-price tours, final agency pricing and cancellation/status rules.
- Local private document storage outside `public/`, validated as PDF/JPG/PNG up to 5 MB. Download routes require an agency member or Super Admin session.
- PostgreSQL exclusion constraint that rejects overlapping confirmed bookings even during concurrent requests.

## Tests and production build

```powershell
npm test
npm run lint
npm run typecheck
npm run build
```

### PostgreSQL integration tests

Integration tests use only the isolated `egypt_tour_test` database. Each test creates uniquely marked records and removes only its own fixtures; there is no global table reset. They never fall back to the application's database. If `RUN_PG_INTEGRATION=true` is set without `DATABASE_URL_TEST`, the test suite fails before connecting.

Create the database once in the local Docker PostgreSQL container. The following is idempotent and does not drop or recreate an existing database:

```powershell
$exists = docker exec egypt-tour-db psql -U egypt -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = 'egypt_tour_test'"
if ($LASTEXITCODE -ne 0) { throw "Could not check for the isolated test database." }
if (($exists -join "").Trim() -ne "1") {
  docker exec egypt-tour-db createdb -U egypt egypt_tour_test
  if ($LASTEXITCODE -ne 0) { throw "Could not create egypt_tour_test." }
}
```

Configure, migrate and run the PostgreSQL tests using the same explicitly verified local target:

```powershell
$previousDatabaseUrlTest = $env:DATABASE_URL_TEST
$previousDatabaseUrl = $env:DATABASE_URL
$previousIntegrationFlag = $env:RUN_PG_INTEGRATION
try {
  $env:DATABASE_URL_TEST = "postgresql://egypt:egypt_dev_pw@localhost:5432/egypt_tour_test?schema=public"
  $env:DATABASE_URL = $env:DATABASE_URL_TEST
  $env:RUN_PG_INTEGRATION = "true"
  npx prisma migrate deploy
  if ($LASTEXITCODE -ne 0) { throw "Test database migrations failed." }
  npm run test:integration
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL integration tests failed." }
  npm run test:e2e
  if ($LASTEXITCODE -ne 0) { throw "Playwright E2E tests failed." }
} finally {
  if ($null -eq $previousDatabaseUrlTest) { Remove-Item Env:DATABASE_URL_TEST -ErrorAction SilentlyContinue } else { $env:DATABASE_URL_TEST = $previousDatabaseUrlTest }
  if ($null -eq $previousDatabaseUrl) { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue } else { $env:DATABASE_URL = $previousDatabaseUrl }
  if ($null -eq $previousIntegrationFlag) { Remove-Item Env:RUN_PG_INTEGRATION -ErrorAction SilentlyContinue } else { $env:RUN_PG_INTEGRATION = $previousIntegrationFlag }
}
```

The `finally` block removes temporary test variables when they were previously unset, or restores their earlier values. Do not set `DATABASE_URL` or `DATABASE_URL_TEST` to the application database while running integration tests. For exact scenarios and results, see [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

### Playwright E2E

The Playwright runner requires an explicit `DATABASE_URL_TEST` pointing to local PostgreSQL at `localhost`, `127.0.0.1` or `::1`, database `egypt_tour_test`, schema `public`. A correct database name on a remote host is rejected. The runner validates this target before Prisma migrations, seed, production build, Playwright or test-app startup, then overrides the test app's `DATABASE_URL` with that verified test URL.

The `npm run test:e2e` command is included in the verified environment block above so it cannot silently fall back to another database.

The E2E runner applies the existing migration, seeds and builds the app only after validating `egypt_tour_test`, then starts the built app for Chromium. A test-only flag enables local email previews in that isolated E2E process. Playwright creates uniquely marked QA records and removes only those records and private files from its own run. It does not reset the database or delete the application database or Docker volume. Chromium must be installed once with `npx playwright install chromium`. Auth preview links are bridged through a temporary OS file that is removed after the run; the server console output redacts their tokens, and Playwright traces/videos are disabled to keep token-bearing URLs and request bodies out of artifacts.

## Security and prototype limits

- Public registration always creates `USER`; only the safe seed can create `SUPER_ADMIN`.
- Cookies are HttpOnly, SameSite=Lax, expire after 14 days, and use Secure in production. Session tokens are stored as SHA-256 hashes.
- API operations check the session and tenant membership on the server. The database uses composite agency keys on guide/tour bookings.
- Sensitive auth mutations use same-origin checks and per-process in-memory rate limits. Multiple app instances do not share those limits; configure shared rate limiting, monitoring, backups, production email and a security review before public deployment.
- Local private files persist on the machine running Next.js. Back up `.private_uploads` along with PostgreSQL; never serve that directory statically.
- USD is the only enabled currency. The supplied prototype does not yet implement payments, commissions, reviews, chat, Android, time slots, maps, cloud object storage or CI/CD. The forward-looking scope and planned delivery sequence are documented in [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md).

Historical prototype rules and verification reports: [DECISIONS.md](docs/DECISIONS.md), [SRS.md](docs/SRS.md), [PHASE_0_AUDIT.md](docs/PHASE_0_AUDIT.md), [TEST_REPORT.md](docs/TEST_REPORT.md), [IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md), [PHASE_2_IMPLEMENTATION.md](docs/PHASE_2_IMPLEMENTATION.md) and [DESTINATION_CONTENT_SOURCES.md](docs/DESTINATION_CONTENT_SOURCES.md). The forward-looking product scope is defined in [PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md); the older SRS/decision files document the supplied prototype and should not be treated as approval for new commercial behaviour.
