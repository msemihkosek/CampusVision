from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import DATASETS_DIR, DB_PATH, settings
from app.database import Database
from app.mock_camera import MockCameraManager
from app.routers import api, ws
from app.simulation import SimulationManager
from app.vision.service import VisionService
from app.ws_manager import WebSocketManager


def create_app(
    db_path: Optional[Path] = None,
    datasets_dir: Optional[Path] = None,
    ai_mode: Optional[str] = None,
) -> FastAPI:
    resolved_db = db_path or DB_PATH
    resolved_datasets = datasets_dir or DATASETS_DIR
    resolved_datasets.mkdir(parents=True, exist_ok=True)

    db = Database(resolved_db)
    camera = MockCameraManager(resolved_datasets)
    ws_manager = WebSocketManager()

    mode = (ai_mode or settings.ai_mode or "gemini").lower()
    if mode not in ("gemini", "cache_only", "yolo"):
        mode = "gemini"

    vision_service = VisionService(
        db=db,
        gemini_api_key=settings.gemini_api_key,
        gemini_model=settings.gemini_model,
        initial_mode=mode,  # type: ignore[arg-type]
        min_interval_sec=settings.gemini_min_interval_sec,
    )
    sim = SimulationManager(
        db=db,
        camera=camera,
        vision_service=vision_service,
        ws_manager=ws_manager,
    )

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        await sim.initialize()
        sim.start_ticker()
        yield
        await sim.stop_ticker()

    app = FastAPI(
        title="Akıllı Kütüphane Takip Simülasyonu API",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.state.db = db
    app.state.camera = camera
    app.state.ws_manager = ws_manager
    app.state.vision_service = vision_service
    app.state.sim = sim

    app.include_router(api.router)
    app.include_router(ws.router)
    app.mount("/frames", StaticFiles(directory=str(resolved_datasets)), name="frames")

    return app


app = create_app()
