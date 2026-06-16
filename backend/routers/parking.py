from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.parking import ParkingSlot
from backend.schemas.parking import ParkingSummaryResponse

router = APIRouter(prefix="/api/parking", tags=["Parking"])

@router.get("/status", response_model=ParkingSummaryResponse)
def get_parking_status(db: Session = Depends(get_db)):
    slots = db.query(ParkingSlot).order_by(ParkingSlot.slot_id).all()
    
    total = len(slots)
    available = sum(1 for s in slots if s.status == "available")
    occupied = sum(1 for s in slots if s.status == "occupied")
    rate = (occupied / total * 100.0) if total > 0 else 0.0
    
    # Determine the latest updated timestamp among all slots
    last_updated = None
    if slots:
        last_updated = max((s.updated_at for s in slots), default=None)
        
    return {
        "total_slots": total,
        "available_slots": available,
        "occupied_slots": occupied,
        "occupancy_rate": round(rate, 2),
        "last_updated": last_updated,
        "slots": slots
    }
