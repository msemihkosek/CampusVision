from __future__ import annotations

import asyncio
import random
from datetime import datetime, timezone
from typing import Dict, List, Optional

from app.config import DEFAULT_ZONE_CONFIGS, ZoneConfig
from app.database import Database
from app.mock_camera import MockCameraManager
from app.models import (
    AIMode,
    ClockState,
    ScenarioType,
    SimulationSnapshot,
    StaffActionLog,
    TableState,
    ZoneStats,
)
from app.state_machine import evaluate_zone_tables
from app.vision.service import VisionService
from app.ws_manager import WebSocketManager


def format_sim_minutes(total_minutes: float) -> str:
    mins_in_day = int(total_minutes) % (24 * 60)
    hh = mins_in_day // 60
    mm = mins_in_day % 60
    return f"{hh:02d}:{mm:02d}"


class SimulationManager:
    """
    Central orchestrator for all campus zones (MVP: 12 library tables, extensible via ZoneConfig).
    Manages the simulation clock, mock cameras, vision analysis, state machine, and WS broadcasts.
    """

    def __init__(
        self,
        db: Database,
        camera: MockCameraManager,
        vision_service: VisionService,
        ws_manager: WebSocketManager,
        zone_configs: Optional[Dict[str, ZoneConfig]] = None,
    ):
        self.db = db
        self.camera = camera
        self.vision_service = vision_service
        self.ws_manager = ws_manager
        self.zone_configs: Dict[str, ZoneConfig] = {
            k: v.model_copy(deep=True)
            for k, v in (zone_configs or DEFAULT_ZONE_CONFIGS).items()
        }

        self.tables: Dict[str, TableState] = {}
        self.zone_stats: Dict[str, ZoneStats] = {}
        self._table_indices: Dict[str, int] = {}

        # Simulation clock starts at 13:00, paused until user starts or advances
        self.sim_minutes: float = 13 * 60.0
        self.paused: bool = True
        self.minutes_per_second: float = 5.0

        self._ticker_task: Optional[asyncio.Task] = None
        self._lock = asyncio.Lock()
        self._auto_event_minutes: float = 0.0

    async def initialize(self) -> None:
        await self.apply_demo_preset("default")

    def start_ticker(self) -> None:
        if self._ticker_task is None or self._ticker_task.done():
            self._ticker_task = asyncio.create_task(self._ticker_loop())

    async def stop_ticker(self) -> None:
        if self._ticker_task is not None and not self._ticker_task.done():
            self._ticker_task.cancel()
            try:
                await self._ticker_task
            except asyncio.CancelledError:
                pass

    async def _ticker_loop(self) -> None:
        while True:
            await asyncio.sleep(1.0)
            if not self.paused and self.minutes_per_second > 0:
                await self.advance_clock(self.minutes_per_second)
                self._auto_event_minutes += self.minutes_per_second
                # Trigger autonomous student arrival/departure every ~12 simulated minutes
                if self._auto_event_minutes >= 12.0:
                    self._auto_event_minutes = 0.0
                    await self._run_autonomous_step()

    async def _run_autonomous_step(self) -> None:
        """Simulate realistic student arrivals/departures even when 3D view is closed."""
        changed = False
        async with self._lock:
            lib_tables = [t for t in self.tables.values() if t.zone == "library"]
            empty_tables = [t for t in lib_tables if t.scenario == "empty"]
            occupied_tables = [t for t in lib_tables if t.scenario == "occupied"]

            action_roll = random.random()
            if empty_tables and (action_roll < 0.52 or len(occupied_tables) <= 2):
                target = random.choice(empty_tables)
                target.scenario = "occupied"
                target.unattended_minutes = 0.0
                await self._analyze_and_attach(target)
                changed = True
            elif occupied_tables:
                target = random.choice(occupied_tables)
                # 55% leave belongings behind (starts unattended timer), 45% pack up and leave
                target.scenario = "items_only" if random.random() < 0.55 else "empty"
                target.unattended_minutes = 0.0
                await self._analyze_and_attach(target)
                changed = True

            if changed:
                self._recompute_zone("library", delta_minutes=0.0)

        if changed:
            await self.broadcast()

    def _zone_tables_list(self, zone: str) -> List[TableState]:
        return [t for t in self.tables.values() if t.zone == zone]

    def _recompute_zone(self, zone: str, delta_minutes: float = 0.0) -> None:
        cfg = self.zone_configs[zone]
        z_tables = self._zone_tables_list(zone)
        _, stats = evaluate_zone_tables(z_tables, cfg, delta_minutes=delta_minutes)
        self.zone_stats[zone] = stats

    async def _analyze_and_attach(self, table: TableState) -> None:
        idx = self._table_indices[table.table_id]
        frame_path, image_url, sha = self.camera.get_frame_for_table(table.zone, idx, table.scenario)
        table.image_url = image_url
        table.image_sha256 = sha
        table.analyzing = True

        result = await self.vision_service.analyze_frame(frame_path, table.zone, sha256=sha)
        table.vision = result
        table.analyzing = False
        table.last_updated = datetime.now(timezone.utc).isoformat()

    async def apply_demo_preset(self, preset: str) -> SimulationSnapshot:
        """
        Presets for live hackathon demo:
          - default: 9/12 occupied (75% >= 70%), LIB-04 already BLUE (62m), LIB-07 at 48m (+15m -> BLUE!)
          - library_blue_demo: 10/12 occupied (83%), 2 BLUE tables + 1 at 55m
          - below_threshold_demo: 6/12 occupied (50% < 70%), LIB-04 at 65m -> stays RED (threshold blocked!)
        """
        async with self._lock:
            self.tables.clear()
            self._table_indices.clear()
            self.sim_minutes = 13 * 60.0

            cfg = self.zone_configs["library"]
            if preset == "library_blue_demo":
                plan: List[tuple[ScenarioType, float]] = [
                    ("occupied", 0),
                    ("occupied", 0),
                    ("occupied", 0),
                    ("items_only", 72),   # BLUE
                    ("occupied", 0),
                    ("occupied", 0),
                    ("items_only", 64),   # BLUE
                    ("occupied", 0),
                    ("items_only", 55),   # RED (55/60m -> +5/+15m => BLUE)
                    ("occupied", 0),
                    ("empty", 0),
                    ("empty", 0),
                ]
            elif preset == "below_threshold_demo":
                plan = [
                    ("occupied", 0),
                    ("occupied", 0),
                    ("occupied", 0),
                    ("items_only", 68),   # 68m but occupancy is 50% < 70% -> stays RED!
                    ("occupied", 0),
                    ("items_only", 45),
                    ("empty", 0),
                    ("empty", 0),
                    ("empty", 0),
                    ("empty", 0),
                    ("empty", 0),
                    ("empty", 0),
                ]
            else:
                plan = [
                    ("occupied", 0),
                    ("occupied", 0),
                    ("occupied", 0),
                    ("items_only", 62),   # BLUE (ready for staff action demo)
                    ("occupied", 0),
                    ("occupied", 0),
                    ("items_only", 48),   # RED (48/60m -> single +15m turns BLUE!)
                    ("occupied", 0),
                    ("items_only", 22),   # RED (22/60m)
                    ("empty", 0),
                    ("empty", 0),
                    ("empty", 0),
                ]

            for i in range(cfg.table_count):
                table_id = f"{cfg.table_prefix}-{i + 1:02d}"
                scenario, unattended = plan[i]
                self._table_indices[table_id] = i
                table = TableState(
                    table_id=table_id,
                    zone=cfg.zone,
                    label=f"Masa {i + 1}",
                    scenario=scenario,
                    unattended_minutes=float(unattended),
                )
                self.tables[table_id] = table
                await self._analyze_and_attach(table)

            self._recompute_zone("library", delta_minutes=0.0)

        await self.broadcast()
        return self.get_snapshot()

    async def set_table_scenario(self, table_id: str, scenario: ScenarioType) -> TableState:
        async with self._lock:
            if table_id not in self.tables:
                raise KeyError(f"Masa bulunamadı: {table_id}")
            table = self.tables[table_id]
            prev_scenario = table.scenario
            table.scenario = scenario
            if scenario != "items_only" or prev_scenario != "items_only":
                table.unattended_minutes = 0.0
            await self._analyze_and_attach(table)
            self._recompute_zone(table.zone, delta_minutes=0.0)
        await self.broadcast()
        return table

    async def perform_staff_action(self, table_id: str) -> StaffActionLog:
        async with self._lock:
            if table_id not in self.tables:
                raise KeyError(f"Masa bulunamadı: {table_id}")
            table = self.tables[table_id]
            cfg = self.zone_configs[table.zone]

            logged_minutes = table.unattended_minutes
            logged_items = list(table.vision.items)

            log_entry = self.db.insert_staff_log(
                table_id=table.table_id,
                zone=table.zone,
                action_label=cfg.action_button_label,
                unattended_minutes=logged_minutes,
                detected_items=logged_items,
                sim_time=format_sim_minutes(self.sim_minutes),
            )

            # Reset virtual camera to empty desk, clear timer, turn GREEN
            table.scenario = "empty"
            table.unattended_minutes = 0.0
            table.threshold_blocked = False
            await self._analyze_and_attach(table)
            self._recompute_zone(table.zone, delta_minutes=0.0)

        await self.broadcast()
        return log_entry

    async def update_zone_config(
        self,
        zone: str,
        occupancy_threshold: Optional[float] = None,
        unattended_limit_minutes: Optional[int] = None,
    ) -> ZoneStats:
        async with self._lock:
            if zone not in self.zone_configs:
                raise KeyError(f"Alan bulunamadı: {zone}")
            cfg = self.zone_configs[zone]
            if occupancy_threshold is not None:
                cfg.occupancy_threshold = round(occupancy_threshold, 2)
            if unattended_limit_minutes is not None:
                cfg.unattended_limit_minutes = unattended_limit_minutes
            self._recompute_zone(zone, delta_minutes=0.0)
            stats = self.zone_stats[zone]
        await self.broadcast()
        return stats

    async def control_clock(
        self,
        paused: Optional[bool] = None,
        minutes_per_second: Optional[float] = None,
    ) -> ClockState:
        async with self._lock:
            if paused is not None:
                self.paused = paused
            if minutes_per_second is not None:
                self.minutes_per_second = minutes_per_second
        await self.broadcast()
        return self.get_clock_state()

    async def advance_clock(self, minutes: float) -> SimulationSnapshot:
        """Advance simulation clock — 0 Vision API calls, pure state-machine update."""
        async with self._lock:
            self.sim_minutes += minutes
            for zone in self.zone_configs:
                self._recompute_zone(zone, delta_minutes=minutes)
        await self.broadcast()
        return self.get_snapshot()

    async def set_vision_mode(self, mode: AIMode) -> SimulationSnapshot:
        async with self._lock:
            self.vision_service.set_mode(mode)
        await self.broadcast()
        return self.get_snapshot()

    async def configure_gemini_key(self, api_key: str, model: Optional[str] = None) -> SimulationSnapshot:
        async with self._lock:
            self.vision_service.configure_gemini_key(api_key, model_name=model)
        await self.broadcast()
        return self.get_snapshot()

    def get_clock_state(self) -> ClockState:
        return ClockState(
            sim_minutes=round(self.sim_minutes, 1),
            formatted_time=format_sim_minutes(self.sim_minutes),
            paused=self.paused,
            minutes_per_second=self.minutes_per_second,
        )

    def get_snapshot(self) -> SimulationSnapshot:
        return SimulationSnapshot(
            zones=dict(self.zone_stats),
            tables=list(self.tables.values()),
            clock=self.get_clock_state(),
            vision_status=self.vision_service.get_status(),
            recent_logs=self.db.list_staff_logs(limit=40),
        )

    async def broadcast(self) -> None:
        snapshot = self.get_snapshot()
        await self.ws_manager.broadcast_json(
            {"type": "state_update", "payload": snapshot.model_dump()}
        )
