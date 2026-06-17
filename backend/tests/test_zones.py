from backend.services.seed import seed_zones_and_slots


def test_list_zones_returns_summaries(client, db_session):
    seed_zones_and_slots(db_session)
    r = client.get("/api/zones")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 6  # 5 demo zones + case-1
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
