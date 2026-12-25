import math
import re
from datetime import datetime
from typing import Optional

OFFLINE_SECONDS = 60

# Bays this close to one straight line (share of the photo's size) are a single row.
SINGLE_ROW_TOLERANCE = 0.03


def slot_dict(s) -> dict:
    """One slot as sent to the frontend by /api/zones and the WebSocket snapshot."""
    out = {"id": s.slot_id, "status": s.status}
    if s.updated_at is not None:
        out["updated_at"] = s.updated_at.isoformat() + "Z"
    if s.coord_x is not None and s.coord_y is not None:
        out["coord"] = {"x": s.coord_x, "y": s.coord_y}
    if s.roi_polygon is not None:
        out["roi_polygon"] = s.roi_polygon
    return out


def _natural_key(slot_id: str) -> list:
    """Sort key that puts S2 before S10."""
    parts = re.split(r"(\d+)", slot_id)
    return [int(part) if i % 2 else part for i, part in enumerate(parts)]


def _off_line(points) -> float:
    """Sum of squared distances between the points and the straight line that fits them best."""
    n = len(points)
    mean_x = sum(x for x, _ in points) / n
    mean_y = sum(y for _, y in points) / n
    xx = sum((x - mean_x) ** 2 for x, _ in points)
    yy = sum((y - mean_y) ** 2 for _, y in points)
    xy = sum((x - mean_x) * (y - mean_y) for x, y in points)
    return max(0.0, (xx + yy - math.hypot(xx - yy, 2 * xy)) / 2)


def plan_rows(slots) -> list:
    """Slot ids per row of bays, in the order the parking plan (denah) draws them.

    The plan is the camera photo turned 90 degrees counter-clockwise, so the row
    farthest from the camera is its left column and the right side of the photo is
    at the top. The rows are not stored: they are read from the camera outlines, as
    the split between far and near bays that leaves two rows closest to straight.
    That keeps working when slots are renamed or deleted.

    Slots without an outline (added by an admin, or first seen through ingest) go at
    the end of the last row.
    """
    ordered = sorted(slots, key=lambda s: _natural_key(s.slot_id))
    loose = [s.slot_id for s in ordered if not s.roi_polygon]
    centres = {
        s.slot_id: (
            sum(p["x"] for p in s.roi_polygon) / len(s.roi_polygon),
            sum(p["y"] for p in s.roi_polygon) / len(s.roi_polygon),
        )
        for s in ordered
        if s.roi_polygon
    }

    if not centres:
        half = (len(loose) + 1) // 2
        return [row for row in (loose[:half], loose[half:]) if row]

    far_to_near = sorted(centres, key=lambda slot_id: centres[slot_id][1])
    points = [centres[slot_id] for slot_id in far_to_near]
    if math.sqrt(_off_line(points) / len(points)) <= SINGLE_ROW_TOLERANCE:
        rows = [far_to_near]
    else:
        cut = min(
            range(1, len(points)),
            key=lambda i: _off_line(points[:i]) + _off_line(points[i:]),
        )
        rows = [far_to_near[:cut], far_to_near[cut:]]

    rows = [sorted(row, key=lambda slot_id: -centres[slot_id][0]) for row in rows]
    rows[-1].extend(loose)
    return rows


def zone_summary(slots, capacity: int) -> dict:
    total = len(slots)
    occupied = sum(1 for s in slots if s.status == "occupied")
    available = sum(1 for s in slots if s.status == "available")
    # An admin can add slots beyond the configured capacity.
    places = max(capacity, total)
    rate = round((occupied / places * 100.0), 2) if places > 0 else 0.0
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


def hourly_occupancy(history_rows, total_slots: int) -> list:
    """Average occupancy rate per hour-of-day from chronological slot-transition history.

    history_rows: iterable ordered oldest->newest, each with .slot_id, .status, .timestamp.
    Replays transitions to track the currently-occupied slot set; each row contributes
    one occupancy sample to its hour-of-day bucket. Returns buckets that have data,
    sorted by hour, as [{"hour": "HH:00", "occupancy": <float, 1 dp>}].
    Empty history or non-positive total_slots -> [].
    """
    if total_slots <= 0:
        return []

    occupied: set = set()
    buckets: dict[int, list[float]] = {}
    for row in history_rows:
        if row.status == "occupied":
            occupied.add(row.slot_id)
        elif row.status == "available":
            occupied.discard(row.slot_id)
        rate = len(occupied) / total_slots * 100.0
        buckets.setdefault(row.timestamp.hour, []).append(rate)

    result = []
    for hour in sorted(buckets):
        samples = buckets[hour]
        avg = sum(samples) / len(samples)
        result.append({"hour": f"{hour:02d}:00", "occupancy": round(avg, 1)})
    return result
