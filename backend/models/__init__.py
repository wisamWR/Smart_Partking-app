from backend.database import Base
from backend.models.parking import ParkingSlot
from backend.models.history import ParkingHistory
from backend.models.user import User
from backend.models.zone import Zone
from backend.models.device import DeviceStatus

__all__ = ["Base", "ParkingSlot", "ParkingHistory", "User", "Zone", "DeviceStatus"]
