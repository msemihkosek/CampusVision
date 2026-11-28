from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path

from app.models import VisionResult


class VisionAnalyzer(ABC):
    engine_name: str = "base"

    @abstractmethod
    async def analyze(self, image_path: Path, zone: str) -> VisionResult:
        """Analyze a table camera frame and return structured detections."""
        raise NotImplementedError
