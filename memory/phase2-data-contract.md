---
name: phase2-data-contract
description: Phase 2 goal + locked decisions for wiring Jetson model output to User Dashboard & CCTV Analysis Detail
metadata:
  type: project
---

Phase 2 = replace Phase-1 mock data with real data from Jetson Nano model. Focus pages: **User Dashboard** (`/`) and **Admin Live Monitoring → CCTV Analysis Detail** (`/admin/monitoring/[slug]`).

Spec: `docs/superpowers/specs/2026-06-17-phase2-data-contract-design.md`.

Locked decisions:

- Strategy: **thin device, fat backend** (Approach A). Device sends minimum, backend derives the rest.
- Model emits ONLY slot occupancy + vehicle count/flow. NO plate OCR, NO vehicle-type classification.
- Unbacked UI fields (plate, vehicle type, latency) **dropped**. Activity stream rebuilt from real events (slot occupied/freed + dwell, vehicle count, device health).
- **1 camera = 1 zone**; `device_id` == `zone_id`.
- `counts` = cumulative since daily reset.
- Offline threshold = 60s since last ingest.
- Extended ingest payload adds optional `counts{entered,exited}`; backward compatible.
- New DB tables: `zones`, `device_status`; `parking_slots` gains `zone_id`+`coord_x/y`. `parking_history` already powers dwell/events.
- New read API: `GET /api/zones`, `GET /api/zones/{id}`; extended `WS /ws/parking`.

DB is [[supabase-project]].

Status (2026-06-17): IMPLEMENTED on branch `phase2-data-contract`. Plan `docs/superpowers/plans/2026-06-17-phase2-data-contract.md` - 12 tasks done, 16 backend tests pass, frontend tsc clean. Verified live end-to-end on Supabase (Jetson ingest → derived summary/dwell/events → Dashboard + CCTV Detail). New backend: models `Zone`/`DeviceStatus`, `parking_slots.zone_id/coord_x/coord_y`, `services/derive.py`, `services/seed.py`, `routers/zones.py`, zone-scoped WS. Frontend: `lib/use-live-zones.ts`, wired `(user)/layout.tsx` + `admin/monitoring/[slug]/page.tsx`.

Gotchas learned: (1) app config loads `backend/.env` by ABSOLUTE path or it silently falls back to SQLite; (2) Postgres enforces the slot→zone FK so seed must flush zones first (SQLite test engine now sets PRAGMA foreign_keys=ON); (3) ingest normalizes tz-aware timestamps to naive UTC. Not merged yet (still on branch). Out of scope: admin reports/dashboard wiring, map page, recording/export buttons.
