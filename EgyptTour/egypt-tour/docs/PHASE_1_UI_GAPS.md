# Phase 1 UI Gaps / Known Limitations

- Guide profile photographs are stored as private document assets and do not have a safe public image endpoint or public image field. Cards and profile identity therefore use initials; no stock photo is shown as a real person.
- Some destinations do not yet have a mapped local photograph. They show the neutral Egypt Tour image fallback until a verified, licensed image is added.
- The Giza hero visual is AI-generated and illustrative, not a documentary photograph.
- Destination and tour records do not contain image galleries, itinerary/day-by-day data, inclusions/exclusions, meeting points, or accessibility fields. The UI does not invent those sections.
- The current data model does not support customer ratings/reviews, response-time metrics, popularity ranking, or agency payout metrics. These are not displayed.
- The existing agency/admin dashboards retain their current operational layout and API workflows; Phase 1 changes their shared visual language and responsive treatment, not their information architecture.
- The application could not be fully built or exercised in this environment because project dependencies and a PostgreSQL runtime were not available. Run the documented checks in the project's configured development environment before merging/deploying.
