from pydantic import BaseModel, Field, StringConstraints
from datetime import datetime
from typing import Annotated, List

class ParkingSlotBase(BaseModel):
    slot_id: str = Field(..., description="ID / Label of the parking slot (e.g., A1)")
    status: str = Field(..., description="Occupancy status: available or occupied")

class ParkingSlotUpdate(ParkingSlotBase):
    # Trimmed: "S12 " would be a second slot that the camera never updates.
    slot_id: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]

class ParkingSlotCreate(ParkingSlotUpdate):
    zone_id: str = Field(..., description="ID of the zone the slot belongs to (e.g., case-1)")

class ParkingSlotResponse(ParkingSlotBase):
    zone_id: str | None = None
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }

class IngestSlotPayload(BaseModel):
    slot_id: str
    status: str

class IngestCounts(BaseModel):
    entered: int = 0
    exited: int = 0

class IngestPayloadSchema(BaseModel):
    device_id: str = Field(..., description="Unique identifier of the detection device")
    timestamp: datetime = Field(..., description="Timestamp of when detection occurred")
    slots: List[IngestSlotPayload] = Field(..., description="List of slots with updated status")
    counts: IngestCounts | None = None

class ParkingSummaryResponse(BaseModel):
    total_slots: int
    available_slots: int
    occupied_slots: int
    occupancy_rate: float  # Percentage: 0.0 to 100.0
    last_updated: datetime | None = None
    slots: List[ParkingSlotResponse]
