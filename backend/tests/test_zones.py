from backend.services.seed import seed_zones_and_slots, ZONE_SEED


def test_list_zones_returns_summaries(client, db_session):
    seed_zones_and_slots(db_session)
    r = client.get("/api/zones")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == len(ZONE_SEED)
    zone = next(z for z in data if z["id"] == "case-1")
    assert zone["name"] == "Case 1 - Parkiran Uji"
    assert zone["summary"]["total"] == 18
    assert "occupancy_rate" in zone["summary"]
    assert isinstance(zone["online"], bool)


def test_get_single_zone_has_slots_and_events(client, db_session):
    seed_zones_and_slots(db_session)
    r = client.get("/api/zones/case-1")
    assert r.status_code == 200
    data = r.json()
    assert data["id"] == "case-1"
    assert len(data["slots"]) == 18
    assert data["slots"][0]["id"]  # slot id present
    assert data["slots"][0]["updated_at"].endswith("Z")
    assert sorted(sum(data["rows"], [])) == [s["id"] for s in data["slots"]]
    assert "events" in data


def test_get_unknown_zone_404(client, db_session):
    seed_zones_and_slots(db_session)
    assert client.get("/api/zones/nope").status_code == 404


def test_case1_zone_returns_roi_polygons(client, db_session):
    seed_zones_and_slots(db_session)
    r = client.get("/api/zones/case-1")
    assert r.status_code == 200
    data = r.json()
    assert len(data["slots"]) == 18
    s1 = next(s for s in data["slots"] if s["id"] == "S1")
    assert len(s1["roi_polygon"]) == 4
    assert set(s1["roi_polygon"][0].keys()) == {"x", "y"}
