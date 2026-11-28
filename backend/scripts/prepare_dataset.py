"""
Verify and prepare the local CCTV dataset folders for the Mock Camera.
If any folder is empty, generates a clean fallback JPEG image so the app never fails to start.
"""
from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw

BASE_DIR = Path(__file__).resolve().parent.parent
DATASETS_DIR = BASE_DIR / "datasets"

SCENARIOS = {
    "library": {
        "empty": ("KUTUPHANE - BOS MASA (FALLBACK)", (30, 64, 52)),
        "occupied": ("KUTUPHANE - OGRENCI + ESYA (FALLBACK)", (72, 34, 42)),
        "items_only": ("KUTUPHANE - SADECE ESYA (FALLBACK)", (32, 52, 84)),
    }
}


def ensure_dataset() -> None:
    for zone, scenarios in SCENARIOS.items():
        for scenario, (label, bg) in scenarios.items():
            folder = DATASETS_DIR / zone / scenario
            folder.mkdir(parents=True, exist_ok=True)
            existing = [
                p for p in folder.iterdir()
                if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
            ]
            if not existing:
                out_path = folder / f"{zone}_{scenario}_fallback.jpg"
                img = Image.new("RGB", (960, 540), color=bg)
                draw = ImageDraw.Draw(img)
                draw.rectangle([160, 120, 800, 420], outline=(220, 220, 220), width=4)
                draw.text((220, 250), label, fill=(255, 255, 255))
                img.save(out_path, "JPEG", quality=90)
                print(f"[CREATED FALLBACK] {out_path}")
            else:
                print(f"[OK] {zone}/{scenario}: {len(existing)} image(s)")


if __name__ == "__main__":
    ensure_dataset()
