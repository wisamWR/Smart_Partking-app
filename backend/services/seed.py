from datetime import datetime
from sqlalchemy.orm import Session
from backend.models.zone import Zone
from backend.models.parking import ParkingSlot

# x coords for 9 columns (matches frontend mock X array)
X = [8, 18.5, 29, 39.5, 50, 60.5, 71, 81.5, 92]

# Case 1 - Jetson ROI implementation lot. 18 slots from new-json-parking.txt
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

# Case 2 - 12 slots, 2 rows (S1-S6 top, S7-S12 bottom). Normalized 0-1.
CASE2_ROI = [
    ("C2-S1",  [(0.2781, 0.5479), (0.2641, 0.6562), (0.1641, 0.6604), (0.1891, 0.5521)]),
    ("C2-S2",  [(0.3891, 0.5396), (0.3875, 0.6458), (0.2781, 0.6458), (0.2953, 0.5479)]),
    ("C2-S3",  [(0.5000, 0.5312), (0.5141, 0.6375), (0.4031, 0.6396), (0.4016, 0.5396)]),
    ("C2-S4",  [(0.6094, 0.5208), (0.6359, 0.6271), (0.5266, 0.6333), (0.5125, 0.5312)]),
    ("C2-S5",  [(0.7172, 0.5083), (0.7516, 0.6229), (0.6516, 0.6333), (0.6250, 0.5167)]),
    ("C2-S6",  [(0.8156, 0.4958), (0.8578, 0.6125), (0.7688, 0.6250), (0.7312, 0.5042)]),
    ("C2-S7",  [(0.9078, 0.7188), (0.9766, 0.8875), (0.8641, 0.9146), (0.8031, 0.7292)]),
    ("C2-S8",  [(0.7891, 0.7312), (0.8516, 0.9292), (0.7266, 0.9479), (0.6828, 0.7479)]),
    ("C2-S9",  [(0.6703, 0.7500), (0.7141, 0.9500), (0.5734, 0.9604), (0.5469, 0.7604)]),
    ("C2-S10", [(0.5328, 0.7604), (0.5594, 0.9708), (0.4156, 0.9792), (0.4031, 0.7646)]),
    ("C2-S11", [(0.3906, 0.7708), (0.3937, 0.9833), (0.2500, 0.9792), (0.2672, 0.7812)]),
    ("C2-S12", [(0.2562, 0.7771), (0.2406, 0.9812), (0.0953, 0.9708), (0.1313, 0.7792)]),
]

# Case 1 & 2 - real Jetson ROI lots. Additional lots appear once their
# Jetson devices ingest via /api/ingest.
ZONE_SEED = [
    {
        "id": "case-1", "name": "Case 1 - Parkiran Uji", "block": "Jetson Test Lot",
        "icon": "cpu", "capacity": 18, "lat": -6.9832, "lng": 110.4095,
        "sub_area": "ROI Detection", "device_id": "jetson-case-1",
        "camera_slug": "case-1",
        "stream_url": "http://192.168.55.10:9090/stream",
        "slots": [(sid, "available", None, None) for sid, _poly in CASE1_ROI],
    },
    {
        "id": "case-2", "name": "Case 2 - Parkiran Uji 2", "block": "Jetson Test Lot 2",
        "icon": "camera", "capacity": 12, "lat": -6.9835, "lng": 110.4098,
        "sub_area": "ROI Detection", "device_id": "jetson-case-2",
        "camera_slug": "case-2",
        "stream_url": "http://192.168.55.10:9090/stream",
        "slots": [(sid, "available", None, None) for sid, _poly in CASE2_ROI],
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
    roi_by_id = {sid: [{"x": x, "y": y} for (x, y) in poly] for sid, poly in CASE1_ROI + CASE2_ROI}
    for z in ZONE_SEED:
        for slot_id, status, cx, cy in z["slots"]:
            db.add(ParkingSlot(
                slot_id=slot_id, status=status, zone_id=z["id"],
                coord_x=cx, coord_y=cy, updated_at=now,
                roi_polygon=roi_by_id.get(slot_id),
            ))
    db.commit()
