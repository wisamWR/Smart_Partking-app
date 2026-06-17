from datetime import datetime
from typing import Optional

OFFLINE_SECONDS = 60


def zone_summary(slots, capacity: int) -> dict:
    total = len(slots)
    occupied = sum(1 for s in slots if s.status == "occupied")
    available = sum(1 for s in slots if s.status == "available")
    rate = round((occupied / capacity * 100.0), 2) if capacity > 0 else 0.0
    return {
        "total": total,
        "occupied": occupied,
        "available": available,
        "capacity": capacity,
        "occupancy_rate": rate,
    }


def is_online(last_seen: Optional[datetime], now: Optional[datetime] = None) -> bool:
    if last_seen is None:
        return False
    now = now or datetime.utcnow()
    return (now - last_seen).total_seconds() <= OFFLINE_SECONDS


def dwell_minutes(start: datetime, end: datetime) -> int:
    return int((end - start).total_seconds() // 60)


def build_events(history_rows, zone_id: str) -> list:
    """Turn parking_history rows (chronological) into activity events, most recent first.

    history_rows: iterable of objects with .slot_id, .status, .timestamp, ordered oldest->newest.
    """
    last_occupied_at = {}
    events = []
    for row in history_rows:
        if row.status == "occupied":
            last_occupied_at[row.slot_id] = row.timestamp
            events.append({
                "type": "slot_occupied",
                "zone_id": zone_id,
                "slot_id": row.slot_id,
                "message": f"Slot {row.slot_id} occupied",
                "timestamp": row.timestamp.isoformat() + "Z",
            })
        elif row.status == "available":
            start = last_occupied_at.pop(row.slot_id, None)
            if start is not None:
                mins = dwell_minutes(start, row.timestamp)
                msg = f"Slot {row.slot_id} freed (parked {mins}m)"
            else:
                msg = f"Slot {row.slot_id} freed"
            events.append({
                "type": "slot_freed",
                "zone_id": zone_id,
                "slot_id": row.slot_id,
                "message": msg,
                "timestamp": row.timestamp.isoformat() + "Z",
            })
    events.reverse()  # most recent first
    return events
