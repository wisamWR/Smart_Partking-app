from datetime import datetime, timedelta
from backend.services.derive import (
    zone_summary, is_online, dwell_minutes, OFFLINE_SECONDS,
)


class FakeSlot:
    def __init__(self, status):
        self.status = status


def test_zone_summary_counts_and_rate():
    slots = [FakeSlot("occupied"), FakeSlot("occupied"), FakeSlot("available")]
    s = zone_summary(slots, capacity=4)
    assert s["total"] == 3
    assert s["occupied"] == 2
    assert s["available"] == 1
    assert s["occupancy_rate"] == 50.0  # 2/4 * 100


def test_zone_summary_zero_capacity():
    assert zone_summary([], capacity=0)["occupancy_rate"] == 0.0


def test_is_online_threshold():
    now = datetime(2026, 6, 17, 12, 0, 0)
    assert is_online(now - timedelta(seconds=OFFLINE_SECONDS - 1), now) is True
    assert is_online(now - timedelta(seconds=OFFLINE_SECONDS + 1), now) is False
    assert is_online(None, now) is False


def test_dwell_minutes():
    start = datetime(2026, 6, 17, 12, 0, 0)
    end = datetime(2026, 6, 17, 12, 42, 0)
    assert dwell_minutes(start, end) == 42


from backend.services.derive import build_events


class FakeHistory:
    def __init__(self, slot_id, status, timestamp):
        self.slot_id = slot_id
        self.status = status
        self.timestamp = timestamp


def test_build_events_orders_recent_first_with_dwell():
    base = datetime(2026, 6, 17, 12, 0, 0)
    rows = [
        FakeHistory("A-01", "occupied", base),
        FakeHistory("A-01", "available", base.replace(minute=42)),
    ]
    events = build_events(rows, zone_id="gate-1")
    # most recent first
    assert events[0]["type"] == "slot_freed"
    assert "42m" in events[0]["message"]
    assert events[1]["type"] == "slot_occupied"
    assert all(e["zone_id"] == "gate-1" for e in events)
