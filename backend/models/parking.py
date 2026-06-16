from sqlalchemy import Column, String, DateTime, func
from backend.database import Base

class ParkingSlot(Base):
    __tablename__ = "parking_slots"

    slot_id = Column(String, primary_key=True, index=True)
    status = Column(String, nullable=False, default="available")  # 'available' or 'occupied'
    updated_at = Column(DateTime, nullable=False, default=func.now(), onupdate=func.now())
