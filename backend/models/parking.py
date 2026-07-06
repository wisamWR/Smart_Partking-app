from sqlalchemy import Column, String, DateTime, Float, ForeignKey, JSON, func
from backend.database import Base


class ParkingSlot(Base):
    __tablename__ = "parking_slots"

    slot_id = Column(String, primary_key=True, index=True)
    status = Column(String, nullable=False, default="available")  # 'available' or 'occupied'
    updated_at = Column(DateTime, nullable=False, default=func.now(), onupdate=func.now())
    zone_id = Column(String, ForeignKey("zones.id"), index=True, nullable=True)
    coord_x = Column(Float, nullable=True)
    coord_y = Column(Float, nullable=True)
    roi_polygon = Column(JSON, nullable=True)  # list of {"x":float,"y":float}, normalized 0-1
