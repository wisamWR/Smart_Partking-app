from backend.models.zone import Zone
from backend.models.device import DeviceStatus
from backend.models.parking import ParkingSlot


def test_models_have_expected_columns(db_session):
    z = Zone(id="gate-1", name="Gedung G", block="North", icon="gate",
             capacity=19, lat=-6.98, lng=110.4, sub_area="Main", device_id="dev-gate-1")
    s = ParkingSlot(slot_id="A-01", status="available", zone_id="gate-1",
                    coord_x=8.0, coord_y=40.0)
    d = DeviceStatus(device_id="dev-gate-1", last_seen=None, entered=0, exited=0)
    db_session.add_all([z, s, d])
    db_session.commit()
    assert db_session.query(Zone).count() == 1
    assert db_session.query(ParkingSlot).first().zone_id == "gate-1"
    assert db_session.query(DeviceStatus).first().device_id == "dev-gate-1"
