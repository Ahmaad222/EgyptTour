# Phase 4 — Identity, Authentication & Account Lifecycle

**Branch:** `feat/phase-4-role-based-dashboards`  
**Status:** Implemented in code and applied to the Vercel Preview database. Production email delivery still requires the platform owner's Resend credentials and verified sender domain.

## Delivered

- Tourist registration is a two-step flow: full name, email, password, age, country, gender and marital status, followed by a multi-select travel-interest profile.
- Guide registration is a separate public account type and creates a pending independent guide profile. Public registration cannot grant `SUPER_ADMIN` or agency privileges.
- Administrator login is isolated at `/admin/login`. Production requires a second, single-use email OTP after password authentication; Preview leaves this off by default until its email provider is configured.
- Email verification uses six-digit HMAC-hashed codes with a 10-minute expiry, one-time consumption, five-attempt lockout and rate-limited resend. Unverified accounts cannot create a session when verification is enabled.
- Password recovery sends a one-hour single-use reset link through Resend. Password changes require the current password, invalidate other sessions and establish a fresh session for the current browser.
- Email changes are pending until a one-hour single-use confirmation link is opened while signed in to the same account. The old email remains active until confirmation.
- Guide invitations can be issued by a platform admin at `/admin/guides/invite`. Tokens are hashed, expire after seven days, are single-use, and require a Guide account with the exact invited email. Acceptance links the existing agency guide profile. An untouched profile automatically created at guide signup may be replaced; profiles with saved details, bookings, transport offers, vehicles or other relations are never deleted during linking.
- Profile settings now persist age as well as country, gender, marital status and interests.
- Demo fixture creation is disabled by default.


## Dedicated role dashboards

The three signed-in workspaces now have separate UI components and visual systems instead of sharing one generic dashboard shell:

- **Tourist:** travel overview, booking and upcoming-trip summary, saved local guides, booking activity, and destination discovery cards.
- **Tour Guide:** guide approval state, professional profile readiness, guest bookings, weekly working days, blocked dates, languages, service locations, day rate and CV status.
- **Super Admin:** platform metrics, booking pipeline, agency/guide review queue, booking records, partner network, user access controls and audit trail. Approval/rejection and user suspend/restore actions remain connected to the existing admin API; Super Admin accounts remain protected from self-suspension.
- Each dashboard has its own desktop/tablet/mobile layout, loading and error states, empty states, and mobile sign-out access.
- Playwright fixture checks were run at 1440px desktop and 390px mobile widths. They verified rendered data, images, booking/application rows, review-action callbacks, incomplete-guide approval protection, no horizontal page overflow, and no client-side runtime errors. Temporary preview routes were removed after verification.

## Database and Preview cleanup

- Restored the historical migration SQL files that were missing from the working branch, so the local migration directory again matches the existing Preview migration history.
- Corrected `20261129_phase4_role_profiles` to avoid re-adding `GuideProfile.userId`, its unique index and foreign key, which were already introduced by `20261129_independent_guide_accounts`.
- Applied and recorded these additive migrations on Preview: `20261129_phase4_role_profiles`, `20261130_phase4_onboarding_otp`, and `20261130_phase4_account_security`.
- `User.accountType`, `UserProfile`, `UserLanguage`, `UserProfile.ageYears`, `AuthToken.attempts`, `User.pendingEmail` and the `EMAIL_CHANGE` token type are present in Preview.
- Created backup branch `pre-phase4-account-cleanup-20261130` before account cleanup. Deleted the 10 non-admin user accounts only; retained the single `SUPER_ADMIN`. Preserved agencies, guide profiles, tours and destinations. No bookings existed at cleanup time.

## Verification

- Prisma schema validation and client generation: passed.
- ESLint and TypeScript: passed in the latest run before the final account-security UI integration; re-run before merge.
- Unit tests cover OTP hashing/configuration, guide invitation ownership/expiry/replay rules, and safe guide-profile handoff.
- Production build passed after the account-security and email-change pages were added. HTTP smoke checks passed for the onboarding, admin verification, guide invitation, password reset and email verification routes; re-run them against the final build before merge.
- PostgreSQL integration tests remain gated by `RUN_PG_INTEGRATION=true` and a dedicated `DATABASE_URL_TEST`; they were not run against the Preview database. The schema/migration DDL was tested on a separate Neon branch.
- Both `npm audit` and `npm audit --omit=dev` currently report four high findings in Prisma 6 and its `@prisma/config` transitive dependencies; there are no critical findings. npm offers Prisma 7.10.1 as the automatic fix, which is a major upgrade and must be tested separately before production release.

## External production setup still required

1. Set `RESEND_API_KEY` in Vercel Production.
2. Verify the sending domain in Resend and set `EMAIL_FROM` to that domain.
3. Set `APP_URL` to the canonical production URL.
4. Generate and set a unique random `AUTH_TOKEN_PEPPER` of at least 32 characters.
5. Set `EMAIL_VERIFICATION_REQUIRED=true` and `ADMIN_EMAIL_OTP_REQUIRED=true` in Production. Configure Preview separately if you want real email verification there.
6. Run the isolated PostgreSQL integration suite and full Playwright E2E suite before production release.

**Not claimed:** Production email delivery has not been exercised because the required Resend credentials and verified sender domain have not been supplied. The code paths are implemented, but they must be smoke-tested after configuration.
