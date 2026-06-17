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
    # Insert all zones first and flush so the FK target rows exist before slots
    # (Postgres enforces the parking_slots.zone_id FK; SQLite does not).
    for z in ZONE_SEED:
        db.add(Zone(
            id=z["id"], name=z["name"], block=z["block"], icon=z["icon"],
            capacity=z["capacity"], lat=z["lat"], lng=z["lng"],
            sub_area=z["sub_area"], device_id=z["device_id"],
            camera_slug=z["camera_slug"],
        ))
    db.flush()
    for z in ZONE_SEED:
        for slot_id, status, cx, cy in z["slots"]:
            db.add(ParkingSlot(
                slot_id=slot_id, status=status, zone_id=z["id"],
                coord_x=cx, coord_y=cy, updated_at=now,
            ))
    db.commit()
