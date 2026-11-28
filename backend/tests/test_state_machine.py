from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import DEFAULT_ZONE_CONFIGS
from app.models import TableState, VisionResult
from app.state_machine import evaluate_zone_tables


def _make_tables(specs: list[tuple[bool, list[str], float]]) -> list[TableState]:
    tables: list[TableState] = []
    for idx, (person, items, unattended) in enumerate(specs, start=1):
        tables.append(
            TableState(
                table_id=f"LIB-{idx:02d}",
                zone="library",
                label=f"Masa {idx}",
                unattended_minutes=unattended,
                vision=VisionResult(person_detected=person, items=items),
            )
        )
    return tables


def test_green_red_and_blue_above_threshold():
    cfg = DEFAULT_ZONE_CONFIGS["library"].model_copy(deep=True)
    # 9/12 occupied (75% >= 70% threshold)
    specs = (
        [(True, ["laptop"], 0.0)] * 7
        + [(False, ["laptop", "backpack"], 59.0)]  # LIB-08: 59m -> RED
        + [(False, ["book"], 60.0)]                # LIB-09: 60m -> BLUE
        + [(False, [], 0.0)] * 3                   # LIB-10..12: GREEN
    )
    tables = _make_tables(specs)
    _, stats = evaluate_zone_tables(tables, cfg, delta_minutes=0.0)

    assert stats.occupancy_ratio == 0.75
    assert tables[0].status == "RED"
    assert tables[7].status == "RED"
    assert tables[7].threshold_blocked is False
    assert tables[8].status == "BLUE"
    assert tables[8].threshold_blocked is False
    assert tables[9].status == "GREEN"

    # Advance 1 minute -> LIB-08 reaches 60m and turns BLUE
    _, stats2 = evaluate_zone_tables(tables, cfg, delta_minutes=1.0)
    assert tables[7].unattended_minutes == 60.0
    assert tables[7].status == "BLUE"
    assert stats2.blue_count == 2


def test_blue_blocked_when_occupancy_below_threshold():
    cfg = DEFAULT_ZONE_CONFIGS["library"].model_copy(deep=True)
    # 6/12 occupied (50% < 70% threshold)
    specs = (
        [(True, ["laptop"], 0.0)] * 5
        + [(False, ["laptop", "backpack"], 75.0)]  # LIB-06: 75m >= 60m, but occupancy 50% < 70%
        + [(False, [], 0.0)] * 6
    )
    tables = _make_tables(specs)
    _, stats = evaluate_zone_tables(tables, cfg, delta_minutes=0.0)

    assert stats.occupancy_ratio == 0.5
    assert stats.blue_count == 0
    assert tables[5].status == "RED"
    assert tables[5].threshold_blocked is True

    # Lower threshold to 50% -> LIB-06 immediately becomes BLUE
    cfg.occupancy_threshold = 0.50
    _, stats2 = evaluate_zone_tables(tables, cfg, delta_minutes=0.0)
    assert stats2.blue_count == 1
    assert tables[5].status == "BLUE"
    assert tables[5].threshold_blocked is False


def test_person_returns_resets_unattended_timer():
    cfg = DEFAULT_ZONE_CONFIGS["library"].model_copy(deep=True)
    specs = [(True, ["laptop"], 45.0)] + [(False, [], 0.0)] * 11
    tables = _make_tables(specs)
    evaluate_zone_tables(tables, cfg, delta_minutes=10.0)

    assert tables[0].status == "RED"
    assert tables[0].unattended_minutes == 0.0
