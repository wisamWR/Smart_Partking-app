from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.config import settings
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.device import DeviceStatus
from backend.schemas.parking import IngestPayloadSchema
from backend.services.websocket_manager import manager
from backend.models.zone import Zone
from backend.services.derive import zone_summary
from datetime import datetime

router = APIRouter(tags=["Ingestion"])

async def verify_api_key(x_api_key: str = Header(None)):
    # Check if security header is present and valid
    if settings.API_KEY and x_api_key != settings.API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-API-Key header"
        )
    return x_api_key

@router.post("/api/ingest", status_code=status.HTTP_200_OK)
async def ingest_device_data(
    payload: IngestPayloadSchema,
    db: Session = Depends(get_db),
    api_key: str = Depends(verify_api_key)
):
    """
    Endpoint to receive real-time parking detection results from camera devices (e.g., Jetson Nano).
    Stores state in DB, logs transitions to history, and broadcasts results via WebSocket.
    """
    timestamp = payload.timestamp or datetime.utcnow()
    
    # Process each ingested slot
    for slot_data in payload.slots:
        slot = db.query(ParkingSlot).filter(ParkingSlot.slot_id == slot_data.slot_id).first()
        
        status_changed = False
        if not slot:
            # Create a slot configuration dynamic override if slot was not seeded yet
            slot = ParkingSlot(
                slot_id=slot_data.slot_id,
                status=slot_data.status,
                updated_at=timestamp
            )
            db.add(slot)
            status_changed = True
        else:
            if slot.status != slot_data.status:
                slot.status = slot_data.status
                slot.updated_at = timestamp
                status_changed = True
                
        if status_changed:
            # Record state changes in history logs
            log_entry = ParkingHistory(
                slot_id=slot_data.slot_id,
                status=slot_data.status,
                timestamp=timestamp
            )
            db.add(log_entry)
            
    db.commit()

    # Upsert device status (cumulative counts as-is)
    dev = db.query(DeviceStatus).filter(DeviceStatus.device_id == payload.device_id).first()
    if not dev:
        dev = DeviceStatus(device_id=payload.device_id)
        db.add(dev)
    dev.last_seen = timestamp
    if payload.counts is not None:
        dev.entered = payload.counts.entered
        dev.exited = payload.counts.exited
    db.commit()

    # Resolve zone for this device (1 cam = 1 zone)
    zone = db.query(Zone).filter(Zone.device_id == payload.device_id).first()
    zone_id = zone.id if zone else payload.device_id
    zone_slots = (
        db.query(ParkingSlot).filter(ParkingSlot.zone_id == zone_id)
        .order_by(ParkingSlot.slot_id).all()
        if zone else db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
    )
    capacity = zone.capacity if zone else len(zone_slots)

    broadcast_payload = {
        "zone_id": zone_id,
        "device_id": payload.device_id,
        "timestamp": timestamp.isoformat() + "Z" if isinstance(timestamp, datetime) else timestamp,
        "summary": zone_summary(zone_slots, capacity),
        "slots": [
            {
                "id": s.slot_id,
                "status": s.status,
                **({"coord": {"x": s.coord_x, "y": s.coord_y}} if s.coord_x is not None else {}),
            }
            for s in zone_slots
        ],
    }

    await manager.broadcast(broadcast_payload)
    
    return {
        "message": "Data ingested and broadcasted successfully",
        "processed_slots": len(payload.slots)
    }
