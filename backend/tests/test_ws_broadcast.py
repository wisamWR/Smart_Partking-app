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
    assert "events" in msg
    # Timestamp must be a valid single-Z ISO string (no "+00:00Z")
    assert msg["timestamp"].endswith("Z")
    assert "+00:00" not in msg["timestamp"]
