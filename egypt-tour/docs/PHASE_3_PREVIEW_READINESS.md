# Egypt Tour — Phase 3 Preview and Release Readiness

**Status:** Deployment checklist; not a claim that a hosted environment is already provisioned.  
**Application branch:** `phase-3/bilingual-team-preview`.  
**Default language:** English. Arabic is selected explicitly and persisted in the `egypt-tour-locale` cookie. Arabic changes the document to RTL.

## 1. What is ready in the code

- English-first public homepage and catalogue experience.
- Persistent English / Arabic selector on desktop and mobile navigation.
- Arabic page direction is set at the document level (`dir="rtl"`), not just text alignment.
- Localized public navigation, home sections, destination/journey/guide catalogues, destination brochure labels, guide/tour detail labels, booking form and account entry forms.
- The homepage explains the request-first booking flow and clearly states that a pending request does not reserve dates or collect payment.
- `/api/health` checks the database without returning connection details.
- GitHub Actions validates Prisma, migrates an isolated PostgreSQL 16 database, runs lint/typecheck/unit/integration tests, builds the app, and runs Playwright Chromium browser tests.

## 2. Hosted preview prerequisites

This application is not a static website. It uses server-side Next.js routes, Prisma, PostgreSQL, authentication sessions and private document storage. A public preview requires:

| Setting / service | Requirement |
|---|---|
| Hosting | Vercel project connected to this repository |
| Runtime | Node.js 22 |
| Database | A dedicated PostgreSQL 16 preview database; do not reuse production or CI databases |
| `DATABASE_URL` | Connection string for the preview database |
| `APP_ORIGIN` | Exact HTTPS preview/custom domain used by the app |
| `SEED_ADMIN_EMAIL` | Unique owner-controlled admin email |
| `SEED_ADMIN_PASSWORD` | Long random password, stored only as a hosting secret |
| `PRIVATE_UPLOAD_DIR` | Local path is suitable for local development only; production private uploads need persistent object storage |

Use separate database credentials and data for Preview and Production environments. Never commit credentials or paste them into source files.

## 3. Important production limitation: private documents

The current private document adapter writes to the server filesystem outside `public/`. Vercel serverless filesystems are not a persistent shared file store. Do not enable production agency/guide document uploads on Vercel until the adapter is moved to a private object-storage provider and its authorization/download behavior is verified.

The public discovery pages and booking request flow can be previewed with a correctly provisioned PostgreSQL database. Payment collection, commission ledger, independent guide accounts and a full notification centre are not part of this release.

## 4. Database and content preparation

1. Provision a dedicated preview PostgreSQL database.
2. Set `DATABASE_URL` in the Vercel Preview environment.
3. Apply checked-in migrations with `npx prisma migrate deploy` from the `egypt-tour/` project directory.
4. Add only approved destination, agency, guide and journey content to the preview database.
5. Verify `/api/health` returns HTTP 200 and the database check is `ok`.
6. Verify public listings show only approved agencies, approved guides and active journeys.

The production seed intentionally skips demo accounts/data. Do not enable development demo credentials on a public website. If a team demo needs sample records, prepare them in a dedicated, access-controlled preview database with clearly fictional names and no real customer information.

## 5. Release checks

- [ ] Vercel project is connected and a Preview deployment URL is returned.
- [ ] Preview database is isolated from production and CI.
- [ ] Required environment variables are configured as secrets.
- [ ] Migrations complete successfully.
- [ ] Approved sample catalogue content is loaded.
- [ ] `/api/health` is healthy.
- [ ] English loads by default in a fresh browser.
- [ ] Arabic selection persists after navigation and refresh; `html[dir="rtl"]` is present.
- [ ] Home, destinations, journeys, guides, guide profile and booking request screens work at desktop and mobile widths.
- [ ] Pending booking copy matches the request-first model.
- [ ] Private uploads remain disabled until persistent object storage is configured.
- [ ] CI is green, including Playwright browser tests.

**Release recommendation:** publish this as a team-review Preview deployment first. Do not point a public custom domain at it or accept real customer data until the database, content, object storage and production policies are approved.
