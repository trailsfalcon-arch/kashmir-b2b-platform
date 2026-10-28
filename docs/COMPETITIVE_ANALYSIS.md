# Competitive Analysis

Last reviewed: 2026-09-29. Compares Zaal (this repo, branch `week3-4-modules-and-security-fixes`) with the B2B travel tools Kashmir agents and hotels already use or will be compared against.

Zaal's column comes from reading the code, not the roadmap. Competitor columns come from public product pages and help docs (sources at the end). Feature sets of closed products change, so treat competitor cells as "publicly documented", not "verified in the product".

## Who we are compared with

| Product | What it is | Overlap with Zaal |
|---|---|---|
| **TBO** | Global bed bank and B2B portal, strong Indian agent base | Agent-side hotel search and booking |
| **Tripjack** | Indian B2B portal (flights, hotels) for agents | Agent-side booking, markup, credit |
| **TravClan** | B2B marketplace plus itinerary/quotation tools for small agencies | Agent workflow, packages, supplier network |
| **STAAH / SiteMinder** | Channel managers for hotels | Hotel-side rates, inventory, restrictions |
| **Booking.com extranet** | Hotel control panel for the largest OTA | Hotel-side rate plans, promotions, reviews |
| **WhatsApp groups** | The current Kashmir workflow | Everything, informally |

Zaal's position: a closed, verified, direct network of Kashmir hotels, agents and transporters with no bed-bank margin in between. The comparison below is about what users will expect because they have seen it elsewhere.

## Feature matrix

Legend: **Yes** built, **Part** partly built, **No** absent, **n/a** not that product's job, **?** not publicly documented in the sources below (may exist).

### Agent side

| Feature | Zaal | TBO | Tripjack | TravClan |
|---|---|---|---|---|
| Hotel search with live availability | Yes | Yes | Yes | Yes |
| Agent-tier pricing (local DMC vs outbound) | Yes | ? | ? | ? |
| Private rate plans for a named agent | Yes | ? | ? | ? |
| Rack rate shown next to net rate | Yes | ? | ? | ? |
| Hold, then confirm | Yes (with expiry cron) | ? | ? | ? |
| Agent markup on resale price | **No** | Yes | Yes | ? |
| Wallet / credit limit | **No** | Yes | Yes | ? |
| Booking voucher (PDF / shareable) | **No** | Yes | Yes | Part |
| GST invoice | **No** | Yes | Yes | ? |
| Quotation / itinerary builder | **No** | ? | ? | Yes |
| Agency sub-users and roles | **No** | Yes | Yes | ? |
| Booking amendment (dates, rooms) | **No** (cancel and rebook) | ? | ? | ? |
| Transfers / transport | Yes (route rate cards, availability toggle) | Yes | ? | Yes |
| Review hotels after stay | Yes | ? | ? | ? |
| Map-based hotel search | **No** (hotels store lat/long; only the hotel profile shows a map) | ? | ? | ? |
| Public API | **No** | Yes | Yes | ? |

### Hotel side

| Feature | Zaal | STAAH / SiteMinder | Booking.com extranet |
|---|---|---|---|
| Room types, rate cards by meal plan and occupancy | Yes | Yes | Yes |
| Calendar inventory, bulk date range | Yes | Yes | Yes |
| Stop sell | Yes (`is_closed`) | Yes | Yes |
| Minimum stay | Yes (`min_nights`) | Yes | Yes |
| Maximum stay | **No** | Yes | Yes |
| Closed to arrival / departure | **No** | Yes | Yes |
| Release period / allotment per agent | **No** | ? | n/a |
| Promotions (early bird, last minute) | **No** (spot discount per booking only) | ? | Yes |
| Non-refundable vs flexible rate plans | **No** (one cancellation window per hotel) | ? | Yes |
| Rate the agent after the stay | Yes | n/a | n/a |
| Reports: revenue, occupancy, agent activity | Yes | ? | Yes |
| Messaging with the booker | **No** | ? | Yes |
| Channel sync with OTAs | **No** | Yes | n/a |

### Platform

| Feature | Zaal | Notes |
|---|---|---|
| KYC verification of hotels, agents and transporters | Yes | |
| Invite flow for onboarding from WhatsApp groups | Yes | Built for how the Kashmir market already works |
| Email notifications | Yes | |
| WhatsApp notifications | **No** (share links only) | Users live in WhatsApp; this matters more than email |
| Payments / escrow | **No** (`escrow_enabled = false`) | Blocks wallet, credit and invoices |
| Dark mode | **No** | |
| Mobile app | **No** (responsive web) | |

## Prioritised gaps

Ranked by how often a Kashmir agent or hotel will hit the gap in the first month, and how much it costs to build.

### Build next (each is a few days)

1. **Booking voucher.** Agents forward confirmations to guests today. A printable voucher page (hotel, dates, room, meal plan, booking ref, hotel phone) with browser print-to-PDF covers it without a PDF service.
2. **Agent markup.** A per-agent default markup (percent or flat) applied on the voucher and a "client price" column. Agents currently do this math on WhatsApp. No server-side pricing change is needed: markup never touches the hotel's net.
3. **Closed to arrival / departure and max stay.** Two booleans and one smallint per inventory day, checked in `SearchService` alongside `is_closed` and `min_nights`. Houseboats and peak Gulmarg weekends need this.
4. **WhatsApp booking notifications.** Hotels and agents live in WhatsApp. A `wa.me` deep link on each booking card already works without an API; the Business API can come later.

### Build soon (a week or two each)

5. **Promotions.** Early bird and last minute as rate plan modifiers with booking window and stay dates. Booking.com trained every hotel to expect them.
6. **Non-refundable rate plans.** A rate plan flag that overrides the hotel's cancellation window.
7. **Agency sub-users.** One agency, many staff logins, bookings attributed to the agency.
8. **Booking amendment.** Change dates or rooms in place, re-checking inventory, instead of cancel and rebook.
9. **Map search.** Hotels already store latitude and longitude, and Leaflet is already a dependency.

### Later

10. Wallet and credit limit (needs payments first).
11. GST invoices (needs payments and a tax review).
12. Quotation builder combining hotel plus transport into one client-facing proposal. This is the TravClan feature that would matter most here, because Zaal already has both inventories.
13. Channel manager sync, mobile app, public API.

## Where Zaal is already ahead

- **Private rate plans and agent tiers.** A hotel can give a named agent its own rate, and local DMCs see a different tier than outbound agents. Bed banks sit between the hotel and the agent, so the hotel cannot do this directly.
- **Two-way ratings.** Hotels rate agents and agents review hotels, so reliability is visible in both directions.
- **Local transport on the same platform** with published route rates and a live "vehicle free now" signal.
- **Verified network with an invite flow** built for moving people in from WhatsApp groups.

## Design comparison

Competitor B2B portals are mostly dense, table-first and blue/white. The redesign in this pass takes the opposite position: a brand palette from the Zaal logo (navy, gold, sand, plus chinar green, saffron and rose for status), Bodoni Moda display type, Geist UI type with tabular figures for money, layered glass surfaces, a command palette (Ctrl/Cmd+K), animated segmented controls, page transitions, and skeleton loading. Every animation uses only transform and opacity, and all of them turn off under `prefers-reduced-motion`.

Remaining design gaps: dark mode, a data-dense "compact" table mode for power users, and charts on the agent dashboard.

## Sources

- TBO white-label and API: <https://www.travelboutiqueonline.com/Whitelabel_solutions.aspx>, <https://adivaha.com/tbo-api-integration.html>
- B2B portal markup, sub-agent and credit modules: <https://www.adivaha.com/qa/what-are-the-key-features-and-benefits-of-your-b2b-portal-for-travel-agents/>, <https://www.adivaha.com/qa/can-your-system-manage-markups-for-sub-agents/>, <https://phptravels.com/white-label-b2b-travel-portal>
- TravClan: <https://us.fitgap.com/products/058183/travclan>, <https://www.phocuswire.com/indias-travclan-raises-4-7m-to-help-agents-digitize-operations>
- STAAH restrictions (stop sell, min/max LOS, CTA/CTD): <https://help-staah.theaccessgroup.com/en/articles/12129618-apply-restrictions-such-as-stop-sell-min-max-los-and-more-on-staah-on-staah>, <https://www.getapp.com.au/software/118731/staah-channel-manager>
- Booking.com extranet and promotions: <https://www.siteminder.com/r/trends-advice/hotel-management-tips-ideas/booking-com-extranet/>, <https://developers.booking.com/connectivity/docs/b_xml-promotions>
- Bed bank agent sites: <https://travelweekly.co.uk/articles/25756/bed-bank-relaunches-website-for-agents>, <https://travtalkindia.com/?p=14740>
