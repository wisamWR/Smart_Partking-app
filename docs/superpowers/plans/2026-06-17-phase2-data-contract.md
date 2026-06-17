# Phase 2 Data Contract Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire the Jetson model's real output to the User Dashboard and CCTV Analysis Detail pages by replacing Phase-1 mock data with zone-aware backend data on Supabase Postgres.

**Architecture:** Thin device / fat backend. Device POSTs `slots` + cumulative `counts` to `/api/ingest`. Backend stores zone/slot/device state on Supabase, derives occupancy/dwell/online/events, and exposes `GET /api/zones`, `GET /api/zones/{id}`, and a zone-scoped `WS /ws/parking` broadcast. Frontend fetches zones and subscribes to the socket for live updates.

**Tech Stack:** FastAPI, SQLAlchemy 2.0, Supabase Postgres (psycopg2), pytest + httpx (SQLite test DB), Next.js (App Router), React, TypeScript, Tailwind v4.

---

## File Structure

**Backend (create/modify):**
- Modify `backend/models/parking.py` — add `zone_id`, `coord_x`, `coord_y` to `ParkingSlot`
- Create `backend/models/zone.py` — `Zone` model
- Create `backend/models/device.py` — `DeviceStatus` model
- Modify `backend/models/__init__.py` — export new models so `create_all` sees them
- Modify `backend/schemas/parking.py` — add `counts`, zone response schemas
- Create `backend/services/derive.py` — pure derivation helpers (summary, dwell, events, online)
- Create `backend/services/seed.py` — seed zones+slots from a static config
- Modify `backend/routers/ingest.py` — resolve zone, upsert device status, zone-scoped broadcast
- Create `backend/routers/zones.py` — `GET /api/zones`, `GET /api/zones/{id}`
- Modify `backend/main.py` — register zones router, call seed at startup, update WS initial payload
- Modify `backend/services/dummy_data.py` — multi-zone simulation + counts
- Create `backend/tests/conftest.py` — SQLite test client fixture
- Create `backend/tests/test_derive.py`, `backend/tests/test_ingest.py`, `backend/tests/test_zones.py`
- Modify `backend/requirements.txt` — add pytest, httpx

**Frontend (create/modify):**
- Modify `frontend/types/parking.ts` — add API response types
- Modify `frontend/lib/api.ts` — `fetchZones`, `fetchZone`
- Modify `frontend/app/(user)/layout.tsx` — fetch zones from API instead of mock
- Create `frontend/lib/use-live-zones.ts` — client hook merging WS updates into zones
- Modify `frontend/components/admin/monitoring/detail/RealtimeStats.tsx` — accept props from zone
- Modify `frontend/components/admin/monitoring/detail/AIActivityStream.tsx` — accept events prop
- Modify `frontend/app/admin/monitoring/[slug]/page.tsx` — fetch zone, pass to children
- Modify `frontend/components/admin/monitoring/LiveTopologyView.tsx` — accept zone prop

> **Next.js note:** Per `frontend/AGENTS.md`, this Next.js has breaking changes. Before writing any frontend task, read the relevant guide in `frontend/node_modules/next/dist/docs/` (data fetching, server vs client components).

---

## Task 1: Add pytest test infrastructure

**Files:**
- Modify: `backend/requirements.txt`
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/conftest.py`

- [ ] **Step 1: Add test deps to requirements**

Append to `backend/requirements.txt`:
```
pytest>=8.0.0
httpx>=0.27.0
```

- [ ] **Step 2: Install**

Run: `./venv/Scripts/python.exe -m pip install pytest>=8.0.0 httpx>=0.27.0`
Expected: "Successfully installed pytest ... httpx ..."

- [ ] **Step 3: Create empty test package marker**

Create `backend/tests/__init__.py` (empty file).

- [ ] **Step 4: Create the test fixture**

Create `backend/tests/conftest.py`:
```python
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from backend.database import Base, get_db
import backend.models  # noqa: F401 — registers all models on Base
from backend.main import app


@pytest.fixture
def db_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
```

- [ ] **Step 5: Verify pytest collects**

Run: `./venv/Scripts/python.exe -m pytest backend/tests -q`
Expected: "no tests ran" (collection succeeds, exit 0 or 5).

- [ ] **Step 6: Commit**

```bash
git add backend/requirements.txt backend/tests/__init__.py backend/tests/conftest.py
git commit -m "test: add pytest infra with SQLite test client"
```

---

## Task 2: Zone and DeviceStatus models; extend ParkingSlot

**Files:**
- Create: `backend/models/zone.py`
- Create: `backend/models/device.py`
- Modify: `backend/models/parking.py`
- Modify: `backend/models/__init__.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_models.py`:
```python
from backend.models.zone import Zone
from backend.models.device import DeviceStatus
from backend.models.parking import ParkingSlot


def test_models_have_expected_columns(db_session):
    z = Zone(id="gate-1", name="Gedung G", block="North", icon="gate",
             capacity=19, lat=-6.98, lng=110.4, sub_area="Main", device_id="dev-gate-1")
    s = ParkingSlot(slot_id="A-01", status="available", zone_id="gate-1",
                    coord_x=8.0, coord_y=40.0)
    d = DeviceStatus(device_id="dev-gate-1", last_seen=None, entered=0, exited=0)
    db_session.add_all([z, s, d])
    db_session.commit()
    assert db_session.query(Zone).count() == 1
    assert db_session.query(ParkingSlot).first().zone_id == "gate-1"
    assert db_session.query(DeviceStatus).first().device_id == "dev-gate-1"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_models.py -q`
Expected: FAIL with `ModuleNotFoundError: No module named 'backend.models.zone'`

- [ ] **Step 3: Create Zone model**

Create `backend/models/zone.py`:
```python
from sqlalchemy import Column, String, Integer, Float
from backend.database import Base


class Zone(Base):
    __tablename__ = "zones"

    id = Column(String, primary_key=True, index=True)       # e.g. "gate-1"
    name = Column(String, nullable=False)                   # "Gedung G"
    block = Column(String, nullable=True)                   # "North Parking Block"
    icon = Column(String, nullable=True)                    # lucide key
    capacity = Column(Integer, nullable=False, default=0)
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    sub_area = Column(String, nullable=True)
    device_id = Column(String, unique=True, index=True, nullable=False)
    camera_slug = Column(String, unique=True, index=True, nullable=True)  # CCTV route slug
```

- [ ] **Step 4: Create DeviceStatus model**

Create `backend/models/device.py`:
```python
from sqlalchemy import Column, String, Integer, DateTime
from backend.database import Base


class DeviceStatus(Base):
    __tablename__ = "device_status"

    device_id = Column(String, primary_key=True, index=True)
    last_seen = Column(DateTime, nullable=True)
    entered = Column(Integer, nullable=True, default=0)   # cumulative today
    exited = Column(Integer, nullable=True, default=0)    # cumulative today
```

- [ ] **Step 5: Extend ParkingSlot**

Replace the body of `backend/models/parking.py`:
```python
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, func
from backend.database import Base


class ParkingSlot(Base):
    __tablename__ = "parking_slots"

    slot_id = Column(String, primary_key=True, index=True)
    status = Column(String, nullable=False, default="available")  # 'available' or 'occupied'
    updated_at = Column(DateTime, nullable=False, default=func.now(), onupdate=func.now())
    zone_id = Column(String, ForeignKey("zones.id"), index=True, nullable=True)
    coord_x = Column(Float, nullable=True)
    coord_y = Column(Float, nullable=True)
```

- [ ] **Step 6: Register models in package init**

Replace `backend/models/__init__.py` with:
```python
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.user import User
from backend.models.zone import Zone
from backend.models.device import DeviceStatus

__all__ = ["ParkingSlot", "ParkingHistory", "User", "Zone", "DeviceStatus"]
```

> If `backend/models/user.py` exposes a class not named `User`, adjust the import to the actual class name (check the file first).

- [ ] **Step 7: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_models.py -q`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add backend/models/
git commit -m "feat: add Zone and DeviceStatus models, zone_id+coords on ParkingSlot"
```

---

## Task 3: Derivation helpers (summary, online, dwell, events)

**Files:**
- Create: `backend/services/derive.py`
- Create: `backend/tests/test_derive.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_derive.py`:
```python
from datetime import datetime, timedelta
from backend.services.derive import (
    zone_summary, is_online, dwell_minutes, OFFLINE_SECONDS,
)


class FakeSlot:
    def __init__(self, status):
        self.status = status


def test_zone_summary_counts_and_rate():
    slots = [FakeSlot("occupied"), FakeSlot("occupied"), FakeSlot("available")]
    s = zone_summary(slots, capacity=4)
    assert s["total"] == 3
    assert s["occupied"] == 2
    assert s["available"] == 1
    assert s["occupancy_rate"] == 50.0  # 2/4 * 100


def test_zone_summary_zero_capacity():
    assert zone_summary([], capacity=0)["occupancy_rate"] == 0.0


def test_is_online_threshold():
    now = datetime(2026, 6, 17, 12, 0, 0)
    assert is_online(now - timedelta(seconds=OFFLINE_SECONDS - 1), now) is True
    assert is_online(now - timedelta(seconds=OFFLINE_SECONDS + 1), now) is False
    assert is_online(None, now) is False


def test_dwell_minutes():
    start = datetime(2026, 6, 17, 12, 0, 0)
    end = datetime(2026, 6, 17, 12, 42, 0)
    assert dwell_minutes(start, end) == 42
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_derive.py -q`
Expected: FAIL with `ModuleNotFoundError: No module named 'backend.services.derive'`

- [ ] **Step 3: Implement derive.py**

Create `backend/services/derive.py`:
```python
from datetime import datetime
from typing import Optional

OFFLINE_SECONDS = 60


def zone_summary(slots, capacity: int) -> dict:
    total = len(slots)
    occupied = sum(1 for s in slots if s.status == "occupied")
    available = sum(1 for s in slots if s.status == "available")
    rate = round((occupied / capacity * 100.0), 2) if capacity > 0 else 0.0
    return {
        "total": total,
        "occupied": occupied,
        "available": available,
        "capacity": capacity,
        "occupancy_rate": rate,
    }


def is_online(last_seen: Optional[datetime], now: Optional[datetime] = None) -> bool:
    if last_seen is None:
        return False
    now = now or datetime.utcnow()
    return (now - last_seen).total_seconds() <= OFFLINE_SECONDS


def dwell_minutes(start: datetime, end: datetime) -> int:
    return int((end - start).total_seconds() // 60)
```

- [ ] **Step 4: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_derive.py -q`
Expected: PASS

- [ ] **Step 5: Add the events builder test**

Append to `backend/tests/test_derive.py`:
```python
from backend.services.derive import build_events


class FakeHistory:
    def __init__(self, slot_id, status, timestamp):
        self.slot_id = slot_id
        self.status = status
        self.timestamp = timestamp


def test_build_events_orders_recent_first_with_dwell():
    base = datetime(2026, 6, 17, 12, 0, 0)
    rows = [
        FakeHistory("A-01", "occupied", base),
        FakeHistory("A-01", "available", base.replace(minute=42)),
    ]
    events = build_events(rows, zone_id="gate-1")
    # most recent first
    assert events[0]["type"] == "slot_freed"
    assert "42m" in events[0]["message"]
    assert events[1]["type"] == "slot_occupied"
    assert all(e["zone_id"] == "gate-1" for e in events)
```

- [ ] **Step 6: Run to verify new test fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_derive.py::test_build_events_orders_recent_first_with_dwell -q`
Expected: FAIL with `ImportError: cannot import name 'build_events'`

- [ ] **Step 7: Implement build_events**

Append to `backend/services/derive.py`:
```python
def build_events(history_rows, zone_id: str) -> list:
    """Turn parking_history rows (chronological) into activity events, most recent first.

    history_rows: iterable of objects with .slot_id, .status, .timestamp, ordered oldest->newest.
    """
    last_occupied_at = {}
    events = []
    for row in history_rows:
        if row.status == "occupied":
            last_occupied_at[row.slot_id] = row.timestamp
            events.append({
                "type": "slot_occupied",
                "zone_id": zone_id,
                "slot_id": row.slot_id,
                "message": f"Slot {row.slot_id} occupied",
                "timestamp": row.timestamp.isoformat() + "Z",
            })
        elif row.status == "available":
            start = last_occupied_at.pop(row.slot_id, None)
            if start is not None:
                mins = dwell_minutes(start, row.timestamp)
                msg = f"Slot {row.slot_id} freed (parked {mins}m)"
            else:
                msg = f"Slot {row.slot_id} freed"
            events.append({
                "type": "slot_freed",
                "zone_id": zone_id,
                "slot_id": row.slot_id,
                "message": msg,
                "timestamp": row.timestamp.isoformat() + "Z",
            })
    events.reverse()  # most recent first
    return events
```

- [ ] **Step 8: Run full derive tests**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_derive.py -q`
Expected: PASS (all)

- [ ] **Step 9: Commit**

```bash
git add backend/services/derive.py backend/tests/test_derive.py
git commit -m "feat: add derivation helpers (summary, online, dwell, events)"
```

---

## Task 4: Seed config (zones + slots + coords)

**Files:**
- Create: `backend/services/seed.py`
- Create: `backend/tests/test_seed.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_seed.py`:
```python
from backend.services.seed import seed_zones_and_slots, ZONE_SEED
from backend.models.zone import Zone
from backend.models.parking import ParkingSlot


def test_seed_is_idempotent(db_session):
    seed_zones_and_slots(db_session)
    seed_zones_and_slots(db_session)  # second call must not duplicate
    assert db_session.query(Zone).count() == len(ZONE_SEED)
    total_slots = sum(len(z["slots"]) for z in ZONE_SEED)
    assert db_session.query(ParkingSlot).count() == total_slots


def test_every_zone_has_device_id_and_slug(db_session):
    seed_zones_and_slots(db_session)
    for z in db_session.query(Zone).all():
        assert z.device_id
        assert z.camera_slug
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_seed.py -q`
Expected: FAIL with `ModuleNotFoundError: No module named 'backend.services.seed'`

- [ ] **Step 3: Implement seed.py**

Create `backend/services/seed.py`. The data mirrors `frontend/lib/mock/zones.ts` and the `CAMERA_TO_ZONE` map in `LiveTopologyView.tsx` so the UI layout is preserved. Coordinates copied from the mock for occupied-slot animation.
```python
from datetime import datetime
from sqlalchemy.orm import Session
from backend.models.zone import Zone
from backend.models.parking import ParkingSlot

# x coords for 9 columns (matches frontend mock X array)
X = [8, 18.5, 29, 39.5, 50, 60.5, 71, 81.5, 92]

ZONE_SEED = [
    {
        "id": "gate-1", "name": "Gedung G", "block": "North Parking Block",
        "icon": "gate", "capacity": 19, "lat": -6.9825, "lng": 110.4085,
        "sub_area": "Main Entrance", "device_id": "jetson-gate-1",
        "camera_slug": "main-entrance",
        "slots": [
            ("A-01", "available", X[0], 40), ("A-02", "occupied", 33, 69),
            ("A-03", "available", X[2], 40), ("A-04", "occupied", 44, 66),
            ("A-05", "available", X[4], 40), ("A-06", "occupied", 55, 63),
            ("A-07", "occupied", X[6], 40), ("A-08", "available", X[7], 40),
            ("A-09", "occupied", 67, 54),
            ("B-01", "available", X[0], 70), ("B-02", "occupied", 60, 58),
            ("B-03", "available", X[2], 70), ("B-04", "occupied", X[3], 70),
            ("B-05", "available", X[4], 70), ("B-06", "available", X[5], 70),
            ("B-07", "available", X[6], 70), ("B-08", "available", X[7], 70),
            ("B-09", "available", X[8], 70),
        ],
    },
    {
        "id": "building-a", "name": "Gedung H", "block": "West Parking Block",
        "icon": "building", "capacity": 8, "lat": -6.984, "lng": 110.4102,
        "sub_area": "Faculty Area", "device_id": "jetson-building-a",
        "camera_slug": "admin-block",
        "slots": [
            ("C-01", "available", None, None), ("C-02", "occupied", None, None),
            ("C-03", "available", None, None), ("C-04", "occupied", None, None),
            ("C-05", "occupied", None, None), ("C-06", "available", None, None),
            ("C-07", "available", None, None), ("C-08", "occupied", None, None),
        ],
    },
    {
        "id": "computer-science", "name": "Gedung D", "block": "East Parking Block",
        "icon": "cpu", "capacity": 10, "lat": -6.9818, "lng": 110.4108,
        "sub_area": "North Wing", "device_id": "jetson-cs",
        "camera_slug": "tech-hub",
        "slots": [
            ("D-01", "occupied", None, None), ("D-02", "occupied", None, None),
            ("D-03", "occupied", None, None), ("D-04", "available", None, None),
            ("D-05", "occupied", None, None), ("D-06", "available", None, None),
            ("D-07", "available", None, None), ("D-08", "occupied", None, None),
            ("D-09", "available", None, None), ("D-10", "available", None, None),
        ],
    },
    {
        "id": "engineering", "name": "Mangga 2", "block": "South Parking Block",
        "icon": "cog", "capacity": 12, "lat": -6.9845, "lng": 110.408,
        "sub_area": "Engineering Block", "device_id": "jetson-eng",
        "camera_slug": "faculty-lot",
        "slots": [
            ("E-01", "occupied", None, None), ("E-02", "occupied", None, None),
            ("E-03", "occupied", None, None), ("E-04", "occupied", None, None),
            ("E-05", "occupied", None, None), ("E-06", "occupied", None, None),
            ("E-07", "available", None, None), ("E-08", "available", None, None),
            ("E-09", "available", None, None), ("E-10", "occupied", None, None),
            ("E-11", "available", None, None), ("E-12", "occupied", None, None),
        ],
    },
    {
        "id": "library", "name": "Perpustakaan", "block": "Central Parking Block",
        "icon": "book", "capacity": 6, "lat": -6.983, "lng": 110.412,
        "sub_area": "Central Library", "device_id": "jetson-library",
        "camera_slug": "central-library",
        "slots": [
            ("F-01", "available", None, None), ("F-02", "available", None, None),
            ("F-03", "occupied", None, None), ("F-04", "available", None, None),
            ("F-05", "occupied", None, None), ("F-06", "available", None, None),
        ],
    },
]


def seed_zones_and_slots(db: Session) -> None:
    """Idempotent: only seeds when zones table is empty."""
    if db.query(Zone).count() > 0:
        return
    now = datetime.utcnow()
    for z in ZONE_SEED:
        db.add(Zone(
            id=z["id"], name=z["name"], block=z["block"], icon=z["icon"],
            capacity=z["capacity"], lat=z["lat"], lng=z["lng"],
            sub_area=z["sub_area"], device_id=z["device_id"],
            camera_slug=z["camera_slug"],
        ))
        for slot_id, status, cx, cy in z["slots"]:
            db.add(ParkingSlot(
                slot_id=slot_id, status=status, zone_id=z["id"],
                coord_x=cx, coord_y=cy, updated_at=now,
            ))
    db.commit()
```

- [ ] **Step 4: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_seed.py -q`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add backend/services/seed.py backend/tests/test_seed.py
git commit -m "feat: add zone+slot seed config mirroring frontend mock"
```

---

## Task 5: Extend ingest schema and logic

**Files:**
- Modify: `backend/schemas/parking.py`
- Modify: `backend/routers/ingest.py`
- Create: `backend/tests/test_ingest.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_ingest.py`:
```python
from backend.services.seed import seed_zones_and_slots


def test_ingest_updates_status_and_device(client, db_session):
    seed_zones_and_slots(db_session)
    payload = {
        "device_id": "jetson-gate-1",
        "timestamp": "2026-06-17T12:00:00Z",
        "slots": [{"slot_id": "A-01", "status": "occupied"}],
        "counts": {"entered": 50, "exited": 20},
    }
    r = client.post("/api/ingest", json=payload)
    assert r.status_code == 200

    from backend.models.parking import ParkingSlot
    from backend.models.device import DeviceStatus
    assert db_session.query(ParkingSlot).filter_by(slot_id="A-01").first().status == "occupied"
    dev = db_session.query(DeviceStatus).filter_by(device_id="jetson-gate-1").first()
    assert dev.entered == 50 and dev.exited == 20


def test_ingest_without_counts_still_works(client, db_session):
    seed_zones_and_slots(db_session)
    payload = {
        "device_id": "jetson-gate-1",
        "timestamp": "2026-06-17T12:00:00Z",
        "slots": [{"slot_id": "A-02", "status": "available"}],
    }
    r = client.post("/api/ingest", json=payload)
    assert r.status_code == 200
```

> Note: `API_KEY` is set in config; `verify_api_key` only rejects a *wrong* key when one is sent. With no `X-API-Key` header it raises 401 only if `settings.API_KEY` is truthy. For tests, set `X-API-Key` to the configured key OR override. Add this header to both requests: `headers={"X-API-Key": "jetson_nano_api_key_secret_2026"}`. Update both `client.post` calls to pass `headers=`.

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_ingest.py -q`
Expected: FAIL (KeyError/validation on `counts`, or DeviceStatus not written)

- [ ] **Step 3: Add counts to schema**

In `backend/schemas/parking.py`, add after `IngestPayloadSchema`:
```python
class IngestCounts(BaseModel):
    entered: int = 0
    exited: int = 0
```
And add an optional field to `IngestPayloadSchema`:
```python
    counts: "IngestCounts | None" = None
```
Add `from typing import Optional` is not needed (using `| None`). Ensure `IngestCounts` is defined *before* `IngestPayloadSchema` references it, or call `IngestPayloadSchema.model_rebuild()` at module end. Simplest: define `IngestCounts` above `IngestPayloadSchema`.

- [ ] **Step 4: Update ingest router to persist device status**

In `backend/routers/ingest.py`, add import:
```python
from backend.models.device import DeviceStatus
```
After the `db.commit()` that saves slots (line ~63), before building the broadcast, insert:
```python
    # Upsert device status (cumulative counts as-is)
    dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == payload.device_id).first()
    if not dev:
        dev = DeviceStatus(device_id=payload.device_id)
        db.add(dev)
    dev.last_seen = timestamp
    if payload.counts is not None:
        dev.entered = payload.counts.entered
        dev.exited = payload.counts.exited
    db.commit()
```

- [ ] **Step 5: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_ingest.py -q`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add backend/schemas/parking.py backend/routers/ingest.py backend/tests/test_ingest.py
git commit -m "feat: ingest accepts cumulative counts and tracks device status"
```

---

## Task 6: Zones read API

**Files:**
- Create: `backend/routers/zones.py`
- Modify: `backend/main.py`
- Create: `backend/tests/test_zones.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_zones.py`:
```python
from backend.services.seed import seed_zones_and_slots


def test_list_zones_returns_summaries(client, db_session):
    seed_zones_and_slots(db_session)
    r = client.get("/api/zones")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 5
    gate = next(z for z in data if z["id"] == "gate-1")
    assert gate["name"] == "Gedung G"
    assert gate["summary"]["total"] == 18
    assert "occupancy_rate" in gate["summary"]
    assert isinstance(gate["online"], bool)


def test_get_single_zone_has_slots_and_events(client, db_session):
    seed_zones_and_slots(db_session)
    r = client.get("/api/zones/gate-1")
    assert r.status_code == 200
    data = r.json()
    assert data["id"] == "gate-1"
    assert len(data["slots"]) == 18
    assert data["slots"][0]["id"]  # slot id present
    assert "events" in data


def test_get_unknown_zone_404(client, db_session):
    seed_zones_and_slots(db_session)
    assert client.get("/api/zones/nope").status_code == 404
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_zones.py -q`
Expected: FAIL with 404 on `/api/zones` (router not registered)

- [ ] **Step 3: Implement zones router**

Create `backend/routers/zones.py`:
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.zone import Zone
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.device import DeviceStatus
from backend.services.derive import zone_summary, is_online, build_events

router = APIRouter(prefix="/api/zones", tags=["Zones"])


def _slot_dict(s: ParkingSlot) -> dict:
    out = {"id": s.slot_id, "status": s.status}
    if s.coord_x is not None and s.coord_y is not None:
        out["coord"] = {"x": s.coord_x, "y": s.coord_y}
    return out


def _zone_base(z: Zone, slots, dev: DeviceStatus | None) -> dict:
    last_seen = dev.last_seen if dev else None
    return {
        "id": z.id,
        "name": z.name,
        "block": z.block,
        "icon": z.icon,
        "capacity": z.capacity,
        "lat": z.lat,
        "lng": z.lng,
        "sub_area": z.sub_area,
        "device_id": z.device_id,
        "camera_slug": z.camera_slug,
        "online": is_online(last_seen),
        "last_seen": last_seen.isoformat() + "Z" if last_seen else None,
        "summary": zone_summary(slots, z.capacity),
    }


@router.get("")
def list_zones(db: Session = Depends(get_db)):
    zones = db.query(Zone).order_by(Zone.id).all()
    result = []
    for z in zones:
        slots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == z.id).order_by(ParkingSlot.slot_id).all()
        dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == z.device_id).first()
        base = _zone_base(z, slots, dev)
        base["slots"] = [_slot_dict(s) for s in slots]
        result.append(base)
    return result


@router.get("/{zone_id}")
def get_zone(zone_id: str, db: Session = Depends(get_db)):
    z = db.query(Zone).filter(Zone.id == zone_id).first()
    if not z:
        raise HTTPException(status_code=404, detail="Zone not found")
    slots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == z.id).order_by(ParkingSlot.slot_id).all()
    dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == z.device_id).first()
    slot_ids = [s.slot_id for s in slots]
    history = (
        db.query(ParkingHistory)
        .filter(ParkingHistory.slot_id.in_(slot_ids))
        .order_by(ParkingHistory.timestamp.asc())
        .all()
    )
    base = _zone_base(z, slots, dev)
    base["slots"] = [_slot_dict(s) for s in slots]
    base["events"] = build_events(history, z.id)[:20]
    return base
```

- [ ] **Step 4: Register the router**

In `backend/main.py`, add import after the other router imports:
```python
from backend.routers.zones import router as zones_router
```
And after `app.include_router(slots_router)`:
```python
app.include_router(zones_router)
```

- [ ] **Step 5: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_zones.py -q`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add backend/routers/zones.py backend/main.py backend/tests/test_zones.py
git commit -m "feat: add GET /api/zones and /api/zones/{id} with derived data"
```

---

## Task 7: Zone-scoped WebSocket broadcast + startup seed

**Files:**
- Modify: `backend/routers/ingest.py`
- Modify: `backend/main.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_ws_broadcast.py`:
```python
from backend.services.seed import seed_zones_and_slots


def test_broadcast_payload_is_zone_scoped(client, db_session, monkeypatch):
    seed_zones_and_slots(db_session)
    captured = {}

    async def fake_broadcast(message):
        captured["msg"] = message

    import backend.routers.ingest as ingest_mod
    monkeypatch.setattr(ingest_mod.manager, "broadcast", fake_broadcast)

    payload = {
        "device_id": "jetson-gate-1",
        "timestamp": "2026-06-17T12:00:00Z",
        "slots": [{"slot_id": "A-01", "status": "occupied"}],
        "counts": {"entered": 1, "exited": 0},
    }
    r = client.post("/api/ingest", json=payload,
                    headers={"X-API-Key": "jetson_nano_api_key_secret_2026"})
    assert r.status_code == 200
    msg = captured["msg"]
    assert msg["zone_id"] == "gate-1"
    assert "summary" in msg
    assert "slots" in msg
```

- [ ] **Step 2: Run test to verify it fails**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_ws_broadcast.py -q`
Expected: FAIL with `KeyError: 'zone_id'` (current broadcast uses device_id/flat slots)

- [ ] **Step 3: Make the broadcast zone-scoped**

In `backend/routers/ingest.py`, add imports:
```python
from backend.models.zone import Zone
from backend.services.derive import zone_summary
```
Replace the `broadcast_payload = {...}` block and the `all_slots` query with:
```python
    # Resolve zone for this device (1 cam = 1 zone)
    zone = db.query(Zone).filter(Zone.device_id == payload.device_id).first()
    zone_id = zone.id if zone else payload.device_id
    zone_slots = (
        db.query(ParkingSlot).filter(ParkingSlot.zone_id == zone_id)
        .order_by(ParkingSlot.slot_id).all()
        if zone else db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
    )
    capacity = zone.capacity if zone else len(zone_slots)

    broadcast_payload = {
        "zone_id": zone_id,
        "device_id": payload.device_id,
        "timestamp": timestamp.isoformat() + "Z" if isinstance(timestamp, datetime) else timestamp,
        "summary": zone_summary(zone_slots, capacity),
        "slots": [
            {
                "id": s.slot_id,
                "status": s.status,
                **({"coord": {"x": s.coord_x, "y": s.coord_y}} if s.coord_x is not None else {}),
            }
            for s in zone_slots
        ],
    }

    await manager.broadcast(broadcast_payload)
```

- [ ] **Step 4: Run test to verify it passes**

Run: `./venv/Scripts/python.exe -m pytest backend/tests/test_ws_broadcast.py -q`
Expected: PASS

- [ ] **Step 5: Seed zones at startup**

In `backend/main.py` `lifespan`, after `Base.metadata.create_all(bind=engine)` add:
```python
    # Seed zones + slots if empty
    from backend.services.seed import seed_zones_and_slots
    _seed_db = SessionLocal()
    try:
        seed_zones_and_slots(_seed_db)
    finally:
        _seed_db.close()
```

- [ ] **Step 6: Update WS initial payload to zone-scoped shape**

In `backend/main.py` `websocket_endpoint`, replace `initial_payload` with a list of per-zone snapshots:
```python
        from backend.models.zone import Zone
        from backend.services.derive import zone_summary, is_online
        from backend.models.device import DeviceStatus
        zones = db.query(Zone).order_by(Zone.id).all()
        snapshot = []
        for z in zones:
            zslots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == z.id).order_by(ParkingSlot.slot_id).all()
            dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == z.device_id).first()
            snapshot.append({
                "zone_id": z.id,
                "summary": zone_summary(zslots, z.capacity),
                "online": is_online(dev.last_seen if dev else None),
                "slots": [{"id": s.slot_id, "status": s.status} for s in zslots],
            })
        initial_payload = {"type": "snapshot", "zones": snapshot,
                           "timestamp": datetime.utcnow().isoformat() + "Z"}
```
Keep the existing `db.close()` and `send_json(initial_payload)` lines.

- [ ] **Step 7: Run full backend test suite**

Run: `./venv/Scripts/python.exe -m pytest backend/tests -q`
Expected: PASS (all)

- [ ] **Step 8: Commit**

```bash
git add backend/routers/ingest.py backend/main.py backend/tests/test_ws_broadcast.py
git commit -m "feat: zone-scoped WS broadcast and startup zone seeding"
```

---

## Task 8: Update dummy generator for multi-zone demo

**Files:**
- Modify: `backend/services/dummy_data.py`

> Purpose: until real Jetson hardware connects, the demo must show all 5 zones updating. The generator now toggles slots within seeded zones and broadcasts zone-scoped payloads + bumps device counts.

- [ ] **Step 1: Replace the generator body**

Replace `backend/services/dummy_data.py` entirely:
```python
import asyncio
import random
from datetime import datetime
from backend.database import SessionLocal
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.zone import Zone
from backend.models.device import DeviceStatus
from backend.services.derive import zone_summary
from backend.services.websocket_manager import manager


async def start_dummy_data_generator():
    """Simulate Jetson updates per zone every 5s. Seeding is handled at app startup."""
    await asyncio.sleep(3)
    while True:
        try:
            db = SessionLocal()
            zones = db.query(Zone).order_by(Zone.id).all()
            if not zones:
                db.close()
                await asyncio.sleep(5)
                continue

            zone = random.choice(zones)
            slots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == zone.id).all()
            if not slots:
                db.close()
                await asyncio.sleep(5)
                continue

            timestamp = datetime.utcnow()
            for slot in random.sample(slots, min(len(slots), random.randint(1, 2))):
                slot.status = "occupied" if slot.status == "available" else "available"
                slot.updated_at = timestamp
                db.add(ParkingHistory(slot_id=slot.slot_id, status=slot.status, timestamp=timestamp))

            dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == zone.device_id).first()
            if not dev:
                dev = DeviceStatus(device_id=zone.device_id, entered=0, exited=0)
                db.add(dev)
            dev.last_seen = timestamp
            dev.entered = (dev.entered or 0) + random.randint(0, 2)
            db.commit()

            zslots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == zone.id).order_by(ParkingSlot.slot_id).all()
            payload = {
                "zone_id": zone.id,
                "device_id": zone.device_id,
                "timestamp": timestamp.isoformat() + "Z",
                "summary": zone_summary(zslots, zone.capacity),
                "slots": [
                    {"id": s.slot_id, "status": s.status,
                     **({"coord": {"x": s.coord_x, "y": s.coord_y}} if s.coord_x is not None else {})}
                    for s in zslots
                ],
            }
            db.close()
            await manager.broadcast(payload)
        except Exception as e:
            print(f"Error in dummy data generator cycle: {e}")
        await asyncio.sleep(5)
```

- [ ] **Step 2: Smoke-test the app boots and seeds against Supabase**

Run: `./venv/Scripts/python.exe -m uvicorn backend.main:app --port 8000 &` then after 4s:
Run: `curl -s http://localhost:8000/api/zones | head -c 300`
Expected: JSON array with zone `gate-1` and a `summary` block. Then stop the server.

- [ ] **Step 3: Verify Supabase has the tables**

Run: `./venv/Scripts/python.exe -c "from dotenv import load_dotenv; load_dotenv('backend/.env'); import os; from sqlalchemy import create_engine, text; e=create_engine(os.environ['DATABASE_URL']); c=e.connect(); print([r[0] for r in c.execute(text(\"select tablename from pg_tables where schemaname='public'\"))])"`
Expected: list including `zones`, `parking_slots`, `device_status`, `parking_history`.

- [ ] **Step 4: Commit**

```bash
git add backend/services/dummy_data.py
git commit -m "feat: multi-zone dummy generator with zone-scoped broadcasts"
```

---

## Task 9: Frontend API types and fetchers

**Files:**
- Modify: `frontend/types/parking.ts`
- Modify: `frontend/lib/api.ts`

> Read `frontend/node_modules/next/dist/docs/` data-fetching guide first (per AGENTS.md).

- [ ] **Step 1: Add API response types**

Append to `frontend/types/parking.ts`:
```typescript
export interface ZoneSummaryApi {
  total: number;
  occupied: number;
  available: number;
  capacity: number;
  occupancy_rate: number;
}

export interface ZoneApi {
  id: string;
  name: string;
  block: string | null;
  icon: string | null;
  capacity: number;
  lat: number | null;
  lng: number | null;
  sub_area: string | null;
  device_id: string;
  camera_slug: string | null;
  online: boolean;
  last_seen: string | null;
  summary: ZoneSummaryApi;
  slots: Slot[];
}

export interface ActivityEvent {
  type: 'slot_occupied' | 'slot_freed' | 'vehicle_count' | 'device_health';
  zone_id: string;
  slot_id?: string;
  message: string;
  timestamp: string;
}

export interface ZoneDetailApi extends ZoneApi {
  events: ActivityEvent[];
}
```

- [ ] **Step 2: Add fetchers to api.ts**

Append to `frontend/lib/api.ts`:
```typescript
import type { ZoneApi, ZoneDetailApi } from '@/types/parking';

export async function fetchZones(): Promise<ZoneApi[]> {
  const res = await fetch(`${API_BASE_URL}/zones`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch zones: ${res.statusText}`);
  return res.json();
}

export async function fetchZone(id: string): Promise<ZoneDetailApi> {
  const res = await fetch(`${API_BASE_URL}/zones/${id}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch zone ${id}: ${res.statusText}`);
  return res.json();
}
```

- [ ] **Step 3: Typecheck**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors related to these files.

- [ ] **Step 4: Commit**

```bash
git add frontend/types/parking.ts frontend/lib/api.ts
git commit -m "feat(fe): add zone API types and fetchers"
```

---

## Task 10: Wire User Dashboard to backend + live updates

**Files:**
- Modify: `frontend/app/(user)/layout.tsx`
- Create: `frontend/lib/use-live-zones.ts`
- Modify: `frontend/lib/zone-context.tsx`

> The `ZoneApi` shape is compatible with the existing `Zone` type for the fields the dashboard reads (`id, name, icon, block, capacity, slots, lat, lng, online, subArea`). Map `sub_area`→`subArea` and `summary.available`→`openCount` when adapting.

- [ ] **Step 1: Adapt API zone → UI Zone in the layout (server component)**

Replace `frontend/app/(user)/layout.tsx`:
```tsx
import { ZoneProvider } from '@/lib/zone-context';
import { fetchZones } from '@/lib/api';
import type { Zone } from '@/types/parking';
import UserTopNav from '@/components/user/UserTopNav';
import UserFooter from '@/components/user/UserFooter';

export const dynamic = 'force-dynamic';

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const api = await fetchZones();
  const zones: Zone[] = api.map((z) => ({
    id: z.id,
    name: z.name,
    icon: z.icon ?? 'gate',
    block: z.block ?? '',
    capacity: z.capacity,
    slots: z.slots,
    lat: z.lat ?? undefined,
    lng: z.lng ?? undefined,
    online: z.online,
    subArea: z.sub_area ?? undefined,
    openCount: z.summary.available,
  }));

  return (
    <ZoneProvider zones={zones}>
      <div className="min-h-screen flex flex-col bg-page text-ink">
        <UserTopNav />
        <main className="flex-1 flex flex-col">{children}</main>
        <UserFooter />
      </div>
    </ZoneProvider>
  );
}
```

- [ ] **Step 2: Create the live-zones hook**

Create `frontend/lib/use-live-zones.ts`:
```typescript
'use client';
import { useEffect } from 'react';
import { connectParkingWebSocket } from '@/lib/socket';
import type { Zone, Slot } from '@/types/parking';

type ZoneUpdate = { zone_id: string; slots: Slot[] };

// Calls onUpdate with a function that merges incoming zone slot updates.
export function useLiveZones(setZones: (updater: (prev: Zone[]) => Zone[]) => void) {
  useEffect(() => {
    const ws = connectParkingWebSocket((data) => {
      if (data?.type === 'snapshot' && Array.isArray(data.zones)) {
        setZones((prev) =>
          prev.map((z) => {
            const snap = data.zones.find((s: ZoneUpdate) => s.zone_id === z.id);
            return snap ? { ...z, slots: snap.slots } : z;
          })
        );
      } else if (data?.zone_id && Array.isArray(data.slots)) {
        setZones((prev) =>
          prev.map((z) => (z.id === data.zone_id ? { ...z, slots: data.slots } : z))
        );
      }
    });
    return () => ws.close();
  }, [setZones]);
}
```

- [ ] **Step 3: Make ZoneProvider hold zones in state and subscribe**

Replace `frontend/lib/zone-context.tsx`:
```tsx
'use client';
import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Zone } from '@/types/parking';
import { useLiveZones } from '@/lib/use-live-zones';

interface ZoneCtx {
  zones: Zone[];
  activeZoneId: string;
  setActiveZoneId: (id: string) => void;
  activeZone: Zone;
}

const ZoneContext = createContext<ZoneCtx | null>(null);

export function ZoneProvider({ zones: initial, children }: { zones: Zone[]; children: ReactNode }) {
  const [zones, setZones] = useState<Zone[]>(initial);
  const [activeZoneId, setActiveZoneId] = useState(initial[0]?.id ?? '');
  const update = useCallback((fn: (prev: Zone[]) => Zone[]) => setZones(fn), []);
  useLiveZones(update);
  const activeZone = zones.find((z) => z.id === activeZoneId) ?? zones[0];
  return (
    <ZoneContext.Provider value={{ zones, activeZoneId, setActiveZoneId, activeZone }}>
      {children}
    </ZoneContext.Provider>
  );
}

export function useZones() {
  const c = useContext(ZoneContext);
  if (!c) throw new Error('useZones must be used within ZoneProvider');
  return c;
}
```

- [ ] **Step 4: Manual verify dashboard**

Start backend (`uvicorn backend.main:app --port 8000`) and frontend (`cd frontend && npm run dev`). Open `http://localhost:3000/`.
Expected: dashboard shows the 5 seeded zones; slot tiles flip every few seconds as the dummy generator broadcasts. Confirm no console errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/app/(user)/layout.tsx frontend/lib/use-live-zones.ts frontend/lib/zone-context.tsx
git commit -m "feat(fe): wire user dashboard to /api/zones with live WS updates"
```

---

## Task 11: Wire CCTV Analysis Detail to backend

**Files:**
- Modify: `frontend/app/admin/monitoring/[slug]/page.tsx`
- Modify: `frontend/components/admin/monitoring/detail/RealtimeStats.tsx`
- Modify: `frontend/components/admin/monitoring/detail/AIActivityStream.tsx`
- Modify: `frontend/components/admin/monitoring/LiveTopologyView.tsx`

> Camera slug → zone via the backend `camera_slug` field. The page fetches all zones, finds the one whose `camera_slug` matches `slug`, then fetches its detail.

- [ ] **Step 1: RealtimeStats accepts props**

Replace `frontend/components/admin/monitoring/detail/RealtimeStats.tsx`:
```tsx
import type { ZoneSummaryApi } from '@/types/parking';

export default function RealtimeStats({ summary }: { summary: ZoneSummaryApi }) {
  const used = summary.occupied;
  const total = summary.capacity;
  const pct = total > 0 ? (used / total) * 100 : 0;
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-base font-bold text-ink mb-4">Real-time Stats</h3>
      <div className="flex items-center justify-between text-sm mb-1.5">
        <span className="text-ink-muted font-semibold">Capacity Usage</span>
        <span className="font-bold text-brand-navy">{used} / {total}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-4">
        <div className="h-full rounded-full bg-brand-navy" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-page p-3">
          <p className="text-xs text-ink-muted">Available</p>
          <p className="text-2xl font-bold text-green-600">{summary.available}</p>
        </div>
        <div className="rounded-xl bg-page p-3">
          <p className="text-xs text-ink-muted">Occupied</p>
          <p className="text-2xl font-bold text-red-500">{summary.occupied}</p>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: AIActivityStream accepts events**

Replace `frontend/components/admin/monitoring/detail/AIActivityStream.tsx`:
```tsx
import { LogIn, Car, CheckCircle2 } from 'lucide-react';
import type { ActivityEvent } from '@/types/parking';

const ICON_FOR = (t: ActivityEvent['type']) =>
  t === 'slot_occupied' ? Car : t === 'slot_freed' ? LogIn : CheckCircle2;
const TONE_FOR = (t: ActivityEvent['type']) =>
  t === 'slot_occupied' ? 'bg-brand-gold/15 text-brand-gold'
  : t === 'slot_freed' ? 'bg-blue-50 text-blue-600'
  : 'bg-green-50 text-green-600';

export default function AIActivityStream({ events }: { events: ActivityEvent[] }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm border border-slate-200">
      <h3 className="text-base font-bold text-ink mb-4">AI Activity Stream</h3>
      {events.length === 0 ? (
        <p className="text-xs text-ink-muted">No recent activity.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {events.map((e, i) => {
            const Icon = ICON_FOR(e.type);
            return (
              <li key={i} className="flex gap-3">
                <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE_FOR(e.type)}`}>
                  <Icon size={15} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">{e.message}</p>
                  <p className="text-xs text-ink-muted">{new Date(e.timestamp).toLocaleTimeString()}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 3: LiveTopologyView accepts a zone prop**

Replace the top of `frontend/components/admin/monitoring/LiveTopologyView.tsx` — remove the mock import and `CAMERA_TO_ZONE`, change the signature to accept slots+meta:
```tsx
'use client';

import { Car, CheckCircle2 } from 'lucide-react';
import { Slot as ParkingSlot } from '@/types/parking';

// (keep SlotItem and groupSlotsByRow unchanged)

export default function LiveTopologyView({
  slots, zoneName, zoneBlock,
}: { slots: ParkingSlot[]; zoneName: string; zoneBlock: string }) {
  const groups = groupSlotsByRow(slots);
  const rowEntries = Array.from(groups.entries());
  // ...rest of JSX unchanged, but replace zone.name -> zoneName and zone.block -> zoneBlock
```
Update the two references in the header JSX: `{zone.name}` → `{zoneName}`, `{zone.block}` → `{zoneBlock}`.

- [ ] **Step 4: Update the detail page to fetch and pass data**

Replace `frontend/app/admin/monitoring/[slug]/page.tsx`:
```tsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, RefreshCcw, Download } from 'lucide-react';
import { fetchZones, fetchZone } from '@/lib/api';
import CctvFeed from '@/components/admin/monitoring/detail/CctvFeed';
import RealtimeStats from '@/components/admin/monitoring/detail/RealtimeStats';
import LiveTopologyView from '@/components/admin/monitoring/LiveTopologyView';
import AIActivityStream from '@/components/admin/monitoring/detail/AIActivityStream';

export const dynamic = 'force-dynamic';

export default async function CctvDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const zones = await fetchZones();
  const match = zones.find((z) => z.camera_slug === slug);
  if (!match) notFound();
  const zone = await fetchZone(match.id);

  return (
    <div className="p-6 md:p-7 flex flex-col gap-5 max-w-[1400px] mx-auto w-full">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1 text-xs text-ink-muted mb-1">
            <Link href="/admin/monitoring" className="hover:text-brand-navy">Live Monitoring</Link>
            <ChevronRight size={12} />
            <span className="font-semibold text-brand-navy">{zone.name}</span>
          </nav>
          <h1 className="text-xl font-bold text-brand-navy">CCTV Analysis Detail</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-surface px-3.5 py-2 text-sm font-semibold text-ink-muted hover:bg-slate-50 transition-colors">
            <RefreshCcw size={15} /> Switch Camera
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-brand-navy px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-navy-deep transition-colors">
            <Download size={15} /> Export Footage
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 flex flex-col gap-5">
          <CctvFeed cam={{ name: zone.name, cam: zone.block ?? '', status: zone.online ? 'live' : 'offline' }} />
          <LiveTopologyView slots={zone.slots} zoneName={zone.name} zoneBlock={zone.block ?? ''} />
        </div>
        <div className="flex flex-col gap-5">
          <RealtimeStats summary={zone.summary} />
          <AIActivityStream events={zone.events} />
        </div>
      </div>
    </div>
  );
}
```

> `CctvFeed` currently expects a `Camera` mock object. Check its props; if it reads only `name`/`cam`/`status`, the inline object above suffices. If it needs more fields, pass a minimal compatible object or adjust `CctvFeed` to accept `{ name; cam; status }`.

- [ ] **Step 5: Typecheck**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors. Fix any prop mismatches surfaced (esp. `CctvFeed`).

- [ ] **Step 6: Manual verify CCTV detail**

With both servers running, open `http://localhost:3000/admin/monitoring/main-entrance`.
Expected: header shows "Gedung G"; Real-time Stats reflects zone summary; topology shows A/B rows; AI Activity Stream lists real slot events (or "No recent activity" until the generator logs transitions).

- [ ] **Step 7: Commit**

```bash
git add frontend/app/admin/monitoring/[slug]/page.tsx frontend/components/admin/monitoring/
git commit -m "feat(fe): wire CCTV Analysis Detail to zone API"
```

---

## Task 12: Cleanup mock + final verification

**Files:**
- Modify/Delete: `frontend/lib/mock/monitoring.ts` (remove unused exports), `frontend/lib/mock/zones.ts`

- [ ] **Step 1: Find remaining mock references for target pages**

Run: `cd frontend && grep -rn "lib/mock/monitoring\|lib/mock/zones" app components | grep -v "admin/dashboard\|admin/reports"`
Expected: only files NOT in this plan's scope still import mock (admin dashboard/reports are out of scope and may keep mock). Target-page files should no longer import mock.

- [ ] **Step 2: Leave out-of-scope mock intact**

Do NOT delete `zones.ts`/`monitoring.ts` outright — admin dashboard and reports still use them (out of scope). Only confirm the dashboard + CCTV detail no longer import them.

- [ ] **Step 3: Run backend suite once more**

Run: `./venv/Scripts/python.exe -m pytest backend/tests -q`
Expected: PASS (all).

- [ ] **Step 4: Final frontend typecheck**

Run: `cd frontend && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: confirm target pages off mock data"
```

---

## Self-Review Notes

- **Spec coverage:** ingest contract (T5), derive occupancy/dwell/online/events (T3), zones API (T6), zone-scoped WS (T7), Supabase via existing DATABASE_URL (no new task — already configured/verified), dashboard wiring (T10), CCTV detail wiring (T11), dropped plate/vehicle-type (T11 activity stream uses events only). Camera↔zone via `camera_slug` (T2/T4/T11).
- **Out of scope (per spec):** admin reports/dashboard wiring, recording/export buttons, map page, real hardware — dummy generator (T8) stands in for the device.
- **Counts:** stored as cumulative as-is (T5); offline threshold 60s in `derive.OFFLINE_SECONDS` (T3).
- **Alembic:** not needed — Supabase DB is empty, `create_all` builds fresh schema; note future schema changes will need Alembic.
