import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CameraMonitor, type Live3DScanState } from "./components/CameraMonitor";
import { ControlBar } from "./components/ControlBar";
import { HeaderBar } from "./components/HeaderBar";
import { StaffLogsPanel } from "./components/StaffLogsPanel";
import { TableGrid } from "./components/TableGrid";
import {
  LibraryScene3D,
  type LibraryScene3DHandle,
} from "./components/three/LibraryScene3D";
import { api, createSimulationWebSocket } from "./services/api";
import type {
  AIMode,
  DemoPreset,
  ScenarioType,
  SimulationSnapshot,
} from "./types/simulation";

export default function App() {
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState<string>("LIB-04");
  const [busy, setBusy] = useState(false);
  const [analyzing3D, setAnalyzing3D] = useState(false);
  const [liveScan, setLiveScan] = useState<Live3DScanState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scene3DRef = useRef<LibraryScene3DHandle | null>(null);

  useEffect(() => {
    api
      .getState()
      .then((data) => setSnapshot(data))
      .catch((err) => setErrorMsg(`Backend bağlantı hatası: ${err.message}`));

    const cleanup = createSimulationWebSocket(
      (data) => {
        setSnapshot(data);
        setErrorMsg(null);
      },
      (connected) => setWsConnected(connected)
    );
    return cleanup;
  }, []);

  const libraryStats = snapshot?.zones["library"];
  const libraryTables = useMemo(
    () => (snapshot?.tables ?? []).filter((t) => t.zone === "library"),
    [snapshot]
  );
  const selectedTable = useMemo(
    () =>
      libraryTables.find((t) => t.table_id === selectedTableId) ?? libraryTables[0],
    [libraryTables, selectedTableId]
  );

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await fn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "İşlem başarısız");
    } finally {
      setBusy(false);
    }
  };

  const handleScenarioChange = useCallback((tableId: string, scenario: ScenarioType) => {
    setSelectedTableId(tableId);
    void api.setScenario(tableId, scenario).catch((err) => {
      setErrorMsg(err instanceof Error ? err.message : "Senaryo güncellenemedi");
    });
  }, []);

  const handleAutonomousScenarioChange = useCallback(
    (tableId: string, scenario: ScenarioType) => {
      void api.setScenario(tableId, scenario).catch(() => {
        // silent background sync
      });
    },
    []
  );

  const handleAnalyzeLive3D = useCallback(async (base64Jpeg: string) => {
    setAnalyzing3D(true);
    setErrorMsg(null);
    try {
      const res = await api.analyzeLiveFrame(base64Jpeg, "library");
      setLiveScan({
        imageDataUrl: base64Jpeg,
        vision: res.vision,
        imageSha256: res.image_sha256,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "3D Gemini analizi başarısız");
    } finally {
      setAnalyzing3D(false);
    }
  }, []);

  const handleTrigger3DScan = () => {
    const b64 = scene3DRef.current?.captureCurrentFrame();
    if (b64) {
      void handleAnalyzeLive3D(b64);
    }
  };

  const handleStaffAction = (tableId: string) => {
    void runAction(() => api.staffAction(tableId));
  };

  const handleThresholdChange = (threshold: number) => {
    void runAction(() =>
      api.updateZoneConfig("library", { occupancy_threshold: threshold })
    );
  };

  const handleTogglePause = () => {
    if (!snapshot) return;
    void runAction(() => api.controlClock({ paused: !snapshot.clock.paused }));
  };

  const handleSpeedChange = (minutesPerSecond: number) => {
    void runAction(() => api.controlClock({ minutes_per_second: minutesPerSecond }));
  };

  const handleAdvance = (minutes: number) => {
    void runAction(() => api.advanceClock(minutes));
  };

  const handleVisionModeChange = (mode: AIMode) => {
    void runAction(() => api.setVisionMode(mode));
  };

  const handlePreset = (preset: DemoPreset) => {
    void runAction(() => api.applyPreset(preset));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <HeaderBar
        libraryStats={libraryStats}
        wsConnected={wsConnected}
        visionStatus={snapshot?.vision_status}
      />

      <main className="max-w-[1640px] w-full mx-auto px-4 py-4 space-y-4 flex-1">
        {errorMsg && (
          <div className="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs">
            ⚠️ {errorMsg}
          </div>
        )}

        {!snapshot || !libraryStats ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400 text-sm">
            Simülasyon sunucusuna bağlanılıyor (`http://127.0.0.1:8000`)...
          </div>
        ) : (
          <>
            <ControlBar
              stats={libraryStats}
              clock={snapshot.clock}
              visionStatus={snapshot.vision_status}
              busy={busy}
              onThresholdChange={handleThresholdChange}
              onTogglePause={handleTogglePause}
              onSpeedChange={handleSpeedChange}
              onAdvance={handleAdvance}
              onVisionModeChange={handleVisionModeChange}
              onPreset={handlePreset}
            />

            {/* Main Hero Row: Interactive 3D Three.js Library + Right Monitor & Staff Logs */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-8 space-y-4">
                <LibraryScene3D
                  ref={scene3DRef}
                  tables={libraryTables}
                  selectedTableId={selectedTable?.table_id ?? "LIB-04"}
                  limitMinutes={libraryStats.unattended_limit_minutes}
                  simRunning={!snapshot.clock.paused}
                  onSelectTable={setSelectedTableId}
                  onAutonomousScenarioChange={handleAutonomousScenarioChange}
                  onAnalyzeLive3D={handleAnalyzeLive3D}
                  analyzing3D={analyzing3D}
                />

                {/* Interactive 12-Table Quick Status & Override Grid */}
                <TableGrid
                  tables={libraryTables}
                  limitMinutes={libraryStats.unattended_limit_minutes}
                  selectedTableId={selectedTable?.table_id ?? null}
                  onSelectTable={setSelectedTableId}
                  onScenarioChange={handleScenarioChange}
                />
              </div>

              <div className="xl:col-span-4 space-y-4">
                <CameraMonitor
                  table={selectedTable}
                  actionButtonLabel={libraryStats.action_button_label}
                  limitMinutes={libraryStats.unattended_limit_minutes}
                  busy={busy}
                  liveScan={liveScan}
                  analyzing3D={analyzing3D}
                  onTrigger3DScan={handleTrigger3DScan}
                  onStaffAction={handleStaffAction}
                  onScenarioChange={handleScenarioChange}
                />
                <StaffLogsPanel logs={snapshot.recent_logs} />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
