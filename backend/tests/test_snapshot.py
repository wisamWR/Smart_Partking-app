from backend.services.seed import seed_zones_and_slots, ZONE_SEED
from backend.services.snapshot import build_snapshot


def test_snapshot_is_zone_scoped_with_id_keyed_slots(db_session):
    seed_zones_and_slots(db_session)
    snap = build_snapshot(db_session)

    assert snap["type"] == "snapshot"
    assert len(snap["zones"]) == len(ZONE_SEED)

    z = snap["zones"][0]
    assert z["zone_id"] == "case-1"
    assert "summary" in z and "online" in z
    assert len(z["slots"]) == 18
    assert [len(row) for row in z["rows"]] == [11, 7]

    s = z["slots"][0]
    # The frontend useLiveZones snapshot handler keys slots by `id`, not `slot_id`.
    assert "id" in s and "status" in s
    assert "slot_id" not in s
    # ROI polygons must ride along so the schematic view survives live updates.
    assert "roi_polygon" in s
