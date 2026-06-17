# ROI Overlay — Jetson Implementation Page (Case 1) Design Spec

**Date:** 2026-06-17
**Scope:** Turn the admin **CCTV Analysis Detail** page into the real Jetson-model implementation view for a first parking case ("Case 1"): a camera frame with the 18 ROI polygons drawn on top, colored per detected slot status — mirroring the reference Streamlit app (`C:\Users\wisam\Documents\All_tugas\Sem4\Supervisi\test\app.py`). Builds on the Phase 2 data contract (`2026-06-17-phase2-data-contract-design.md`).

## Goal

Provide the page a real Jetson Nano will feed. The Jetson runs YOLO + ROI detection locally and posts only per-slot status; the website stores the ROI geometry as display config and visualizes it. When a real device connects, nothing on the website changes — it already renders whatever statuses arrive.

## Model reference (how the Jetson works)

From `app.py`: a YOLO model detects vehicles; each parking slot is a 4-point ROI polygon (normalized 0–1 coords); a detection "occupies" a slot when its bbox overlaps the polygon past a threshold. Output per slot = `occupied` / `empty`. ROI source for Case 1: `test_assets/roi/new-json-parking.txt` — 18 polygons.

## Confirmed decisions

1. **Jetson = one self-contained unit per lot.** It owns + runs the ROI and sends only per-slot status via the existing `/api/ingest` contract. Other lots would each get their own Jetson = their own zone.
2. **Website stores a copy of the ROI polygons** as slot display config (defined once in `new-json-parking.txt`, deployed to Jetson for detection AND seeded into the website for rendering). The website never receives geometry from the device.
3. **Add, don't replace:** Case 1 is a new zone alongside the existing 5 demo zones.
4. **Case 1 excluded from the dummy generator** — it represents a real device, so it stays at its seeded status and shows `offline` until a real Jetson posts. The 5 demo zones keep toggling.
5. **Seed status:** all 18 slots start `available` (overlay fully green).
6. **Background image:** the existing reference photo `test_assets/roi/image.png` (the photo the ROI was traced on) copied into the frontend; the overlay draws on top. Swappable later.
7. **Rendering:** SVG overlay, `viewBox="0 0 1 1"`, normalized polygon points map directly. Green = empty, red = occupied, label `S1`–`S18`.

## Slot identity & ordering

Slots are `S1`–`S18` matching the ROI file order so the Jetson's ROI polygon index `i` maps to `S{i+1}`:
- **S1–S7 = bottom row** (7 slots; file lines 2–8, larger y ≈ 0.4–0.99)
- **S8–S18 = top row** (11 slots; file lines 9–19, smaller y ≈ 0.23–0.49)

Slot ids are globally unique (no collision with existing `A-01`, `C-01`, … zones).

## Backend changes

- **`ParkingSlot`**: add nullable `roi_polygon` using SQLAlchemy's `JSON` column type (stores native `json` on Postgres/Supabase, serialized text on SQLite) holding a list of `{ "x": float, "y": float }`, normalized 0–1. Existing slots remain `null`. Schema is created fresh via `create_all` (the new column needs the `case-1` rows; existing Supabase `parking_slots` predates it, so the column must be added — drop & recreate `parking_slots`/`zones` on Supabase since there is no real data yet, then re-seed).
- **Seed (`services/seed.py`)**: append a `case-1` zone:
  - `id="case-1"`, `name="Case 1 — Parkiran Uji"`, `block="Jetson Test Lot"`, `icon="cpu"`, `capacity=18`, `device_id="jetson-case-1"`, `camera_slug="case-1"`, `sub_area="ROI Detection"`.
  - 18 slots `S1`–`S18`, each `status="available"`, `roi_polygon` set from `new-json-parking.txt` (verbatim, file order). `coord_x/coord_y` left null (animated-view coords are for the user dashboard only).
- **`/api/zones/{id}` + `/api/zones`**: include `roi_polygon` in each slot dict (omit/`null` when absent).
- **Dummy generator (`services/dummy_data.py`)**: skip zones whose `device_id` starts with `jetson-case` (or an explicit exclude set `{"case-1"}`) so Case 1 is never auto-toggled.
- **Ingest** unchanged — `{device_id:"jetson-case-1", slots:[{slot_id:"S1", status:"occupied"}, …]}` already works; broadcast already carries slots.

## Frontend changes

- **Types**: add `roi_polygon?: { x: number; y: number }[]` to the `Slot` type (and it flows through `ZoneApi`/`ZoneDetailApi`).
- **New component `RoiOverlay`** (`components/admin/monitoring/detail/RoiOverlay.tsx`):
  - Props: `slots: Slot[]`, `imageSrc: string`, `online: boolean`.
  - Renders the background image with an absolutely-positioned SVG (`viewBox="0 0 1 1"`, `preserveAspectRatio` matching the image) containing one `<polygon>` per slot that has `roi_polygon`, filled translucent green/red by status with a stroke, plus a centered `S{n}` label.
  - LIVE/OFFLINE badge from `online`.
- **CCTV Detail page** (`app/admin/monitoring/[slug]/page.tsx`): when the resolved zone has slots with `roi_polygon`, render `RoiOverlay` (background `"/parking/case-1.png"`) in the left column instead of `CctvFeed`; otherwise keep `CctvFeed`. `RealtimeStats`, `LiveTopologyView`, `AIActivityStream` already consume live zone data and work for 18 slots unchanged.
- **Asset**: copy `test_assets/roi/image.png` → `frontend/public/parking/case-1.png`.
- Live recolor: the existing WS slot-merge path updates statuses; the overlay re-renders. (The CCTV detail page is currently server-rendered per request; live recolor of the overlay requires the page to receive WS updates. See "Live updates" below.)

## Live updates on CCTV Detail

The dashboard already merges WS updates via `ZoneProvider`. The CCTV Detail page is a server component that fetches once. To get live recolor without a full redesign: wrap the Case 1 detail view's dynamic parts (overlay + stats + activity) in a small client component that takes the server-fetched zone as initial state and subscribes to the parking WS, merging updates for `zone_id === "case-1"`. Static chrome (header, buttons) stays server-rendered. This reuses the existing `connectParkingWebSocket` and the broadcast shape (`{zone_id, slots, summary, events}`).

## Out of scope

- Live camera video / Jetson sending frames (only status is sent; background is a static photo).
- Editing ROI polygons in the UI (geometry is config, authored in the ROI file).
- User dashboard changes (stays as-is, demo zones keep toggling).
- Additional cases beyond Case 1 (same pattern repeats per new Jetson/zone).
- YOLO/detection code (lives on the Jetson, not the website).

## Testing

- Backend: extend seed test to assert `case-1` exists with 18 slots all `available` and each slot has a 4-point `roi_polygon`; assert `/api/zones/case-1` returns `roi_polygon` per slot; assert the dummy generator never selects `case-1`.
- Frontend: `tsc --noEmit` clean; manual smoke — open `/admin/monitoring/case-1`, confirm 18 labeled polygons render green over the photo, OFFLINE badge shows; POST an ingest for `jetson-case-1` flipping some slots to `occupied` and confirm they turn red (after refresh, and live once the client subscription is in place).
