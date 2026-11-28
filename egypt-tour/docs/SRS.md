# Egypt Tour — Software Requirements v2.2 Prototype

## Purpose

A multi-agency tourism marketplace. Tourists find approved guides and request trips; independent Egyptian agencies manage guides, schedules, tours, staff, documents and incoming bookings; a Super Admin approves businesses and guides and supervises platform activity. Release 1 is a responsive website. Payments, Android and other later-release features are excluded.

## Roles and access

- Every public signup is a tourist (`USER`). A registered person can be an `OWNER` in one agency and `STAFF` in another.
- Only the seed script creates `SUPER_ADMIN`. Public registration never accepts a role field.
- Owners manage agency profile and members; staff manage the agency's guides, schedules, tours and booking requests.
- Agency requests are scoped by the authenticated user's membership. A tenant cannot read or mutate another agency's private records.
- Super Admin can approve/reject/suspend agencies and guides, suspend users, view all platform records, intervene in bookings and read the audit log.

## Public website

Show destinations and only guides/tours whose agency is approved and active; guides must also be approved. Support guide search by city and language, tour filtering by city, and public destination/guide/tour detail pages.

## Booking rules

- Every booking requires one guide; a tour is optional. The guide, agency and optional tour must belong to the same agency (composite database foreign keys and server validation).
- A request is created as `PENDING_AGENCY` and goes directly to the guide's agency. Agency staff/owner or Super Admin may confirm/reject. No `PENDING_REVIEW` state or review setting exists.
- Confirmed bookings can become `COMPLETED` after end date. A tourist may cancel `PENDING_AGENCY` or `CONFIRMED` bookings before start date. Super Admin can cancel at any time.
- Start and end dates are inclusive full days. Start cannot be in the past; end must be on or after start; group size is positive.
- A guide must work on every requested weekday, have no blocked date, and have no overlapping confirmed booking. Pending requests do not reserve dates. Confirmation rechecks availability in a serializable transaction; PostgreSQL `btree_gist` exclusion constraint is the final concurrency guard.
- Guide price is `pricePerDay * inclusiveDays`. Tour price is fixed for the whole booking. Group size does not multiply the tour price. Estimate is the sum; agency final price is required before confirmation. Prices are saved as Decimal snapshots.
- USD is the sole enabled currency. Unsupported currencies and negative values are rejected.

## Guide requests and suggestions

A request includes city, language, start/end dates, group size and interests. Backend matching includes only approved guides in approved agencies, with matching city/language, working every day, no blocked date and no confirmed overlap. Choosing a suggestion atomically creates its booking link; the selected guide and dates are revalidated.

## Accounts, files and security

Passwords use bcrypt. Login sessions use random opaque values in HttpOnly, SameSite cookies; only token hashes are stored in PostgreSQL. Email verification and reset tokens are random, hashed, expiring and one-use. Local development prints links to the server console.

Agency and guide files are private. Local storage is outside the static web root; upload allows PDF/JPG/PNG up to 5 MB, checks the extension, MIME type and file signature, and exposes only authorized download routes. Azure storage is deferred.

All API inputs are validated server-side with Zod. Administrative actions and booking decisions write to `AuditLog`. Secrets belong in environment variables; `.env` is ignored by Git.

## Prototype acceptance scope

The prototype aims to support registration/login, agency registration and review, guide creation and approval, tours, public browse/search, booking estimates and decisions, tourist cancellation, suggestions, tenant isolation, audit events, private files and persistent PostgreSQL storage. Automated unit checks cover date, availability and Decimal calculations; real PostgreSQL integration and concurrency checks remain dependent on a working local Docker engine.
