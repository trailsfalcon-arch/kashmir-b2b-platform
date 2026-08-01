# Kashmir B2B Travel Platform

A B2B booking platform connecting Kashmir hotels directly with travel agents across India — replacing the phone-call-and-WhatsApp booking process with a structured, searchable, instant system.

```
kashmir-b2b-platform/
├── frontend/   ← React 19 + Vite 7
├── backend/    ← NestJS 10 + PostgreSQL
└── docs/
```

---

## 1. Quick Start

```bash
# 1. Create the database
psql -U postgres -c "CREATE DATABASE kashmir_b2b;"

# 2. Backend
cd backend && npm install
cp ../.env.example .env        # then edit DB_PASSWORD and JWT_SECRET
npm run migration:run          # build the schema
npm run start:dev              # http://localhost:3000/api

# 3. Frontend (separate terminal)
cd frontend && npm install
npm run dev                    # http://localhost:5173
```

The frontend proxies `/api` to `localhost:3000` (`frontend/vite.config.js`), so both must be running.

---

## 2. Tech Stack

**Frontend**
- React 19 + Vite 7
- Tailwind CSS **v4** — no `tailwind.config.js`. All theming lives in `frontend/src/index.css` via `@import "tailwindcss"` and CSS variables, loaded through the `@tailwindcss/vite` plugin.
- Phosphor Icons (`@phosphor-icons/react`) — some pages still import `lucide-react`, being phased out
- Apache ECharts — dashboard charts, analytics, scoring gauges
- Leaflet — hotel location map picker/preview
- `react-hot-toast`, `react-router-dom` v7

**Backend**
- NestJS 10, TypeORM 0.3, PostgreSQL
- JWT auth (`@nestjs/config`-driven), bcrypt (cost 12)
- class-validator / class-transformer, global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`
- `@nestjs/schedule` — booking hold expiry sweep
- Cloudinary — hotel photo/video uploads
- nodemailer — transactional email (inactive unless `EMAIL_ENABLED=true`)

**Dev environment:** Windows, Git Bash (MINGW64), VS Code, Postman, pgAdmin

---

## 3. Database & Migrations

**`synchronize` is environment-gated.** It is `true` only when `NODE_ENV=development`
(`backend/src/config/database.config.ts`), so the local workflow is unchanged: edit an
entity, restart, TypeORM alters the table. In any other environment it is `false` and
the schema comes from migrations.

```bash
npm run migration:generate -- src/migrations/SomeName   # diff entities vs DB
npm run migration:run
npm run migration:revert
```

These are driven by `backend/src/config/typeorm-datasource.ts`, a standalone DataSource
for the TypeORM CLI. It is deliberately separate from `database.config.ts`, which exports
a NestJS `registerAs()` factory the CLI cannot consume.

**Because `synchronize` is on in dev, your local schema drifts from the migrations as you
edit entities.** Generate a migration before deploying, or production will be missing the
change.

A database created by `synchronize` has no migration history and will fail
`migration:run`. Stamp the baseline instead:

```sql
INSERT INTO migrations("timestamp", name)
VALUES (1785434506317, 'InitialSchema1785434506317');
```

---

## 4. Roles & Authorization

Three separate portals with their own route guards and dashboards: **Hotel**, **Agent**,
**Admin** (`UserRole`: `agent`, `hotel`, `admin`).

Admin accounts cannot be created through `/auth/register` — it rejects `role: 'admin'`.
Seed them directly.

| Guard | Effect |
|---|---|
| `JwtAuthGuard` | Valid bearer token required |
| `RolesGuard` | Enforces `@Roles(...)`, read from **handler then class** via `getAllAndOverride` |
| `VerifiedGuard` | Requires `is_verified` — gates booking, inventory writes, uploads |

`RolesGuard` must use `getAllAndOverride`. With a plain `reflector.get(handler)`,
controllers that declare `@Roles` once at class level (`AdminController`,
`ReportsController`, `UploadController`) silently fall through to "no roles required" and
every endpoint on them becomes open to any authenticated user.

**Ownership is checked in services, not guards.** A role check alone is not authorization —
`hotels.service.update`, `room-types.service.update` and the booking read paths each verify
the record belongs to the caller. Booking reads return **404, not 403**, on a mismatch,
because booking refs are sequential and a 403 would confirm a ref exists.

**Every new route needs an explicit guard decision.** A route with no `@UseGuards` is public.

---

## 5. Core Domain Concepts

### 5.1 Two-track hotel classification

A deliberate product decision: strict HRACC-only classification would kill adoption, since
most Kashmir hotels are small, family-run and not government-certified.

**Track 1 — Market Category** (mandatory, primary). Pricing tier only:
`budget / standard / deluxe / premium / luxury`. **Auto-locks on first save**; changing it
needs an admin-approved upgrade request. This is what agents see first in search.

> Heritage and Boutique are **not** market categories — they are accommodation types.
> See `MARKET_CATEGORIES` in `frontend/src/config/hotelConfig.js`.

**Track 2 — HRACC star rating** (optional, advisory badge). Official Indian government
classification. **Only real HRACC tiers: 1★–5★ plus 5★ Deluxe.** "3★ Deluxe" and
"4★ Deluxe" are market slang, not official categories, and were deliberately removed — do
not reintroduce them. Heritage Basic/Classic/Grand is a separate, legitimate official
scheme and was kept.

Selecting an HRACC tier triggers amenity validation that is **advisory, never blocking** —
it shows what is missing, lets the hotel save anyway, and flags the mismatch for admin
review. `CategoryValidation` renders this in blue/advisory styling, not red.

**Track 3 — Agent trust score** (earned). Built from post-stay reviews, e.g. "4.2/5 from
23 agent reviews". The real differentiator over any self-declared star.

### 5.2 Three-layer pricing

| Layer | Set by | Column on `bookings` |
|---|---|---|
| Standard rate | Hotel rate card | `standard_total` |
| Agent rate plan | Hotel, per agent | `agent_rate_total`, `rate_plan_id` |
| Spot discount | Hotel, per booking | `final_total`, `spot_discount_reason` |

Per-night detail is stored in `price_breakdown` (JSONB), and `rate_card_id` records which
rate card priced the booking.

> These are the actual column names. Earlier drafts of this document referred to
> `original_rate` / `agent_rate` / `final_rate` / `discount_reason`, which do not exist.
> TypeORM **silently drops unknown properties**, so writing to a misremembered column name
> fails without an error — this has already caused real data loss on this project.

**Rate resolution:** agent tier (Local vs Outbound) selects the rate card → falls back
Outbound→Local if no Outbound card exists → the agent's private rate plan is layered on
top if one applies. A room type with **no** rate card is skipped in search rather than
shown at base price.

Rate cards carry validity date ranges and meal-plan tiers: `EP` (room only), `CP`
(breakfast), `MAP` (half board), `AP` (full board). Occupancy: `single / double / triple / quad`.

Rate plan validity is evaluated **per night**, so a plan expiring mid-stay applies only to
the nights it covers. Search and booking must price identically — if search quotes a
discount booking won't honour, that is a bug.

### 5.3 Booking lifecycle

`BookingStatus`: `held → pending → confirmed → completed`, with `cancelled`, `no_show`,
`expired` off-ramps.
`PaymentStatus`: `not_required, unpaid, escrow_held, released, refunded, disputed`
(escrow is V2 scaffolding; `escrow_enabled` is `false`).

Holds decrement `available_rooms` under a pessimistic row lock and respect
`hold_duration_minutes` and `max_hold_per_agent`. A cron sweep expires them every 5 minutes.

**Releasing inventory must be idempotent.** Both the sweep and manual release claim the row
first with `UPDATE ... WHERE status = 'held'` and release inventory only if the claim
succeeded. Releasing without claiming lets two concurrent runs double-credit
`available_rooms`.

Booking references (`KBB-2026-00001`) come from the `booking_ref_counters` table via an
atomic upsert, keyed by year. Do not go back to reading the last ref and incrementing —
that races.

### 5.4 Verification & trust

- Hotel/agent document upload with admin approval (`verification_status`)
- Verification documents are written to **`backend/uploads/verifications/`** with UUID
  filenames via multer `diskStorage` (JPG/PNG/WebP/PDF, ≤5MB). Hotel photos go to
  Cloudinary instead. The disk path is S3-ready — swap `diskStorage` for an S3 driver.
- **`backend/uploads/` is gitignored.** It holds GST certificates, PAN cards, trade
  licences and GPS office photos. Never commit it.
- Bi-directional post-stay reviews: agents rate hotels (`reviews` module); hotels rate
  agents on payment, guest quality, communication and booking accuracy, each 1–5, averaged
  into `rating_overall` (`agent-ratings` module). Low-rated agents get a `flagged` boolean
  surfaced to admin.

### 5.5 Platform settings

`platform_settings` is a key/value table seeded on boot. Read it through
`PlatformSettingsService`; do not hardcode these.

`hold_duration_minutes` (120), `max_hold_per_agent` (5), `auto_confirm_booking` (false),
`max_advance_booking_days` (365), `free_cancel_hours_before` (48), `escrow_enabled`
(false), `platform_fee_percent` (0), `booking_prefix` (KBB).

> Read numeric settings with `??`, never `||`. `platform_fee_percent` is `0`, and
> `0 || 5` evaluates to `5` — that bug charged a 5% fee on every booking while the setting
> said the fee was off.

---

## 6. Backend Module Map

`src/app.module.ts`:

**Core** — `AuthModule`, `UsersModule`, `VerificationModule`
**Platform config** — `PlatformSettingsModule` (global)
**Business logic** — `HotelsModule`, `RoomTypesModule`, `RoomTypeRatesModule`,
`InventoryModule`, `AgentPreferencesModule`, `AgentRatePlansModule`, `BookingsModule`,
`SearchModule`, `ReportsModule`
**Platform management** — `AdminModule`, `NotificationsModule`, `EmailModule`,
`ReviewsModule`, `UploadModule`, `AgentRatingsModule`

### Availability search — one engine only

`SearchService` is the single availability and pricing implementation.
`GET /inventory/availability` is a **flat projection** of it (`searchAvailabilityFlat`)
kept for the agent SearchPage, which expects one row per room type; it collapses to the
cheapest option per room type because the agent picks meal plan and occupancy on the
booking screen.

A second engine used to live in `InventoryService`. It priced every occupancy off
`double_rate` and ignored the rate cards' availability flags. It was deleted. **Do not add
a second availability path** — divergent pricing between search and booking is the failure
mode this guards against.

---

## 7. Key File Locations

```
backend/src/
├── app.module.ts                  ← module registry, TypeORM wiring
├── config/
│   ├── database.config.ts         ← NestJS config factory (env-gated synchronize)
│   └── typeorm-datasource.ts      ← standalone DataSource for the CLI
├── migrations/                    ← InitialSchema baseline + incremental
├── common/guards/                 ← JwtAuthGuard, RolesGuard, VerifiedGuard
├── common/enums/                  ← booking-status, payment-status, user-role,
│                                     hotel-status, meal-plan, occupancy-type,
│                                     rate-type, verification-status, document-type
├── platform-settings/             ← key/value settings, seeded on boot
├── hotels/ room-types/ room-type-rates/ inventory/
├── agent-preferences/ agent-rate-plans/
├── bookings/                      ← hold/confirm/cancel + hold expiry cron
├── search/                        ← the availability engine
├── reports/ admin/ notifications/ email/ reviews/ agent-ratings/ upload/

frontend/src/
├── index.css                      ← the entire design system
├── config/hotelConfig.js          ← MARKET_CATEGORIES, HOTEL_CATEGORIES,
│                                     ACCOMMODATION_TYPES, CATEGORY_REQUIREMENTS
├── api/                           ← one module per backend area
├── pages/hotel/                   ← Dashboard, RoomTypes, RateCards, Inventory,
│                                     Bookings, RatePlans, Reports, Profile
├── pages/agent/                   ← Dashboard, Search, BookingCreate, Bookings, Profile
├── pages/admin/                   ← Dashboard, Agents, Hotels
```

---

## 8. Design System

Warm, premium "Kashmir-inspired" palette, deliberately avoiding the generic cold
Tailwind-slate look. All CSS variables in `frontend/src/index.css`.

- `--primary: #1a3a5c` (Dal Lake blue), `--primary-dark: #0d2137`, `--sidebar-bg: #0c1e2f`
- `--accent: #c8963e` (Kashmiri saffron)
- `--surface: #faf8f5` (warm cream — never cold white/grey)
- `--border: #e6ddd0` (warm stone), `--text-secondary: #78716c` (warm taupe)
- `--success: #2d6a4f` (Chinar green), `--warning: #c2820a`, `--danger: #b91c1c`
- Shadows use primary-tinted rgba, not flat black

**Typography:** Playfair Display (600/700) for headings via `.font-display`; DM Sans for body.

**Utility classes:** `.card`, `.card-elevated`, `.stat-card`, `.badge`
(+ `-primary/-accent/-success/-warning/-danger`), `.data-table`, `.input-base`,
`.btn-primary`, `.btn-accent`, `.section-label`, `.nav-item-active`

**Rollout status:** Hotel Dashboard redesigned. Remaining hotel pages, the agent portal
and the admin portal are not yet redesigned.

**Working convention:** design changes are delivered as **full drop-in replacement files**,
never partial diffs or snippets.

---

## 9. Conventions & Gotchas

- **Tailwind v4** — there is no `tailwind.config.js`. Theming is CSS variables in `index.css`.
- **HRACC accuracy matters** — never reintroduce "3★ Deluxe"/"4★ Deluxe" as HRACC tiers.
- **Category validation is advisory, never blocking** — a deliberate adoption decision.
- **Never `as any` on a TypeORM `create()`** — it hides misspelled columns, which are then dropped silently.
- **Read platform settings with `??`, not `||`** — several are legitimately `0` or `false`.

---

## 10. Status

**Working:** hotel profile (multi-tab), two-track classification with upgrade requests,
room types, rate cards (Local/Outbound tiers + validity), inventory calendar, agent rate
plans, preferred hotels, booking flow with three-layer pricing, hold expiry, bi-directional
reviews (`ReviewModal` wired into `AgentBookingsPage`), Cloudinary uploads, Leaflet map
picker, hotel/agent/admin dashboards, `GET /hotels/discover`, notifications with email.

**Open work and known gaps: see [`docs/GAPS.md`](docs/GAPS.md).**
