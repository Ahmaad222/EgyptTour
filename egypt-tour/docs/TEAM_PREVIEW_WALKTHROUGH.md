# Egypt Tour — Team Preview Walkthrough

**Audience:** Product, design, operations and engineering reviewers.  
**Purpose:** A 10–15 minute guided review of the deployed protected Preview build.  
**Preview URL:** https://egypt-tour-stakeholder-preview-2026.vercel.app  
**Source:** `phase-3/preview-deployment` at `2c37782d8cf4b247e296f81cba995b31cf38ef97`.  
**Default locale:** English. Switch to Arabic at any point to review the RTL experience.

## Before the session

- Open [the protected Vercel Preview](https://egypt-tour-stakeholder-preview-2026.vercel.app) while signed into the Vercel team. Vercel Authentication is enabled for Preview deployments.
- Confirm `/api/health` returns HTTP 200 with `database: ok`.
- Use only the fictional Preview demo accounts below; do not enter real traveller, agency or payment data.
- The Preview demo password is the value of `SEED_DEMO_PASSWORD`. The project owner should share it with the team through a private channel. It is intentionally not committed to this repository.
- Do not use or share the Super Admin account during a stakeholder demo.

## Demo accounts

| Persona | Email | Notes |
|---|---|---|
| Tourist | `emma@tourist.local` | Verified fictional traveller account |
| Agency Owner — Luxor | `owner@nilehorizon.local` | Owns Nile Horizon Tours |
| Agency Owner — Cairo | `owner@pharaohspath.local` | Owns Pharaoh’s Path |
| Agency Owner — Aswan | `owner@nubiangate.local` | Owns Nubian Gate Travel |
| Agency Staff | `staff@nilehorizon.local` | Staff member of Nile Horizon Tours |

All accounts use the protected Preview-only `SEED_DEMO_PASSWORD`. Never reuse this secret in Production.

## Suggested walkthrough

### 1. Public discovery — 2 minutes

1. Open the homepage in a fresh browser. It should load in English.
2. Show the three discovery paths: Destinations, Journeys and Local guides.
3. Open a destination brochure and point out that editorial planning guidance is separate from currently listed agency inventory.
4. Open the Journeys and Local guides catalogues. Try the destination and language filters.
5. Resize to a mobile viewport and open/close the mobile navigation.

### 2. Journey and guide detail — 2 minutes

1. Open a journey detail page and show the agency and eligible guide selection.
2. Explain the two price components: the guide fee is per requested day; the selected journey fee is fixed once per booking.
3. Open a guide profile and review the language, experience, working area and daily fee.
4. Point out the request-first explanation before submitting.

### 3. Tourist workspace — 2 minutes

1. Sign in as `emma@tourist.local`.
2. Review the account summary, saved guides, bookings and guide-suggestion request area.
3. Switch to Arabic. Confirm the dashboard labels translate and the document direction becomes RTL.
4. Switch back to English before continuing if preferred.

### 4. Booking request and agency response — 3 minutes

1. From a guide profile, submit a request with fictional dates, group size and notes.
2. Return to the tourist dashboard and show the request as pending agency review.
3. Sign out and sign in as `owner@nilehorizon.local`.
4. Open the Agency workspace and incoming booking requests.
5. Review the request. Confirm with a final price or reject with a reason.
6. Return to the tourist account and show the updated response state.

**Important:** A submitted request is not a confirmed booking, does not reserve the dates and does not collect payment. The agency reviews the request and sets the final price when confirming.

### 5. Agency operations — 2 minutes

1. Review the agency overview and status.
2. Show guides and availability, agency journeys, team membership and booking requests.
3. Explain that Owner-only team and agency controls are not available to Staff.
4. Switch the agency dashboard to Arabic and inspect its RTL layout.

## Current Preview boundaries

These are intentionally not presented as complete product features:

- No online payment collection, commission ledger, agency payout, refund or no-show workflow.
- No independent guide login/dashboard yet; guide profiles are currently managed by the agency.
- No reviews or public ratings.
- Private document upload/download is disabled on Vercel until persistent private object storage is configured.
- The Preview uses fictional seed records only. It is not production data and must not receive real customer information.
- External email delivery is not configured as part of this preview; use the pre-verified demo identities for the walkthrough.

## Reviewer checklist

- [ ] The English homepage clearly explains the Egypt Tour offer.
- [ ] The public navigation and catalogue filters are easy to understand.
- [ ] Destination brochure content is clearly distinguished from live listings.
- [ ] Tour and guide price bases are understandable.
- [ ] The request-first booking state is unambiguous.
- [ ] The tourist can find their booking and suggestions.
- [ ] The agency can review and respond to its own requests.
- [ ] Staff cannot access Owner-only operations.
- [ ] Arabic content and true RTL direction remain readable.
- [ ] Mobile navigation, cards, forms and dashboard tables are usable.
- [ ] Any content gaps, confusing terms or workflow issues are recorded with a screen and route.

## Feedback format

For each finding, record:

1. Page/route and locale.
2. Screen size/device.
3. What the reviewer expected.
4. What actually happened.
5. Severity: blocker, major, minor or polish.
6. Screenshot or short reproduction steps.

**Demo exit criteria:** reviewers can understand the marketplace, explain the booking-request model, complete the tourist-to-agency request loop, and switch between English LTR and Arabic RTL without encountering broken navigation placeholders.
