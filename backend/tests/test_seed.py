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
