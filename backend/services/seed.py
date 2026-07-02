from datetime import datetime
from sqlalchemy.orm import Session
from backend.models.zone import Zone
from backend.models.parking import ParkingSlot

# x coords for 9 columns (matches frontend mock X array)
X = [8, 18.5, 29, 39.5, 50, 60.5, 71, 81.5, 92]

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

# Only Case 1 — the real Jetson ROI lot — is seeded. The former demo zones
# (gate-1, building-a, computer-science, engineering, library) and the dummy
# data simulator were removed: the system now shows real data only. Additional
# lots appear once their Jetson devices ingest via /api/ingest.
ZONE_SEED = [
    {
        "id": "case-1", "name": "Case 1 — Parkiran Uji", "block": "Jetson Test Lot",
        "icon": "cpu", "capacity": 18, "lat": -6.9832, "lng": 110.4095,
        "sub_area": "ROI Detection", "device_id": "jetson-case-1",
        "camera_slug": "case-1",
        "stream_url": "http://192.168.55.10:9090/stream",
        "slots": [(sid, "available", None, None) for sid, _poly in CASE1_ROI],
    },
]


def seed_zones_and_slots(db: Session) -> None:
    """Idempotent: only seeds when zones table is empty."""
    if db.query(Zone).count() > 0:
        return
    now = datetime.utcnow()
    # Insert all zones first and flush so the FK target rows exist before slots
    # (Postgres enforces the parking_slots.zone_id FK; SQLite does not).
    for z in ZONE_SEED:
        db.add(Zone(
            id=z["id"], name=z["name"], block=z["block"], icon=z["icon"],
            capacity=z["capacity"], lat=z["lat"], lng=z["lng"],
            sub_area=z["sub_area"], device_id=z["device_id"],
            camera_slug=z["camera_slug"],
            stream_url=z.get("stream_url"),
        ))
    db.flush()
    roi_by_id = {sid: [{"x": x, "y": y} for (x, y) in poly] for sid, poly in CASE1_ROI}
    for z in ZONE_SEED:
        for slot_id, status, cx, cy in z["slots"]:
            db.add(ParkingSlot(
                slot_id=slot_id, status=status, zone_id=z["id"],
                coord_x=cx, coord_y=cy, updated_at=now,
                roi_polygon=roi_by_id.get(slot_id),
            ))
    db.commit()
