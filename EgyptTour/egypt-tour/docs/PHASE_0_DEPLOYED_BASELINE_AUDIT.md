# EgyptTour 2.0 — Phase 0 Current-State Audit

**Audit date:** 2026-11-29  
**Scope:** Read-only audit of the current GitHub branch, pull request, Vercel Preview project, connected Neon project, application source, schema, migrations, seed process, CI workflow and product gaps.  
**Current application baseline:** `feat/email-verification-custom-trips` at `8e2fb4daef7c143ae6c5b26758d9ecf2b3db0fe0`.  
**Safety:** No user records, database rows, secrets, environment variables, deployments or production resources were changed during this audit.

## 1. Executive summary

The current branch is a substantial marketplace foundation, not a blank project. It already contains independent-guide provider accounts, agency workspaces, guide and driver profiles, vehicle and transfer listings, booking availability safeguards, destination CMS, custom-trip requests, notifications, audit logs and a commission ledger foundation.

It is not yet the complete EgyptTour 2.0 product described in the approved plan. The largest gaps are: profile and onboarding depth, separate role-specific workspaces, full custom-plan negotiation, durable file storage, configured transactional email, payments/refunds/settlements, support tickets, reviews and a unified operational Admin Center.

The highest-priority Phase 1 risk is the Preview seed configuration: the current Preview environment enables demo seeding, and the Vercel build script runs the seed on Preview deployments. Deleting demo users manually without first disabling this path would allow the next Preview deployment to recreate them.

## 2. Repository, branch and release baseline

| Item | Observed state |
|---|---|
| Repository | `Ahmaad222/EgyptTour` |
| Default branch | `main` |
| Application directory | `egypt-tour/` |
| Active development branch | `feat/email-verification-custom-trips` |
| Audited commit | `8e2fb4daef7c143ae6c5b26758d9ecf2b3db0fe0` |
| Pull request | [#6](https://github.com/Ahmaad222/EgyptTour/pull/6), open and draft |
| PR base | `main` at `f7ae29cf0b2b9c3df67aba152c9b066d94f533cb` |
| Branch comparison | 23 commits ahead, 0 behind; 151 files changed in the comparison |
| Latest Preview | [Open Preview](https://egypt-tour-stakeholder-preview-f5ndx5j9q-asmaamu173-3060.vercel.app) |
| Latest Preview deployment | `dpl_F1TLAsUCQMwrpu5td25z3w6KQ6hm`, state `READY`, built from the audited commit |
| Production | No Production deployment was returned for this Vercel project; project reports `live: false` |

The latest pull-request CI run, [46252488774](https://github.com/Ahmaad222/EgyptTour/actions/runs/46252488774), completed successfully. The observed job passed dependency installation, Prisma validation and migrations against local CI databases, Prisma Client generation, lint, typecheck, unit tests, PostgreSQL integration tests, production build, Chromium installation and browser E2E. The corresponding push run was cancelled by the workflow concurrency policy; the pull-request run is the successful verification result.

## 3. Hosting and environment configuration

The connected Vercel project is `egypt-tour-stakeholder-preview`, a Next.js project with Preview SSO protection enabled.

The current feature-branch Preview variables include:

- `DATABASE_URL` (secret)
- `AUTH_TOKEN_PEPPER` (secret)
- `SEED_ADMIN_EMAIL`
- `SEED_ADMIN_PASSWORD` (secret)
- `SEED_DEMO`
- `ALLOW_PREVIEW_DEMO_SEED`
- `SEED_DEMO_PASSWORD` (secret)

The current branch does **not** have the required Gmail or Resend mail variables configured: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_FROM_EMAIL`, `RESEND_API_KEY` and `EMAIL_FROM` were not present in the branch-scoped environment listing. An `APP_ORIGIN` variable exists for a different branch (`phase-3/preview-deployment`), not this feature branch; the application currently falls back to Vercel's deployment URL when `APP_ORIGIN` is absent.

The Vercel project reported no hidden Production environment variables. This project should therefore be treated as a Preview/stakeholder environment, not as proof that Production infrastructure is configured.

### Build-time data mutation

`egypt-tour/scripts/vercel-build.mjs` currently:

1. Runs `prisma migrate deploy` on every Vercel Preview build.
2. Runs `prisma db seed` when both `ALLOW_PREVIEW_DEMO_SEED=true` and `SEED_DEMO=true`.
3. Applies Production migrations only when `APPLY_PRODUCTION_MIGRATIONS=true`.

This means Preview deployments are not code-only deployments: they can mutate the shared Preview database through migrations and demo seeding.

## 4. Connected Neon database and current data inventory

The connected Neon project is `egypt-tour-preview`. It currently exposes one branch named `preview`; that branch is the default branch and is not protected. No separate Production branch was found in this Neon project.

The database `egypt_tour_preview` has 10 Prisma migrations recorded as successfully finished, including custom trips, guide invitations, independent guide accounts, marketplace, private transport, booking resource exclusions/SLA and commission foundation.

Read-only row counts at audit time:

| Table | Rows |
|---|---:|
| User | 11 |
| Agency | 4 |
| GuideProfile | 6 |
| DriverProfile | 0 |
| Vehicle | 0 |
| Tour | 26 |
| Destination | 29 |
| DestinationTranslation | 58 |
| Booking | 0 |
| CustomTripRequest | 0 |
| TransportBooking | 0 |
| CommissionRule | 0 |
| CommissionEntry | 0 |
| Notification | 0 |
| AuditLog | 0 |

The 11 users comprise 1 `SUPER_ADMIN` and 10 regular `USER` accounts. Eight account email addresses use local/demo-style `.local` domains. The four agencies, six guide profiles and 26 tours match the static demo fixtures in `prisma/seed.ts`. The destination catalogue and its 58 translations are separate content records and should be preserved during any account/demo-data cleanup unless the owner explicitly requests otherwise.

**Cleanup implication:** do not delete users or providers directly yet. First disable Preview demo seeding, identify all dependent rows and uploaded files, take a restorable backup, and confirm the exact database/branch to clean. The only Neon branch found is the unprotected default Preview branch.

## 5. Seed and demo-account findings

The seed script requires `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` and upserts the Super Admin whenever the seed runs. Demo records are enabled when `SEED_DEMO=true` and the environment is local development or explicitly allowed Preview.

On the current Vercel Preview branch, both `SEED_DEMO=true` and `ALLOW_PREVIEW_DEMO_SEED=true` are configured. The Preview build script invokes the seed when both are true. Therefore:

- Demo agencies, agency owners/staff, guide profiles, the guide demo account, tours and the tourist demo account can be recreated by a later Preview deployment.
- A manual deletion without changing the Preview seed flags and build behavior is not a durable cleanup.
- Local development fixtures and isolated automated-test fixtures should remain available only in their intended local/test environments; they must not be injected into the stakeholder Preview or Production database.

## 6. Current application architecture

### Stack and code layout

- Next.js App Router 16.4.6, React 19.3, TypeScript and Prisma 6.19.3.
- PostgreSQL with checked-in Prisma migrations.
- Application code, Prisma schema, tests and public assets live under `egypt-tour/`.
- CI uses a local PostgreSQL service and a separate `egypt_tour_test` database for integration/E2E work.

### Identity and provider model

- `User.platformRole` currently has `SUPER_ADMIN` and `USER`.
- `ProviderType` already distinguishes `AGENCY`, `INDEPENDENT_GUIDE` and `TRANSPORT_PROVIDER`.
- Independent-guide registration already creates a provider workspace of type `INDEPENDENT_GUIDE`, an OWNER membership, a linked GuideProfile and optional vehicle/transport offering.
- The session model supports a user with guide profiles, driver profiles and provider memberships. The existing dashboard can switch between Tourist, Guide, Driver and provider workspaces.
- Public Admin registration is not present; the Super Admin role is checked server-side.

### Registration and verification

**Tourist:** `/api/auth/register` currently accepts only name, email and password. It creates the User and a hashed, six-digit, ten-minute email verification token.

**Guide:** `/api/guides/register` currently accepts name, email, password, phone, address, city, licence/registration number, bio, years of experience, language names, working days, destinations, daily price and optional vehicle details. It creates the independent provider and guide profile, optional vehicle/offering, audit event and verification token in a transaction.

**Existing strengths:** verification codes are hashed, expire, are single-use, can be resent with rate limiting, and login blocks unverified accounts.

**Gaps:** neither registration flow collects the complete approved profile information. Date of birth, gender, marital status, structured language proficiency, tourist interests and favourite destinations are not represented in the current User/GuideProfile schema. Guide CV/photo uploads are not part of the registration wizard.

**Mail blocker:** the mailer supports Gmail API and Resend, but the current Preview branch has neither provider configured. The registration handlers persist the account/token before attempting delivery. If email delivery fails, the user may receive a failed signup response while an unverified account remains in the database. Phase 2 must make delivery configuration a deployment prerequisite and make failed delivery recoverable/idempotent.

### Profiles and documents

- There is no dedicated TouristProfile model.
- User has basic identity fields only: name, email, password hash, phone, nationality, role, verification and active state.
- GuideProfile includes bio, experience, language-name array, cities, rate, optional photoKey and approval status.
- Guide language proficiency levels are not modelled.
- Guide Document supports CV, licence, certificate and photo records; transport documents support driver licence and vehicle registration/insurance/inspection.
- There is no generic `/api/profile` update endpoint. `/api/auth/me` is read-only; GuideProfile has a separate PATCH route.
- The shared Header shows the user's first name and dashboard links but has no My Profile menu or profile-photo control.

### Workspaces and UI

- `/dashboard` uses a single large `DashboardPanel` component with role/workspace conditionals for Admin, Tourist, Guide, Driver and agency/provider panels.
- `/admin` is a separate destination CMS screen; commissions are under `/admin/commissions`. The operational Admin panel is also rendered through the dashboard path. This splits Admin functions across routes instead of one coherent Control Center.
- Tourist and Guide areas share the same overall dashboard shell/component, even though some inner sections differ.
- The header does not expose a first-class profile menu.
- The screenshot-reported Old Cairo & Citadel asset is present in the repository and is mapped in `place-imagery.ts`. The source audit cannot reproduce the reported browser failure from source alone; verify the deployed image request and browser console during the UI phase rather than assuming the tracked asset is missing.

### Custom Plan and negotiation

- CustomTripRequest already stores trip dates, party size, budget, itinerary, preferences and a single current quote (agency, quoted price, quote message, commission estimate and timestamps).
- The current form lets a tourist enter a trip title, dates, party size, budget, day-by-day cities/stops and preferences.
- The API supports provider offer, tourist accept and tourist reject.
- There is no offer-history/version table, counteroffer action, conversation/message model or full negotiation thread. The existing `NEGOTIATION` status does not by itself implement multi-round negotiation.
- Accepting a quote explicitly returns `paymentRequired: true`; it does not settle payment or create a paid booking.

### Payments, finance and operations

- CommissionRule and CommissionEntry models and admin commission endpoints exist.
- The connected Preview database currently has zero commission rules and zero commission entries.
- There is no Payment model, checkout API, payment webhook, refund model/workflow, provider settlement or payout module.
- There is no SupportTicket/SupportMessage model or support API.
- There is no Review/Rating model or verified-booking review workflow.
- There is no general Message/Conversation model. Notification and AuditLog models do exist.

### Files, security and infrastructure

- `src/lib/storage.ts` writes private files to a local filesystem directory (default `.private_uploads`). This is not a durable shared object-storage solution for Vercel/serverless production. Select private object storage and migrate file metadata/access before production use.
- Rate limiting is an in-process memory map. It is useful for the single-instance prototype but is not distributed across serverless instances.
- Existing authorization, same-origin checks, hashed sessions/tokens, document access checks, booking transactions and PostgreSQL overlap constraints are valuable foundations to preserve and extend.
- Production deployment requires explicit mail, storage, rate-limit, monitoring, backup and environment configuration.

## 7. Destination catalogue and image inventory

The current source contains 29 destination records and 58 translation rows in Preview, plus 31 tracked image assets under `public/images/egypt` (36 files across the full `public/` directory). Image mappings exist for the Cairo & Giza destinations, including `old-cairo-citadel.svg`.

The reported "Image unavailable" screenshot is a real acceptance issue, but the corresponding SVG and mapping are both present in the audited commit. The likely failure therefore needs runtime verification (actual resolved image URL, HTTP response, deployed asset path and browser console) in the UI phase. Do not mark this fixed solely because the source file exists.

## 8. Product gap matrix

| Approved requirement | Current baseline | Required work |
|---|---|---|
| Tourist / Guide / Admin entry | Basic Tourist/Guide forms and protected Super Admin role | Clear role choice, guided onboarding and dedicated Admin access |
| Complete Tourist profile | Not modelled | TouristProfile, preferences, interests, photo and profile editor |
| Complete Guide profile | Partial GuideProfile and document records | Demographics as approved, language levels, CV/photo workflow, portfolio and completeness |
| My Profile navigation | Missing | Profile menu and role-specific profile pages |
| Distinct workspaces | Shared role-switched dashboard component | Separate Tourist, Guide and Admin information architecture and layouts |
| Custom Plan negotiation | One current quote, accept/reject | Versioned offers, counteroffers, messages, immutable agreement |
| Booking and transport | Request/availability foundation exists | Finish end-to-end states and connect to accepted offers |
| Payment/refunds/payouts | Not implemented | Gateway, webhook idempotency, refunds, provider settlement and finance controls |
| Admin operations | Existing approval tables, CMS and commission pages split across routes | Unified operational dashboard, insights, queues, support and audit |
| Support | Not implemented | Tickets, messages, attachments, admin workflow and email notifications |
| Reviews | Not implemented | Reviews tied to completed bookings |
| Email | Code exists, provider not configured in Preview | Configure and test real transactional delivery |
| File storage | Local filesystem | Private durable object storage |
| Image rendering | Source assets and mappings exist; screenshot failure unresolved | Runtime asset verification and resilient image fallback |

## 9. Recommended target architecture

1. **One identity per person:** keep a single User account. Tourist and Guide are capabilities/workspaces, not mutually exclusive authentication roles. Admin remains a separately granted server-side role; no public Admin signup.
2. **Separate profile domains:** introduce a TouristProfile for travel preferences and private demographic fields; extend GuideProfile for professional profile, language proficiency and review state. Keep provider workspace/agency membership as the ownership boundary.
3. **Independent workspaces:** split route/layout/component trees for Tourist, Guide and Admin. Share only the design system, primitives and common services, not one role-conditional dashboard page.
4. **Profile and media service:** a single profile experience with role-specific sections, private uploads and explicit public/private field rules. Move uploads to durable private object storage before Production.
5. **Negotiation domain:** model CustomTripRequest, versioned TripOffer/CounterOffer records and conversation messages. Accepting an offer should create an immutable agreement snapshot before booking/payment.
6. **Financial domain:** add Payment, PaymentEvent/Webhook, Refund and ProviderSettlement concepts; preserve the existing commission ledger as the accounting foundation. Payment state changes must be webhook-verified and idempotent.
7. **Support and trust:** add SupportTicket/SupportMessage and Review records; only completed bookings can produce reviews.
8. **Operational infrastructure:** per-environment database branches, configured transactional email, distributed rate limiting, durable storage, monitoring, backups and auditable admin actions.

## 10. Phase 0 decisions and Phase 1 prerequisites

### Architecture decisions recommended for approval

- Preserve one User identity with multiple capabilities/workspaces.
- Tourist and Guide profiles are separate data domains.
- Admin access is invitation/provisioning only and always checked server-side.
- Independent guides continue to use the existing `INDEPENDENT_GUIDE` provider type rather than creating a fictitious travel agency.
- The destination catalogue is content data and should be preserved during demo-user cleanup.
- No payment provider or commission percentage is assumed until the owner approves commercial terms.

### Required before destructive cleanup in Phase 1

- Confirm the exact Neon project/branch allowed to be cleaned.
- Take and verify a restorable backup.
- Disable `SEED_DEMO` and `ALLOW_PREVIEW_DEMO_SEED` for stakeholder Preview, and change the build/seed guard so demo data cannot be recreated there.
- Identify all seed-owned users, agencies, guide profiles, tours, documents and related rows; preserve the Super Admin and destination content.
- Run cleanup as a reviewed, transactional, reversible migration/script against Preview only.
- Re-run read-only counts and sign off before any separate Production data operation.

### Owner decisions needed later (not blockers for Phase 0)

- Transactional email sender/provider and credentials.
- Private object storage provider.
- Payment gateway available to the Egyptian business and international cardholders.
- Commission rates, earning trigger, refund/cancellation rules and provider payout policy.
- Production database/project and backup/restore policy.
- Exact privacy/retention policy for date of birth, gender, marital status and uploaded identity/vehicle documents.

## 11. Phase 0 acceptance

| Acceptance item | Result |
|---|---|
| Repository, branch, PR and deployment mapped | PASS |
| Current database branch, migration state and row inventory inspected read-only | PASS |
| Seed recreation path identified | PASS |
| Auth, profiles, dashboard, custom trip and finance architecture reviewed | PASS |
| Missing product domains and infrastructure risks recorded | PASS |
| Target architecture and Phase 1 prerequisites documented | PASS |
| Production or user data changed | NO — no changes made |

**Phase 0 current-state audit is complete.** The next safe execution step is Phase 1 planning/backup and Preview seed shutdown. No cleanup should run until the exact Preview database target and backup are confirmed.

## 12. Historical documentation note

Older files such as `PHASE_0_AUDIT.md`, `PHASE_0_COMPLETION.md` and parts of `IMPLEMENTATION_STATUS.md` describe earlier v2.1/v2.2 snapshots and a different repository/branch layout. They are retained as historical records. This document is the current baseline for the audited `feat/email-verification-custom-trips` deployment and should be used when planning EgyptTour 2.0 work.
