from backend.services.seed import seed_zones_and_slots
from backend.services.dummy_data import selectable_zones


def test_case1_excluded_from_dummy(db_session):
    seed_zones_and_slots(db_session)
    zones = selectable_zones(db_session)
    ids = {z.id for z in zones}
    assert "case-1" not in ids
    assert "gate-1" in ids  # demo zones still simulated
