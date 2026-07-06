# Phase 2 — Jetson Nano Data Contract & Presentation Wiring (Design Spec)

**Date:** 2026-06-17
**Scope:** Define the data contract between the Jetson Nano detection model and the website, and wire the **User Dashboard** and **Live Monitoring → CCTV Analysis Detail** pages to real backend data (replacing Phase 1 mock). Strategy: **thin device, fat backend** (Approach A).

## Goal

Replace mock data with real data flowing from the model, without overclaiming what the model can produce. The device sends only what it truly detects; the backend computes ("derives") all richer presentation metrics; static layout/metadata lives in config (DB seed / admin).

Target pages:
- **User Dashboard** (`/`) — zones + per-slot status, summary cards, Schematic + Animated views.
- **Admin Live Monitoring → CCTV Analysis Detail** (`/admin/monitoring/[slug]`) — per-camera (= per-zone) feed, realtime stats, topology, AI activity stream.

## Confirmed decisions

1. **Model output (realistic):** slot occupancy (occupied/available) + vehicle count/flow. **No** license-plate OCR, **no** vehicle-type/classification.
2. **Unbacked UI fields** (plate, vehicle type): **dropped**. Activity stream is rebuilt from real events only (slot occupied/freed with dwell, vehicle counted, device health). "Recording" stays a frontend-local toggle. "Latency" dropped.
3. **Camera ↔ zone:** **1 camera = 1 zone.** `device_id` maps 1:1 to `zone_id`. The CCTV Detail page for a camera shows that camera's single zone.
4. **Contract strategy:** **Approach A — thin device, fat backend.** Device sends minimum; backend derives the rest.
5. **`counts` semantics:** **cumulative since daily reset** (device sends running totals; resilient to lost packets).
6. **Offline threshold:** **60 seconds** — a device with no ingest for >60s is `offline`.

## Source of truth

- Phase 1 mock shapes to preserve as UI contracts: [`frontend/lib/mock/zones.ts`](../../../frontend/lib/mock/zones.ts), [`frontend/lib/mock/monitoring.ts`](../../../frontend/lib/mock/monitoring.ts), `frontend/types/parking.ts`.
- Existing backend: [`backend/routers/ingest.py`](../../../backend/routers/ingest.py), [`backend/routers/parking.py`](../../../backend/routers/parking.py), [`backend/models/parking.py`](../../../backend/models/parking.py), [`backend/models/history.py`](../../../backend/models/history.py), [`backend/services/websocket_manager.py`](../../../backend/services/websocket_manager.py).

## Data classification — every UI field → its source

| UI element | Source | How |
|---|---|---|
| Slot status (dashboard grid + topology) | **Device** | `slots[].status` via ingest |
| Vehicle count / flow rate | **Device** | `counts{entered,exited}` via ingest (cumulative) |
| Occupancy %, available count, occupied count | **Derived** | aggregate slots per zone |
| Dwell / duration ("parked 42m") | **Derived** | `parking_history` occupied→available delta |
| `lastSync`, online/offline | **Derived** | now − last ingest per device; offline if >60s |
| Activity stream events | **Derived** | status transitions + count deltas |
| Zone meta (name, block, capacity, lat/lng, icon, sub_area) | **Config** | DB seed / admin |
| Camera ↔ zone, slot coords, topology layout | **Config** | DB seed / admin |
| Plate, vehicle type | **Dropped** | not model-backed |
| "Recording" toggle, latency | **UI-local / dropped** | recording = frontend state only; latency removed |

## Contract — Device → Backend (`POST /api/ingest`)

Extends the existing payload. `counts` is **optional** and **backward compatible** (existing slots-only payloads remain valid).

```json
{
  "device_id": "jetson-zone-gedung-g",
  "timestamp": "2026-06-17T10:30:00Z",
  "slots": [
    { "slot_id": "A-01", "status": "occupied" },
    { "slot_id": "A-02", "status": "available" }
  ],
  "counts": { "entered": 82, "exited": 40 }
}
```

- `device_id` equals the target `zone_id` (1 cam = 1 zone).
- `status` ∈ {`occupied`, `available`}.
- `counts` cumulative since daily reset; backend stores latest as-is (no accumulation needed).
- Auth unchanged: `X-API-Key` header (existing `verify_api_key`).

### Ingest processing (backend)
1. Resolve zone by `device_id`. If unknown device/zone → 404 (zones are seeded/configured, not auto-created).
2. For each slot: upsert status; on change, append a `parking_history` row (existing behavior).
3. Upsert `device_status` row: `last_seen = timestamp`, `last_counts = counts`.
4. Build derived zone summary + any new activity events.
5. Broadcast via WebSocket (see below).

## Data model changes (DB)

- **`zones`** (new):
  `id` (PK, str), `name`, `block`, `icon`, `capacity` (int), `lat` (float), `lng` (float), `sub_area`, `device_id` (unique), `created_at`.
- **`parking_slots`** (extend existing): add `zone_id` (FK → `zones.id`, indexed), `coord_x` (float, nullable), `coord_y` (float, nullable). Existing `slot_id` (PK), `status`, `updated_at` unchanged.
- **`device_status`** (new):
  `device_id` (PK, str), `last_seen` (datetime), `entered` (int, nullable), `exited` (int, nullable).
- **`parking_history`** (existing, unchanged): already powers dwell + events. (Dwell join is by `slot_id`; `zone_id` reachable via the slot.)

Migration via Alembic (already a dependency).

**DB target: Supabase Postgres** (decided 2026-06-17). Project `smart-parking`, ref `rpbwkztraztctklmixsk`, region `ap-southeast-1`. Access via existing **SQLAlchemy** — only `DATABASE_URL` changes; `psycopg2-binary` and the SQLite/Postgres branch in `database.py` already support it. Connection via session pooler:
`postgresql://postgres.rpbwkztraztctklmixsk:[DB-PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres`, stored in `backend/.env` (gitignored). Connection verified 2026-06-17 (Postgres 17.6). Old `parking.db` (SQLite) is abandoned, not migrated — `zones`/`parking_slots` re-seeded fresh on Supabase. Schema stays standard Postgres.

## Read API + real-time (Backend → Frontend)

- `GET /api/zones` — list of zones, each with nested slots and a derived summary block (total/available/occupied/occupancy_rate, online, last_seen). Powers the **User Dashboard**.
- `GET /api/zones/{id}` — single zone: meta + slots (with coords) + derived stats + recent activity events. Powers **CCTV Analysis Detail**.
- `GET /api/parking/status` — keep existing global summary for backward compatibility (public landing).
- `WS /ws/parking` — on every ingest, broadcast `{ zone_id, summary, slots, events }`. Extends the current broadcast shape (which is `device_id` + flat `slots`). Both dashboard and CCTV Detail subscribe.

### Derived activity events (replaces mock `aiActivity` / `activityStream`)
Built backend-side from transitions, each `{ type, zone_id, slot_id?, message, timestamp }`:
- `slot_occupied` — slot went available→occupied.
- `slot_freed` — occupied→available, message includes derived dwell ("parked 42m").
- `vehicle_count` — `entered`/`exited` changed since last ingest.
- `device_health` — online/offline transition crossing the 60s threshold.

## Frontend wiring

- Replace static imports of `zones.ts` / `monitoring.ts` with fetches to `/api/zones` and `/api/zones/{id}`, plus a WebSocket subscription for live updates.
- Keep the existing TypeScript shapes (`Zone`, `Slot`, camera/detail types) as the API response contract so components need minimal change; map API → these types in `frontend/lib/api.ts`.
- CCTV Detail: `slug` resolves to a camera whose `device_id`/`zone_id` drives the detail fetch. Drop plate/vehicle-type rendering; render the derived activity events. "Record All Streams" / "Export Footage" remain non-functional UI for this phase (visual only), explicitly out of scope.

## Out of scope (this spec)

- License-plate OCR, vehicle-type classification (model can't produce them).
- Footage recording/export, switch-camera backend behavior (UI buttons stay visual).
- Admin Reports/Slots-management backend wiring (separate spec).
- Real Jetson Nano hardware integration/testing — contract is hardware-ready, but validated with a dummy/simulated sender.
- Map page (`/map`) real geo wiring.

## Open implementation notes

- Daily reset of `counts` is the device's responsibility; backend trusts the cumulative value and does not reset.
- `device_status.last_seen` drives online/offline; a lightweight check (per-request compute vs background task) is decided at planning time — default to compute-on-read (`now − last_seen > 60s`).
- Seed script needed to populate `zones` + `parking_slots` (with coords) from the current `zones.ts` mock so existing UI layout is preserved.
