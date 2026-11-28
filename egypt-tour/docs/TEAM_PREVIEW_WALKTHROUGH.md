# Egypt Tour — Team Preview Walkthrough

**Target duration:** 5–8 minutes.  
**Audience:** Product, design, engineering and agency stakeholders.  
**Environment:** Protected Vercel Preview only, with a dedicated preview database and fictional demo data.

## Before the meeting

- Confirm the Preview deployment is healthy at `/api/health`.
- Confirm the homepage shows approved demo destinations, active journeys and approved guides.
- Confirm Vercel Deployment Protection is enabled.
- Obtain the shared `SEED_DEMO_PASSWORD` privately from the project owner. Do not paste it into slides, source code or a public channel.
- Do not use production data or production credentials in the walkthrough.

## Suggested 5–8 minute walkthrough

### 1. Homepage and language (1 minute)

1. Open the homepage in a fresh browser; English should be selected by default.
2. Point out the three discovery paths: destinations, journeys and local guides.
3. Switch to Arabic. Confirm the whole page changes to RTL and the Arabic labels are readable.
4. Navigate to another page and return; the language choice should persist.
5. Switch back to English.

### 2. Destination discovery (1 minute)

1. Open Destinations.
2. Open Cairo & Giza, Luxor or Aswan.
3. Show the destination brochure, highlights, planning notes and related guides/journeys.
4. Explain that brochure planning suggestions are informational; they are not live bookable offers.

### 3. Journey and guide discovery (1–2 minutes)

1. Open Journeys and filter by destination.
2. Open a journey and show its agency, destination, duration and fixed tour fee.
3. Scroll to the guide choices and select a guide from the same agency.
4. Open the guide profile and point out languages, working area, experience and daily guide fee.

### 4. Request-first booking (1–2 minutes)

1. Sign in as the fictional tourist `emma@tourist.local` using the private preview demo password.
2. Submit a request with dates, group size and an optional journey.
3. Explain the two price components: guide fee per requested day and the optional fixed journey fee once per booking.
4. Show the pending request message in the tourist dashboard.
5. Emphasize that the request does not reserve dates and no payment is collected at submission.

### 5. Agency review (1–2 minutes)

1. Sign out and sign in as `owner@nilehorizon.local` using the same private preview demo password.
2. Open the agency booking requests area.
3. Review the request and show the agency response flow: confirm with a final price or reject with a reason.
4. Explain that the agency owns the final commercial response in the current product model.

## Demo account identities

These fictional accounts are created only when the protected Vercel Preview seed is explicitly enabled:

- Tourist: `emma@tourist.local`
- Agency Owner: `owner@nilehorizon.local`
- Other agency owners: `owner@pharaohspath.local`, `owner@nubiangate.local`
- Agency Staff: `staff@nilehorizon.local`

All demo accounts use the value stored in `SEED_DEMO_PASSWORD`. Share it privately and rotate it if it is exposed. The Super Admin account uses separate credentials and should not be used for the stakeholder walkthrough.

## What to call out as intentionally not live yet

- No payment is collected in the request flow.
- A pending request does not hold or reserve dates.
- The agency sets the final price when confirming.
- Private document upload/download is disabled on Vercel until persistent private object storage is implemented.
- Independent guide accounts, commission/payout ledger, reviews and a full notification centre are not part of this preview.
- Agency-authored catalogue names, bios and descriptions remain in the language supplied by the agency until approved Arabic content is added.

**Presentation tip:** Demonstrate the discovery and booking request journey, not unfinished admin or payment capabilities. The goal is to collect feedback on the product direction, clarity and usability before the next design/implementation phase.
