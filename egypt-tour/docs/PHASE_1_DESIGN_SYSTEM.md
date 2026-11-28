# Phase 1 Design System — UI Refresh

## Design direction

The refreshed interface uses a contemporary travel marketplace style: clear hierarchy, fewer editorial flourishes, straightforward discovery actions, bright surfaces, and locally stored destination photography. It takes broad usability cues from established tour marketplaces without copying their brand, layout assets, or content.

## Tokens

- Primary green: `#145343`
- Deep green: `#103D32`
- Warm gold: `#D79A3D`
- Page background: `#F8FAF8`
- Surface: `#FFFFFF`
- Text: `#1C2925`
- Muted text: `#68756F`
- Border: `#E5EAE6`
- Soft green surface: `#EEF3EF`
- Typography: system sans-serif stack led by Inter when available; headings use the same sans stack for consistent legibility.
- Components: 9–17px control/card radii, restrained shadows, high-contrast buttons, visible focus rings, and consistent 44–48px interactive controls.

## Public page hierarchy

- Homepage: image-led hero, two clear entry points (journeys and guides), destination/language search, destination cards, local-agency journeys, guide cards, and an agency-partner CTA.
- Destinations: clear page heading, real destination image when mapped, and links to only currently listed guides and journeys.
- Tours: city filter, count, concise comparison cards, and fixed tour price clearly marked as a booking-level amount.
- Guides: city/language filters and profile cards with initials, agency, experience, languages, and daily rate. No invented guide photography, ratings, or response-time claims.
- Details: destination/tour context, concise facts, guide selection, and the current booking request workflow.
- Authentication: shared clean form language with readable labels and consistent validation states.
- Dashboard: existing workflows remain in place; visual hierarchy, cards, controls, tables, and small-screen layouts use the refreshed tokens.

## Imagery

- Locally stored WebP assets are used for the known destinations. Asset credits and licenses are in `docs/IMAGE_ATTRIBUTION.md`.
- Image selection checks the destination/tour name before broad city fallback. Unknown places use a neutral placeholder to avoid misleading mismatched images.
- The Giza hero image is an AI-generated illustrative visual, documented as such. Real guide portraits are not available as public assets in the current data model; guide cards therefore use initials.

## Responsive behavior

- Desktop: centered content, full navigation, multi-column grids, and a floating search surface below the hero.
- Tablet: reduced navigation spacing, compact search, two-column cards, and stacked detail panels where needed.
- Mobile: collapsible navigation, full-width search controls, one-column cards, stacked forms, and horizontally scrollable dashboard tabs/tables where needed.
- Reduced-motion users retain the existing `prefers-reduced-motion` behavior.
