from __future__ import annotations

import asyncio
import hashlib
import time
from pathlib import Path
from typing import Dict, Optional, Tuple

from app.database import Database
from app.models import AIMode, VisionResult, VisionStatusInfo
from app.vision.base import VisionAnalyzer
from app.vision.fallback_analyzer import CacheOnlyFallbackAnalyzer
from app.vision.gemini_analyzer import GeminiVisionAnalyzer
from app.vision.yolo_analyzer import YoloVisionAnalyzer


def compute_sha256(image_path: Path) -> str:
    h = hashlib.sha256()
    with image_path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


class VisionService:
    """
    Event-driven vision orchestrator with:
      1. Content-addressed SHA-256 SQLite cache (0 API calls on repeat frames)
      2. In-flight deduplication (multiple tables sharing one frame -> 1 call)
      3. Rate-limit throttle for live Gemini API calls (RPM protection)
      4. Modular Adapter Pattern fallback (Gemini -> Cache-Only / YOLO)
    """

    def __init__(
        self,
        db: Database,
        gemini_api_key: str = "",
        gemini_model: str = "gemini-3.5-flash-lite",
        initial_mode: AIMode = "gemini",
        min_interval_sec: float = 4.2,
        gemini_analyzer: Optional[VisionAnalyzer] = None,
        yolo_analyzer: Optional[VisionAnalyzer] = None,
        fallback_analyzer: Optional[VisionAnalyzer] = None,
    ):
        self.db = db
        self.gemini_api_key = gemini_api_key
        self.gemini_model = gemini_model
        self.requested_mode: AIMode = initial_mode
        self.min_interval_sec = min_interval_sec

        self.gemini_analyzer: Optional[VisionAnalyzer] = gemini_analyzer or (
            GeminiVisionAnalyzer(api_key=gemini_api_key, model_name=gemini_model)
            if gemini_api_key
            else None
        )
        self.yolo_analyzer: VisionAnalyzer = yolo_analyzer or YoloVisionAnalyzer()
        self.fallback_analyzer: VisionAnalyzer = fallback_analyzer or CacheOnlyFallbackAnalyzer()

        self._rate_lock = asyncio.Lock()
        self._last_api_call_ts: float = 0.0
        self._inflight: Dict[Tuple[str, str], asyncio.Future[VisionResult]] = {}

        self.api_calls_made: int = 0
        self.cache_hits: int = 0
        self.active_engine: str = self._resolve_active_engine_label()
        self.last_error: Optional[str] = None

    def _resolve_active_engine_label(self) -> str:
        if self.requested_mode == "gemini":
            if self.gemini_analyzer is not None:
                return self.gemini_model
            return "cache-only-fallback"
        if self.requested_mode == "yolo":
            return self.yolo_analyzer.engine_name
        return "cache-only-fallback"

    def set_mode(self, mode: AIMode) -> None:
        self.requested_mode = mode
        self.last_error = None
        self.active_engine = self._resolve_active_engine_label()

    def _mask_key(self) -> Optional[str]:
        key = self.gemini_api_key.strip()
        if not key:
            return None
        if len(key) <= 10:
            return f"{key[:2]}***{key[-2:]}"
        return f"{key[:5]}...{key[-4:]}"

    def configure_gemini_key(self, api_key: str, model_name: Optional[str] = None) -> None:
        cleaned = api_key.strip()
        if model_name and model_name.strip():
            self.gemini_model = model_name.strip()
        self.gemini_api_key = cleaned
        self.gemini_analyzer = (
            GeminiVisionAnalyzer(api_key=cleaned, model_name=self.gemini_model)
            if cleaned
            else None
        )
        self.requested_mode = "gemini"
        self.last_error = None
        self.active_engine = self._resolve_active_engine_label()

    def get_status(self) -> VisionStatusInfo:
        return VisionStatusInfo(
            requested_mode=self.requested_mode,
            active_engine=self.active_engine,
            gemini_configured=self.gemini_analyzer is not None,
            gemini_model=self.gemini_model,
            api_key_masked=self._mask_key(),
            cache_entries=self.db.count_cached_vision(),
            api_calls_made=self.api_calls_made,
            cache_hits=self.cache_hits,
            queue_size=len(self._inflight),
            last_error=self.last_error,
        )

    async def analyze_frame(self, image_path: Path, zone: str, sha256: Optional[str] = None) -> VisionResult:
        digest = sha256 or compute_sha256(image_path)

        # 1. Check persistent SQLite SHA-256 cache first
        cached = self.db.get_cached_vision(digest, zone)
        if cached is not None:
            result, engine = cached
            self.cache_hits += 1
            return result.model_copy(update={"cache_hit": True, "engine": engine, "latency_ms": 1})

        # 2. Deduplicate concurrent requests for the exact same frame hash
        key = (digest, zone)
        if key in self._inflight:
            res = await self._inflight[key]
            return res.model_copy(update={"cache_hit": True})

        loop = asyncio.get_running_loop()
        future: asyncio.Future[VisionResult] = loop.create_future()
        self._inflight[key] = future

        try:
            result = await self._execute_with_fallback(image_path, zone)
            # Persist to SQLite cache so subsequent hits consume 0 API quota
            self.db.set_cached_vision(digest, zone, result.engine, result)
            future.set_result(result)
            return result
        except Exception as exc:
            if not future.done():
                future.set_exception(exc)
            raise
        finally:
            self._inflight.pop(key, None)

    async def _execute_with_fallback(self, image_path: Path, zone: str) -> VisionResult:
        # Mode: Gemini (primary) with rate limiting + graceful fallback
        if self.requested_mode == "gemini":
            if self.gemini_analyzer is not None:
                try:
                    async with self._rate_lock:
                        now = time.monotonic()
                        wait = self.min_interval_sec - (now - self._last_api_call_ts)
                        if wait > 0 and self._last_api_call_ts > 0:
                            await asyncio.sleep(wait)
                        self._last_api_call_ts = time.monotonic()
                        result = await self.gemini_analyzer.analyze(image_path, zone)
                        self.api_calls_made += 1
                        self.active_engine = result.engine
                        self.last_error = None
                        return result
                except Exception as exc:
                    self.last_error = f"Gemini fallback ({type(exc).__name__}): {str(exc)[:120]}"
                    self.active_engine = self.fallback_analyzer.engine_name
                    return await self.fallback_analyzer.analyze(image_path, zone)
            else:
                self.last_error = "GEMINI_API_KEY tanımlı değil — Cache-Only/Fallback aktif"
                self.active_engine = self.fallback_analyzer.engine_name
                return await self.fallback_analyzer.analyze(image_path, zone)

        # Mode: YOLO (optional local)
        if self.requested_mode == "yolo":
            try:
                result = await self.yolo_analyzer.analyze(image_path, zone)
                self.active_engine = result.engine
                self.last_error = None
                return result
            except Exception as exc:
                self.last_error = f"YOLO kullanılamadı ({type(exc).__name__}) — Fallback aktif"
                self.active_engine = self.fallback_analyzer.engine_name
                return await self.fallback_analyzer.analyze(image_path, zone)

        # Mode: Cache-Only / Fallback
        self.active_engine = self.fallback_analyzer.engine_name
        return await self.fallback_analyzer.analyze(image_path, zone)
