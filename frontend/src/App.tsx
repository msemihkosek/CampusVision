import { useEffect, useMemo, useState } from "react";
import { CameraMonitor } from "./components/CameraMonitor";
import { ControlBar } from "./components/ControlBar";
import { HeaderBar } from "./components/HeaderBar";
import { StaffLogsPanel } from "./components/StaffLogsPanel";
import { TableGrid } from "./components/TableGrid";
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleScenarioChange = (tableId: string, scenario: ScenarioType) => {
    setSelectedTableId(tableId);
    void runAction(() => api.setScenario(tableId, scenario));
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

      <main className="max-w-[1600px] w-full mx-auto px-4 py-4 space-y-4 flex-1">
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left Panel: 12-Table 3x4 Grid */}
              <div className="lg:col-span-7">
                <TableGrid
                  tables={libraryTables}
                  limitMinutes={libraryStats.unattended_limit_minutes}
                  selectedTableId={selectedTable?.table_id ?? null}
                  onSelectTable={setSelectedTableId}
                  onScenarioChange={handleScenarioChange}
                />
              </div>

              {/* Right Panel: Mock Camera Monitor + Staff Logs */}
              <div className="lg:col-span-5 space-y-4">
                <CameraMonitor
                  table={selectedTable}
                  actionButtonLabel={libraryStats.action_button_label}
                  limitMinutes={libraryStats.unattended_limit_minutes}
                  busy={busy}
                  onStaffAction={handleStaffAction}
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
