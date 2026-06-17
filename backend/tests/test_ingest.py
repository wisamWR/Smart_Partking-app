from backend.services.seed import seed_zones_and_slots

HEADERS = {"X-API-Key": "jetson_nano_api_key_secret_2026"}


def test_ingest_updates_status_and_device(client, db_session):
    seed_zones_and_slots(db_session)
    payload = {
        "device_id": "jetson-gate-1",
        "timestamp": "2026-06-17T12:00:00Z",
        "slots": [{"slot_id": "A-01", "status": "occupied"}],
        "counts": {"entered": 50, "exited": 20},
    }
    r = client.post("/api/ingest", json=payload, headers=HEADERS)
    assert r.status_code == 200

    from backend.models.parking import ParkingSlot
    from backend.models.device import DeviceStatus
    assert db_session.query(ParkingSlot).filter_by(slot_id="A-01").first().status == "occupied"
    dev = db_session.query(DeviceStatus).filter_by(device_id="jetson-gate-1").first()
    assert dev.entered == 50 and dev.exited == 20


def test_ingest_without_counts_still_works(client, db_session):
    seed_zones_and_slots(db_session)
    payload = {
        "device_id": "jetson-gate-1",
        "timestamp": "2026-06-17T12:00:00Z",
        "slots": [{"slot_id": "A-02", "status": "available"}],
    }
    r = client.post("/api/ingest", json=payload, headers=HEADERS)
    assert r.status_code == 200


def test_ingest_unknown_device_is_rejected(client, db_session):
    seed_zones_and_slots(db_session)
    payload = {
        "device_id": "jetson-not-a-zone",
        "timestamp": "2026-06-17T12:00:00Z",
        "slots": [{"slot_id": "Z-99", "status": "occupied"}],
    }
    r = client.post("/api/ingest", json=payload, headers=HEADERS)
    assert r.status_code == 404


def test_ingest_tz_aware_timestamp_stored_naive_utc(client, db_session):
    """A device sending the documented Z-suffixed contract timestamp must be
    normalized to naive UTC so emitted '...Z' strings stay valid (regression)."""
    seed_zones_and_slots(db_session)
    payload = {
        "device_id": "jetson-gate-1",
        "timestamp": "2026-06-17T12:00:00Z",
        "slots": [{"slot_id": "A-03", "status": "occupied"}],
    }
    r = client.post("/api/ingest", json=payload, headers=HEADERS)
    assert r.status_code == 200

    from backend.models.device import DeviceStatus
    dev = db_session.query(DeviceStatus).filter_by(device_id="jetson-gate-1").first()
    assert dev.last_seen is not None and dev.last_seen.tzinfo is None
