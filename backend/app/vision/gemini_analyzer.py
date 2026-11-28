from __future__ import annotations

import asyncio
import time
from pathlib import Path
from typing import List

from pydantic import BaseModel, Field

from app.models import DetectionBox, VisionResult
from app.vision.base import VisionAnalyzer


class _GeminiBox(BaseModel):
    label: str = Field(description="Detected object class, e.g. person, laptop, book, backpack, notebook, bottle")
    box_2d: List[int] = Field(
        description="Bounding box [y_min, x_min, y_max, x_max] normalized to integers between 0 and 1000"
    )


class _GeminiResponseSchema(BaseModel):
    person_detected: bool = Field(description="True if any human/student is sitting at or standing right at the desk")
    items: List[str] = Field(
        description="List of personal belongings or tabletop objects detected (exclude empty desk and chair)"
    )
    scene_summary: str = Field(description="Short 1-sentence Turkish summary of the desk state")
    detections: List[_GeminiBox] = Field(
        description="Detected people and personal belongings with 0-1000 normalized [y_min, x_min, y_max, x_max] boxes"
    )


class GeminiVisionAnalyzer(VisionAnalyzer):
    def __init__(self, api_key: str, model_name: str = "gemini-3.5-flash-lite"):
        self.api_key = api_key
        self.model_name = model_name
        self.engine_name = model_name

    def _call_sync(self, image_path: Path, zone: str) -> VisionResult:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=self.api_key)
        image_bytes = image_path.read_bytes()
        suffix = image_path.suffix.lower()
        mime_type = "image/png" if suffix == ".png" else "image/jpeg"

        zone_hint = (
            "university library study desk (focus on person, laptop, book, notebook, backpack, bag, phone, bottle)"
            if zone == "library"
            else "university cafeteria table (focus on person, tray, plate, bowl, food, cup, bottle, bag)"
        )

        prompt = (
            f"Analyze this overhead CCTV frame of a {zone_hint}. "
            "Return strict JSON matching the schema. "
            "Set person_detected=true ONLY if a human is visibly present at the desk. "
            "In items, list ONLY belongings/objects left on the desk or chair (never include table/desk/chair itself). "
            "For detections, provide accurate [y_min, x_min, y_max, x_max] coordinates normalized to 0-1000. "
            "Write scene_summary in clear, concise Turkish."
        )

        t0 = time.perf_counter()
        response = client.models.generate_content(
            model=self.model_name,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=_GeminiResponseSchema,
                temperature=0.1,
            ),
        )
        elapsed_ms = int((time.perf_counter() - t0) * 1000)

        parsed = _GeminiResponseSchema.model_validate_json(response.text)
        boxes: List[DetectionBox] = []
        for det in parsed.detections:
            if len(det.box_2d) == 4:
                clamped = [max(0, min(1000, int(v))) for v in det.box_2d]
                boxes.append(DetectionBox(label=det.label, box_2d=clamped))

        clean_items = list(
            dict.fromkeys(
                item.strip().lower()
                for item in parsed.items
                if item.strip().lower() not in {"table", "desk", "chair", "none", "empty"}
            )
        )

        return VisionResult(
            person_detected=bool(parsed.person_detected),
            items=clean_items,
            scene_summary=parsed.scene_summary.strip(),
            detections=boxes,
            cache_hit=False,
            engine=self.model_name,
            latency_ms=elapsed_ms,
        )

    async def analyze(self, image_path: Path, zone: str) -> VisionResult:
        return await asyncio.to_thread(self._call_sync, image_path, zone)
