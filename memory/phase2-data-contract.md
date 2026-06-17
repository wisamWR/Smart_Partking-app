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

DB is [[supabase-project]]. Status: spec written, awaiting user spec-review then writing-plans.
