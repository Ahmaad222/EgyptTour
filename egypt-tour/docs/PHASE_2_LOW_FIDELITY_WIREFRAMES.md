# Egypt Tour — Phase 2 Low-Fidelity Wireframe Blueprint

**Status:** Draft v0.2 — structural concepts only; language policy approved; not usability-tested.  
**Related IA:** `PHASE_2_UX_INFORMATION_ARCHITECTURE.md`.  
**Purpose:** Translate the proposed sitemap and critical journeys into responsive screen structures before high-fidelity brand work.  
**Constraint:** Wireframes use only content and actions supported by the current baseline. The English-default/Arabic-switch selector is approved; the independent guide workspace remains a future concept pending permission decisions.

## 1. Public homepage\n\n**Language behavior:** English loads by default. The persistent EN / العربية control switches the current experience to Arabic and changes layout direction to RTL; the visitor preference is retained between visits.

### Desktop

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Egypt Tour     Destinations   Journeys   Local guides   EN | العربية  Log in │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  [Egypt destination image / editorial visual]                           │
│                                                                          │
│  EXPLORE EGYPT WITH LOCAL EXPERTS                                        │
│  Discover Egypt. Make it yours.                                          │
│  Short supporting sentence                                               │
│  [Explore journeys]  [Find a local guide]                                 │
│                                                                          │
├──────────────────────────────────────────────────────────────────────────┤
│ START PLANNING                                                           │
│ Where would you like to go?                                              │
│ [Journeys] [Guides]                                                      │
│ [Destination ▼] [Language ▼ when Guides] [Search]                         │
├──────────────────────────────────────────────────────────────────────────┤
│ EXPLORE EGYPT                         [View all destinations]             │
│ [Destination card] [Destination card] [Destination card] [Destination]  │
├──────────────────────────────────────────────────────────────────────────┤
│ LOCAL AGENCY JOURNEYS                 [View all journeys]                  │
│ [Journey card]       [Journey card]       [Journey card]                  │
├──────────────────────────────────────────────────────────────────────────┤
│ MEET LOCAL GUIDES                    [View all guides]                    │
│ [Guide card]         [Guide card]         [Guide card]                    │
├──────────────────────────────────────────────────────────────────────────┤
│ FOR LOCAL AGENCIES     Short partner message       [Become a partner]     │
├──────────────────────────────────────────────────────────────────────────┤
│ Footer: destination links · journeys · guides · account · language       │
└──────────────────────────────────────────────────────────────────────────┘
```

### Mobile

```text
┌─────────────────────────────┐
│ Egypt Tour          [Menu]  │
├─────────────────────────────┤
│ [Hero image]                │
│ Discover Egypt.             │
│ Make it yours.              │
│ [Explore journeys]          │
│ [Find a local guide]        │
├─────────────────────────────┤
│ Where would you like to go? │
│ [Journeys] [Guides]         │
│ [Destination ▼]             │
│ [Language ▼ if Guides]       │
│ [Search]                    │
├─────────────────────────────┤
│ Destinations       [View all]│
│ [Card] [Card]               │
│ [Card] [Card]               │
├─────────────────────────────┤
│ Local journeys     [View all]│
│ [Card]                      │
│ [Card]                      │
├─────────────────────────────┤
│ Local guides       [View all]│
│ [Card]                      │
│ [Card]                      │
├─────────────────────────────┤
│ Agency partner CTA          │
├─────────────────────────────┤
│ Footer                      │
└─────────────────────────────┘
```

**Notes:** Keep the homepage search focused on its current supported fields: destination for both modes and language for guide mode. Dates/group size can be collected in the booking or guide-matching flow, not implied as existing homepage filters.

## 2. Catalogue listing pages

### Journeys

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Header                                                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ CURATED BY LOCAL AGENCIES                                                 │
│ Journeys with a sense of place.                                           │
│ Short description                                                        │
│ [Destination ▼] [Apply filter] [Clear filter when active]                 │
│ Results count + active filter chip                                       │
│                                                                          │
│ [Journey card]       [Journey card]       [Journey card]                  │
│  Name                 Name                 Name                            │
│  Destination          Destination          Destination                     │
│  Duration / type      Duration / type      Duration / type                 │
│  Agency               Agency               Agency                          │
│  Fixed tour fee       Fixed tour fee       Fixed tour fee                  │
│  [View journey]       [View journey]       [View journey]                  │
│                                                                          │
│ [Empty state with clear-filter action when no matches]                    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Local guides

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Header                                                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ THE PEOPLE WHO MAKE A PLACE                                               │
│ Find your local guide.                                                    │
│ [Destination ▼] [Language ▼] [Apply filters] [Clear filters]              │
│ Results count + active filter chips                                      │
│                                                                          │
│ [Initials] Guide name   [Initials] Guide name   [Initials] Guide name     │
│ Agency                 Agency                 Agency                      │
│ Cities                 Cities                 Cities                      │
│ Experience             Experience             Experience                  │
│ Languages              Languages              Languages                   │
│ Daily guide fee        Daily guide fee        Daily guide fee             │
│ [View profile]         [View profile]         [View profile]              │
└──────────────────────────────────────────────────────────────────────────┘
```

**Notes:** Do not add ratings, reviews, response-time labels, popularity ranking or guide portrait photography unless real, approved data/assets are introduced. Preserve shareable query-string filters.

## 3. Journey detail and guide selection

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Header / breadcrumbs                                                      │
├──────────────────────────────────────────────────────────────────────────┤
│ [Journey image]                                                           │
│ Destination · journey type                                                │
│ Journey name                                                              │
│ Description                                                               │
│ Offered by agency                                                         │
├──────────────────────────────────────────────────────────────────────────┤
│ ABOUT THIS JOURNEY                                                        │
│ Description                                                               │
│                                                                          │
│ Facts: destination | duration | type | agency                             │
├──────────────────────────────────────────────────────────────────────────┤
│ CHOOSE A LOCAL GUIDE                                                      │
│ [Guide card + experience + languages + daily fee + Select guide]          │
│ [Guide card + experience + languages + daily fee + Select guide]          │
├──────────────────────────────────────────────────────────────────────────┤
│ Side panel: fixed tour fee                                                │
│ Explain: applies once per booking; guide daily fee is added separately   │
│ [Choose a guide]                                                         │
└──────────────────────────────────────────────────────────────────────────┘
```

**Notes:** The current tour record does not contain a day-by-day itinerary, inclusions/exclusions, meeting point or accessibility fields. Keep these areas out of the wireframe until content/data is approved. The selected guide must belong to the tour's agency.

## 4. Guide profile and booking request

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Header / breadcrumbs                                                      │
├──────────────────────────────────────────────────────────────────────────┤
│ [Destination image]                                                       │
│ LOCAL GUIDE · AGENCY                                                      │
│ Guide name                                                                │
│ Operating cities                                                          │
├───────────────────────────────────────┬──────────────────────────────────┤
│ ABOUT                                 │ PLAN A JOURNEY                    │
│ Bio                                   │ Request a booking                 │
│                                       │ Short explanation: agency reviews │
│ FACTS                                 │ [Start date]                      │
│ Experience                           │ [End date]                        │
│ Languages                            │ [Group size]                      │
│ Working days                         │ [Optional journey ▼]              │
│                                       │ [Notes]                           │
│ GUIDE FEE                             │ [Send booking request]             │
│ Daily fee + per-day explanation       │                                  │
│                                       │ Price basis: guide/day + optional │
│ SAVED GUIDE ACTION                    │ fixed tour fee                     │
│ [Save guide]                          │ No payment / no date hold notice  │
│                                       │                                  │
│ JOURNEYS FROM THIS AGENCY             │                                  │
│ [Related journey card]                │                                  │
└───────────────────────────────────────┴──────────────────────────────────┘
```

### Authentication interruption — required design

If a visitor submits the form while signed out, show a clear sign-in / create-account step and preserve the chosen guide, optional tour and entered request details. Return the visitor to the request before submission. After email verification, explain whether the saved draft is still available and allow safe retry.

This is a proposed experience. The current booking form/API does not yet implement the full preserved-context authentication gate. Do not represent the wireframe as current functionality.

## 5. Tourist workspace

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Header                                         Account / Log out          │
├──────────────────────────────────────────────────────────────────────────┤
│ Welcome, traveller                                                        │
│ Email verification notice when required                                  │
│                                                                          │
│ [Overview] [My bookings] [Saved guides] [Find a guide] [Account]          │
├──────────────────────────────────────────────────────────────────────────┤
│ NEXT STEP / ACCOUNT STATUS                                                │
│ Short status and one primary action                                      │
├──────────────────────────────────────────────────────────────────────────┤
│ MY BOOKINGS                                                               │
│ Booking | Guide / journey | Dates | Estimate / final price | Status       │
│ [Open booking / permitted cancel action]                                  │
├──────────────────────────────────────────────────────────────────────────┤
│ SAVED GUIDES                                                              │
│ [Guide summary] [Guide summary]                                           │
├──────────────────────────────────────────────────────────────────────────┤
│ FIND A GUIDE FOR YOUR DATES                                               │
│ [Destination] [Language] [From] [To] [Group size] [Interests]             │
│ [Find matching guides]                                                    │
│ Results: suggested guide, agency, daily fee, [Choose guide]               │
└──────────────────────────────────────────────────────────────────────────┘
```

**Notes:** This is a proposed navigation structure over the current tourist dashboard content. The baseline currently shows an account summary and email-verification state; full profile editing and session controls are not separate dashboard modules.

## 6. Agency workspace

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Header                                                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ Workspace selector (only when user has multiple contexts)                │
│ [Tourist area ▼] [Agency workspace ▼]                                     │
├──────────────────────────────────────────────────────────────────────────┤
│ Agency name / approval state                                              │
│ Metrics: guides | journeys | pending requests                             │
│                                                                          │
│ [Overview] [Booking requests] [Guides & availability] [Journeys]          │
│ [Agency profile] [Team - Owner only] [Documents]                          │
├──────────────────────────────────────────────────────────────────────────┤
│ ACTIVE AREA                                                               │
│ Booking requests: traveller, guide, journey, dates, estimate, status      │
│ [Review request] → final price + [Confirm]                                │
│                  → rejection reason + [Reject]                            │
│                                                                          │
│ OR                                                                        │
│ Guide list → edit permitted fields → working days / blocked dates         │
│ OR                                                                        │
│ Journey list → create/edit/activate listing                               │
│                                                                          │
│ Owner-only controls remain hidden/denied for Staff.                       │
└──────────────────────────────────────────────────────────────────────────┘
```

**Notes:** This is a structural proposal, not a permission change. The UI must mirror the RBAC matrix, while APIs remain authoritative. Staff must not receive Owner-only team or agency-profile mutation controls.

## 7. Independent guide workspace — future concept only

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Header / Guide account                                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ [Overview] [My profile] [My availability] [Assigned bookings]            │
├──────────────────────────────────────────────────────────────────────────┤
│ Linked guide profile / agency context                                    │
│ Permitted schedule view and update controls                              │
│ Assigned booking details allowed by approved policy                      │
│ No agency commercial pricing or booking decision controls by default      │
└──────────────────────────────────────────────────────────────────────────┘
```

This page must not be implemented until OPEN-003, OPEN-004 and OPEN-005 are resolved. The final permissions may change this layout.

## 8. Arabic RTL and responsive behavior

- Mirror the main page composition and navigation order for RTL; do not merely right-align English layout.
- Keep the brand mark visually stable while directional navigation and breadcrumb order follow the locale.
- Place leading/trailing icons, chevrons, back links and inline actions on the correct logical side.
- Use Arabic-capable typography with readable line-height; avoid truncating long Arabic labels in navigation and buttons.
- Forms must preserve logical keyboard order and field-label association in both directions.
- Tables should become readable stacked cards or horizontally scrollable regions on narrow screens; status and action controls must remain discoverable.
- Price amounts, currency codes, dates, email addresses and other LTR tokens may require isolated directional treatment within RTL text.
- The language switch must preserve the current page/context where an equivalent translated route exists.
- No translated copy or locale-routing implementation is included in this wireframe draft.

## 9. Validation checklist for prototype review

- Can a first-time visitor identify the three discovery paths in under a few seconds?
- Can a visitor explain the difference between the guide daily fee and fixed tour fee?
- Can a visitor explain that a pending request is not a confirmed booking and does not reserve dates?
- Can a signed-out visitor recover their request context after authentication?
- Can an Agency Staff member identify actions they are allowed to perform without seeing Owner-only controls?
- Can a user with multiple capabilities switch context without confusing which agency's data is shown?
- Does the same hierarchy work in Arabic RTL and on a narrow mobile viewport?
- Are all empty, loading, error, verification and booking-state messages visible and understandable?

**Wireframe status: Draft only.** Run moderated sessions and record findings before Phase 2 acceptance. High-fidelity visual design belongs to Phase 3 after product-owner sign-off.
