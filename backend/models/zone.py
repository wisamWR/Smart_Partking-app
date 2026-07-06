from sqlalchemy import Column, String, Integer, Float
from backend.database import Base


class Zone(Base):
    __tablename__ = "zones"

    id = Column(String, primary_key=True, index=True)       # e.g. "gate-1"
    name = Column(String, nullable=False)                   # "Gedung G"
    block = Column(String, nullable=True)                   # "North Parking Block"
    icon = Column(String, nullable=True)                    # lucide key
    capacity = Column(Integer, nullable=False, default=0)
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    sub_area = Column(String, nullable=True)
    device_id = Column(String, unique=True, index=True, nullable=False)
    camera_slug = Column(String, unique=True, index=True, nullable=True)  # CCTV route slug
    stream_url = Column(String, nullable=True)  # MJPEG stream URL from edge device
