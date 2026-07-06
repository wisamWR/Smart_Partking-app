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
    for s in slots:
        assert s.roi_polygon is not None
        assert len(s.roi_polygon) == 4
        assert set(s.roi_polygon[0].keys()) == {"x", "y"}
    ids = {s.slot_id for s in slots}
    assert ids == {f"S{i}" for i in range(1, 19)}
