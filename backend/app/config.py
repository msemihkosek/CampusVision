from __future__ import annotations

import os
from pathlib import Path
from typing import Dict, List
from dotenv import load_dotenv
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DATASETS_DIR = BASE_DIR / "datasets"
DB_PATH = BASE_DIR / "campus.db"


class ZoneConfig(BaseModel):
    zone: str
    display_name: str
    table_prefix: str
    table_count: int = 12
    occupancy_threshold: float = Field(default=0.70, ge=0.50, le=1.0)
    unattended_limit_minutes: int = Field(default=60, ge=1, le=240)
    relevant_items: List[str] = Field(default_factory=list)
    action_button_label: str


DEFAULT_ZONE_CONFIGS: Dict[str, ZoneConfig] = {
    "library": ZoneConfig(
        zone="library",
        display_name="Kütüphane",
        table_prefix="LIB",
        table_count=12,
        occupancy_threshold=0.70,
        unattended_limit_minutes=60,
        relevant_items=[
            "laptop",
            "book",
            "backpack",
            "notebook",
            "bag",
            "phone",
            "tablet",
            "bottle",
            "pencil case",
            "headphones",
            "textbook",
            "folder",
        ],
        action_button_label="Eşyaları Kaldırdım (Masayı Sıfırla)",
    ),
}


class Settings(BaseModel):
    gemini_api_key: str = Field(default_factory=lambda: os.getenv("GEMINI_API_KEY", "").strip())
    gemini_model: str = Field(default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip())
    ai_mode: str = Field(default_factory=lambda: os.getenv("AI_MODE", "gemini").strip().lower())
    gemini_min_interval_sec: float = Field(
        default_factory=lambda: float(os.getenv("GEMINI_MIN_INTERVAL_SEC", "4.2"))
    )


settings = Settings()
