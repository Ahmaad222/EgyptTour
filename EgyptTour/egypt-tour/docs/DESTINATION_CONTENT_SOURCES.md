# Destination content research — Phase 2

Content in the destination brochures is written as general trip-planning guidance. Current opening hours, ticket prices, boat schedules, availability and supplier prices are intentionally not hard-coded because they can change and must be confirmed before travel.

## Aswan and Nile experiences

Primary official reference:
- Egyptian Tourism Authority / Ministry of Tourism and Antiquities, “Aswan & Abu Simbel”: https://www.experienceegypt.eg/en/City/9/aswan-abu-simbel

The Aswan brochure's discovery ideas follow the official guide's references to the Nile islands, Philae Temple and its boat access, Nubian culture and villages, the botanical garden, Elephantine Island, Lake Nasser / dahabiya journeys, and early-morning birdwatching around Elephantine.

Additional practical cross-checks used during research:
- Sound & Light Egypt, official Philae show page and its date-dependent timetable: https://www.soundandlight.show/en/show/philae-show
- Aswan boat journeys overview: https://nile.boats/felucca/aswan-nubian-village/
- Aswan day-trip coverage: https://www.nileempire.com/egypt/day-tours/aswan/

The site presents these as **curated ideas**, not bookable tours. An agency must publish its own live offer before it can be booked. Do not treat the demo prices in `src/data/destinations.ts` as live supplier quotations.

## Editorial safety rules

- Dendera and Abydos are separate destination records and pages.
- Aswan's boat activities are presented without fixed prices or guaranteed schedules.
- Abu Simbel is identified as a separate longer excursion south of Aswan.
- Practical instructions direct visitors to confirm tickets, opening arrangements and transport with official authorities or operators.
- The new site-specific generated image assets are labelled as AI-generated illustrations in `docs/IMAGE_ATTRIBUTION.md` and in the brochure UI.
