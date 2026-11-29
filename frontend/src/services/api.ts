import type {
  AIMode,
  DemoPreset,
  ScenarioType,
  SimulationSnapshot,
} from "../types/simulation";

const API_BASE = "";

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getState: () => requestJson<SimulationSnapshot>("/api/state"),

  setScenario: (tableId: string, scenario: ScenarioType) =>
    requestJson<{ snapshot: SimulationSnapshot }>(`/api/tables/${tableId}/scenario`, {
      method: "POST",
      body: JSON.stringify({ scenario }),
    }),

  staffAction: (tableId: string) =>
    requestJson<{ snapshot: SimulationSnapshot }>(`/api/tables/${tableId}/staff-action`, {
      method: "POST",
    }),

  updateZoneConfig: (
    zone: string,
    payload: { occupancy_threshold?: number; unattended_limit_minutes?: number }
  ) =>
    requestJson<{ snapshot: SimulationSnapshot }>(`/api/zones/${zone}/config`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  controlClock: (payload: { paused?: boolean; minutes_per_second?: number }) =>
    requestJson<{ snapshot: SimulationSnapshot }>("/api/clock/control", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  advanceClock: (minutes: number) =>
    requestJson<SimulationSnapshot>("/api/clock/advance", {
      method: "POST",
      body: JSON.stringify({ minutes }),
    }),

  setVisionMode: (mode: AIMode) =>
    requestJson<SimulationSnapshot>("/api/vision/mode", {
      method: "POST",
      body: JSON.stringify({ mode }),
    }),

  setVisionApiKey: (apiKey: string, model?: string) =>
    requestJson<SimulationSnapshot>("/api/vision/api-key", {
      method: "POST",
      body: JSON.stringify({ api_key: apiKey, model }),
    }),

  applyPreset: (preset: DemoPreset) =>
    requestJson<SimulationSnapshot>("/api/demo/preset", {
      method: "POST",
      body: JSON.stringify({ preset }),
    }),

  analyzeLiveFrame: (imageBase64: string, zone = "library") =>
    requestJson<{ vision: import("../types/simulation").VisionResult; image_sha256: string }>(
      "/api/vision/analyze-frame",
      {
        method: "POST",
        body: JSON.stringify({ image_base64: imageBase64, zone }),
      }
    ),
};

export function createSimulationWebSocket(
  onSnapshot: (snapshot: SimulationSnapshot) => void,
  onStatusChange: (connected: boolean) => void
): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  let reconnectTimer: number | null = null;

  const connect = () => {
    if (closed) return;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const url = `${protocol}://${window.location.host}/ws`;
    ws = new WebSocket(url);

    ws.onopen = () => {
      onStatusChange(true);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "state_update" && msg.payload) {
          onSnapshot(msg.payload as SimulationSnapshot);
        }
      } catch {
        // ignore non-JSON pong
      }
    };

    ws.onclose = () => {
      onStatusChange(false);
      if (!closed) {
        reconnectTimer = window.setTimeout(connect, 2000);
      }
    };

    ws.onerror = () => {
      ws?.close();
    };
  };

  connect();

  return () => {
    closed = true;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
    }
    ws?.close();
  };
}
