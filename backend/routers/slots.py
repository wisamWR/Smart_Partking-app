from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.user import User
from backend.models.zone import Zone
from backend.routers.auth import get_current_user
from backend.schemas.parking import ParkingSlotResponse, ParkingSlotCreate, ParkingSlotUpdate
from backend.services.websocket_manager import manager
from backend.services.snapshot import build_snapshot
from datetime import datetime

router = APIRouter(prefix="/api/slots", tags=["Slots Management"])

def code_taken(db: Session, slot: ParkingSlot, zone_id: str | None) -> HTTPException:
    """Slot codes are unique across all zones, so name the zone when it is another one."""
    where = ""
    if slot.zone_id and slot.zone_id != zone_id:
        zone = db.query(Zone).filter(Zone.id == slot.zone_id).first()
        where = f" di {zone.name}" if zone else ""
    return HTTPException(status_code=400, detail=f"Kode {slot.slot_id} sudah dipakai{where}.")

@router.get("", response_model=list[ParkingSlotResponse])
def list_slots(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve all configured parking slots. Requires admin login."""
    return db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()

@router.post("", response_model=ParkingSlotResponse, status_code=status.HTTP_201_CREATED)
async def create_new_slot(
    payload: ParkingSlotCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Register a new parking slot in a zone and broadcast the update. Requires admin login."""
    if not db.query(Zone).filter(Zone.id == payload.zone_id).first():
        raise HTTPException(status_code=404, detail="Area tidak ditemukan")

    slot = db.query(ParkingSlot).filter(ParkingSlot.slot_id == payload.slot_id).first()
    if slot and slot.zone_id is not None:
        raise code_taken(db, slot, payload.zone_id)

    timestamp = datetime.utcnow()
    if not slot:
        slot = ParkingSlot(slot_id=payload.slot_id)
        db.add(slot)
    # A slot without a zone shows on no page. Earlier versions created slots that way,
    # so take such a slot into this zone instead of refusing its code.
    slot.zone_id = payload.zone_id
    slot.status = payload.status
    slot.updated_at = timestamp

    # Log addition to log ledger
    log = ParkingHistory(
        slot_id=payload.slot_id,
        status=payload.status,
        timestamp=timestamp
    )
    db.add(log)
    db.commit()
    db.refresh(slot)

    # Broadcast the full zone-scoped snapshot so the user preview updates live.
    await manager.broadcast(build_snapshot(db))

    return slot

# ":path" because a code may contain a slash, and such a slot must stay editable.
@router.put("/{slot_id:path}", response_model=ParkingSlotResponse)
async def update_slot(
    slot_id: str,
    payload: ParkingSlotUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Modify a slot status or label and broadcast the update. Requires admin login."""
    slot = db.query(ParkingSlot).filter(ParkingSlot.slot_id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Slot tidak ditemukan")

    timestamp = datetime.utcnow()

    # Check if primary key identifier is changing
    if slot.slot_id != payload.slot_id:
        exists_new = db.query(ParkingSlot).filter(ParkingSlot.slot_id == payload.slot_id).first()
        if exists_new:
            raise code_taken(db, exists_new, slot.zone_id)

        # No table references the code by foreign key, so change it in place. That keeps
        # the slot's zone, position and camera outline, and its history moves along.
        db.query(ParkingHistory).filter(ParkingHistory.slot_id == slot_id).update(
            {ParkingHistory.slot_id: payload.slot_id}
        )
        slot.slot_id = payload.slot_id
        slot.updated_at = timestamp

    if slot.status != payload.status:
        slot.status = payload.status
        slot.updated_at = timestamp
        log = ParkingHistory(
            slot_id=payload.slot_id,
            status=payload.status,
            timestamp=timestamp
        )
        db.add(log)

    db.commit()
    db.refresh(slot)

    # Broadcast the full zone-scoped snapshot so the user preview updates live.
    await manager.broadcast(build_snapshot(db))

    return slot

@router.delete("/{slot_id:path}", status_code=status.HTTP_200_OK)
async def delete_slot(
    slot_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Remove a slot and broadcast the update. Requires admin login."""
    slot = db.query(ParkingSlot).filter(ParkingSlot.slot_id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Slot tidak ditemukan")

    db.delete(slot)
    db.commit()

    # Broadcast the full zone-scoped snapshot so the user preview updates live.
    await manager.broadcast(build_snapshot(db))

    return {"message": f"Slot {slot_id} berhasil dihapus"}
