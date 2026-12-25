import pytest

from backend.main import app
from backend.models.history import ParkingHistory
from backend.models.parking import ParkingSlot
from backend.models.user import User
from backend.routers.auth import get_current_user
from backend.services.seed import seed_zones_and_slots


@pytest.fixture
def admin(client, db_session):
    """Client with an admin signed in and both lots seeded."""
    seed_zones_and_slots(db_session)
    app.dependency_overrides[get_current_user] = lambda: User(email="admin@example.com", is_active=True)
    return client


def zone(client, zone_id="case-1"):
    return client.get(f"/api/zones/{zone_id}").json()


def slot(client, slot_id, zone_id="case-1"):
    return next((s for s in zone(client, zone_id)["slots"] if s["id"] == slot_id), None)


def test_new_slot_shows_in_its_zone_after_the_last_row(admin):
    r = admin.post("/api/slots", json={"slot_id": " S19 ", "status": "available", "zone_id": "case-1"})
    assert r.status_code == 201
    assert r.json()["slot_id"] == "S19"
    assert r.json()["zone_id"] == "case-1"

    data = zone(admin)
    assert data["summary"]["total"] == 19
    assert data["rows"][-1][-2:] == ["S7", "S19"]


@pytest.mark.parametrize("payload, status", [
    ({"slot_id": "S19", "status": "available"}, 422),
    ({"slot_id": "  ", "status": "available", "zone_id": "case-1"}, 422),
    ({"slot_id": "S19", "status": "available", "zone_id": "nope"}, 404),
])
def test_new_slot_needs_a_code_and_a_known_zone(admin, db_session, payload, status):
    assert admin.post("/api/slots", json=payload).status_code == status
    assert db_session.query(ParkingSlot).filter_by(slot_id="S19").first() is None


def test_code_can_be_used_once_across_all_zones(admin):
    same = admin.post("/api/slots", json={"slot_id": "S1", "status": "available", "zone_id": "case-1"})
    assert same.status_code == 400
    assert same.json()["detail"] == "Kode S1 sudah dipakai."

    other = admin.post("/api/slots", json={"slot_id": "S1", "status": "available", "zone_id": "case-2"})
    assert other.status_code == 400
    assert other.json()["detail"] == "Kode S1 sudah dipakai di Case 1 - Parkiran Uji."


def test_slot_left_without_a_zone_is_taken_into_the_chosen_zone(admin, db_session):
    db_session.add(ParkingSlot(slot_id="S19", status="available"))
    db_session.commit()

    r = admin.post("/api/slots", json={"slot_id": "S19", "status": "occupied", "zone_id": "case-1"})
    assert r.status_code == 201
    assert slot(admin, "S19")["status"] == "occupied"


def test_rename_keeps_zone_place_outline_and_history(admin, db_session):
    before = slot(admin, "S12")
    admin.put("/api/slots/S12", json={"slot_id": "S12", "status": "occupied"})

    r = admin.put("/api/slots/S12", json={"slot_id": "A12", "status": "occupied"})
    assert r.status_code == 200

    data = zone(admin)
    assert data["summary"]["total"] == 18
    assert data["rows"][0][3:6] == ["S11", "A12", "S13"]
    assert slot(admin, "S12") is None
    assert slot(admin, "A12")["roi_polygon"] == before["roi_polygon"]
    history = db_session.query(ParkingHistory).all()
    assert [(h.slot_id, h.status) for h in history] == [("A12", "occupied")]


def test_rename_to_a_used_code_changes_nothing(admin):
    r = admin.put("/api/slots/S12", json={"slot_id": "S13", "status": "occupied"})
    assert r.status_code == 400
    assert r.json()["detail"] == "Kode S13 sudah dipakai."
    assert slot(admin, "S12")["status"] == "available"


def test_saving_without_a_change_is_not_logged(admin, db_session):
    before = slot(admin, "S12")
    r = admin.put("/api/slots/S12", json={"slot_id": "S12", "status": "available"})
    assert r.status_code == 200
    assert slot(admin, "S12") == before
    assert db_session.query(ParkingHistory).count() == 0


def test_slot_with_a_slash_in_its_code_can_be_changed_and_deleted(admin):
    admin.post("/api/slots", json={"slot_id": "A/1", "status": "available", "zone_id": "case-1"})
    assert admin.put("/api/slots/A%2F1", json={"slot_id": "A/1", "status": "occupied"}).status_code == 200
    assert slot(admin, "A/1")["status"] == "occupied"
    assert admin.delete("/api/slots/A%2F1").status_code == 200
    assert slot(admin, "A/1") is None


def test_changing_slots_needs_an_admin(client, db_session):
    seed_zones_and_slots(db_session)
    body = {"slot_id": "S19", "status": "available", "zone_id": "case-1"}
    for r in (
        client.post("/api/slots", json=body),
        client.put("/api/slots/S1", json=body),
        client.delete("/api/slots/S1"),
    ):
        assert r.status_code in (401, 403)
    assert zone(client)["summary"]["total"] == 18
