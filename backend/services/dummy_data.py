import asyncio
import random
from datetime import datetime
from backend.database import SessionLocal
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.zone import Zone
from backend.models.device import DeviceStatus
from backend.services.derive import zone_summary
from backend.services.websocket_manager import manager

# Zones representing real devices (not simulated by the demo generator).
REAL_DEVICE_ZONE_IDS = {"case-1"}


def selectable_zones(db):
    """Demo-simulatable zones (excludes real-device zones like Case 1)."""
    return [
        z for z in db.query(Zone).order_by(Zone.id).all()
        if z.id not in REAL_DEVICE_ZONE_IDS
    ]


async def start_dummy_data_generator():
    """Simulate Jetson updates per zone every 5s. Seeding is handled at app startup."""
    await asyncio.sleep(3)
    while True:
        try:
            db = SessionLocal()
            zones = selectable_zones(db)
            if not zones:
                db.close()
                await asyncio.sleep(5)
                continue

            zone = random.choice(zones)
            slots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == zone.id).all()
            if not slots:
                db.close()
                await asyncio.sleep(5)
                continue

            timestamp = datetime.utcnow()
            for slot in random.sample(slots, min(len(slots), random.randint(1, 2))):
                slot.status = "occupied" if slot.status == "available" else "available"
                slot.updated_at = timestamp
                db.add(ParkingHistory(slot_id=slot.slot_id, status=slot.status, timestamp=timestamp))

            dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == zone.device_id).first()
            if not dev:
                dev = DeviceStatus(device_id=zone.device_id, entered=0, exited=0)
                db.add(dev)
            dev.last_seen = timestamp
            dev.entered = (dev.entered or 0) + random.randint(0, 2)
            db.commit()

            zslots = db.query(ParkingSlot).filter(ParkingSlot.zone_id == zone.id).order_by(ParkingSlot.slot_id).all()
            payload = {
                "zone_id": zone.id,
                "device_id": zone.device_id,
                "timestamp": timestamp.isoformat() + "Z",
                "summary": zone_summary(zslots, zone.capacity),
                "slots": [
                    {"id": s.slot_id, "status": s.status,
                     **({"coord": {"x": s.coord_x, "y": s.coord_y}} if s.coord_x is not None else {})}
                    for s in zslots
                ],
            }
            db.close()
            await manager.broadcast(payload)
        except Exception as e:
            print(f"Error in dummy data generator cycle: {e}")
        await asyncio.sleep(5)
