# ROI Overlay — Case 1 Jetson Implementation Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the admin CCTV Analysis Detail page render a real Jetson-model view for "Case 1": a parking photo with 18 ROI polygons colored green/red per slot status, fed by the existing ingest contract.

**Architecture:** Add ROI polygon geometry to slots as display config and seed a `case-1` zone (18 slots) from `new-json-parking.txt`. The Jetson posts per-slot status (existing `/api/ingest`); the website stores the geometry and draws an SVG overlay, recoloring live via WebSocket. Case 1 is excluded from the demo dummy generator.

**Tech Stack:** FastAPI, SQLAlchemy 2.0 (`JSON` column), Supabase Postgres, pytest, Next.js 16 App Router (server + client components), React, SVG, Tailwind v4.

---

## File Structure

**Backend:**
- Modify `backend/models/parking.py` — add `roi_polygon` JSON column
- Modify `backend/services/seed.py` — append `case-1` zone + 18 ROI slots
- Modify `backend/routers/zones.py` — include `roi_polygon` in slot dicts
- Modify `backend/services/dummy_data.py` — exclude `case-1`
- Modify `backend/tests/test_seed.py`, `backend/tests/test_zones.py` — cover ROI + case-1
- Create `backend/tests/test_dummy_excludes_case1.py`

**Frontend:**
- Modify `frontend/types/parking.ts` — add `roi_polygon` to `Slot`
- Create `frontend/public/parking/case-1.png` — reference photo (copied)
- Create `frontend/components/admin/monitoring/detail/RoiOverlay.tsx` — SVG overlay
- Create `frontend/components/admin/monitoring/detail/CaseLiveView.tsx` — client wrapper (WS live)
- Modify `frontend/app/admin/monitoring/[slug]/page.tsx` — render Case-1 view when slots have ROI

> **Next.js note:** v16.2.6. `'use client'` for the live wrapper; the page stays a server component with `export const dynamic = 'force-dynamic'` (already set). Per `frontend/AGENTS.md`, check `node_modules/next/dist/docs/` if unsure.

---

## Task 1: Add `roi_polygon` column + seed Case 1 zone

**Files:**
- Modify: `backend/models/parking.py`
- Modify: `backend/services/seed.py`
- Modify: `backend/tests/test_seed.py`

- [ ] **Step 1: Write the failing test**

Append to `backend/tests/test_seed.py`:
```python
def test_case1_zone_seeded_with_roi(db_session):
    seed_zones_and_slots(db_session)
    from backend.models.zone import Zone
    from backend.models.parking import ParkingSlot
    z = db_session.query(Zone).filter_by(id="case-1").first()
    assert z is not None
    assert z.device_id == "jetson-case-1"
    assert z.camera_slug == "case-1"
    assert z.capacity == 18
    slots = db_session.query(ParkingSlot).filter_by(zone_id="case-1").all()
    assert len(slots) == 18
    assert all(s.status == "available" for s in slots)
    # every case-1 slot carries a 4-point ROI polygon of {x,y} dicts
    for s in slots:
        assert s.roi_polygon is not None
        assert len(s.roi_polygon) == 4
        assert set(s.roi_polygon[0].keys()) == {"x", "y"}
    # ids S1..S18 present
    ids = {s.slot_id for s in slots}
    assert ids == {f"S{i}" for i in range(1, 19)}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_seed.py::test_case1_zone_seeded_with_roi -q`
Expected: FAIL — `AttributeError: ... roi_polygon` (column missing) or `case-1` not found.

- [ ] **Step 3: Add the column**

In `backend/models/parking.py`, add `JSON` to the imports and a column. Final file:
```python
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, JSON, func
from backend.database import Base


class ParkingSlot(Base):
    __tablename__ = "parking_slots"

    slot_id = Column(String, primary_key=True, index=True)
    status = Column(String, nullable=False, default="available")  # 'available' or 'occupied'
    updated_at = Column(DateTime, nullable=False, default=func.now(), onupdate=func.now())
    zone_id = Column(String, ForeignKey("zones.id"), index=True, nullable=True)
    coord_x = Column(Float, nullable=True)
    coord_y = Column(Float, nullable=True)
    roi_polygon = Column(JSON, nullable=True)  # list of {"x":float,"y":float}, normalized 0-1
```

- [ ] **Step 4: Add the Case 1 seed data**

In `backend/services/seed.py`, add this constant ABOVE the `ZONE_SEED` list (after the `X = [...]` line):
```python
# Case 1 — Jetson ROI implementation lot. 18 slots from new-json-parking.txt
# (file order): S1-S7 bottom row, S8-S18 top row. Normalized 0-1, 4 points each.
CASE1_ROI = [
    ("S1",  [(0.76, 0.53), (0.70, 0.58), (0.61, 0.46), (0.64, 0.41)]),
    ("S2",  [(0.69, 0.58), (0.66, 0.62), (0.56, 0.50), (0.60, 0.45)]),
    ("S3",  [(0.64, 0.61), (0.56, 0.69), (0.49, 0.53), (0.53, 0.47)]),
    ("S4",  [(0.45, 0.59), (0.50, 0.56), (0.56, 0.76), (0.50, 0.81)]),
    ("S5",  [(0.50, 0.82), (0.43, 0.87), (0.38, 0.65), (0.44, 0.61)]),
    ("S6",  [(0.42, 0.89), (0.35, 0.94), (0.31, 0.69), (0.38, 0.65)]),
    ("S7",  [(0.34, 0.94), (0.26, 0.99), (0.23, 0.73), (0.30, 0.69)]),
    ("S8",  [(0.61, 0.23), (0.62, 0.36), (0.57, 0.36), (0.56, 0.24)]),
    ("S9",  [(0.56, 0.23), (0.57, 0.36), (0.52, 0.38), (0.52, 0.25)]),
    ("S10", [(0.46, 0.27), (0.51, 0.27), (0.51, 0.39), (0.46, 0.38)]),
    ("S11", [(0.46, 0.27), (0.46, 0.39), (0.42, 0.38), (0.41, 0.26)]),
    ("S12", [(0.40, 0.24), (0.41, 0.39), (0.37, 0.40), (0.35, 0.26)]),
    ("S13", [(0.34, 0.26), (0.36, 0.43), (0.31, 0.44), (0.30, 0.28)]),
    ("S14", [(0.29, 0.28), (0.30, 0.44), (0.26, 0.45), (0.25, 0.26)]),
    ("S15", [(0.24, 0.29), (0.25, 0.47), (0.19, 0.48), (0.19, 0.29)]),
    ("S16", [(0.18, 0.28), (0.18, 0.48), (0.12, 0.49), (0.14, 0.29)]),
    ("S17", [(0.13, 0.29), (0.11, 0.48), (0.05, 0.49), (0.07, 0.30)]),
    ("S18", [(0.06, 0.30), (0.04, 0.51), (0.01, 0.50), (0.02, 0.32)]),
]
```

Then append a `case-1` entry to the END of the `ZONE_SEED` list (its `slots` use the 4-tuple `(slot_id, status, coord_x, coord_y)` shape used by the seeder, with coords `None`):
```python
    {
        "id": "case-1", "name": "Case 1 — Parkiran Uji", "block": "Jetson Test Lot",
        "icon": "cpu", "capacity": 18, "lat": None, "lng": None,
        "sub_area": "ROI Detection", "device_id": "jetson-case-1",
        "camera_slug": "case-1",
        "slots": [(sid, "available", None, None) for sid, _poly in CASE1_ROI],
    },
```

- [ ] **Step 5: Set `roi_polygon` during seeding**

In `backend/services/seed.py`, the slot-insert loop currently builds `ParkingSlot(...)` without `roi_polygon`. Build a lookup and pass it. Replace the slot-insert loop (the second `for z in ZONE_SEED:` block that adds `ParkingSlot`) with:
```python
    roi_by_id = {sid: [{"x": x, "y": y} for (x, y) in poly] for sid, poly in CASE1_ROI}
    for z in ZONE_SEED:
        for slot_id, status, cx, cy in z["slots"]:
            db.add(ParkingSlot(
                slot_id=slot_id, status=status, zone_id=z["id"],
                coord_x=cx, coord_y=cy, updated_at=now,
                roi_polygon=roi_by_id.get(slot_id),
            ))
    db.commit()
```
(Leave the zones-first flush loop above it unchanged.)

- [ ] **Step 6: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_seed.py -q`
Expected: PASS (all seed tests, including the new one).

- [ ] **Step 7: Recreate Supabase schema + reseed (real DB has no `roi_polygon` column yet)**

`create_all` does not ALTER existing tables. Since there is no real data, drop & recreate the affected tables on Supabase, then reseed:
```bash
cd /c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/web-deploy
./venv/Scripts/python.exe -c "
from dotenv import load_dotenv; load_dotenv('backend/.env')
from backend.database import engine, Base, SessionLocal
import backend.models
from sqlalchemy import text
with engine.begin() as c:
    c.execute(text('DROP TABLE IF EXISTS parking_history CASCADE'))
    c.execute(text('DROP TABLE IF EXISTS parking_slots CASCADE'))
    c.execute(text('DROP TABLE IF EXISTS device_status CASCADE'))
    c.execute(text('DROP TABLE IF EXISTS zones CASCADE'))
Base.metadata.create_all(bind=engine)
from backend.services.seed import seed_zones_and_slots
db=SessionLocal()
try:
    seed_zones_and_slots(db)
finally:
    db.close()
with engine.connect() as c:
    n=c.execute(text(\"select count(*) from parking_slots where zone_id='case-1'\")).scalar()
    print('case-1 slots:', n)
"
```
Expected: `case-1 slots: 18`.

- [ ] **Step 8: Commit**

```bash
git add backend/models/parking.py backend/services/seed.py backend/tests/test_seed.py
git commit -m "feat: add roi_polygon column and seed Case 1 zone (18 ROI slots)"
```

---

## Task 2: Return `roi_polygon` from the zones API

**Files:**
- Modify: `backend/routers/zones.py`
- Modify: `backend/tests/test_zones.py`

- [ ] **Step 1: Write the failing test**

Append to `backend/tests/test_zones.py`:
```python
def test_case1_zone_returns_roi_polygons(client, db_session):
    seed_zones_and_slots(db_session)
    r = client.get("/api/zones/case-1")
    assert r.status_code == 200
    data = r.json()
    assert len(data["slots"]) == 18
    s1 = next(s for s in data["slots"] if s["id"] == "S1")
    assert len(s1["roi_polygon"]) == 4
    assert set(s1["roi_polygon"][0].keys()) == {"x", "y"}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_zones.py::test_case1_zone_returns_roi_polygons -q`
Expected: FAIL — `KeyError: 'roi_polygon'`.

- [ ] **Step 3: Include `roi_polygon` in the slot dict**

In `backend/routers/zones.py`, update `_slot_dict`:
```python
def _slot_dict(s: ParkingSlot) -> dict:
    out = {"id": s.slot_id, "status": s.status}
    if s.coord_x is not None and s.coord_y is not None:
        out["coord"] = {"x": s.coord_x, "y": s.coord_y}
    if s.roi_polygon is not None:
        out["roi_polygon"] = s.roi_polygon
    return out
```

- [ ] **Step 4: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_zones.py -q`
Expected: PASS (all zones tests).

- [ ] **Step 5: Commit**

```bash
git add backend/routers/zones.py backend/tests/test_zones.py
git commit -m "feat: expose roi_polygon in zones API"
```

---

## Task 3: Exclude Case 1 from the dummy generator

**Files:**
- Modify: `backend/services/dummy_data.py`
- Create: `backend/tests/test_dummy_excludes_case1.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_dummy_excludes_case1.py`:
```python
from backend.services.seed import seed_zones_and_slots
from backend.services.dummy_data import selectable_zones


def test_case1_excluded_from_dummy(db_session):
    seed_zones_and_slots(db_session)
    zones = selectable_zones(db_session)
    ids = {z.id for z in zones}
    assert "case-1" not in ids
    assert "gate-1" in ids  # demo zones still simulated
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_dummy_excludes_case1.py -q`
Expected: FAIL — `ImportError: cannot import name 'selectable_zones'`.

- [ ] **Step 3: Add `selectable_zones` and use it**

In `backend/services/dummy_data.py`, add a helper and use it where zones are queried. Add near the top (after imports):
```python
# Zones representing real devices (not simulated by the demo generator).
REAL_DEVICE_ZONE_IDS = {"case-1"}


def selectable_zones(db):
    """Demo-simulatable zones (excludes real-device zones like Case 1)."""
    return [
        z for z in db.query(Zone).order_by(Zone.id).all()
        if z.id not in REAL_DEVICE_ZONE_IDS
    ]
```
Then in `start_dummy_data_generator`, replace the line `zones = db.query(Zone).order_by(Zone.id).all()` with:
```python
            zones = selectable_zones(db)
```
(Leave the rest of the loop unchanged.)

- [ ] **Step 4: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_dummy_excludes_case1.py -q`
Expected: PASS.

- [ ] **Step 5: Run full backend suite**

Run: `./venv/Scripts/python.exe -m pytest backend/tests -q`
Expected: PASS (all).

- [ ] **Step 6: Commit**

```bash
git add backend/services/dummy_data.py backend/tests/test_dummy_excludes_case1.py
git commit -m "feat: exclude Case 1 (real device) from dummy generator"
```

---

## Task 4: Frontend type + reference image asset

**Files:**
- Modify: `frontend/types/parking.ts`
- Create: `frontend/public/parking/case-1.png`

- [ ] **Step 1: Add `roi_polygon` to the `Slot` type**

In `frontend/types/parking.ts`, update the `Slot` interface:
```typescript
export interface Slot {
  id: string;                 // e.g. "A-02"
  status: SlotStatus;
  coord?: { x: number; y: number }; // percent position over animated scene
  roi_polygon?: { x: number; y: number }[]; // normalized 0-1 ROI polygon (Case 1)
}
```

- [ ] **Step 2: Copy the reference photo into public/**

```bash
cd /c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/web-deploy
mkdir -p frontend/public/parking
cp "/c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/test/test_assets/roi/image.png" frontend/public/parking/case-1.png
ls -la frontend/public/parking/case-1.png
```
Expected: file exists (~680KB).

- [ ] **Step 3: Typecheck**

Run: `cd frontend && npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 4: Commit**

```bash
cd /c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/web-deploy
git add frontend/types/parking.ts frontend/public/parking/case-1.png
git commit -m "feat(fe): add roi_polygon type and Case 1 reference image"
```

---

## Task 5: `RoiOverlay` component

**Files:**
- Create: `frontend/components/admin/monitoring/detail/RoiOverlay.tsx`

- [ ] **Step 1: Create the component**

Create `frontend/components/admin/monitoring/detail/RoiOverlay.tsx`:
```tsx
import Image from 'next/image';
import type { Slot } from '@/types/parking';

interface RoiOverlayProps {
  slots: Slot[];
  imageSrc: string;
  online: boolean;
}

// Draws the ROI polygons (normalized 0-1) over the parking photo, colored by
// slot status. Mirrors the Streamlit detection overlay.
export default function RoiOverlay({ slots, imageSrc, online }: RoiOverlayProps) {
  const roiSlots = slots.filter((s) => s.roi_polygon && s.roi_polygon.length >= 3);
  return (
    <div className="rounded-2xl bg-surface p-3 shadow-sm border border-slate-200">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900">
        <Image
          src={imageSrc}
          alt="Parking camera frame"
          fill
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
          priority
        />
        <span
          className={`absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold text-white ${online ? 'bg-red-500' : 'bg-slate-500'}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" /> {online ? 'LIVE' : 'OFFLINE'}
        </span>

        <svg
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {roiSlots.map((s) => {
            const occupied = s.status === 'occupied';
            const pts = s.roi_polygon!.map((p) => `${p.x},${p.y}`).join(' ');
            const cx = s.roi_polygon!.reduce((a, p) => a + p.x, 0) / s.roi_polygon!.length;
            const cy = s.roi_polygon!.reduce((a, p) => a + p.y, 0) / s.roi_polygon!.length;
            const stroke = occupied ? '#f43f5e' : '#10b981';
            const fill = occupied ? 'rgba(244,63,94,0.35)' : 'rgba(16,185,129,0.30)';
            return (
              <g key={s.id}>
                <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={0.004} />
                <text
                  x={cx}
                  y={cy}
                  fill="#ffffff"
                  fontSize={0.022}
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,0.6)', strokeWidth: 0.006 }}
                >
                  {s.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-2 pt-3 pb-1 text-[11px] font-semibold text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#10b981' }} /> Empty
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: '#f43f5e' }} /> Occupied
        </span>
        <span className="ml-auto">{roiSlots.length} ROI slots</span>
      </div>
    </div>
  );
}
```

> If `next/image` with a local `/parking/case-1.png` causes config friction in this Next version, fall back to a plain `<img src={imageSrc} className="absolute inset-0 h-full w-full object-cover" />` inside the relative container. Verify in Task 7 smoke test.

- [ ] **Step 2: Typecheck**

Run: `cd frontend && npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
cd /c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/web-deploy
git add frontend/components/admin/monitoring/detail/RoiOverlay.tsx
git commit -m "feat(fe): add RoiOverlay SVG component"
```

---

## Task 6: `CaseLiveView` client wrapper (live recolor via WS)

**Files:**
- Create: `frontend/components/admin/monitoring/detail/CaseLiveView.tsx`

- [ ] **Step 1: Create the client component**

Create `frontend/components/admin/monitoring/detail/CaseLiveView.tsx`:
```tsx
'use client';
import { useEffect, useState } from 'react';
import type { ZoneDetailApi, Slot, ActivityEvent } from '@/types/parking';
import { connectParkingWebSocket } from '@/lib/socket';
import RoiOverlay from './RoiOverlay';
import RealtimeStats from './RealtimeStats';
import AIActivityStream from './AIActivityStream';

// Holds the server-fetched Case 1 zone as initial state and recolors live as
// the parking WebSocket pushes status updates for this zone.
export default function CaseLiveView({ initialZone }: { initialZone: ZoneDetailApi }) {
  const [zone, setZone] = useState<ZoneDetailApi>(initialZone);

  useEffect(() => {
    const ws = connectParkingWebSocket((data) => {
      if (data?.zone_id !== initialZone.id) return;
      setZone((prev) => ({
        ...prev,
        slots: (data.slots as Slot[]) ?? prev.slots,
        summary: data.summary ?? prev.summary,
        online: true,
        events: (data.events as ActivityEvent[]) ?? prev.events,
      }));
    });
    return () => ws.close();
  }, [initialZone.id]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2 flex flex-col gap-5">
        <RoiOverlay slots={zone.slots} imageSrc="/parking/case-1.png" online={zone.online} />
      </div>
      <div className="flex flex-col gap-5">
        <RealtimeStats summary={zone.summary} />
        <AIActivityStream events={zone.events} />
      </div>
    </div>
  );
}
```

> Note: the WS snapshot message (`{type:"snapshot", zones:[...]}`) is sent on connect; per-zone updates have `zone_id`. This handler ignores the snapshot (its entries lack a top-level `zone_id`) and only reacts to per-zone broadcasts for `case-1`, which is correct — Case 1 only changes when a real device posts.

- [ ] **Step 2: Typecheck**

Run: `cd frontend && npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
cd /c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/web-deploy
git add frontend/components/admin/monitoring/detail/CaseLiveView.tsx
git commit -m "feat(fe): add CaseLiveView client wrapper for live ROI recolor"
```

---

## Task 7: Wire Case 1 into the CCTV Detail page

**Files:**
- Modify: `frontend/app/admin/monitoring/[slug]/page.tsx`

- [ ] **Step 1: Render `CaseLiveView` when the zone has ROI slots**

In `frontend/app/admin/monitoring/[slug]/page.tsx`, add the import:
```tsx
import CaseLiveView from '@/components/admin/monitoring/detail/CaseLiveView';
```
Then, after `const zone = await fetchZone(match.id);`, compute:
```tsx
  const hasRoi = zone.slots.some((s) => Array.isArray(s.roi_polygon) && s.roi_polygon.length >= 3);
```
Replace the existing `<div className="grid grid-cols-1 lg:grid-cols-3 ...">…</div>` body block with a conditional:
```tsx
      {hasRoi ? (
        <CaseLiveView initialZone={zone} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2 flex flex-col gap-5">
            <CctvFeed
              name={zone.name}
              cam={zone.block ?? ''}
              online={zone.online}
              occupancyPct={Math.round(zone.summary.occupancy_rate)}
              vehicles={zone.summary.occupied}
              lastSync={relTime(zone.last_seen)}
            />
            <LiveTopologyView slots={zone.slots} zoneName={zone.name} zoneBlock={zone.block ?? ''} />
          </div>
          <div className="flex flex-col gap-5">
            <RealtimeStats summary={zone.summary} />
            <AIActivityStream events={zone.events} />
          </div>
        </div>
      )}
```
(Keep the existing `<header>` block unchanged above this.)

- [ ] **Step 2: Typecheck**

Run: `cd frontend && npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 3: Runtime smoke test**

```bash
cd /c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/web-deploy
./venv/Scripts/python.exe -m uvicorn backend.main:app --port 8000 --log-level warning > /tmp/be_roi.log 2>&1 &
BE=$!
for i in $(seq 1 20); do curl -s http://localhost:8000/api/health >/dev/null 2>&1 && break; sleep 1; done
cd frontend
npm run dev > /tmp/fe_roi.log 2>&1 &
FE=$!
for i in $(seq 1 40); do curl -s http://localhost:3000/admin/monitoring/case-1 >/dev/null 2>&1 && break; sleep 1; done
echo "=== case-1 detail renders ROI label S1 + heading? ==="
curl -s http://localhost:3000/admin/monitoring/case-1 | grep -o "CCTV Analysis Detail\|>S1<\|ROI slots" | head -3 || echo "NOT FOUND"
echo "=== flip some slots via ingest, confirm API turns red ==="
curl -s -X POST http://localhost:8000/api/ingest -H "X-API-Key: jetson_nano_api_key_secret_2026" -H "Content-Type: application/json" -d '{"device_id":"jetson-case-1","timestamp":"2026-06-17T12:00:00Z","slots":[{"slot_id":"S1","status":"occupied"},{"slot_id":"S8","status":"occupied"}]}' -o /dev/null -w "ingest:%{http_code}\n"
curl -s http://localhost:8000/api/zones/case-1 | ./venv/Scripts/python.exe -c "import sys,json;d=json.load(sys.stdin);occ=[s['id'] for s in d['slots'] if s['status']=='occupied'];print('occupied:',occ,'online:',d['online'])"
kill $FE $BE 2>/dev/null
```
Expected: HTML contains `CCTV Analysis Detail`, an `S1` label, and `ROI slots`; ingest returns `200`; API shows `occupied: ['S1', 'S8'] online: True`. (Open `http://localhost:3000/admin/monitoring/case-1` in a browser to see 18 polygons over the photo, S1/S8 red, rest green.) Do NOT leave servers running — the `kill` stops them.

- [ ] **Step 4: Commit**

```bash
cd /c/Users/wisam/Documents/All_tugas/Sem4/Supervisi/web-deploy
git add "frontend/app/admin/monitoring/[slug]/page.tsx"
git commit -m "feat(fe): render Case 1 ROI overlay on CCTV Analysis Detail"
```

---

## Self-Review Notes

- **Spec coverage:** `roi_polygon` column (T1), case-1 seed 18 slots all-available with ROI from file order S1-S7 bottom/S8-S18 top (T1), Supabase recreate+reseed (T1 step 7), API returns roi_polygon (T2), dummy excludes case-1 (T3), frontend type + image asset (T4), RoiOverlay SVG green/red + labels (T5), live recolor via WS client wrapper (T6), CCTV detail wires it conditionally without breaking other cameras (T7).
- **Contract:** Jetson posts `{device_id:"jetson-case-1", slots:[{slot_id:"S1",status},…]}` — unchanged ingest; verified in T7 smoke.
- **Out of scope honored:** no live video frames, no ROI editing UI, user dashboard untouched, no YOLO code.
- **Type consistency:** `roi_polygon: {x:number;y:number}[]` on `Slot` (T4) used by `RoiOverlay` (T5) and surfaced by API (T2) matching backend dicts `{"x","y"}` (T1). `CaseLiveView` consumes `ZoneDetailApi` (existing) + components from T11.
- **Risk flagged:** `next/image` local asset may need fallback to `<img>` (noted in T5), validated by the T7 smoke test.
