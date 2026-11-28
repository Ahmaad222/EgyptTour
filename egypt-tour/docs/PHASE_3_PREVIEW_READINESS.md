# Egypt Tour — Phase 3 Preview and Release Readiness

**Status:** Application changes and CI are ready; a protected Vercel Preview project and dedicated Neon database are provisioned and configured. Final deployment is blocked on the Vercel GitHub App installation / repository grant.  
**Preview source branch:** `phase-3/preview-deployment` (includes the bilingual UI and preview-safety work).  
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

This application is not a static website. It uses server-side Next.js routes, Prisma, PostgreSQL and authentication sessions. A dedicated Neon PostgreSQL 16 Preview project has been provisioned in EU Central and its encrypted connection string is configured as the Vercel Preview `DATABASE_URL`. The Vercel project `egypt-tour-team-preview` is provisioned with Node.js 22, the `egypt-tour` root directory, the `npm run build:vercel` build command, Preview-only Vercel Authentication, and a verified branch-scoped domain. The project still cannot fetch the Git repository: a Vercel GitHub Login Connection is not the same as installing the Vercel GitHub App. The GitHub App installation / repository grant is still required before a Git-backed deployment can start. A team Preview requires:

| Setting / service | Requirement |
|---|---|
| GitHub connection | **Blocking:** Install the [Vercel GitHub App](https://github.com/apps/vercel/installations/new) and grant access to `Ahmaad222/EgyptTour`. Login Connection alone does not grant Vercel's build service repository access. |
| Hosting | **Provisioned:** Vercel project `egypt-tour-team-preview`, Root Directory `egypt-tour`, Node.js 22, build command `npm run build:vercel`, Preview-only Vercel Authentication. Git repository link awaits GitHub App installation. |
| Runtime | Node.js 22 |
| Database | **Provisioned:** dedicated Neon PostgreSQL 16 Preview project (`egypt-tour-preview`) in EU Central; configure its connection securely in Vercel Preview. Do not reuse production or CI databases |
| `DATABASE_URL` | Connection string for the preview database |
| `APP_ORIGIN` | **Configured:** `https://egypt-tour-stakeholder-preview.vercel.app`, scoped to the `phase-3/preview-deployment` branch |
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

1. Install the [Vercel GitHub App](https://github.com/apps/vercel/installations/new) on the GitHub account that owns `Ahmaad222/EgyptTour`. Choose **Only select repositories**, select `EgyptTour`, review the requested permissions and click **Install**. This is separate from Vercel Login Connections.
2. Link the already provisioned `egypt-tour-team-preview` Vercel project to repository `Ahmaad222/EgyptTour` with Root Directory `egypt-tour`. Keep Preview deployment protection enabled.
3. Provision a dedicated preview PostgreSQL database.
4. Set `DATABASE_URL` in the Vercel Preview environment.
5. Set `APP_ORIGIN` to the exact HTTPS Preview origin. Set the owner-controlled Super Admin email and a unique random password as encrypted secrets.
6. The configured Vercel build command (`npm run build:vercel`) runs `prisma migrate deploy` and the safe seed command. In Preview only, set both `SEED_DEMO=true` and `ALLOW_PREVIEW_DEMO_SEED=true` to create fictional agency, guide, tour and tourist fixtures.
7. Set `SEED_DEMO_PASSWORD` to a strong secret different from the Super Admin password. The demo accounts use this secret; do not publish it in the website or repository.
8. Enable Vercel Deployment Protection before sharing the Preview URL and demo sign-in details.
9. Verify the seeded listings show only fictional approved demo agencies, approved guides and active journeys.
10. Verify `/api/health` returns HTTP 200 and the database check is `ok`.

### Preview-only demo identities

When the protected Preview seed is enabled, the fictional demo accounts use the value stored in `SEED_DEMO_PASSWORD`:

- Tourist: `emma@tourist.local`
- Agency Owners: `owner@nilehorizon.local`, `owner@pharaohspath.local`, `owner@nubiangate.local`
- Agency Staff: `staff@nilehorizon.local`

Share the demo password only with the project team through a private channel. Do not share the Super Admin credentials with the team.

The production seed intentionally skips demo accounts/data. The only exception is an explicit Vercel Preview opt-in that requires both `VERCEL_ENV=preview` and `ALLOW_PREVIEW_DEMO_SEED=true`; Production cannot use this path. The included fictional demo identities are for a protected team preview only. Never reuse their password in production or use real customer data.

## 5. Release checks

- [x] Vercel account Login Connection is configured.
- [ ] Vercel GitHub App is installed and authorized for `Ahmaad222/EgyptTour` (current deployment blocker).
- [x] Vercel Preview project is provisioned and branch-scoped preview domain is verified.
- [ ] Vercel project is linked to the GitHub repository and a Preview deployment URL is returned.
- [x] Dedicated Preview database is provisioned separately from production and CI.
- [x] Preview database connection string is configured as the encrypted Vercel Preview `DATABASE_URL` secret.
- [x] Vercel Root Directory is `egypt-tour` and the deployment uses `npm run build:vercel`.
- [ ] Preview-only demo seeding is explicitly enabled with a separate random password.
- [ ] Vercel Deployment Protection is enabled before sharing demo access.
- [x] Preview `APP_ORIGIN`, admin bootstrap credentials and fictional demo-seed settings are configured; passwords are encrypted Vercel secrets.
- [ ] Migrations complete successfully.
- [ ] Approved sample catalogue content is loaded.
- [ ] `/api/health` is healthy.
- [ ] English loads by default in a fresh browser.
- [ ] Arabic selection persists after navigation and refresh; `html[dir="rtl"]` is present.
- [ ] Tourist and agency dashboards render localized navigation without placeholder labels.
- [ ] Home, destinations, journeys, guides, guide profile and booking request screens work at desktop and mobile widths.
- [ ] Pending booking copy matches the request-first model.
- [ ] Private uploads remain disabled until persistent object storage is configured.
- [x] GitHub Actions is green, including Playwright Chromium browser tests.

**Release recommendation:** publish this as a protected team-review Preview deployment first. Do not point a public custom domain at it or accept real customer data until the database, content, object storage and production policies are approved.

See [TEAM_PREVIEW_WALKTHROUGH.md](TEAM_PREVIEW_WALKTHROUGH.md) for the recommended stakeholder demo sequence and account roles.
