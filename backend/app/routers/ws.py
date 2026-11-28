from __future__ import annotations

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["websocket"])


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    ws_manager = websocket.app.state.ws_manager
    sim = websocket.app.state.sim

    await ws_manager.connect(websocket)
    try:
        # Send immediate snapshot on connect
        await websocket.send_json(
            {"type": "state_update", "payload": sim.get_snapshot().model_dump()}
        )
        while True:
            # Keep alive; accept optional ping messages from client
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)
