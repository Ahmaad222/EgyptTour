# Egypt Tour — Project Baseline Audit

**Audit date:** 2026-11-28  
**Audited source:** `Egypt-Tour-v2.4.1-Image-Coverage-Fix (1).zip`  
**Baseline label:** v2.4.1, based on the archive name and `docs/PHASE_2_IMPLEMENTATION.md` (the npm package version remains `0.1.0`).

## 1. Executive summary

The supplied codebase is a functioning tourism-marketplace prototype with public destination, guide and tour discovery; tourist authentication; agency registration and management; guide profiles and availability; booking requests; suggestions; favorites; private document handling; and Super Admin operations.

It is a useful foundation and should be evolved in place. A rewrite is not justified by this audit. The next major changes are product and architecture extensions: bilingual localization, a first-class guide account/dashboard, Red Sea catalogue coverage, a production-grade booking and financial lifecycle, and stronger operational infrastructure.

The project is **not yet production-ready**. The supplied archive does not include installed dependencies or Git history, and the full automated test suite could not be executed in this audit environment.

## 2. Repository inventory

Counts below were measured from the supplied archive, not inferred from prior reports.

| Area | Observed count / state |
|---|---:|
| Source files under `src/` | 78 |
| Next.js API route handlers | 25 |
| Unit-test files under `src/lib/` | 6 |
| PostgreSQL integration-test files | 3 |
| Playwright E2E files | 2 |
| Local image assets under `public/images/` | 18 |
| Seeded destination records in `src/data/destinations.ts` | 16 |
| Seeded demo tour records in `src/data/destinations.ts` | 13 |
| Aswan discovery experiences | 8 |
| Prisma schema models | 18 |

## 3. Existing technical foundation

- Next.js `16.4.6`, React `19.3.0`, TypeScript, App Router.
- Prisma `6.19.3` with PostgreSQL 16.
- Zod 4 validation.
- bcrypt password hashing.
- Opaque random session tokens stored as SHA-256 hashes; HttpOnly, SameSite cookies.
- Vitest unit/integration test setup and Playwright E2E setup.
- Server-side authorization and agency membership scoping.
- Composite agency relations for bookings, plus PostgreSQL booking-overlap protection documented in the migration and project decisions.
- Local private document storage outside `public/`.

## 4. Existing product capabilities

| Capability | Current implementation |
|---|---|
| Public destination discovery | Present; brochure content is partly TypeScript-backed |
| Public guide directory | Present; approved guides from approved agencies only |
| Public tour directory | Present; agency-owned listings |
| Tourist authentication | Registration, login/logout, verification and password reset flows |
| Agency onboarding | Public registration creates a pending agency and owner membership |
| Agency workspace | Agency profile, staff, guides, availability, tours, bookings and documents |
| Guide management | Agency-managed guide profiles and availability |
| Guide self-service account | **Not present** |
| Booking | Tourist submits a request; agency confirms or rejects |
| Guide suggestions | Deterministic matching based on city, language, working days and availability |
| Favorites | Present |
| Notifications | Database model exists; full notification centre and delivery channels are not present |
| Super Admin | Agency/guide review, user suspension, booking intervention and audit visibility |
| Payments / commission ledger | **Not present** |
| Reviews / ratings | **Not present** |
| Chat / support ticketing | **Not present** |
| Arabic / RTL | **Not present**; root document is English and UI copy is English |
| Red Sea destination catalogue | **Not present** in current seeded destination data |

## 5. Current data and business rules

The current SRS and `docs/DECISIONS.md` define the following prototype rules:

- Public signup creates a `USER`; `SUPER_ADMIN` is seed-created.
- Agency membership roles are `OWNER` and `STAFF`.
- `GuideProfile` belongs to an agency and currently has no linked `User` account.
- A booking requires exactly one guide; a tour is optional and must belong to the same agency.
- New requests enter `PENDING_AGENCY` and go to the guide's agency.
- Agency Owner/Staff or Super Admin may confirm/reject; final price is required for confirmation.
- Dates are inclusive whole days; the guide must work every requested day and have no blocked date or overlapping confirmed booking.
- Pending requests do not reserve dates; availability is checked again during confirmation.
- Guide fee is daily rate multiplied by inclusive days; selected tour price is fixed per booking, not per person.
- USD is the only accepted currency in the current prototype.
- Email verification/reset links are printed to the development server console; no external mail provider is configured.
- Private documents are local to the app server; cloud object storage is deferred.

These are the existing prototype rules. New commercial policies must be explicitly approved before changing the booking or financial schema.

## 6. Gaps against the newly approved product direction

| Target | Gap in supplied baseline | Planned response |
|---|---|---|
| International tourists first, domestic second | Existing copy does not clearly prioritize inbound travellers | Rewrite positioning, discovery content and onboarding around inbound travel while retaining domestic access |
| Initial regions: Cairo & Giza, Luxor, Aswan, Red Sea | Red Sea is missing; current catalogue also contains Upper Egypt and Nile cruises | Add a region/destination taxonomy and Red Sea locations; preserve relevant existing listings |
| English + Arabic | English-only pages, navigation, metadata and forms | Add locale-aware routing/content, RTL layout and translated UI/content |
| Independent guide dashboard | Guide profile has no user-account relation or self-service permissions | Design a secure guide-account link and separate guide workspace |
| Booking request model | Already present | Preserve request-first workflow for the first release |
| Commission revenue | No commission rules, ledger or payout records | Design configurable commission rules and ledger before payment integration |
| Egypt tourism identity | Current green/gold/ivory editorial styling is a useful starting point but not a complete bilingual system | Redesign the design system around Egyptian heritage, Nile, sandstone and contemporary hospitality |

## 7. Risks and technical debt

### P0 — Must address before substantial feature work

1. No `.env.example` exists, although README setup instructions require it.
2. README states v2.4.0 while the supplied handoff and Phase 2 notes identify v2.4.1.
3. README describes a nested `egypt-tour/` reference snapshot that is not present in the supplied archive layout.
4. Current product documents describe older scopes and need a clear current source of truth.
5. No Git repository/history is included in the supplied ZIP; a version-control baseline must be established before broad edits.
6. The original lockfile contained 564 tarball URLs pointing at `registry.npmmirror.com` while the npm registry configured in this environment is `registry.npmjs.org`; the hostnames were normalized to the canonical npm registry without changing package versions or integrity hashes.
7. Dependencies are not installed in the supplied workspace; runtime tests/build must be run in an environment that can install the lockfile dependencies.

### P1 — Required for a production-oriented product

- Process-local rate limiting is not shared across multiple app instances.
- Verification and reset emails have no external delivery provider.
- Private uploads are stored on the app server rather than durable object storage.
- No CI/CD workflow or production deployment configuration is supplied.
- No production monitoring, alerting or verified backup/restore process is evidenced by the archive.
- The current dashboard component is a large, role-switched component and should be decomposed into role-specific modules as the new guide portal is introduced.
- `globals.css` contains a large shared styling surface; design tokens and components need a documented system before the redesign.

### P2 — Product completeness

- No payment provider, commission ledger, refund workflow or agency payout process.
- No guide login/dashboard.
- No full notification centre, real-time chat, reviews or support tickets.
- No CMS workflow for editing all destination/brochure translations and media without code changes.
- No time-slot or capacity-based availability engine; current availability is date/guide oriented.

## 8. Documentation inconsistencies

The archive contains several documents from different delivery stages:

- `README.md` identifies the current delivery as v2.4.0.
- `docs/PHASE_2_IMPLEMENTATION.md` documents v2.4.0 and the v2.4.1 image coverage correction.
- `docs/IMPLEMENTATION_STATUS.md` is explicitly a v2.2.2.1 Phase 0 report.
- `docs/SRS.md` is explicitly an older v2.2 prototype requirements document.
- `package.json` uses package version `0.1.0`.

These are not necessarily source-code defects, but they make the current source of truth unclear. The new product requirements and roadmap documents added with this audit are the forward-looking source of truth; older reports are retained as historical evidence.

## 9. Verification status for this audit

- Archive extraction and repository inventory: **PASS**.
- Direct inspection of Prisma schema, routes, authentication, guide and booking flows, styles, destination catalogue and existing project documentation: **PASS**.
- Dependency installation: **BLOCKED**. `npm ci` was attempted after normalizing the lockfile URLs, but registry requests failed with DNS `EAI_AGAIN`; npm terminated with `Exit handler never called`. No dependency tree was retained.
- Package/lockfile JSON consistency and lockfile registry-host check: **PASS**.
- TypeScript typecheck, ESLint, Vitest, Prisma validation/generation, production build, PostgreSQL integration and Playwright E2E: **not run in this audit**.
- No application database was connected, migrated, seeded or modified.
- No production secrets or user data were requested or needed.

## 10. Recommended next engineering step

Complete Phase 1 technical baseline on a Git branch: install dependencies from the lockfile, run the existing checks, record the exact failures, validate Prisma against a disposable local PostgreSQL database, then establish the i18n and guide-account architecture before writing schema migrations.
