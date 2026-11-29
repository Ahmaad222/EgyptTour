# Egypt Tour prototype decisions

## Approved booking rules

- A booking always references exactly one approved guide. Its tour is optional and, when present, belongs to the same agency as both the guide and booking.
- Dates are whole calendar days, inclusive at both ends. Past dates and end dates before start dates are rejected; group size must be at least one.
- Every requested date must be a guide working weekday, not blocked, and free of a confirmed booking. Pending requests do not reserve dates. Availability is rechecked during confirmation.
- New bookings go directly to the guide's agency as `PENDING_AGENCY`. An agency member or Super Admin may confirm/reject. Reject requires a reason; confirmation requires a final price.
- Tourist cancellation is allowed for pending or confirmed bookings only before the start date. Super Admin can cancel at any time with an optional reason.
- Guide fee is daily rate multiplied by inclusive days. A selected tour is a fixed per-booking amount, not per person. Estimate is guide fee plus tour price. The agency sets the final USD amount before confirmation.
- Prices are PostgreSQL `NUMERIC`/Prisma Decimal snapshots. The browser never submits a trusted price. Only USD is accepted in this prototype.

## Guide suggestions

Suggestions use deterministic database filtering only. A guide is eligible when its status and agency status are both approved, city and language arrays include the request values, each date is a working day, no date is blocked, and there is no overlapping confirmed booking. The selected suggestion is uniquely related to the resulting booking. Matching is rechecked when the booking is created.

## Roles and tenant isolation

- Public sign-up always creates a `USER`, which can act as a tourist.
- Agency registration creates a pending agency and an `OWNER` membership. Staff must already have a user account and can be added by the owner. One person can belong to several agencies.
- Agency records are tenant-scoped by membership checks on each private API request. The database composite foreign keys enforce guide/agency and optional tour/agency agreement for bookings.
- Super Admin accounts are created only by the seed. Administrative writes and booking decisions are recorded in `AuditLog`.

## Prototype assumptions

- No time slots; requests represent full dates.
- A cruise's seeded `durationDays` is informational. The tourist chooses its start and end dates; the prototype does not automatically change their range.
- Rejected booking requests do not reserve dates and cannot be reopened; a new request is created instead.
- Agency document upload is available to agency members; guide CV upload is available to the guide's agency members. Files are private on the local app server, PDF/JPG/PNG only, 5 MB maximum.
- Email verification and reset messages are previewed in the development console; there is no external mail provider.
- JWT-style self-contained cookies are not used. Sessions are random opaque tokens with SHA-256 hashes in PostgreSQL.
- Currency conversion, payments, commissions, chat, reviews, Android, advanced maps, Azure and cloud CI/CD remain deferred.
