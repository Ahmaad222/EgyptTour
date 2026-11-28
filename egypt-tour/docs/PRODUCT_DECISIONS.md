# Egypt Tour — Product Decision Register

This register separates approved decisions from recommendations and unresolved questions. Update it whenever the product owner approves a change.

## Approved

| ID | Decision | Date |
|---|---|---|
| PD-001 | Primary audience is international tourists visiting Egypt; domestic travellers are also supported. | 2026-11-28 |
| PD-002 | Initial regions are Cairo & Giza, Luxor, Aswan and the Red Sea. | 2026-11-28 |
| PD-003 | The first bilingual release supports English and Arabic. | 2026-11-28 |
| PD-004 | Keep request-first booking with agency review for the initial release. | 2026-11-28 |
| PD-005 | Platform revenue model includes commission from bookings. Exact rate and financial rules remain undecided. | 2026-11-28 |
| PD-006 | Every guide should have an independent account and dashboard. | 2026-11-28 |
| PD-007 | A redesign is allowed; the visual identity must clearly communicate Egyptian tourism. | 2026-11-28 |\n| PD-008 | English is the default language. Visitors can switch to Arabic using a persistent language selector; Arabic pages use right-to-left layout. | 2026-11-28 |

## Recommended, awaiting approval

| ID | Recommendation | Why |
|---|---|---|
| REC-001 | Default new visitors to English, with a persistent Arabic language switch. | International travellers are the primary audience. |
| REC-002 | Link a `GuideProfile` to a `User` account instead of creating a mutually exclusive `GUIDE` platform role. | Supports a person who is both a guide and a tourist; preserves the current role/capability model. |
| REC-003 | Use agency-issued, expiring invitations to link a guide account to an agency-managed guide profile. | Keeps agency verification and ownership clear. |
| REC-004 | Initially let guides view their own assigned bookings and manage availability, while agencies retain booking decisions and commercial pricing. | Adds guide self-service without silently changing current booking authority. |
| REC-005 | Use configurable commission rules and immutable financial ledger snapshots. | Prevents future commission changes from rewriting historical booking economics. |

## Open questions

| ID | Question | Needed before |
|---|---|---|
| OPEN-001 | Which Red Sea areas launch first: Hurghada, Sharm El Sheikh, Marsa Alam, or others? | Catalogue/content implementation |
| OPEN-002 | Is English the default locale, or should locale be selected from browser preferences? | Localization implementation |
| OPEN-003 | Can guides edit their own profile, or only request changes from the agency? | Guide dashboard permissions |
| OPEN-004 | Can guides accept/decline assignments, or does the agency retain exclusive booking authority? | Booking workflow and RBAC |
| OPEN-005 | Should a guide be linked to one agency only, or can a guide work with multiple agencies? | Guide-account data model |
| OPEN-006 | What is the commission percentage and calculation base? | Financial schema |
| OPEN-007 | At what event is commission earned, and how do cancellation/refunds affect it? | Financial ledger |
| OPEN-008 | Will payment be collected online, offline after confirmation, as a deposit, or in full? | Payment integration |
| OPEN-009 | Which currencies must be supported at launch? The current prototype accepts USD only. | Financial design |
| OPEN-010 | What are the cancellation, refund and no-show policies? | Booking/payment implementation |
