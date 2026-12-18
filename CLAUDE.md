# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Ashland Skateland marketing site — a static, dependency-free website with no build step, no package.json, and no test suite. Every page is a single self-contained `index.html` with CSS and JS inlined in `<style>`/`<script>` tags. The root-level `script.js` and `styles.css` are currently empty/unused — all styling and behavior lives inline in each page. The one exception is `scripts/sync-square-menu-prices.mjs`, a small operational script run by a scheduled GitHub Action (not a build step for the site itself — see "Square menu price sync" below).

## Running locally

There's no build or dev server tooling configured. Open the HTML files directly in a browser, or serve the directory with any static file server (e.g. `python3 -m http.server`) to test paths like `/calendar/` and `/menu/` that rely on clean (extensionless) URLs.

## Structure

- `index.html` — home page: hero, public skate schedule, party packages, private rentals, fundraiser calculator, a short Learn to Skate teaser linking to `/learn-to-skate/`, reviews, contact/map.
- `learn-to-skate/index.html` — dedicated SEO landing page for the Saturday morning skate-lesson program: full 6-level schedule (two parallel tracks), coach bios, FAQ, and JSON-LD (`SportsActivityLocation`, `Course`, `FAQPage`). The homepage's own Learn to Skate section (`#classes`) is intentionally just a teaser now — this page is the source of truth for lesson pricing/schedule/level details, keep them in sync if either changes.
- `calendar/index.html` — data-driven monthly skate calendar rendered client-side from a `CALENDAR`/`WEEKLY_SCHEDULE`/`OVERRIDES` config in its inline `<script>` (see below). Includes a print stylesheet and a "Print / Save as PDF" button so staff can produce a printable monthly calendar without any build step.
- `book/index.html` — the party booking widget (package selection → live availability → form → submit). Unlike every other page in this repo, it's **not self-contained** — it calls a separate backend (`ashlandskateland-booking-api`, its own repo) over `fetch()` for live availability, rental-tier pricing, and booking submission. The backend's base URL is the `API_BASE_URL` constant at the top of this page's inline `<script>`; update it there if the backend's deployment domain ever changes. If the backend is unreachable, the page degrades gracefully to a "call or text us" message rather than breaking.
- `menu/index.html` — snack bar menu with an allergen legend.
- `menu-left/index.html` / `menu-right/index.html` — the same snack bar menu split across two side-by-side 55" TVs for in-store casting (no nav, larger text, single-screen layout with no scrolling). Left TV shows Food + Allergen Guide; right TV shows Drinks + Ice Cream.
- `schedule-data.js` — shared recurring weekly schedule + date overrides, loaded by `index.html` and `calendar/index.html` (see "Updating the monthly calendar" below).
- `menu-prices.js` / `menu-prices.json` — live Square-synced menu pricing, loaded by all three menu pages (see "Square menu price sync" below). `menu-prices.json` is machine-written by a scheduled GitHub Action — don't hand-edit it, edits will be overwritten within the hour.
- `scripts/sync-square-menu-prices.mjs` — the script that `.github/workflows/sync-square-menu-prices.yml` runs to regenerate `menu-prices.json`.
- `calendar/archive/` — PDF snapshots of past months' calendars, saved before each month's `calendar/index.html` config is overwritten with the next month's.
- `assets/skate-rva-logo.svg` — shared logo referenced via relative paths (`assets/...` from root, `../assets/...` from subpages).

Navigation between pages uses root-relative paths (`/`, `/calendar/`, `/menu/`), so the site must be deployed in a way that resolves these correctly (not from a subpath).

## Important duplicated data (keep in sync)

`index.html` has business data that is intentionally duplicated between the static HTML (what users read) and a `SCHEDULE`/`RENTAL_TIERS` JS structure (what the countdown timer and sliders compute from). Comments in the code already flag this, but when editing hours, prices, or rental tiers, update **both**:

- **Public Skate Schedule table** (`#schedule` section) and the "Next Session" countdown are both rendered client-side from `schedule-data.js` (shared with `calendar/index.html`, see below) — there's no longer a hardcoded `SCHEDULE` array or static table body to edit here; see "Updating the monthly calendar" below instead. The *rendering/countdown logic itself* (`findSession()`, `renderScheduleTable()`) is still page-specific and lives in `index.html`'s own inline `<script>`.
- **Private Building Rental** pricing ↔ the `RENTAL_TIERS` array, which drives the `#rental-guests` slider (slider value is an *index* into this array, not a guest count).
- **Private Fundraiser** formula (`0.8 * (guests * price - 375)`) is described in the on-page copy and implemented in `updateFundraiserSliders()` — if the deal terms change, update the paragraph text and the formula together.
- **`menu/index.html`'s snack bar items/flavors/allergen icons/layout** are duplicated into `menu-left/index.html` (Food + Allergen Guide) and `menu-right/index.html` (Drinks + Ice Cream) for TV casting — update all three whenever items, flavors, or layout change. **Prices** are different: they're live-synced from Square (see "Square menu price sync" below) with the HTML's price as a fallback, so update the hardcoded price in all three *and* make sure the item's `data-square-item` name still matches Square, rather than treating the HTML price as the long-term source of truth.
- **`book/index.html`'s Step 1 package cards** (price + short description per package) are a fourth copy of the same package details described in `index.html`'s `#parties`/`#private`/`#fundraiser` sections — keep the wording/prices consistent when they change. Actual availability and pricing math for the booking flow itself come live from the backend API, not from anything hardcoded in this repo, so only the *descriptive copy* on the cards needs manual syncing here.

## Updating the monthly calendar

The recurring weekly public-skate schedule and all date-specific overrides (holidays, special sessions, price changes) live in **`schedule-data.js`** at the repo root — loaded by both `calendar/index.html` and `index.html` via `<script src="/schedule-data.js">`, so there is exactly one place to edit hours/prices/overrides, not three. This only resolves correctly when served over HTTP (GitHub Pages, or `python3 -m http.server` locally) — opening the HTML files directly via `file://` makes the root-relative `/schedule-data.js` 404 silently.

- `WEEKLY_SCHEDULE` is the recurring weekly pattern, indexed by `Date.getDay()` (0 = Sunday); each session is `{ start, end, price, label? }` in 24-hour `"HH:MM"` time.
- `OVERRIDES` is a `{ "YYYY-MM-DD": ... }` map of one-off exceptions: `{ closed: true, reason, note, icon? }` for a closure, or `{ sessions: [...] }` to fully replace that date's normal sessions (e.g. a themed skate night or a holiday-week addition — reconstruct the day's normal sessions and append/replace as needed, see the existing Christmas/New Year's entries for the pattern). List a day's sessions in chronological order — the home page's "next session" countdown depends on that order, not just the calendar's display.
- `calendar/index.html`'s own inline `<script>` only holds page-specific config now: `CALENDAR.year` / `CALENDAR.month` (0-indexed) select which month renders — change these to roll over to a new month, and clear out the previous month's `OVERRIDES` entries from `schedule-data.js` (or leave past ones — they're harmless once their date has passed, but trim them for clarity).

The page builds the grid in JS (`renderCalendar()`), so there's no PDF to regenerate or replace for the live page. The print stylesheet (`@media print`) renders a light, ink-friendly single landscape page — if that stops fitting on one page after a content change, tighten spacing/font-size inside the `@media print` block rather than changing page margins first. Before overwriting a month's `CALENDAR`/`OVERRIDES` config with the next month's, save a PDF of the outgoing month first (open the page, use the "Print / Save as PDF" button, or render it headlessly) into `calendar/archive/` for a historical record — once you move on to the next month there's no way to reproduce the old one's exact rendered page.

## Square menu price sync

`menu/index.html`, `menu-left/index.html`, and `menu-right/index.html` each load `<script src="/menu-prices.js"></script>`, which fetches `/menu-prices.json` and overwrites the hardcoded `.item-price` text with live Square prices where it finds a match — **failing open** throughout: a fetch failure, an unmatched item, or an unmatched variation just leaves that item's hardcoded HTML price showing, never breaks the page.

- `menu-prices.json` is regenerated hourly by `.github/workflows/sync-square-menu-prices.yml`, which runs `scripts/sync-square-menu-prices.mjs` against the Square Catalog `list` endpoint (plain REST via `fetch`, no SDK, no npm install) and commits the result if it changed. Needs a `SQUARE_PROD_ACCESS_TOKEN` repo secret (`gh secret set SQUARE_PROD_ACCESS_TOKEN`) — same credential name as the booking-api repo's deploy script uses, for consistency.
- **Important:** the raw Square REST API returns `snake_case` fields (`item_data`, `item_variation_data`, `price_money`) — this is *not* the same shape the Square Node SDK gives you (which camelCases everything). Confirmed against a real production `catalog/list` response 2026-12-01; don't "fix" the sync script to camelCase without re-checking a live response first.
- Each priced `<li class="menu-item">` needs `data-square-item="<Square Catalog Item name>"` — this can be several `|`-separated candidate names (Square's real catalog is more granular than this menu's display: e.g. "Alani Energy" on the menu covers three separately-priced Square items, one per flavor; "Sodas" covers a dozen single-can items). The loader uses the first candidate it finds a price for, which is safe as long as the business keeps those variants at the same price.
- Multi-price items (`.price-group` / `.price-option`) need `data-square-variation="<Square variation name>"` on each option — unless that option is actually a wholly separate Square *Item* rather than a variation of one item (e.g. Pizza: "Slice"/"Whole" × "Cheese"/"Pepperoni" are four separate Square Items, not variations of one "Pizza" item), in which case put `data-square-item` directly on the `.price-option` span instead, which takes priority over the parent `<li>`'s.
- Square item/variation names must match **exactly** (case-sensitive) for a given candidate to resolve — if a sync isn't taking effect for one item, check its real name/variation spelling in Square against the page's `data-square-item`/`data-square-variation` first.
- To test the sync script locally: `SQUARE_PROD_ACCESS_TOKEN=<token> node scripts/sync-square-menu-prices.mjs`, then serve the repo (`python3 -m http.server`) and reload a menu page.

## Conventions

- Dark neon theme via CSS custom properties defined per-page in `:root` (`--bg-black-magic`, `--neon-pink`, `--neon-cyan`, etc.). `calendar/index.html` and `menu/index.html` redefine a subset of the same variable names rather than sharing a stylesheet — keep values consistent across pages if the palette changes.
- Booking CTAs are `sms:` links with a prefilled body text (e.g. `sms:8047986550?&body=...`), not a form — there's no backend wired to this site's own CTAs yet. `/book/` (the booking widget, backed by a separate repo's API) exists and is live, but deliberately **not yet linked from anywhere on the public site** — it's in a direct-link-only beta with a handful of customers before the home page's CTAs get switched over to point at it. See the `party-booking-automation` branch for the (not-yet-merged) CTA wiring that flips this on.
- All external links (Google/Facebook reviews, Google Forms for party/team booking) use `target="_blank" rel="noopener"`.
