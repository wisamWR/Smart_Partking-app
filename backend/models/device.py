from sqlalchemy import Column, String, Integer, DateTime
from backend.database import Base


class DeviceStatus(Base):
    __tablename__ = "device_status"

    device_id = Column(String, primary_key=True, index=True)
    last_seen = Column(DateTime, nullable=True)
    entered = Column(Integer, nullable=True, default=0)   # cumulative today
    exited = Column(Integer, nullable=True, default=0)    # cumulative today
