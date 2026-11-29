# Egypt Tour — Phase 3 Preview and Release Readiness

**Status:** Protected Vercel Preview is deployed and smoke-tested. GitHub Actions, database migration, fictional demo seeding, Next.js build, and HTTP smoke checks passed.  
**Preview URL:** https://egypt-tour-stakeholder-preview-2026.vercel.app  
**Preview source branch:** `phase-3/preview-deployment` at commit `2c37782d8cf4b247e296f81cba995b31cf38ef97`.  
**Default language:** English. Arabic is selected explicitly and persisted in the `egypt-tour-locale` cookie. Arabic changes the document to RTL.

## 1. What is ready in the code

- English-first public homepage and catalogue experience.
- Persistent English / Arabic selector on desktop and mobile navigation.
- Arabic page direction is set at the document level (`dir="rtl"`), not just text alignment.
- Localized public navigation, home sections, destination/journey/guide catalogues, destination brochure labels, guide/tour detail labels, booking form and account entry forms.
- Localized tourist and agency dashboards, including navigation, booking states, common forms and empty states.
- The previous literal `$3` dashboard navigation placeholders are removed and covered by browser assertions.
- The homepage explains the request-first booking flow and clearly states that a pending request does not reserve dates or collect payment.
- `/api/health` checks the database without returning connection details.
- GitHub Actions validates Prisma, migrates an isolated PostgreSQL 16 database, runs lint/typecheck/unit/integration tests, builds the app, and runs Playwright Chromium browser tests.
- Playwright captures English and Arabic public/dashboard evidence as workflow artifacts.

## 2. Hosted preview prerequisites

This application is not a static website. It uses server-side Next.js routes, Prisma, PostgreSQL and authentication sessions. The Vercel GitHub App is installed and the Vercel project `egypt-tour-stakeholder-preview` is linked to `Ahmaad222/EgyptTour`. It deploys branch `phase-3/preview-deployment` from the commit listed above, with Node.js 22, Root Directory `egypt-tour`, `npm run build:vercel`, and Preview-only Vercel Authentication. A dedicated Neon PostgreSQL 16 database in EU Central is configured through branch-scoped sensitive secrets. The hosted build successfully applied the Prisma migration and seeded the fictional Preview catalogue and demo accounts. `/api/health` returned HTTP 200 with `database: ok`. A team Preview requires:

| Setting / service | Requirement |
|---|---|
| GitHub connection | **Complete:** Vercel GitHub App installed; project linked to `Ahmaad222/EgyptTour`. |
| Hosting | **Deployed:** Vercel project `egypt-tour-stakeholder-preview`, Root Directory `egypt-tour`, Node.js 22, build command `npm run build:vercel`, Preview-only Vercel Authentication. |
| Runtime | Node.js 22 |
| Database | **Ready:** dedicated Neon PostgreSQL 16 Preview database (`egypt_tour_preview`) in EU Central; initial migration and fictional seed completed. Separate from production and CI. |
| `DATABASE_URL` | **Configured:** encrypted Preview-only connection string, scoped to `phase-3/preview-deployment`. |
| `APP_ORIGIN` | **Configured:** `https://egypt-tour-stakeholder-preview-2026.vercel.app`, scoped to the `phase-3/preview-deployment` branch |
| `SEED_ADMIN_EMAIL` | Unique owner-controlled admin email |
| `SEED_ADMIN_PASSWORD` | Long random password, stored only as a hosting secret |
| `SEED_DEMO` | Set to `true` only in the protected Preview environment when team demo fixtures are wanted |
| `ALLOW_PREVIEW_DEMO_SEED` | Set to `true` only in Vercel Preview; the seed script refuses demo data in Production |
| `SEED_DEMO_PASSWORD` | A separate random password of at least 16 characters for fictional preview-only demo accounts |
| `PRIVATE_UPLOAD_DIR` | Local path is suitable for local development only; production private uploads need persistent object storage |

Use separate database credentials and data for Preview and Production environments. Never commit credentials or paste them into source files.

## 3. Important production limitation: private documents

The current private document adapter writes to the server filesystem outside `public/`. Vercel serverless filesystems are not a persistent shared file store. The API returns HTTP 503 for private document uploads/downloads on Vercel, preventing files from appearing to upload successfully and then disappearing. Re-enable those endpoints only after the adapter is moved to private object storage and its authorization/download behavior is verified.

The public discovery pages, tourist dashboard, agency workspace and request-first booking flow can be previewed with a correctly provisioned PostgreSQL database. Payment collection, commission ledger, independent guide accounts and a full notification centre are not part of this release.

## 4. Database and content preparation

The current protected Preview is already provisioned and deployed:

1. Open [the stakeholder Preview](https://egypt-tour-stakeholder-preview-2026.vercel.app) while signed into the Vercel team. Preview deployments require Vercel Authentication.
2. The build runs `prisma migrate deploy` and the seed command. The initial migration and fictional agency, guide, journey and tourist fixtures were successfully created.
3. Preview environment variables are scoped to `phase-3/preview-deployment`. Database and passwords are stored as sensitive secrets, not in Git.
4. `/api/health` returns HTTP 200 with the database check `ok`; `/api/guides` and `/api/tours` return seeded catalogue data.
5. Keep the Preview on fictional data only. Do not reuse these credentials or the Preview database in Production.

For any future environment, use a separate database and secrets. Keep `SEED_DEMO=true` and `ALLOW_PREVIEW_DEMO_SEED=true` restricted to the protected Preview, and use a different random `SEED_DEMO_PASSWORD` from the Super Admin password.

### Preview-only demo identities

The fictional demo accounts use the value stored in `SEED_DEMO_PASSWORD`:

- Tourist: `emma@tourist.local`
- Agency Owners: `owner@nilehorizon.local`, `owner@pharaohspath.local`, `owner@nubiangate.local`
- Agency Staff: `staff@nilehorizon.local`

Share the demo password only with the project team through a private channel. Do not share the Super Admin credentials with the team.

The production seed intentionally skips demo accounts/data. The only exception is an explicit Vercel Preview opt-in that requires both `VERCEL_ENV=preview` and `ALLOW_PREVIEW_DEMO_SEED=true`; Production cannot use this path. The included fictional demo identities are for a protected team preview only. Never reuse their password in production or use real customer data.

## 5. Release checks

- [x] Vercel account Login Connection and GitHub App are configured; the repository is linked.
- [x] Protected Vercel Preview deployment is `READY` on `phase-3/preview-deployment`.
- [x] Branch-scoped Preview domain is verified: `https://egypt-tour-stakeholder-preview-2026.vercel.app`.
- [x] Dedicated Preview database is provisioned separately from production and CI.
- [x] Preview `DATABASE_URL` is stored as an encrypted, branch-scoped Vercel secret.
- [x] Vercel Root Directory is `egypt-tour`; Node.js 22 and `npm run build:vercel` are configured.
- [x] Preview-only demo seeding is enabled with a separate random password.
- [x] Vercel Authentication protects Preview deployments.
- [x] Preview `APP_ORIGIN`, admin bootstrap credentials and fictional demo-seed settings are configured; passwords are sensitive secrets.
- [x] Initial Prisma migration completed successfully.
- [x] Fictional sample agencies, guides, journeys and tourist demo account were seeded successfully.
- [x] `/api/health` returns HTTP 200 and database status `ok`.
- [x] English is served by default (`lang=en`, `dir=ltr`); Arabic persistence and RTL are covered by passing Playwright tests.
- [x] Tourist and agency dashboard localization and role-aware navigation are covered by passing Playwright tests.
- [x] Homepage, catalogues, guide detail and tour detail return HTTP 200; seeded guide and journey APIs return records.
- [x] Pending booking copy and request-first workflow are covered by the CI browser tests.
- [x] Private uploads remain disabled until persistent object storage is configured.
- [x] GitHub Actions is green, including Playwright Chromium browser tests.
- [ ] Dependency audit follow-up: Vercel `npm ci` reports 14 advisories (8 moderate, 4 high, 2 critical); review and remediate before any public/production release.

**Release recommendation:** publish this as a protected team-review Preview deployment first. Do not point a public custom domain at it or accept real customer data until the database, content, object storage and production policies are approved.

See [TEAM_PREVIEW_WALKTHROUGH.md](TEAM_PREVIEW_WALKTHROUGH.md) for the recommended stakeholder demo sequence and account roles.
