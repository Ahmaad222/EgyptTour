# Vercel Preview build failure review and source fixes

## Source reviewed

The user-uploaded `EgyptTour-phase6-preview-build-fix.zip` (244 archive entries, ZIP integrity verified) was extracted and compared with the Vercel Preview build logs for commit `78c5885` on branch `phase4`.

## Confirmed build failures

The Vercel log showed these TypeScript errors:

- `TransportBookingInclude` does not have an `offering` relation.
- `DriverProfileInclude` does not have `workingDays` / `blockedDates` relations.
- Invalid `Booking` include inference caused follow-on errors for `payments`, `guide`, and `transportSegments`.
- Commission amount reduction mixed Prisma Decimal and number types.

## Corrections applied

1. Changed nested `TransportBooking` relation includes from `offering` to the schema-defined `transportOffering` in admin, agency, booking list, booking creation response, and booking decision queries.
2. Changed booking decision checks from `segment.offering` to `segment.transportOffering`.
3. Changed the driver profile query to use schema-defined `driverWorkingDays` and `driverBlockedDates`.
4. Made commission aggregation explicitly numeric using `Number(value)` and a numeric reduce accumulator, so the provider net calculation receives a number.

## Verification boundary

- ZIP integrity and archive structure checked.
- Vercel logs were inspected for commit `78c5885` and the changes above address each listed TypeScript diagnostic.
- TypeScript syntax parsing is run separately; it is not a substitute for semantic typechecking.
- A full local `npm ci` could not complete in this runtime. The offline npm cache is missing `zod-validation-error@4.0.2`, and registry installation did not complete. Consequently, this environment cannot claim a successful full `npm run build`, Prisma client generation, or integration test run.
- The next verification must be a fresh Vercel Preview build after the corrected source is pushed. Do not promote to Production until the new deployment is READY and runtime/database checks pass.
