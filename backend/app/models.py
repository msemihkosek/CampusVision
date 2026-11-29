from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

ScenarioType = Literal["empty", "occupied", "items_only"]
TableStatus = Literal["GREEN", "RED", "BLUE"]
AIMode = Literal["gemini", "cache_only", "yolo"]


class DetectionBox(BaseModel):
    label: str
    box_2d: List[int] = Field(
        ...,
        min_length=4,
        max_length=4,
        description="[y_min, x_min, y_max, x_max] normalized to 0-1000",
    )


class VisionResult(BaseModel):
    person_detected: bool = False
    items: List[str] = Field(default_factory=list)
    scene_summary: str = ""
    detections: List[DetectionBox] = Field(default_factory=list)
    cache_hit: bool = False
    engine: str = "cache_only"
    latency_ms: int = 0


class TableState(BaseModel):
    table_id: str
    zone: str
    label: str
    scenario: ScenarioType = "empty"
    status: TableStatus = "GREEN"
    unattended_minutes: float = 0.0
    threshold_blocked: bool = False
    image_url: str = ""
    image_sha256: str = ""
    vision: VisionResult = Field(default_factory=VisionResult)
    analyzing: bool = False
    last_updated: str = ""


class ZoneStats(BaseModel):
    zone: str
    display_name: str
    total_tables: int
    green_count: int
    red_count: int
    blue_count: int
    occupancy_ratio: float
    occupancy_threshold: float
    unattended_limit_minutes: int
    action_button_label: str


class StaffActionLog(BaseModel):
    id: int
    table_id: str
    zone: str
    action_label: str
    unattended_minutes: float
    detected_items: List[str]
    sim_time: str
    created_at: str


class ClockState(BaseModel):
    sim_minutes: float
    formatted_time: str
    paused: bool
    minutes_per_second: float


class VisionStatusInfo(BaseModel):
    requested_mode: AIMode
    active_engine: str
    gemini_configured: bool
    gemini_model: str
    api_key_masked: Optional[str] = None
    cache_entries: int
    api_calls_made: int
    cache_hits: int
    queue_size: int
    last_error: Optional[str] = None


class SimulationSnapshot(BaseModel):
    zones: Dict[str, ZoneStats]
    tables: List[TableState]
    clock: ClockState
    vision_status: VisionStatusInfo
    recent_logs: List[StaffActionLog]


class ScenarioRequest(BaseModel):
    scenario: ScenarioType


class ZoneConfigUpdateRequest(BaseModel):
    occupancy_threshold: Optional[float] = Field(default=None, ge=0.50, le=1.0)
    unattended_limit_minutes: Optional[int] = Field(default=None, ge=1, le=240)


class ClockControlRequest(BaseModel):
    paused: Optional[bool] = None
    minutes_per_second: Optional[float] = Field(default=None, ge=0.0, le=60.0)


class ClockAdvanceRequest(BaseModel):
    minutes: float = Field(..., gt=0.0, le=240.0)


class VisionModeRequest(BaseModel):
    mode: AIMode


class VisionApiKeyRequest(BaseModel):
    api_key: str = Field(..., min_length=8, max_length=256)
    model: Optional[str] = Field(default=None, min_length=3, max_length=80)


class DemoPresetRequest(BaseModel):
    preset: Literal["default", "library_blue_demo", "below_threshold_demo"]
