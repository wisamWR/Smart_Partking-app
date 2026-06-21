from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.zone import Zone
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.device import DeviceStatus
from backend.services.derive import zone_summary, is_online, build_events

router = APIRouter(prefix="/api/zones", tags=["Zones"])


def _slot_dict(s: ParkingSlot) -> dict:
    out = {"id": s.slot_id, "status": s.status}
    if s.coord_x is not None and s.coord_y is not None:
        out["coord"] = {"x": s.coord_x, "y": s.coord_y}
    if s.roi_polygon is not None:
        out["roi_polygon"] = s.roi_polygon
    return out


def _zone_base(z: Zone, slots, dev: DeviceStatus | None) -> dict:
    last_seen = dev.last_seen if dev else None
    return {
        "id": z.id,
        "name": z.name,
        "block": z.block,
        "icon": z.icon,
        "capacity": z.capacity,
        "lat": z.lat,
        "lng": z.lng,
        "sub_area": z.sub_area,
        "device_id": z.device_id,
        "camera_slug": z.camera_slug,
        "stream_url": z.stream_url,
        "online": is_online(last_seen),
        "last_seen": last_seen.isoformat() + "Z" if last_seen else None,
        "summary": zone_summary(slots, z.capacity),
    }


@router.get("")
def list_zones(db: Session = Depends(get_db)):
    zones = db.query(Zone).order_by(Zone.id).all()
    result = []
    for z in zones:
        slots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == z.id).order_by(ParkingSlot.slot_id).all()
        dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == z.device_id).first()
        base = _zone_base(z, slots, dev)
        base["slots"] = [_slot_dict(s) for s in slots]
        result.append(base)
    return result


@router.get("/{zone_id}")
def get_zone(zone_id: str, db: Session = Depends(get_db)):
    z = db.query(Zone).filter(Zone.id == zone_id).first()
    if not z:
        raise HTTPException(status_code=404, detail="Zone not found")
    slots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == z.id).order_by(ParkingSlot.slot_id).all()
    dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == z.device_id).first()
    slot_ids = [s.slot_id for s in slots]
    history = (
        db.query(ParkingHistory)
        .filter(ParkingHistory.slot_id.in_(slot_ids))
        .order_by(ParkingHistory.timestamp.asc())
        .all()
    )
    base = _zone_base(z, slots, dev)
    base["slots"] = [_slot_dict(s) for s in slots]
    base["events"] = build_events(history, z.id)[:20]
    return base
