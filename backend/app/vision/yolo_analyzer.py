from __future__ import annotations

import asyncio
import time
from pathlib import Path
from typing import List

from app.models import DetectionBox, VisionResult
from app.vision.base import VisionAnalyzer


class YoloVisionAnalyzer(VisionAnalyzer):
    """Optional local YOLOv8n adapter (requires ultralytics package)."""

    engine_name = "yolov8n-local"

    def __init__(self, weights: str = "yolov8n.pt"):
        self.weights = weights
        self._model = None

    def _load_model(self):
        if self._model is None:
            from ultralytics import YOLO  # type: ignore

            self._model = YOLO(self.weights)
        return self._model

    def _run_sync(self, image_path: Path, zone: str) -> VisionResult:
        t0 = time.perf_counter()
        model = self._load_model()
        results = model(str(image_path), verbose=False)[0]
        h, w = results.orig_shape

        person_detected = False
        items: List[str] = []
        detections: List[DetectionBox] = []

        ignore_labels = {"chair", "dining table", "bench"}
        for box in results.boxes:
            cls_id = int(box.cls[0])
            label = str(results.names[cls_id]).lower()
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            box_2d = [
                max(0, min(1000, int((y1 / h) * 1000))),
                max(0, min(1000, int((x1 / w) * 1000))),
                max(0, min(1000, int((y2 / h) * 1000))),
                max(0, min(1000, int((x2 / w) * 1000))),
            ]
            if label == "person":
                person_detected = True
                detections.append(DetectionBox(label="person", box_2d=box_2d))
            elif label not in ignore_labels:
                if label not in items:
                    items.append(label)
                detections.append(DetectionBox(label=label, box_2d=box_2d))

        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        if person_detected:
            summary = f"Yerel YOLO tespiti: Öğrenci masada ({', '.join(items) or 'aktif çalışma'})."
        elif items:
            summary = f"Yerel YOLO tespiti: Öğrenci yok, sahipsiz eşyalar ({', '.join(items)})."
        else:
            summary = "Yerel YOLO tespiti: Masa tamamen boş."

        return VisionResult(
            person_detected=person_detected,
            items=items,
            scene_summary=summary,
            detections=detections,
            cache_hit=False,
            engine=self.engine_name,
            latency_ms=elapsed_ms,
        )

    async def analyze(self, image_path: Path, zone: str) -> VisionResult:
        return await asyncio.to_thread(self._run_sync, image_path, zone)
