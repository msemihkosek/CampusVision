from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request

from app.models import (
    ClockAdvanceRequest,
    ClockControlRequest,
    DemoPresetRequest,
    ScenarioRequest,
    VisionModeRequest,
    ZoneConfigUpdateRequest,
)

router = APIRouter(prefix="/api", tags=["simulation"])


@router.get("/health")
async def health():
    return {"status": "ok"}


@router.get("/state")
async def get_state(request: Request):
    sim = request.app.state.sim
    return sim.get_snapshot()


@router.post("/tables/{table_id}/scenario")
async def set_table_scenario(table_id: str, body: ScenarioRequest, request: Request):
    sim = request.app.state.sim
    try:
        table = await sim.set_table_scenario(table_id, body.scenario)
        return {"table": table, "snapshot": sim.get_snapshot()}
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/tables/{table_id}/staff-action")
async def staff_action(table_id: str, request: Request):
    sim = request.app.state.sim
    try:
        log = await sim.perform_staff_action(table_id)
        return {"log": log, "snapshot": sim.get_snapshot()}
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/zones/{zone}/config")
async def update_zone_config(zone: str, body: ZoneConfigUpdateRequest, request: Request):
    sim = request.app.state.sim
    try:
        stats = await sim.update_zone_config(
            zone=zone,
            occupancy_threshold=body.occupancy_threshold,
            unattended_limit_minutes=body.unattended_limit_minutes,
        )
        return {"zone": stats, "snapshot": sim.get_snapshot()}
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/clock/control")
async def control_clock(body: ClockControlRequest, request: Request):
    sim = request.app.state.sim
    clock = await sim.control_clock(
        paused=body.paused,
        minutes_per_second=body.minutes_per_second,
    )
    return {"clock": clock, "snapshot": sim.get_snapshot()}


@router.post("/clock/advance")
async def advance_clock(body: ClockAdvanceRequest, request: Request):
    sim = request.app.state.sim
    snapshot = await sim.advance_clock(body.minutes)
    return snapshot


@router.post("/vision/mode")
async def set_vision_mode(body: VisionModeRequest, request: Request):
    sim = request.app.state.sim
    snapshot = await sim.set_vision_mode(body.mode)
    return snapshot


@router.post("/demo/preset")
async def apply_preset(body: DemoPresetRequest, request: Request):
    sim = request.app.state.sim
    snapshot = await sim.apply_demo_preset(body.preset)
    return snapshot


@router.get("/logs")
async def get_logs(request: Request, zone: str = "all", limit: int = 50):
    sim = request.app.state.sim
    return {"logs": sim.db.list_staff_logs(zone=zone, limit=limit)}
