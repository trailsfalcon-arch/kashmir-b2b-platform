# Open Work & Known Gaps

Last reviewed: 2026-07-31, against branch `week3-4-modules-and-security-fixes`.

Ordered by what stops a real pilot, not by effort.

---

## A. Blocks a demo today

These make the product look broken to anyone you show it to.

### A1. All seeded inventory is in the past
`inventory` covers **2026-03-15 → 2026-05-15**. Today is past that, and booking
rejects past dates, so **agent search returns zero results for any valid date
range**. Anyone opening the agent portal sees an empty state.

*Fix:* seed forward-dated inventory (next 6–12 months) for the demo hotels.

### A2. Outbound agents see nothing, ever
`SearchService` filters `outbound_visible = true OR IS NULL`. The column defaults
to `false` and **no hotel has set it**, so outbound agents get zero results on top
of A1.

*Decide:* flip the column default to `true` (opt-out), or backfill the existing
hotels, or surface the toggle in the hotel profile UI so hotels opt in knowingly.
The filter itself is correct — the data and the UI for it are missing.

### A3. No room-type fallback when a rate card is missing
A room type with no rate card is skipped in search entirely. Previously the
deleted second engine fell back to `room_types.base_price`. If your demo hotels
don't have complete rate cards, their rooms silently vanish.

*Decide:* either guarantee rate cards exist for every room type, or restore a
base-price fallback in `SearchService`.

---

## B. Must fix before production

### B1. Secrets
- `backend/.env` still has `JWT_SECRET=change-this-to-a-long-random-string`.
  `jwt.config.ts` also falls back to `'fallback-secret-change-this'` if unset —
  either value means anyone can forge a token for any user, including admin.
  **Generate a real secret and make the app refuse to boot without one.**
- `.env.example` (tracked) contains what looks like a real DB password. Replace
  with a placeholder and rotate the credential.
- The three default portal logins (hotel/agent/admin, `*@123456` passwords) must
  not exist in production.

### B2. KYC documents are in git history
Six verification documents (GST certificates, PAN cards, trade licence, GPS
office photos) were committed in `2f44584`. They are now gitignored and untracked
going forward, but **remain in history**. The repo has no remote, so they have
never left this machine.

*Fix:* purge with `git filter-repo` before adding a remote or pushing anywhere.
Doing it now, while the repo is local and short, is cheap; doing it after a push
is not.

### B3. Zero automated tests
Nothing guards the pricing math or the authorization matrix. The bugs found in
this pass — a 5% phantom fee, guest counts written to non-existent columns,
class-level `@Roles` silently disabled, search quoting rates booking wouldn't
honour — would all have been caught by modest tests.

*Minimum worth having:*
- Guard matrix: for each role, assert the expected status on admin, user, and
  booking-read routes. This is the regression that costs you the business.
- `holdAndCreateBooking`: totals, platform fee, per-night rate plan application,
  guest counts actually persisted.
- Concurrency: two simultaneous holds on the last room; two simultaneous expiry
  sweeps must not double-credit inventory.

### B4. CORS points at the wrong port
`main.ts` allows `http://localhost:3001`. The frontend runs on `5173` and works
only because Vite proxies `/api`. This breaks the moment frontend and backend are
served from different origins. Make it env-driven.

---

## C. Correctness gaps still open

### C1. Configured settings that nothing enforces
Stored, surfaced in admin, and ignored by the booking path:
- `max_advance_booking_days` (365) — no check on how far ahead a booking is made
- `free_cancel_hours_before` (48) — cancellation is always free, at any time
- `inventory.min_nights` — set per date, never validated against stay length

### C2. Search is O(hotels × room types × nights) queries
`SearchService` runs one `findOne` per room type per date inside a triple loop.
50 hotels × 4 room types × 7 nights ≈ 1,400 round trips for the single action
agents perform most, and it is now the **only** engine.

*Fix:* one grouped query —
`GROUP BY room_type_id HAVING COUNT(*) = :nights AND MIN(available_rooms) >= :rooms` —
then price in memory. The rate-plan lookup is already one query per room type
after the per-night refactor.

### C3. Frontend ships one 2.0 MB chunk
ECharts and Leaflet load eagerly on the login page. Route-level `React.lazy` and
`manualChunks` would cut first paint substantially.

---

## D. Dead weight to delete

None of this is load-bearing; all of it confuses whoever reads the repo next.

- `frontend.bak/` (4 KB) and `frontend.bak1/` (541 KB of source, plus a 278 MB
  `node_modules` that git correctly ignores) — full duplicate trees at repo root
- `frontend/src/**/*.bak.jsx`, `*.bak1.jsx`, `api/inventory.bak1.js` — four dead
  files sitting beside the live ones
- `frontend-hotel-setup.sh` (1,647 lines), `backend/week3-setup-v3.sh`,
  `backend/week3-rate-card-patch.sh`, `backend/week4-setup.sh` — scaffolding
  scripts superseded by the code they generated
- `backend/src/transactions/` — `dto/` and `entities/` exist and are **completely
  empty**; no module, not wired into `app.module.ts`
- `docs/README.md` references `001_initial_schema.sql`, which does not exist

All of it is in git history now, so deleting is safe and reversible.

---

## E. Feature work

### E1. Unfinished
- `GET /agents/leaderboard` (top agents by booking volume) — **not implemented**.
  `GET /hotels/discover` **is** implemented (7 groupings).
- Market category badges fully live in search results
- `lucide-react` still imported in some pages alongside Phosphor — finish the
  icon migration during the design pass

### E2. Design rollout
Hotel Dashboard is redesigned. Remaining: hotel portal (Room Types, Rate Cards,
Inventory, Bookings, Rate Plans, Reports), then agent portal, then admin portal.

> Fix **A1 and A2 before redesigning the agent portal** — otherwise you are
> styling a permanently empty search page.

### E3. Planned next
1. Transport marketplace — not yet scoped

Notifications are **already built** (`NotificationsModule` + `EmailModule` +
`NotificationBell`), despite older notes listing them as upcoming.

### E4. Deferred to V2 (scaffolded, intentionally inactive)
Escrow payments — `escrow_enabled = false`, with `PaymentStatus.ESCROW_HELD`,
`platform_fee_percent`, `cancellation_fee_percent`, `escrow_release_on` and the
`settlement_type` / `escrow_transaction_id` booking columns already in place.

---

## Suggested order

1. **A1, A2, A3** — half a day, and without them nothing is demonstrable
2. **B1** — secrets; minutes, and catastrophic if missed
3. **B3** — the guard-matrix test at minimum, before more surface area is added
4. **D** — an hour of deleting, permanently reduces confusion
5. **C1** — the settings are already in the admin UI, implying they work
6. **B2** — before the repo ever gets a remote
7. **E2** — design rollout, once A is fixed
8. **C2** — when search feels slow or the hotel count grows
