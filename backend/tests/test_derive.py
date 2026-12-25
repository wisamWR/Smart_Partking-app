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


def test_zone_summary_rate_never_exceeds_100():
    slots = [FakeSlot("occupied")] * 5
    assert zone_summary(slots, capacity=4)["occupancy_rate"] == 100.0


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


from backend.services.derive import hourly_occupancy


def test_hourly_occupancy_averages_per_hour_bucket():
    base = datetime(2026, 6, 17, 8, 0, 0)
    rows = [
        FakeHistory("A-01", "occupied", base),                      # 08:00 -> 1 occ
        FakeHistory("A-02", "occupied", base.replace(minute=30)),   # 08:30 -> 2 occ
        FakeHistory("A-01", "available", base.replace(hour=9)),     # 09:00 -> 1 occ
    ]
    out = hourly_occupancy(rows, total_slots=4)
    # hour 08 samples = [25.0, 50.0] -> avg 37.5 ; hour 09 samples = [25.0]
    assert out == [
        {"hour": "08:00", "occupancy": 37.5},
        {"hour": "09:00", "occupancy": 25.0},
    ]


def test_hourly_occupancy_empty_history_returns_empty():
    assert hourly_occupancy([], total_slots=4) == []


def test_hourly_occupancy_zero_slots_returns_empty():
    row = FakeHistory("A-01", "occupied", datetime(2026, 6, 17, 8, 0, 0))
    assert hourly_occupancy([row], total_slots=0) == []


from backend.services.derive import plan_rows
from backend.services.seed import CASE1_ROI, CASE2_ROI


class FakeBay:
    def __init__(self, slot_id, polygon=None):
        self.slot_id = slot_id
        self.roi_polygon = [{"x": x, "y": y} for x, y in polygon] if polygon else None


def codes(prefix, numbers):
    return [f"{prefix}{n}" for n in numbers]


CASE1_ROWS = [codes("S", range(8, 19)), codes("S", range(1, 8))]
CASE2_ROWS = [codes("C2-S", range(6, 0, -1)), codes("C2-S", range(7, 13))]


def test_plan_rows_follow_the_camera_photo():
    assert plan_rows([FakeBay(*slot) for slot in CASE1_ROI]) == CASE1_ROWS
    assert plan_rows([FakeBay(*slot) for slot in CASE2_ROI]) == CASE2_ROWS


def test_plan_rows_keep_their_order_when_any_slot_is_deleted():
    for roi, rows in ((CASE1_ROI, CASE1_ROWS), (CASE2_ROI, CASE2_ROWS)):
        for gone, _ in roi:
            left = [FakeBay(*slot) for slot in roi if slot[0] != gone]
            assert plan_rows(left) == [[s for s in row if s != gone] for row in rows]


def test_plan_rows_put_slots_without_an_outline_last():
    bays = [FakeBay("S20"), FakeBay("S19")] + [FakeBay(*slot) for slot in CASE1_ROI]
    assert plan_rows(bays) == [CASE1_ROWS[0], CASE1_ROWS[1] + ["S19", "S20"]]


def test_plan_rows_keep_a_single_row_together():
    far_row = [FakeBay(*slot) for slot in CASE1_ROI if slot[0] in CASE1_ROWS[0]]
    assert plan_rows(far_row) == [CASE1_ROWS[0]]


def test_plan_rows_without_any_outline():
    assert plan_rows([FakeBay(c) for c in ("P10", "P2", "P1")]) == [["P1", "P2"], ["P10"]]
    assert plan_rows([]) == []
