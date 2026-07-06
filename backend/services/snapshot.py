from datetime import datetime
from sqlalchemy.orm import Session
from backend.models.zone import Zone
from backend.models.parking import ParkingSlot
from backend.models.device import DeviceStatus
from backend.services.derive import zone_summary, is_online


def _slot_dict(s: ParkingSlot) -> dict:
    out = {"id": s.slot_id, "status": s.status}
    if s.coord_x is not None and s.coord_y is not None:
        out["coord"] = {"x": s.coord_x, "y": s.coord_y}
    if s.roi_polygon is not None:
        out["roi_polygon"] = s.roi_polygon
    return out


def build_snapshot(db: Session) -> dict:
    """Full per-zone parking snapshot for WebSocket clients.

    Shape matches what the frontend `useLiveZones` snapshot handler expects:
    {"type": "snapshot", "zones": [{zone_id, summary, online, slots[]}], "timestamp"}.
    Used both for the initial push on WS connect and after admin slot mutations,
    so admin control changes propagate to the user preview immediately.
    """
    zones = db.query(Zone).order_by(Zone.id).all()
    snap = []
    for z in zones:
        slots = (
            db.query(ParkingSlot)
            .filter(ParkingSlot.zone_id == z.id)
            .order_by(ParkingSlot.slot_id)
            .all()
        )
        dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == z.device_id).first()
        snap.append({
            "zone_id": z.id,
            "summary": zone_summary(slots, z.capacity),
            "online": is_online(dev.last_seen if dev else None),
            "slots": [_slot_dict(s) for s in slots],
        })
    return {
        "type": "snapshot",
        "zones": snap,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }
