from __future__ import annotations

from pathlib import Path

from app.models import DetectionBox, VisionResult
from app.vision.base import VisionAnalyzer


class CacheOnlyFallbackAnalyzer(VisionAnalyzer):
    """
    Zero-cost offline fallback analyzer used when API key is not configured,
    cache-only mode is selected, or free-tier quota is exhausted.
    Produces consistent structured detections aligned with the CCTV dataset frames.
    """

    engine_name = "cache-only-fallback"

    async def analyze(self, image_path: Path, zone: str) -> VisionResult:
        scenario = image_path.parent.name.lower()
        fname = image_path.name.lower()

        if scenario == "empty":
            return VisionResult(
                person_detected=False,
                items=[],
                scene_summary="Masa tamamen boş ve temiz; öğrenci veya kişisel eşya tespit edilmedi.",
                detections=[],
                cache_hit=False,
                engine=self.engine_name,
                latency_ms=2,
            )

        if scenario == "occupied":
            if "reading" in fname or "2" in fname:
                return VisionResult(
                    person_detected=True,
                    items=["book", "laptop", "bottle"],
                    scene_summary="Öğrenci masada aktif olarak kitap okuyor; masa üstünde laptop ve su şişesi mevcut.",
                    detections=[
                        DetectionBox(label="person", box_2d=[260, 290, 920, 710]),
                        DetectionBox(label="book", box_2d=[340, 380, 520, 620]),
                        DetectionBox(label="laptop", box_2d=[220, 170, 410, 390]),
                        DetectionBox(label="bottle", box_2d=[250, 660, 420, 745]),
                    ],
                    cache_hit=False,
                    engine=self.engine_name,
                    latency_ms=2,
                )
            return VisionResult(
                person_detected=True,
                items=["laptop", "notebook", "backpack"],
                scene_summary="Öğrenci masada aktif olarak dizüstü bilgisayarla çalışıyor; defter ve sırt çantası yanında.",
                detections=[
                    DetectionBox(label="person", box_2d=[250, 280, 930, 720]),
                    DetectionBox(label="laptop", box_2d=[230, 360, 450, 620]),
                    DetectionBox(label="notebook", box_2d=[320, 620, 500, 790]),
                    DetectionBox(label="backpack", box_2d=[560, 670, 920, 880]),
                ],
                cache_hit=False,
                engine=self.engine_name,
                latency_ms=2,
            )

        # items_only
        if "2" in fname:
            return VisionResult(
                person_detected=False,
                items=["laptop", "book", "pencil case", "backpack"],
                scene_summary="Öğrenci masada yok; kapalı laptop, kitaplar, kalemlik ve sırt çantası sahipsiz bırakılmış.",
                detections=[
                    DetectionBox(label="laptop", box_2d=[290, 320, 490, 570]),
                    DetectionBox(label="book", box_2d=[260, 580, 480, 770]),
                    DetectionBox(label="pencil case", box_2d=[490, 220, 590, 390]),
                    DetectionBox(label="backpack", box_2d=[550, 380, 910, 680]),
                ],
                cache_hit=False,
                engine=self.engine_name,
                latency_ms=2,
            )

        return VisionResult(
            person_detected=False,
            items=["laptop", "book", "notebook", "backpack"],
            scene_summary="Öğrenci tespit edilmedi; açık laptop, ders kitabı, defter ve sırt çantası masada bırakılmış.",
            detections=[
                DetectionBox(label="laptop", box_2d=[260, 330, 480, 590]),
                DetectionBox(label="book", box_2d=[280, 140, 490, 320]),
                DetectionBox(label="notebook", box_2d=[320, 600, 510, 780]),
                DetectionBox(label="backpack", box_2d=[590, 660, 940, 890]),
            ],
            cache_hit=False,
            engine=self.engine_name,
            latency_ms=2,
        )
