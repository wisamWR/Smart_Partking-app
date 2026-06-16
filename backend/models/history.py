from sqlalchemy import Column, Integer, String, DateTime, func
from backend.database import Base

class ParkingHistory(Base):
    __tablename__ = "parking_history"

    id = Column(Integer, primary_key=True, index=True)
    slot_id = Column(String, index=True, nullable=False)
    status = Column(String, nullable=False)  # 'available' or 'occupied'
    timestamp = Column(DateTime, nullable=False, default=func.now(), index=True)
