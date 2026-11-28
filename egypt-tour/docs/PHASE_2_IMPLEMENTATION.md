# Egypt Tour v2.4.0 — Destination Brochures & UI/UX Refresh

## Included

### Destination discovery
- Destination index is grouped by region and has a featured destination entry point.
- Destination cards open the destination's own brochure page.
- Added an `Aswan & the Nile` destination record.
- Split the previous `Dendera & Abydos` combined record into `Dendera Temple` and `Abydos Temple`.
- The seed removes only the old `dendera-abydos` destination row as part of that catalogue split; it does not delete users, agencies, guides, tours or bookings.

### Destination brochures
- Each destination record resolves to a brochure with an overview, highlights, best-time guidance, suggested visit length, practical tips and related destinations.
- Photo galleries support thumbnail opening, next/previous navigation and keyboard Escape / arrow controls.
- `Print / Save as PDF` opens the browser print dialog. Choose “Save as PDF” in the browser to create a printable brochure; the app does not store generated PDF files.
- Where approved agency data exists, the brochure also links to local guides and current agency-listed journeys.

### Aswan Nile experiences
- Added eight curated experiences: felucca sailing, Philae boat visit, Nubian village boat visit, Elephantine / Botanical Garden island outing, Philae Sound & Light, Aswan-to-Luxor Nile cruise, dahabiya / Lake Nasser sailing, and early-morning birdwatching.
- These are informational discovery cards, not fake supplier inventory. No fixed price or guaranteed schedule is shown. A visitor is directed to the approved agency listings for actual offers.
- Research references are listed in `docs/DESTINATION_CONTENT_SOURCES.md`; the official Egypt Tourism Authority Aswan guide is also linked in the page.

### Image matching
- Corrected the matcher so the Luxor Temple photo is no longer used for Karnak, Valley of the Kings, Hatshepsut, Edfu, Kom Ombo, Dendera or Abydos.
- Added six separate local WebP illustrations for Valley of the Kings, Karnak, Hatshepsut, Edfu, Kom Ombo and Dendera.
- The matcher returns a neutral designed fallback when it has no suitable image rather than falsely labelling an unrelated photo as a landmark.
- All six new assets are AI-generated illustrations, explicitly disclosed in the brochure and image-attribution documentation. They are not historical documentary photographs.
- The first v2.4.0 handoff still had six destinations without site-specific visuals. Those six gaps were filled in v2.4.1 with separate AI-generated editorial illustrations, clearly marked as illustrations. Replacing them with rights-cleared documentary photographs remains a future content-quality improvement.

### Internal UX
- Improved the Dashboard workspace introduction and account shortcuts.
- Added agency quick links to public guide, tour and destination directories.
- Clarified that guide profiles are agency-managed in this release; no separate guide login or dashboard was introduced.
- Replaced native `window.prompt()` booking decisions with inline accessible final-price and rejection-reason forms.
- Added clearer booking state pills, empty states and table record counts.

## Data refresh required

After updating the code, run the normal local setup / seed against the intended development database:

```powershell
npm ci
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

The seed requires `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in the environment. Review the target database and take a backup before running a seed against any non-development database.

## QA status in this handoff environment

- Passed: TypeScript / TSX syntax transpilation for all 75 source files (no syntax diagnostics).
- Added: `src/lib/place-imagery.test.ts` to check six unique site mappings and guard against unrelated city-photo fallback.
- Not run: full TypeScript typecheck, Vitest, ESLint, Prisma validation / generation, Next production build and Playwright. The uploaded ZIP did not contain `node_modules`; package installation was attempted but the runtime could not resolve the configured npm registry (DNS `EAI_AGAIN`), leaving the dependency tree incomplete. Re-run the full project QA on a machine with npm registry access before deployment.


## v2.4.1 — Image coverage correction

- Added six local WebP visuals for the six destinations that previously displayed “Image coming soon”: Grand Egyptian Museum, Khan el-Khalili, Saqqara & Memphis, Philae Temple, Nubian Village and Abydos Temple.
- Added site-specific images to the matching destination brochure galleries; galleries that previously had no image now render the destination visual.
- Added itinerary-aware tour image matching so seeded agency tour cards use a relevant landmark or region visual instead of falling back because the tour title is not itself a monument name.
- All 16 seeded destinations resolve to 16 distinct local images. All 13 seed tours resolve to an available local image.
- Preserved the rule that an unknown destination landmark must not inherit an unrelated city photograph.
- Added automated tests for complete destination coverage, unique destination image mapping and tour image coverage.
- In this handoff environment, the matching audit and TypeScript syntax transpilation passed. Full npm-based Vitest / ESLint / production-build checks remain blocked because npm dependency installation cannot complete while the registry host is not resolving.
