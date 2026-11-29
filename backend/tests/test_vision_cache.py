from __future__ import annotations

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import Database
from app.models import DetectionBox, VisionResult
from app.vision.base import VisionAnalyzer
from app.vision.service import VisionService


class CountingFakeAnalyzer(VisionAnalyzer):
    engine_name = "fake-gemini-3.5-flash-lite"

    def __init__(self) -> None:
        self.calls = 0

    async def analyze(self, image_path: Path, zone: str) -> VisionResult:
        self.calls += 1
        return VisionResult(
            person_detected=False,
            items=["laptop", "backpack"],
            scene_summary="Test tespiti: sahipsiz laptop ve çanta.",
            detections=[DetectionBox(label="laptop", box_2d=[200, 200, 500, 500])],
            cache_hit=False,
            engine=self.engine_name,
            latency_ms=15,
        )


def test_sha256_cache_prevents_duplicate_api_calls(tmp_path: Path):
    db = Database(tmp_path / "test.db")
    img = tmp_path / "desk.jpg"
    img.write_bytes(b"fake-jpeg-bytes-for-hash-test")

    fake = CountingFakeAnalyzer()
    svc = VisionService(
        db=db,
        gemini_api_key="dummy-key",
        gemini_model="gemini-3.5-flash-lite",
        initial_mode="gemini",
        min_interval_sec=0.0,
        gemini_analyzer=fake,
    )

    res1 = asyncio.run(svc.analyze_frame(img, "library"))
    assert res1.cache_hit is False
    assert fake.calls == 1
    assert svc.api_calls_made == 1

    # Second call with same image bytes -> served from SQLite SHA-256 cache (0 API calls)
    res2 = asyncio.run(svc.analyze_frame(img, "library"))
    assert res2.cache_hit is True
    assert fake.calls == 1
    assert svc.api_calls_made == 1
    assert svc.cache_hits == 1


def test_staff_action_log_persists_in_sqlite(tmp_path: Path):
    db = Database(tmp_path / "logs.db")
    entry = db.insert_staff_log(
        table_id="LIB-04",
        zone="library",
        action_label="Eşyaları Kaldırdım (Masayı Sıfırla)",
        unattended_minutes=64.0,
        detected_items=["laptop", "backpack"],
        sim_time="14:04",
    )
    assert entry.id > 0
    logs = db.list_staff_logs(zone="library")
    assert len(logs) == 1
    assert logs[0].table_id == "LIB-04"
    assert logs[0].detected_items == ["laptop", "backpack"]


def test_runtime_gemini_api_key_configuration_masks_secret(tmp_path: Path):
    db = Database(tmp_path / "keys.db")
    svc = VisionService(db=db, gemini_api_key="", initial_mode="cache_only")
    assert svc.get_status().gemini_configured is False
    assert svc.get_status().api_key_masked is None

    svc.configure_gemini_key("AIzaSyTestSecretKey1234567890", model_name="gemini-2.5-flash-lite")
    status = svc.get_status()
    assert status.gemini_configured is True
    assert status.requested_mode == "gemini"
    assert status.gemini_model == "gemini-2.5-flash-lite"
    assert status.api_key_masked == "AIzaS...7890"
    assert "SecretKey" not in (status.api_key_masked or "")
