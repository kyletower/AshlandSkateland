# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Ashland Skateland marketing site — a static, dependency-free website with no build step, no package.json, and no test suite. Every page is a single self-contained `index.html` with CSS and JS inlined in `<style>`/`<script>` tags. The root-level `script.js` and `styles.css` are currently empty/unused — all styling and behavior lives inline in each page.

## Running locally

There's no build or dev server tooling configured. Open the HTML files directly in a browser, or serve the directory with any static file server (e.g. `python3 -m http.server`) to test paths like `/calendar/` and `/menu/` that rely on clean (extensionless) URLs.

## Structure

- `index.html` — home page: hero, public skate schedule, party packages, private rentals, fundraiser calculator, a short Learn to Skate teaser linking to `/learn-to-skate/`, reviews, contact/map.
- `learn-to-skate/index.html` — dedicated SEO landing page for the Saturday morning skate-lesson program: full 6-level schedule (two parallel tracks), coach bios, FAQ, and JSON-LD (`SportsActivityLocation`, `Course`, `FAQPage`). The homepage's own Learn to Skate section (`#classes`) is intentionally just a teaser now — this page is the source of truth for lesson pricing/schedule/level details, keep them in sync if either changes.
- `calendar/index.html` — data-driven skate calendar rendered client-side from the shared `/schedule-data.js` (see below). Visitors can page Prev/Next across the current month plus the next `MONTHS_AHEAD - 1` months (currently 2) via `monthOffset` state in its inline `<script>`; nothing is hardcoded to a specific month. Includes a print stylesheet and a "Print / Save as PDF" button that prints whichever month is currently on screen, so staff can produce a printable monthly calendar without any build step.
- `book/index.html` — the party booking widget (package selection → live availability → form → submit). Unlike every other page in this repo, it's **not self-contained** — it calls a separate backend (`ashlandskateland-booking-api`, its own repo) over `fetch()` for live availability, rental-tier pricing, and booking submission. The backend's base URL is the `API_BASE_URL` constant at the top of this page's inline `<script>`; update it there if the backend's deployment domain ever changes. If the backend is unreachable, the page degrades gracefully to a "call or text us" message rather than breaking.
- `menu/index.html` — snack bar menu with an allergen legend.
- `menu-left/index.html` / `menu-right/index.html` — the same snack bar menu split across two side-by-side 55" TVs for in-store casting (no nav, larger text, single-screen layout with no scrolling). Left TV shows Food + Allergen Guide; right TV shows Drinks + Ice Cream.
- `assets/skate-rva-logo.svg` — shared logo referenced via relative paths (`assets/...` from root, `../assets/...` from subpages).

Navigation between pages uses root-relative paths (`/`, `/calendar/`, `/menu/`), so the site must be deployed in a way that resolves these correctly (not from a subpath).

## Important duplicated data (keep in sync)

`index.html` has business data that is intentionally duplicated between the static HTML (what users read) and a `SCHEDULE`/`RENTAL_TIERS` JS structure (what the countdown timer and sliders compute from). Comments in the code already flag this, but when editing hours, prices, or rental tiers, update **both**:

- **Public Skate Schedule table** (`#schedule` section) ↔ the `SKATE_SCHEDULE` data loaded from the shared root-level `/schedule-data.js` (see below) via `renderScheduleTable()`'s inline `<script>`.
- **Private Building Rental** pricing ↔ the `RENTAL_TIERS` array, which drives the `#rental-guests` slider (slider value is an *index* into this array, not a guest count).
- **Private Fundraiser** formula (`0.8 * (guests * price - 375)`) is described in the on-page copy and implemented in `updateFundraiserSliders()` — if the deal terms change, update the paragraph text and the formula together.
- **`menu/index.html`'s snack bar items/prices/flavors/allergen icons** are duplicated into `menu-left/index.html` (Food + Allergen Guide) and `menu-right/index.html` (Drinks + Ice Cream) for TV casting — update all three whenever menu items, prices, or flavors change.
- **`book/index.html`'s Step 1 package cards** (price + short description per package) are a fourth copy of the same package details described in `index.html`'s `#parties`/`#private`/`#fundraiser` sections — keep the wording/prices consistent when they change. Actual availability and pricing math for the booking flow itself come live from the backend API, not from anything hardcoded in this repo, so only the *descriptive copy* on the cards needs manual syncing here.

## The shared schedule data (`schedule-data.js`)

The recurring weekly public-skate hours and all one-off date exceptions live in exactly one place: the root-level `/schedule-data.js`, loaded via `<script src="/schedule-data.js">` by both `index.html` (countdown + admission table) and `calendar/index.html`. Edit hours, prices, holidays, and special sessions there, not in either page:

- `WEEKLY_SCHEDULE` is the recurring pattern, indexed by `Date.getDay()` (0 = Sunday); each entry is `{ start, end, price, label }` in 24-hour `"HH:MM"` time.
- `OVERRIDES` is a `{ "YYYY-MM-DD": ... }` map of one-off exceptions: `{ closed: true, reason, note, icon }` for a closure, or `{ sessions: [...] }` to fully replace that date's normal sessions (e.g. a themed skate night or a holiday-week addition). When adding a holiday session alongside the normal one rather than replacing it, list both explicitly — an override that only adds the special session silently drops that day's regular session otherwise (see the `ADULT_SKATE_MOVES_TO_SUNDAY_DATE`-adjacent comments for worked examples).
- `sessionsForDate(year, month, day)` is the single lookup both pages call; `month` is 0-indexed.

`calendar/index.html` no longer hardcodes which month it shows: it computes the current month from the real date plus a `monthOffset` state (0 to `MONTHS_AHEAD - 1`, currently 3 months total) and visitors page between them with the Prev/Next buttons. The page builds the grid in JS (`renderCalendar()`), so there's no PDF to regenerate or replace, and no month-rollover step — new months render automatically from `schedule-data.js` as the real date advances. The `CALENDAR.eyebrow`/`promo`/`footerNote` copy is shown across whichever month is displayed, so keep it generic (no month- or holiday-specific wording) rather than reintroducing per-month text. The print stylesheet (`@media print`) renders whichever month is currently on screen as a light, ink-friendly single landscape page — if that stops fitting on one page after a content change, tighten spacing/font-size inside the `@media print` block rather than changing page margins first.

## Conventions

- Dark neon theme via CSS custom properties defined per-page in `:root` (`--bg-black-magic`, `--neon-pink`, `--neon-cyan`, etc.). `calendar/index.html` and `menu/index.html` redefine a subset of the same variable names rather than sharing a stylesheet — keep values consistent across pages if the palette changes.
- Booking CTAs are `sms:` links with a prefilled body text (e.g. `sms:8047986550?&body=...`), not a form — there's no backend wired to this site's own CTAs yet. `/book/` (the booking widget, backed by a separate repo's API) exists and is live, but deliberately **not yet linked from anywhere on the public site** — it's in a direct-link-only beta with a handful of customers before the home page's CTAs get switched over to point at it. See the `party-booking-automation` branch for the (not-yet-merged) CTA wiring that flips this on.
- All external links (Google/Facebook reviews, Google Forms for party/team booking) use `target="_blank" rel="noopener"`.
