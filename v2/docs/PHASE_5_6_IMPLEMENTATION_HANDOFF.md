# EgyptTour marketplace, quick booking, transport and payment handoff

## Discovery catalogue and tour presentation
- Added the five discovery tabs shown in the supplied reference: Top Attractions in Egypt, Tours in Egypt, Things to do in Egypt, Regions in Egypt and Top destinations.
- Added the 20 named attractions and 20 city/destination labels visible in the screenshots. These are navigation/discovery terms, not fabricated purchasable tour records.
- Added a Things to do directory. Attraction links search matching published tours; destination links filter the published catalogue.
- Public tours now require a non-null approved price, currency and pricing model. A tour without a published price cannot appear as a bookable listing.
- Tour cards show the published price basis (per person or per group).

## Quick booking flow
- Tour detail pages now include a booking panel with date, preferred starting time, traveller count, guide language and local guide selection.
- The panel calculates an indicative tour + guide estimate and carries the selections into the booking form.
- The full request form retains optional airport arrival pickup, hotel-to-airport departure and hotel/sightseeing transfer add-ons.
- Pickup and drop-off can be entered explicitly or left for EgyptTour/the agency to arrange.
- The booking request is still confirmed and priced by the agency before the traveller is charged. This avoids collecting money against unconfirmed availability or a provisional price.
- The requested start time is stored on the booking.

## Drivers, vehicles and transfer inventory
- Agency Owner/Staff can submit driver profiles, vehicles and transport offers from the Agency workspace.
- New records remain pending until Super Admin approval.
- A vehicle belongs to exactly one driver or guide. `GUIDE_AS_DRIVER` uses a guide-owned vehicle; driver modes use a driver-owned vehicle.
- An offer cannot be published unless the agency, vehicle and assigned driver/guide are approved and capacity constraints match.
- Public booking pages only load active, approved offers from approved agencies and approved people/vehicles.
- Each selected transfer is stored as a `TransportBooking` linked to its parent `Booking`. Existing driver/guide/vehicle exclusion constraints and resource locks continue to protect availability.

## Guide reviews
- Only the tourist who owns a completed booking can submit one review for that booking.
- Reviews are pending moderation; only Super Admin-approved reviews are shown publicly.
- Guide directory cards and guide profiles display averages/counts only from approved reviews. New guides show “Not rated yet”; no rating is fabricated.

## EgyptTour platform commission
- Owner-approved default rate is **5%** of the final confirmed gross price.
- Migration creates or updates scoped rules for agency tours, independent guides and transport providers at 500 basis points.
- Default commission entries remain pending until successful payment settlement (`ON_PAYMENT`); optional custom rules can instead accrue on confirmation or trip completion.
- The tour/guide amount and each transport segment are allocated proportionally from the confirmed booking total. Each component gets its own immutable commission snapshot.
- The Super Admin can adjust provider-specific rates in the admin dashboard. Changing a rule applies to future confirmations; historic snapshots retain their original rate.
- Provider net in the ledger is gross less the 5% platform commission. Payment-provider processing fees are not included in that calculation.
- Automated agency payouts are not enabled.

## Payment methods and integration
- **Cards:** Kashier hosted payment sessions for Visa, Mastercard and American Express. Card data is entered on Kashier-hosted checkout; EgyptTour does not collect or store PAN/CVV.
- **PayPal:** PayPal Checkout Orders API, with server-side capture after the buyer returns.
- Payments are offered only after the agency confirms a booking and final price. The app records payment attempts and exposes them in the tourist and Super Admin dashboards.
- Kashier webhook signatures are checked using the Payment API Key. A successful browser redirect is never sufficient: the backend verifies the Kashier session before marking a payment successful.
- PayPal webhook signatures are verified with PayPal before processing capture/refund events.
- Refund events update payment status and the commission ledger. Partial refunds are flagged separately; they do not automatically create a provider payout.
- A paid or partially refunded booking cannot be cancelled from the normal booking action until the provider confirms the refund, preventing a cancelled booking from leaving an unrefunded charge.
- **Live checkout is not enabled until the merchant credentials are supplied.** Add test credentials first, test webhooks on a public Preview URL, and only switch to live after merchant onboarding and payment-method enablement are confirmed.

### Required environment variables
- `KASHIER_MODE=test` or `live`
- `KASHIER_MERCHANT_ID`
- `KASHIER_API_KEY` (Payment API Key; also used to verify webhook signatures)
- `KASHIER_SECRET_KEY`
- `KASHIER_WEBHOOK_URL` (optional override; default is `APP_URL/api/webhooks/kashier`)
- `PAYPAL_ENV=sandbox` or `live`
- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_WEBHOOK_ID`

Do not send these secrets in chat or commit them to Git. Set them in the correct Vercel Preview/Production environment.

## Database and release steps
1. Back up the intended Preview database and verify the Vercel Preview `DATABASE_URL` targets the intended Neon Preview branch.
2. Review and apply migrations in order: `20261201_booking_addons_and_reviews`, `20261201_commission_payment_trigger`, then `20261201_payments_and_default_commission`.
3. Install exact dependencies from `package-lock.json`.
4. Run `npx prisma validate`, `npx prisma generate`, `npm run typecheck`, `npm run lint` and `npm test`.
5. Test Kashier in test mode and PayPal in sandbox; verify webhook delivery on a public Preview URL.
6. Run PostgreSQL integration tests and the guarded Playwright E2E suite against the isolated `egypt_tour_test` database.
7. Verify that new confirmed bookings create 5% commission snapshots for both tour/guide and selected transport segments.
8. Only after all Preview checks pass, plan Production migration and merchant live-mode activation.

## Verification boundary for this ZIP
- The archive structure and ZIP integrity are checked.
- A TypeScript parser/syntax pass is run before packaging.
- Full dependency installation was not available in the handoff runtime. Prisma client generation, semantic typecheck, lint, Vitest, PostgreSQL integration, Playwright and production build must therefore be run in the project's normal npm environment.
- Do not deploy the migrations to Production based only on this ZIP; complete the Preview release steps first.


## Vercel Preview build follow-up (1 Dec 2026)

The first Preview deployment of commit `481a79fa7f14da96e7360e2b8eaaa2cdcc1fac95` compiled Next.js successfully but failed during TypeScript validation. The generated Prisma Client did not match the checked-in `prisma/schema.prisma`, so the build reported missing `Booking.transportSegments`, `Booking.payments`, `Booking.review`, `Payment`, `GuideReview`, and commission fields. The source schema already defines these relations/models and `CommissionEarningTrigger.ON_PAYMENT`.

Corrections in the follow-up source package:
- Added the `prebuild` npm lifecycle script `prisma generate` so Vercel regenerates Prisma Client from the repository schema before `next build`, avoiding reliance on a stale restored build cache.
- Corrected DriverProfile relation include names to `driverWorkingDays` and `driverBlockedDates`, matching the Prisma schema.
- Reworked tour search filters into a typed `Prisma.TourWhereInput[]` and preserved `TourKind` literal types.

Verification boundary: the follow-up source received a TypeScript/TSX syntax parse with zero parse diagnostics. Full dependency installation and a complete `next build` could not be completed in the handoff runtime; Vercel must verify the next pushed commit. The Preview database migrations and payment provider credentials remain separate setup steps.
