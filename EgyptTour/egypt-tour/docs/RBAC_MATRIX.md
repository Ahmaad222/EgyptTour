# Role and tenant permission matrix

Updated 2026-11-27. The policy below reflects the active API implementation and the approved project rules. Every state-changing browser-cookie route requires same-origin validation; private routes also resolve a live, active database session. “Agency member” means a membership in the exact `agencyId` from the request/record, never a membership selected from a global first result.

## Roles

| Role | Meaning |
| --- | --- |
| Public visitor | No authenticated session. Can browse public listings only. |
| Tourist | `USER` session with no verified email. Read-only session; protected business mutations require verification. |
| Verified Tourist | Active, verified `USER`. Owns personal bookings, suggestions and favorites. |
| Agency Owner | Verified `USER` with `OWNER` membership for a specific agency. |
| Agency Staff | Verified `USER` with `STAFF` membership for a specific agency. |
| Super Admin | Seed-created `SUPER_ADMIN`; global platform administration. |

A person can hold multiple memberships and still act as a Tourist. Permission is resolved per operation and per target agency; PlatformRole and AgencyMemberRole are not merged.

## API permission matrix

| API operation | Allowed | Denied / tenant rule | Browser/API evidence |
| --- | --- | --- | --- |
| `GET /api/destinations`, `GET /api/guides`, `GET /api/tours` | Public visitors and all signed-in roles; only active public content is returned. | No private agency data is exposed from these listing routes. | E2E public guide/tour search and local `/api/destinations` HTTP 200. |
| `GET /api/auth/me` | Public; returns `user: null` without a live session. | Inactive, expired, deleted or reset-revoked sessions resolve to no user. | Auth integration tests; E2E session revocation/suspension checks. |
| `POST /api/auth/register` | Public; always creates PlatformRole `USER`. | Client-supplied `platformRole: SUPER_ADMIN` is stripped; Super Admin is seed-only. | E2E role-escalation request returns 201 and database role remains `USER`. |
| `POST /api/agencies/register` | Public registration; creates a pending Agency and its Owner membership after verification. | It cannot select a PlatformRole. Agency mutations are blocked until verification. | E2E agency registration/verification and admin approval. |
| `GET /api/agency?agencyId=…` | Verified member of that agency; Super Admin may inspect globally. | Tourist or non-member gets 403. A user’s other membership does not grant access. | Owner A/Staff B workspace reads; Tourist and cross-tenant Owner/Staff reads denied. |
| `PATCH /api/agency` | Agency Owner for the submitted agency; Super Admin. | Staff, Tourist and another agency’s Owner get 403. No DELETE handler exists (405). | Owner A update succeeds; Tourist and Staff B/Owner B cross-tenant attempts fail. |
| `POST /api/agency/members` | Agency Owner; added users become `STAFF`. | Staff, Tourist and non-member Owner/Super Admin get 403. Request body cannot promote a new Owner. | Owner add with `role: OWNER` returns a `STAFF` membership; Staff/Tourist/Admin/cross-tenant denials tested. |
| `DELETE /api/agency/members` | Agency Owner may remove a target `STAFF` from that same agency, not themselves or an Owner. | Staff, Tourist and a different agency’s Owner get 403. | Owner remove/re-add; Tourist, Staff and cross-tenant Owner denials. |
| `POST /api/guides?agencyId=…` | Owner or Staff of that agency; Super Admin. | Tourist and non-member Owner/Staff get 403. | Owner A and Staff B create; Tourist, Staff A→B and Owner B→A attempts fail. |
| `PATCH /api/guides/[id]`, `PUT /api/guides/[id]/availability` | Owner or Staff of the guide’s agency; Super Admin. | Tourist or non-member tenant gets 403. No guide DELETE handler exists (405). | Owner A and Staff B update profile/schedule; Tourist and cross-tenant Owner/Staff denials. |
| `POST /api/tours`, `PATCH /api/tours/[id]` | Owner or Staff of the target agency; Super Admin. | Tourist and non-member tenant get 403. No tour DELETE handler exists (405). | Owner A and Staff B create/update; Tourist, Owner B→A and Staff A→B attempts fail. |
| `GET /api/bookings` | Verified Tourist sees their own bookings; members see their own tourist bookings plus bookings in their agencies; Super Admin sees platform bookings. | A requested agency outside the caller’s memberships gets 403; tourists do not see another Tourist’s booking. | E2E inserts a second Tourist’s pending booking and verifies it is absent from the first Tourist’s list; Staff/Owner workspace and Admin views checked. |
| `POST /api/bookings` | Any active, verified `USER`, including a user who also has agency memberships. | Public visitor gets 401; unverified Tourist gets 400. Guide/tour eligibility is checked server-side. | E2E creates actual Tourist bookings, rejects the unverified attempt and exercises the cross-role agency membership user. |
| `PATCH /api/bookings/[id]` | Owning Tourist may cancel an eligible booking before start; agency Owner/Staff may confirm/reject/complete for their agency; Super Admin may intervene. | Tourist cannot confirm; non-member tenant cannot act. No DELETE handler exists (405). | Owner A and Staff B confirmation, Tourist confirmation denial/cancellation, cross-tenant Owner denial, Super Admin cancellation. |
| `POST /api/documents`, `GET /api/documents/[id]` | Member of the document’s agency; Super Admin. | Anonymous gets 401; Tourist/non-member tenant gets 403. No DELETE handler exists (405). | Successful upload/download for Owner; download for Staff and Super Admin; unauthorized read/upload, guessed ID and cross-tenant attempts denied. |
| `GET /api/suggestions` | Active, verified session sees only requests owned by that user. | Another Tourist’s requests are not returned. | Tourist sees their four requests; independent Owner B sees none. |
| `POST /api/suggestions` | Active, verified `USER`; request and resulting suggestions are owned by the caller. | Public visitor gets 401; unverified session is rejected. | E2E creates a real suggestion request through HTTP. |
| `POST /api/suggestions/[id]/choose` | Only the Tourist who owns the request. | Another signed-in user gets 404 to conceal request existence. Selection is atomic and one-use. | Non-owner 404; three concurrent HTTP races each produce one 201/one 409 and one linked booking. |
| `GET/POST/DELETE /api/favorites` | Active, verified session; each operation is scoped to that user’s own favorites. | Public gets 401; another user’s favorites are not returned or altered. | Tourist add/list/remove; a separate verified user sees an empty list. |
| `GET /api/admin`, `PATCH /api/admin/[kind]/[id]` | Super Admin only. Supports global review, agency/guide decisions, user suspension and audit visibility. | Public gets 401; Tourist, Owner and Staff get 403. | Public/Tourist/Owner/Staff denials; Admin approves/rejects agency, approves/suspends guide, suspends/restores user, inspects audit and intervenes in booking. |

## Membership policy

The SRS assigns agency membership administration to Agency Owners. No Super Admin membership CRUD is specified, so the API denies platform administrators on the Owner-only membership route. Staff cannot add, remove, or promote an Owner. This preserves the documented policy rather than introducing a new one.

## Verification boundary

The Playwright test uses real browser pages, real cookie sessions, direct HTTP requests and PostgreSQL records in the guarded `egypt_tour_test` database. Cross-tenant probes bypass the UI. Entity deletion is not implemented for Agencies, Guides, Tours, Bookings or Documents; their DELETE probes return 405 and do not mutate records. See [TEST_REPORT.md](TEST_REPORT.md) and the runnable assertions in [core-workflow.spec.ts](../tests/e2e/core-workflow.spec.ts).
