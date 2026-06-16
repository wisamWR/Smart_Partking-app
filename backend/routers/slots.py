from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.user import User
from backend.routers.auth import get_current_user
from backend.schemas.parking import ParkingSlotResponse, ParkingSlotBase
from backend.services.websocket_manager import manager
from datetime import datetime

router = APIRouter(prefix="/api/slots", tags=["Slots Management"])

@router.get("", response_model=list[ParkingSlotResponse])
def list_slots(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve all configured parking slots. Requires admin login."""
    return db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()

@router.post("", response_model=ParkingSlotResponse, status_code=status.HTTP_201_CREATED)
async def create_new_slot(
    payload: ParkingSlotBase, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Register a new parking slot and broadcast the update. Requires admin login."""
    existing = db.query(ParkingSlot).filter(ParkingSlot.slot_id == payload.slot_id).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Slot dengan ID {payload.slot_id} sudah terdaftar"
        )
        
    timestamp = datetime.utcnow()
    slot = ParkingSlot(
        slot_id=payload.slot_id,
        status=payload.status,
        updated_at=timestamp
    )
    db.add(slot)
    
    # Log addition to log ledger
    log = ParkingHistory(
        slot_id=payload.slot_id,
        status=payload.status,
        timestamp=timestamp
    )
    db.add(log)
    db.commit()
    db.refresh(slot)
    
    # Broadcast updated structure to everyone
    all_slots = db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
    await manager.broadcast({
        "device_id": "admin-portal-override",
        "timestamp": timestamp.isoformat() + "Z",
        "slots": [{"slot_id": s.slot_id, "status": s.status} for s in all_slots]
    })
    
    return slot

@router.put("/{slot_id}", response_model=ParkingSlotResponse)
async def update_slot(
    slot_id: str, 
    payload: ParkingSlotBase, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Modify a slot status or label and broadcast the update. Requires admin login."""
    slot = db.query(ParkingSlot).filter(ParkingSlot.slot_id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Slot tidak ditemukan")
        
    status_changed = slot.status != payload.status or slot.slot_id != payload.slot_id
    timestamp = datetime.utcnow()
    
    # Check if primary key identifier is changing
    if slot.slot_id != payload.slot_id:
        exists_new = db.query(ParkingSlot).filter(ParkingSlot.slot_id == payload.slot_id).first()
        if exists_new:
            raise HTTPException(status_code=400, detail="ID slot baru sudah digunakan")
        
        # Safe primary-key swap: delete old, insert new
        db.delete(slot)
        db.commit()
        
        slot = ParkingSlot(
            slot_id=payload.slot_id,
            status=payload.status,
            updated_at=timestamp
        )
        db.add(slot)
        status_changed = True
    else:
        slot.status = payload.status
        slot.updated_at = timestamp
        
    if status_changed:
        log = ParkingHistory(
            slot_id=payload.slot_id,
            status=payload.status,
            timestamp=timestamp
        )
        db.add(log)
        
    db.commit()
    db.refresh(slot)
    
    # Broadcast updated structure to everyone
    all_slots = db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
    await manager.broadcast({
        "device_id": "admin-portal-override",
        "timestamp": timestamp.isoformat() + "Z",
        "slots": [{"slot_id": s.slot_id, "status": s.status} for s in all_slots]
    })
    
    return slot

@router.delete("/{slot_id}", status_code=status.HTTP_200_OK)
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
    
    timestamp = datetime.utcnow()
    
    # Broadcast updated structure to everyone
    all_slots = db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
    await manager.broadcast({
        "device_id": "admin-portal-override",
        "timestamp": timestamp.isoformat() + "Z",
        "slots": [{"slot_id": s.slot_id, "status": s.status} for s in all_slots]
    })
    
    return {"message": f"Slot {slot_id} berhasil dihapus"}
