# Phase 1 UI Refresh — Change Log

## Applied

- Replaced the oversized serif/editorial homepage hero with a clearer image-led hero, concise headline, two primary visitor actions, and an easy-to-find destination search surface.
- Reduced homepage repetition and reordered its main path around destinations, journeys, guides, and agency onboarding.
- Updated navigation, buttons, cards, headings, backgrounds, spacing, borders, and shadows to a cleaner contemporary system sans-serif design.
- Rebuilt destination cards to use the best-matching local image, with a neutral fallback for unknown places.
- Reworked guide cards to use initials instead of displaying a destination photograph as if it were the guide's portrait.
- Updated tour cards to use location-aware images and simplified the fixed-price information hierarchy.
- Added local WebP variants and documented image licenses/AI-generated imagery in `docs/IMAGE_ATTRIBUTION.md`.
- Improved responsive rules for desktop, tablet, and mobile while retaining the existing mobile menu component.
- Updated site metadata to better describe the actual marketplace.

## Protected behavior

No database schema, migrations, API routes/contracts, authentication, tenant isolation, authorization, booking calculation, date handling, guide suggestions, favorites, notifications, audit logging, or dashboard operations were intentionally changed.

Booking remains guide-required and tour-optional. The guide fee remains daily price multiplied by inclusive booking days; the tour amount remains a fixed per-booking price; and final price remains agency-set. Payment collection, commissions, reviews, chat, time slots, and mobile apps remain out of scope.

## Validation status

The archive was reviewed and edited directly. Runtime checks should be completed in a configured Node/PostgreSQL environment; this container did not include project `node_modules` or a running PostgreSQL service, so a full Next.js build, database-backed tests, and Playwright run were not independently completed here.
