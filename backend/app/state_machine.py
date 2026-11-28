from __future__ import annotations

from typing import List, Tuple

from app.config import ZoneConfig
from app.models import TableState, VisionResult, ZoneStats


def has_relevant_items(vision: VisionResult, zone_config: ZoneConfig) -> bool:
    if not vision.items:
        return False
    if not zone_config.relevant_items:
        return True
    allowed = {item.lower() for item in zone_config.relevant_items}
    for detected in vision.items:
        norm = detected.strip().lower()
        if norm in allowed or any(keyword in norm for keyword in allowed):
            return True
    # If vision returned concrete items even with a synonym, treat them as items
    return len(vision.items) > 0


def advance_table_timer(table: TableState, zone_config: ZoneConfig, delta_minutes: float) -> None:
    """Update a single table's unattended timer based on its latest VisionResult."""
    if table.vision.person_detected:
        table.unattended_minutes = 0.0
    elif has_relevant_items(table.vision, zone_config):
        if delta_minutes > 0:
            table.unattended_minutes = round(table.unattended_minutes + delta_minutes, 2)
    else:
        table.unattended_minutes = 0.0


def evaluate_zone_tables(
    tables: List[TableState],
    zone_config: ZoneConfig,
    delta_minutes: float = 0.0,
) -> Tuple[List[TableState], ZoneStats]:
    """
    Evaluate all tables in a zone using the 3-color state machine:
      - GREEN: no person AND no items -> timer reset to 0
      - RED (Active): person detected -> timer reset to 0
      - RED (Timer active): no person AND items present AND
            (unattended_minutes < limit OR zone occupancy_ratio < threshold)
      - BLUE (Staff alert): no person AND items present AND
            unattended_minutes >= limit AND zone occupancy_ratio >= threshold
    """
    total = len(tables)
    if total == 0:
        stats = ZoneStats(
            zone=zone_config.zone,
            display_name=zone_config.display_name,
            total_tables=0,
            green_count=0,
            red_count=0,
            blue_count=0,
            occupancy_ratio=0.0,
            occupancy_threshold=zone_config.occupancy_threshold,
            unattended_limit_minutes=zone_config.unattended_limit_minutes,
            action_button_label=zone_config.action_button_label,
        )
        return tables, stats

    # Step 1: advance timers & count occupied (non-empty) tables
    occupied_count = 0
    item_presence: List[bool] = []
    for table in tables:
        advance_table_timer(table, zone_config, delta_minutes)
        items_present = has_relevant_items(table.vision, zone_config)
        item_presence.append(items_present)
        if table.vision.person_detected or items_present:
            occupied_count += 1

    occupancy_ratio = round(occupied_count / total, 4)

    # Step 2: compute GREEN / RED / BLUE statuses with threshold gate
    green_count = 0
    red_count = 0
    blue_count = 0

    for table, items_present in zip(tables, item_presence):
        if not table.vision.person_detected and not items_present:
            table.status = "GREEN"
            table.unattended_minutes = 0.0
            table.threshold_blocked = False
            green_count += 1
        elif table.vision.person_detected:
            table.status = "RED"
            table.unattended_minutes = 0.0
            table.threshold_blocked = False
            red_count += 1
        else:
            # No person, items present
            if table.unattended_minutes >= zone_config.unattended_limit_minutes:
                if occupancy_ratio >= zone_config.occupancy_threshold:
                    table.status = "BLUE"
                    table.threshold_blocked = False
                    blue_count += 1
                else:
                    # Occupancy is below threshold -> remains RED even after 60 min
                    table.status = "RED"
                    table.threshold_blocked = True
                    red_count += 1
            else:
                table.status = "RED"
                table.threshold_blocked = False
                red_count += 1

    stats = ZoneStats(
        zone=zone_config.zone,
        display_name=zone_config.display_name,
        total_tables=total,
        green_count=green_count,
        red_count=red_count,
        blue_count=blue_count,
        occupancy_ratio=occupancy_ratio,
        occupancy_threshold=zone_config.occupancy_threshold,
        unattended_limit_minutes=zone_config.unattended_limit_minutes,
        action_button_label=zone_config.action_button_label,
    )
    return tables, stats
