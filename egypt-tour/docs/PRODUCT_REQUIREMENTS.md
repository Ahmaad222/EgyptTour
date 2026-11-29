# Egypt Tour — Product Requirements

**Status:** Product direction approved; detailed workflow policies remain open where marked.  
**Owner:** Egypt Tour product owner.  
**Baseline:** Existing v2.4.1 prototype; see `PROJECT_BASELINE.md`.

## 1. Product vision

Egypt Tour is a bilingual tourism marketplace that helps visitors discover and request trusted Egyptian tours, experiences and local guides. The primary audience is international travellers planning a visit to Egypt from abroad. Domestic travellers already in Egypt are also supported.

The product should communicate the depth of Egyptian heritage and the quality of local hospitality through accurate destination content, professional guide profiles, clear booking information and a polished, accessible experience.

## 2. Approved product decisions

| Topic | Approved decision |
|---|---|
| Primary audience | International tourists travelling to Egypt |
| Secondary audience | Domestic travellers and people already in Egypt |
| Initial geographic scope | Cairo & Giza, Luxor, Aswan and the Red Sea |
| Initial languages | English and Arabic |
| Booking model | Private-tour checkout requires full payment; the provider then has 24 hours to accept or reject |
| Revenue model | Platform earns commission from bookings |
| Provider model | Independent guides and tourism agencies can both publish and manage services |
| Guide experience | Every guide should have an independent account and their own dashboard |
| Tour inventory | Private tours and private Nile cruises only; no shared tours |
| Tour pricing | Providers choose per-person or per-group pricing |
| Provider response | 24 hours after successful payment |
| Refund trigger | Provider rejection or no response within 24 hours initiates a full refund |
| Brand / UI | Redesign is allowed; the identity must clearly express Egyptian tourism |

## 3. Audience and personas

### 3.1 International traveller — primary

- May be researching Egypt before arriving.
- Needs clear English content, trustworthy supplier information and understandable prices.
- Needs to compare destinations, tours, languages, guide experience, duration and inclusions.
- May need help understanding what is included, how the booking request works and when payment is due.

### 3.2 Domestic traveller — secondary

- May be browsing from inside Egypt.
- Needs Arabic and English support, relevant local destination options and a simple request process.
- Should use the same verified listings and booking safeguards.

### 3.3 Agency owner / staff

- Manages the agency profile and its public offerings.
- Adds and manages guides, tours, schedules and incoming booking requests.
- Reviews requests and communicates the agency's decision and final price under the current request-first workflow.
- Needs visibility into its own agency's operations only.

### 3.4 Independent guide

- Has a personal login linked to an approved guide profile and its agency.
- Needs a private dashboard to view and manage permitted profile and availability information.
- Needs visibility into bookings assigned to them, subject to the final permissions policy.
- Must not see another guide's private data or another agency's records.

### 3.5 Super Admin

- Reviews and supervises platform activity.
- Manages agencies, guides, users, content, bookings, financial records and disputes as those modules are introduced.
- All sensitive administrative actions must be auditable.

## 4. Initial geographic catalogue

The first public launch should focus on four regions:

1. **Cairo & Giza** — major heritage sites, museums, historic Cairo and nearby experiences.
2. **Luxor** — East Bank, West Bank and surrounding archaeological sites.
3. **Aswan** — Nile, islands, Nubian culture and nearby monuments.
4. **Red Sea** — coastal and marine experiences.

The exact Red Sea city/area rollout (for example, Hurghada, Sharm El Sheikh and Marsa Alam) must be confirmed before content production. The existing `Upper Egypt` and `Nile cruises` catalogue entries should not be deleted automatically; they should be reviewed and mapped into the new region/category structure.

## 5. Languages and localization

- English and Arabic are required from the start of the redesigned experience.
- Arabic must use proper RTL layout, not only translated labels.
- English must remain LTR.
- Language selection should persist across visits and be available in the main navigation.
- Public content (destination names, descriptions, brochure copy, tour details, guide-facing labels and SEO metadata) needs translated fields or a structured translation model.
- Form validation, status messages, notifications, email templates and dashboard navigation must also be localized.
- **Proposed default:** English, because international inbound travellers are the primary audience. This default can be changed by the product owner.

## 6. Roles and access model

The target product has the following capabilities:

| Capability | Access context |
|---|---|
| Public visitor | Browse published destinations, approved guides and active tours |
| Tourist | Manage own profile, favourites, booking requests and own booking history |
| Agency Owner | Manage one or more agency workspaces, members, offerings and agency booking requests |
| Agency Staff | Perform explicitly granted agency operations |
| Guide | Access only the linked guide profile, own availability and assigned bookings allowed by policy |
| Super Admin | Global platform administration with audited actions |

A person may have more than one capability (for example, a guide may also book as a tourist). Avoid forcing a user into a single mutually exclusive platform role. The preferred architecture is to link a guide profile to a user account and resolve guide permissions from that explicit relationship, while retaining platform roles for platform-wide privileges. This is an architecture recommendation, not yet a schema migration.

## 7. Core user journeys

### 7.1 Tourist discovery and booking request

1. Select English or Arabic.
2. Discover a destination or search by region, date, group size and language.
3. Open a destination, tour or guide profile.
4. Review itinerary, duration, inclusions/exclusions, language, guide information, price basis and cancellation terms.
5. Sign in or create a tourist account when required.
6. Submit a booking request with the requested dates, group size and any special notes.
7. Track the request status and view the agency's response.
8. Receive the final booking instructions according to the payment policy approved in a later financial phase.
9. After the trip, become eligible to submit a verified review when the review system is released.

### 7.2 Agency workflow

1. Register the agency and submit required business documents.
2. Complete verification and receive approval.
3. Set up the agency profile and staff access.
4. Create or manage tours and guide profiles.
5. Invite/link guides to their own accounts.
6. Maintain guide availability and tour information.
7. Receive booking requests for the agency.
8. Confirm or reject requests and provide the final price under the current policy.
9. Track confirmed, completed and cancelled bookings.
10. Review commission and financial statements when the financial module is released.

### 7.3 Guide workflow

1. Receive an invitation or approved account-linking flow from the agency (invite-only is the recommended initial approach; final decision pending).
2. Activate the account and verify email.
3. Access a private guide dashboard.
4. View their own public profile and request permitted corrections.
5. Manage working days and blocked dates if that permission is approved.
6. View bookings assigned to them and relevant itinerary/traveller details.
7. Receive updates when the agency changes a booking.

### 7.4 Super Admin workflow

1. Review and approve agencies and guides.
2. Moderate listings and destination content.
3. Monitor booking and account activity.
4. Resolve support cases and disputes.
5. Inspect payment, commission and payout records when available.
6. Review the audit log for sensitive actions.

## 8. Booking policy

- All listed tours and Nile cruises are private experiences for one traveller party; shared-seat inventory is not supported.
- Standard booking requires full payment at checkout.
- Payment success creates a PAID_PENDING_PROVIDER booking; it does not by itself mean the experience is confirmed.
- The provider has 24 hours from successful payment to accept or reject.
- Acceptance moves the booking to CONFIRMED.
- Rejection or timeout initiates a full refund.
- Per-person pricing is multiplied by party size; per-group pricing is charged once for the private party, subject to maximum capacity.
- The booking must preserve an immutable price, currency, provider, assigned guide and pricing-model snapshot.
- Custom multi-day requests remain quote-first: the tourist compares provider offers, selects one, then proceeds to full payment.
- The current prototype request-first flow is transitional and must not be represented as the final approved booking experience.
- The future booking state model must be implemented with transactional availability rechecks, idempotent payment handling and auditable transitions.

## 8A. Marketplace service categories

The reference marketplace includes Guides, Tours, Cars and Transfers. Egypt Tour will support the following product families:

- **Guides:** independent guide profiles and agency-managed guide teams.
- **Private Tours:** private day tours and multi-day experiences, including private Nile cruises.
- **Cars:** private car tours with driver-only, driver-and-guide, or driving-guide service configurations where legally and operationally supported.
- **Transfers:** private airport and point-to-point transfers with pickup/drop-off, date/time, passenger count, luggage and vehicle-class details.

Cars and Transfers are implemented as dedicated service models rather than being forced into the Tour table. The current feature branch supports driver-only, driver-and-guide, and guide-as-driver services; vehicle class/capacity; airport, hotel, city and intercity service types; and private booking requests with pickup/drop-off and optional flight details. Public availability is gated by provider, driver/guide, vehicle and service approval. Payment collection, the 24-hour paid-booking response SLA, refunds and payouts remain in the financial/booking phases.

## 9. Revenue model

- Approved: the platform earns commission from bookings.
- Not yet specified: commission percentage, whether the base includes taxes/fees, when commission becomes earned, how cancellations/refunds affect commission, whether agencies pay by deduction or invoice, payout cadence, and any minimum fees.
- Commission rates must be configurable by the platform, not hardcoded in booking calculations.
- Each booking/transaction must preserve a financial snapshot so later commission-rule changes do not rewrite historical records.
- The financial module should eventually include a ledger for booking value, platform commission, agency net amount, adjustments, refunds and payouts.
- **Commission foundation implemented on the feature branch:** Super Admin can configure inactive-by-default percentage rules for tour/guide and transport bookings, optionally scoped by provider type. A booking-level snapshot is created when the provider confirms, and the configured trigger determines whether commission is earned immediately or after completion.
- The current snapshot calculation base is the final agreed booking price; taxes and separate platform fees are not yet itemized. This is not a final commercial approval.
- Cancellation voids an unearned commission and flags an earned commission for reversal review. Refunds, payment collection, settlement and payouts are not implemented.
- Custom-trip quotes snapshot the active tour commission as a provider-only estimate; accepted quotes still require checkout and booking conversion before entering the earned commission ledger.

## 10. Brand and experience direction

The redesign should feel like contemporary Egyptian hospitality rather than a generic travel template.

Recommended visual direction:

- A deep Nile green as the primary anchor.
- Warm limestone, ivory and desert-sand neutrals for calm reading surfaces.
- Restrained antique-gold / brass accents for premium details.
- Optional Mediterranean / Red Sea blue accents for coastal content.
- Authentic, rights-cleared photography of destinations, people, landscapes and experiences.
- Editorial layouts that give destination photography and practical information room to breathe.
- A modern Arabic typeface paired with a highly legible Latin typeface.
- Avoid overusing generic pyramid icons, pseudo-hieroglyphics or decorative motifs that reduce readability.

The current green / gold / ivory palette can inform the redesign, but the component system, typography, layout, mobile navigation, forms, dashboards and RTL rules should be rebuilt consistently.

## 11. Initial product scope

### Required for the first commercial-ready release

- Bilingual public website and locale-aware navigation.
- Destination discovery for the four initial regions.
- Guide and tour directories with approved/public listing rules.
- Tourist authentication and profile management.
- Agency registration, approval and workspace.
- Independent guide account and dashboard.
- Request-first booking workflow and availability safeguards.
- Super Admin review and operational controls.
- Commission rules and financial records designed and implemented before money is collected through the platform.
- Production-grade email, file storage, rate limiting, backups, monitoring and deployment.
- Terms, privacy and cancellation information appropriate to the operating business.

### Later expansion

- Online payment collection, refunds and automated agency payouts (subject to payment-provider and legal/business decisions).
- Chat, support tickets and verified reviews.
- Advanced time slots, capacity inventory and calendar integrations.
- More Egyptian destinations and additional languages/currencies.
- Native mobile apps and AI-assisted discovery after the web marketplace is stable.

## 12. Open decisions to resolve before the affected implementation

| Decision | Recommended starting point | Needed by |
|---|---|---|
| Default language | English, with visible Arabic switch | UX / i18n design |
| Red Sea sub-destinations | Confirm first launch cities/areas | Content and catalogue build |
| Guide onboarding | Agency sends a secure invitation to the guide's email | Guide account schema/API |
| Guide permissions | Guide sees own schedule and assigned bookings; agency controls booking decisions and commercial terms | RBAC/schema/API |
| Guide schedule editing | Guide may edit availability; agency can review/override | Guide dashboard |
| Commission rate and base | Configurable percentage; exact rate/base pending | Financial schema |
| Commission trigger | Define when commission is earned and reversed | Financial schema |
| Payment collection | Decide whether payment is in-app, deposit/full, or offline after request approval | Payment integration |
| Currency support | Existing prototype is USD-only; confirm USD/EGP and other currencies before payment release | Financial phase |
| Cancellation/refund policy | Business/legal policy required | Booking/payment phases |
| Review eligibility | Recommend verified completed bookings only | Trust phase |

## 13. Product success measures

Initial measurable indicators should include:

- Visitor-to-booking-request conversion.
- Booking request-to-agency-response time.
- Agency response and confirmation rates.
- Guide profile completeness and guide availability accuracy.
- Tour listing completeness.
- Cancellation and no-show rates once measurable.
- Repeat booking rate.
- Commission revenue and agency net earnings after the financial module is active.
- Support/dispute rate.
- Mobile performance and accessibility compliance.
