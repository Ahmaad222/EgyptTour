# Egypt Tour — Product Decision Register

This register separates approved decisions from recommendations and unresolved questions. Update it whenever the product owner approves a change.

## Approved

| ID | Decision | Date |
|---|---|---|
| PD-001 | Primary audience is international tourists visiting Egypt; domestic travellers are also supported. | 2026-11-28 |
| PD-002 | Initial regions are Cairo & Giza, Luxor, Aswan and the Red Sea. | 2026-11-28 |
| PD-003 | The first bilingual release supports English and Arabic. | 2026-11-28 |
| PD-004 | Standard private-tour booking uses full payment at checkout, followed by provider review; the provider has 24 hours to accept or reject. | 2026-11-29 |
| PD-005 | Platform revenue model includes commission from bookings. Exact rate and financial rules remain undecided. | 2026-11-28 |
| PD-006 | Every guide should have an independent account and dashboard. | 2026-11-28 |
| PD-007 | A redesign is allowed; the visual identity must clearly communicate Egyptian tourism. | 2026-11-28 |
| PD-008 | Providers include independent guides and tourism agencies; both can publish services under their own provider identity. | 2026-11-29 |
| PD-009 | All tours and Nile cruises offered on Egypt Tour are private experiences only; shared tours are excluded. | 2026-11-29 |
| PD-010 | Private tours support both per-person and per-group pricing, selected by the provider. | 2026-11-29 |
| PD-011 | English is the default locale; Arabic is available through a persistent language switch. | 2026-11-29 |
| PD-012 | Full payment is required for standard bookings; if a provider rejects or fails to respond within 24 hours, a full refund is initiated. | 2026-11-29 |
| PD-013 | Private mobility supports driver-only, driver-plus-guide and guide-as-driver services. Guides may list an approved personal vehicle as an optional add-on to a guide booking. Drivers and guides declare vehicle type and passenger/luggage capacity; only approved providers, vehicles and services are publicly bookable. | 2026-11-29 |

## Recommended implementation details

| ID | Recommendation | Why |
|---|---|---|
| REC-001 | Link each guide profile to a User account rather than creating a mutually exclusive GUIDE platform role. | Supports a person who is both a guide and a tourist. |
| REC-002 | Use provider-issued, expiring invitations to link agency-managed guides to their own accounts. | Preserves agency verification and ownership. |
| REC-003 | Keep provider-scoped permissions and immutable financial snapshots. | Prevents cross-provider access and historical commission changes. |
| REC-004 | Keep private car tours and airport/city transfers as dedicated service models, with vehicle, pickup, drop-off and passenger details. | Matches the reference marketplace while keeping private-only inventory. |
| REC-005 | Let guides publish a separate guide-as-driver vehicle add-on; keep its vehicle supplement separate from the guide's daily fee in the booking snapshot. | Makes the car optional and keeps guide-only pricing transparent. |
| REC-006 | Keep commission rules inactive until the owner approves the rate, calculation base, earning trigger and cancellation treatment; snapshot the selected rule on each confirmed booking. | Prevents unapproved financial terms from changing provider earnings or historical records. |

## Open questions

| ID | Question | Needed before |
|---|---|---|
| OPEN-001 | Which payment gateway supports international cards and compliant provider settlement in Egypt? | Phase 8 |
| OPEN-002 | What is the platform commission percentage and calculation base? | Phase 8 |
| OPEN-003 | What are the cancellation/refund rules after a provider accepts a booking? | Phase 8 |
| OPEN-004 | What is the provider payout schedule and settlement method? | Phase 8 |
| OPEN-005 | What is the custom-trip offer validity period? | Phase 7 |
| OPEN-006 | How long should a checkout availability hold last? | Phase 7 |
| OPEN-007 | Can one guide work with multiple agencies, or only one at a time? | Phase 6 |
| OPEN-008 | Confirm final launch vehicle classes, route coverage, and whether child seats/accessibility options are required. The initial implementation supports sedan, SUV, van, minibus, bus and luxury vehicle categories. | Cars & Transfers acceptance |
| OPEN-009 | Which driver licence, vehicle registration, insurance and inspection documents must be collected and verified before approval? | Provider compliance / launch |
| OPEN-010 | Should a driver account be linked to a separate individual driver login when the driver is employed by an agency? | Phase 6 provider operations |
