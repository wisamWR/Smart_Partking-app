git push -u origin backup-before-refactor# Admin Real-Data Migration — Design

**Date:** 2026-06-18
**Branch:** phase2-data-contract
**Goal:** Remove all dummy/mock data from the three admin pages and drive them
from real backend signals. Where a widget has no real data source, remove it
(per product decision: honest UI). Where a real signal can be honestly derived,
derive it.

## Context

The system tracks **slot occupancy only** (ROI/CV detection per zone/slot). It has
**no ANPR / plate reader, no vehicle entry/exit gate, no CCTV telemetry, no alert
engine, no per-vehicle session tracking**. The phase-1 admin UI was built against
mock data (`frontend/lib/mock/{admin,reports,monitoring}.ts`) that invents those
non-existent capabilities. This migration aligns the UI with what the backend
actually produces.

## Real data sources

| Source | Auth | Provides |
|---|---|---|
| `GET /api/zones` | public | per-zone `summary` (total/occupied/available/capacity/occupancy_rate), `online`, `last_seen`, `slots[]`, `camera_slug`, `block`, `sub_area` |
| `GET /api/zones/{id}` | public | the above + `events[]` (slot_occupied / slot_freed, with dwell minutes), last 20 |
| `GET /api/reports` | Bearer (`admin_token`) | global slot-transition history: `{id, slot_id, status, timestamp}`, last 100, optional `start_date`/`end_date` |
| `GET /api/reports/trend` | Bearer | hourly occupancy series — **rewritten to true historical** (see Backend Changes) |
| `GET /api/reports/export` | Bearer (header or `?token=`) | CSV of history, optional date filters |
| WS `/ws/parking` | — | live snapshot / per-zone slot updates |

### Auth pattern for client widgets

Auth-gated widgets follow the established `app/admin/slots/page.tsx` pattern:
client component → `localStorage.getItem('admin_token')` → `Authorization: Bearer`
→ on `401` clear token and `router.push('/admin/login')`. The admin layout already
guards the route, so token presence is assured for rendered pages.

Public widgets (anything sourced only from `/api/zones`) may stay in server
components.

## Backend Changes

**1. Rewrite `GET /api/reports/trend`** (`backend/routers/reports.py`)

Replace the hardcoded base curve (`[20, 45, 80, 65, 75, 90, 50, 15]` blended with
current rate) with a real hourly occupancy series computed from `ParkingHistory`.

- Bucket slot-transition rows by hour-of-day.
- For each bucket, estimate average occupancy. Simplest honest approach: walk the
  chronological history maintaining a running set of currently-occupied slots, and
  for each hour bucket record the occupancy rate against total slot count.
- Return the same response shape (`[{hour, occupancy}]`) so the frontend contract
  is unchanged.
- **Sparse-data behaviour:** until enough history accumulates, the series will be
  short or flat. That is acceptable and honest. Return whatever buckets exist;
  empty history → empty array (frontend renders an empty/"collecting data" state).

No DB migration required — `ParkingHistory` already exists and is populated by ingest.

## Frontend Changes

### Shared helper — `frontend/lib/admin-view.ts` (new)

Houses the view-model types currently leaking out of `lib/mock/*` plus pure derive
functions, so widgets import from a real module:

- View-model types: `AdminStat`, `ZoneOverviewItem`, `BarColor`, `ReportStat`,
  `Camera`, `CamTone`, etc. (moved from mock files, unchanged shape).
- `deriveSystemHealth(zones)` → online device count, last sync time.
- `deriveAlerts(zones)` → list of `{severity, title, desc}` for zones `>= 95%`
  full or with offline device (`!online`).
- `mapHistoryToActivity(logs)` → activity-feed rows `{slot_id, status, timestamp}`
  rendered as "Slot X occupied / freed".
- `barColor(pct)` and similar presentational helpers (already duplicated in pages).

### Dashboard — `app/admin/dashboard`

| Widget | Action |
|---|---|
| Stat cards, busiest area, current rate, `ZoneOverview` | already real — keep |
| `OccupancyTrendChart` | convert to client widget, fetch real `/api/reports/trend` |
| `RealtimeActivity` | client widget, fetch `/api/reports`, render real slot-transition feed (no plates) |
| `SystemHealth` | derive from zones `online`/`last_seen`; remove fake "AI Detection / CCTV 98% / server" copy |
| type imports from `lib/mock/admin` | repoint to `lib/admin-view` |

Page stays a server component for the public-zones shell; auth widgets are nested
client components.

### Reports — `app/admin/reports` (page → client component)

The whole page needs the admin token, so convert it to a client component.

| Widget | Action |
|---|---|
| `reportStats` | drop "Total Vehicles Today" (no vehicle identity). Keep: Avg Occupancy Rate (real), Active Sessions = occupied count (proxy), Peak Hour (derived = max bucket of real trend) |
| `OccupancyTrendsChart` | real `/api/reports/trend` |
| `SystemStatusCard` | derive from zones `online` (same helper as SystemHealth) |
| `BusiestZoneCard` | real occupancy from zones; **drop `avgDuration` and `turnover`** (no session tracking) |
| `ZoneBreakdown` | real from zones (name, sub_area, occupied/total, pct) |
| `ActivityLogTable` | drop plate / entry / exit / duration columns → render real `/api/reports` rows as Slot / Status / Time |
| Export buttons | wire **Export Excel** to `/api/reports/export` (download link with `?token=`); **remove Export PDF and Print Report** (no backend) |
| Filter bar | replace hardcoded `'Today (Oct 24, 2025)'` etc. with a real date-range that feeds `start_date`/`end_date` on both history and export. Zone/status dropdowns: remove if not backed, or filter client-side over fetched rows |

### Monitoring — `app/admin/monitoring`

| Widget | Action |
|---|---|
| Camera cards (from zones), "Cameras Online" count | already real — keep |
| "Record All Streams", "Add New Camera", "Server Sync: Active" | remove (no backend capability) |
| `CriticalAlerts` | replace mock with `deriveAlerts(zones)` — zone `>= 95%` full or offline device |
| `ActivityStream` | client widget, real slot-transition feed (`/api/reports`) |
| Detail `[slug]/page.tsx` | already real (fetchZone, events, ROI/Case view) — keep; **remove fake "Switch Camera" / "Export Footage" buttons** |
| `components/admin/monitoring/detail/CameraTopology.tsx` + its `camTopoDots` source | delete — dead code (unused since `LiveTopologyView` replaced it) |

### Cleanup

- Delete `frontend/lib/mock/admin.ts`, `reports.ts`, `monitoring.ts` once all
  consumers migrate.
- `frontend/lib/mock/zones.ts` is **out of scope** here (user-facing pages) — leave
  untouched; verify no admin widget imports it before deleting mock dir wholesale.

## Decisions (resolved during brainstorming)

- Non-backed widgets → **remove** (not placeholder, not "coming soon").
- Scope → **all three admin pages** in this pass.
- Trend chart → **rewrite to true historical** from `ParkingHistory`.
- Alerts + System Health → **derive from real zone signals**.
- Activity feed source → **global `/api/reports` history** (simplest; not per-zone aggregation).
- Export auth → **token via `?token=` query param** on the download link.

## Out of Scope

- User-facing pages and `lib/mock/zones.ts`.
- Any ANPR / plate / vehicle-identity feature (no hardware).
- Real CCTV telemetry / alert engine / session tracking.
- WS wiring for admin activity feed (poll-on-load is sufficient for v1; live push optional later).

## Testing

- Backend: unit test new `/api/reports/trend` aggregation against a seeded
  `ParkingHistory` fixture (known occupancy → known hourly series); empty-history → `[]`.
- Frontend: verify each migrated page renders with the live backend and no
  `lib/mock/*` import remains (grep gate). Confirm 401 path redirects to login.
- Manual: load all three admin pages against the running backend; confirm numbers
  match `/api/zones` and no fabricated values (plates, CCTV %, vehicle counts) appear.
