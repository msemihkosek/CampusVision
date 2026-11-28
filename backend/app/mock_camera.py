from __future__ import annotations

from pathlib import Path
from typing import Dict, List, Tuple

from app.models import ScenarioType
from app.vision.service import compute_sha256

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


class MockCameraManager:
    """
    Simulates ceiling CCTV cameras for each table by serving frames from
    backend/datasets/{zone}/{scenario}/ folders.
    """

    def __init__(self, datasets_dir: Path):
        self.datasets_dir = datasets_dir
        self._hash_cache: Dict[Path, str] = {}

    def list_frames(self, zone: str, scenario: ScenarioType) -> List[Path]:
        folder = self.datasets_dir / zone / scenario
        if not folder.exists():
            return []
        files = [p for p in sorted(folder.iterdir()) if p.is_file() and p.suffix.lower() in IMAGE_EXTS]
        return files

    def get_frame_for_table(self, zone: str, table_index: int, scenario: ScenarioType) -> Tuple[Path, str, str]:
        """
        Deterministically pick a frame for a given table index and scenario.
        Returns (file_path, web_url, sha256_hash).
        """
        frames = self.list_frames(zone, scenario)
        if not frames:
            raise FileNotFoundError(
                f"Görsel bulunamadı: {self.datasets_dir / zone / scenario}. "
                "Lütfen prepare_dataset.py çalıştırın veya görsel ekleyin."
            )
        chosen = frames[table_index % len(frames)]
        sha = self._hash_cache.get(chosen)
        if sha is None:
            sha = compute_sha256(chosen)
            self._hash_cache[chosen] = sha
        web_url = f"/frames/{zone}/{scenario}/{chosen.name}"
        return chosen, web_url, sha
