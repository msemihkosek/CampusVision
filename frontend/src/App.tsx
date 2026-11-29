import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, List } from "lucide-react";
import {
  AdminAlertToasts,
  playAlertChime,
  type StaffToastAlert,
} from "./components/AdminAlertToasts";
import { ApiKeyModal } from "./components/ApiKeyModal";
import { BankistInfoSection } from "./components/BankistInfoSection";
import { CameraMonitor, type Live3DScanState } from "./components/CameraMonitor";
import { ControlBar, type AdminTab } from "./components/ControlBar";
import { HeaderBar, type UserRoleView } from "./components/HeaderBar";
import { StaffLogsPanel } from "./components/StaffLogsPanel";
import { StudentView } from "./components/StudentView";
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
  TableStatus,
} from "./types/simulation";

export default function App() {
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [role, setRole] = useState<UserRoleView>("student");
  const [adminTab, setAdminTab] = useState<AdminTab>("live");
  const [leftView, setLeftView] = useState<"3d" | "list">("3d");
  const [selectedTableId, setSelectedTableId] = useState<string>("LIB-04");
  const [routeTargetTableId, setRouteTargetTableId] = useState<string | null>(null);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [toasts, setToasts] = useState<StaffToastAlert[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [analyzing3D, setAnalyzing3D] = useState(false);
  const [liveScan, setLiveScan] = useState<Live3DScanState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scene3DRef = useRef<LibraryScene3DHandle | null>(null);
  const prevStatusesRef = useRef<Record<string, TableStatus> | null>(null);
  const roleRef = useRef<UserRoleView>(role);
  const soundRef = useRef<boolean>(soundEnabled);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const processSnapshot = useCallback((data: SimulationSnapshot) => {
    const nextMap: Record<string, TableStatus> = {};
    for (const t of data.tables) {
      nextMap[t.table_id] = t.status;
    }

    // Detect newly transitioned BLUE tables and notify staff
    const prevMap = prevStatusesRef.current;
    if (prevMap !== null) {
      const newlyBlue = data.tables.filter(
        (t) => t.status === "BLUE" && prevMap[t.table_id] !== "BLUE"
      );
      if (newlyBlue.length > 0) {
        if (soundRef.current && roleRef.current === "admin") {
          playAlertChime();
        }
        const newToasts: StaffToastAlert[] = newlyBlue.map((t) => ({
          id: `${t.table_id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tableId: t.table_id,
          label: t.label,
          unattendedMinutes: t.unattended_minutes,
          items: t.vision.items,
          simTime: data.clock.formatted_time,
        }));
        setToasts((prev) => [...newToasts, ...prev].slice(0, 4));
      }
    }
    prevStatusesRef.current = nextMap;
    setSnapshot(data);
    setErrorMsg(null);
  }, []);

  useEffect(() => {
    api
      .getState()
      .then((data) => processSnapshot(data))
      .catch((err) => setErrorMsg(`Backend bağlantı hatası: ${err.message}`));

    const cleanup = createSimulationWebSocket(
      (data) => processSnapshot(data),
      (connected) => setWsConnected(connected)
    );
    return cleanup;
  }, [processSnapshot]);

  const libraryStats = snapshot?.zones["library"];
  const libraryTables = useMemo(
    () => (snapshot?.tables ?? []).filter((t) => t.zone === "library"),
    [snapshot]
  );
  const blueTables = useMemo(
    () => libraryTables.filter((t) => t.status === "BLUE"),
    [libraryTables]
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

  const handleSelectTable = useCallback((tableId: string) => {
    setSelectedTableId(tableId);
    setLiveScan(null);
  }, []);

  const handleShowRoute = useCallback((tableId: string) => {
    setRole("admin");
    setSelectedTableId(tableId);
    setRouteTargetTableId(tableId);
    setAdminTab("live");
    setLeftView("3d");
  }, []);

  const handleScenarioChange = useCallback((tableId: string, scenario: ScenarioType) => {
    setSelectedTableId(tableId);
    setLiveScan(null);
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

  const handleStaffAction = (tableId: string) => {
    if (routeTargetTableId === tableId) {
      setRouteTargetTableId(null);
    }
    setToasts((prev) => prev.filter((t) => t.tableId !== tableId));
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
    setRouteTargetTableId(null);
    setToasts([]);
    void runAction(() => api.applyPreset(preset));
  };

  const handleSaveApiKey = async (apiKey: string, model: string) => {
    const updated = await api.setVisionApiKey(apiKey, model);
    processSnapshot(updated);
  };

  return (
    <div className="min-h-screen bg-[#f3f3f3] text-[#444444] flex flex-col">
      <HeaderBar
        role={role}
        onRoleChange={setRole}
        wsConnected={wsConnected}
        visionStatus={snapshot?.vision_status}
        blueTables={blueTables}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        onOpenApiModal={() => setApiModalOpen(true)}
        onShowAlertRoute={handleShowRoute}
      />

      <ApiKeyModal
        open={apiModalOpen}
        visionStatus={snapshot?.vision_status}
        onClose={() => setApiModalOpen(false)}
        onSaveKey={handleSaveApiKey}
      />

      {/* Staff Live Blue Alert Toasts (shown ONLY in Admin Panel) */}
      {role === "admin" && (
        <AdminAlertToasts
          toasts={toasts}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          onShowRoute={handleShowRoute}
        />
      )}

      <main className="flex-1 w-full">
        {errorMsg && (
          <div className="max-w-[1680px] mx-auto px-6 xl:px-10 pt-4">
            <div className="px-4 py-2.5 rounded-xl bg-[#fff1f2] border border-[#fecdd3] text-[#be123c] text-xs">
              ⚠️ {errorMsg}
            </div>
          </div>
        )}

        {!snapshot || !libraryStats ? (
          <div className="max-w-4xl mx-auto px-6 py-16">
            <div className="bankist-card p-12 text-center text-[#777777] text-sm">
              Simülasyon sunucusuna bağlanılıyor (`http://127.0.0.1:8000`)...
            </div>
          </div>
        ) : role === "student" ? (
          <StudentView
            stats={libraryStats}
            tables={libraryTables}
            clock={snapshot.clock}
            busy={busy}
            onTogglePause={handleTogglePause}
            onSpeedChange={handleSpeedChange}
            onAdvance={handleAdvance}
            onThresholdChange={handleThresholdChange}
          />
        ) : (
          <div className="max-w-[1680px] mx-auto px-6 xl:px-10 py-6 space-y-6">
            <ControlBar
              stats={libraryStats}
              clock={snapshot.clock}
              visionStatus={snapshot.vision_status}
              activeTab={adminTab}
              busy={busy}
              onTabChange={setAdminTab}
              onTogglePause={handleTogglePause}
            />

            {adminTab === "logs" ? (
              <StaffLogsPanel logs={snapshot.recent_logs} />
            ) : adminTab === "how" ? (
              <BankistInfoSection />
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Wide Desktop Left Column (8 cols): 3D Library & Staff Station OR 12-Desk List */}
                <div className="xl:col-span-8 space-y-4">
                  <div className="inline-flex p-1 rounded-full bg-white border border-[#e5e5e5] shadow-xs">
                    <button
                      type="button"
                      onClick={() => setLeftView("3d")}
                      className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                        leftView === "3d"
                          ? "bankist-gradient-green text-white shadow-xs"
                          : "text-[#666666] hover:text-[#333333]"
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      3D Kütüphane
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftView("list")}
                      className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                        leftView === "list"
                          ? "bankist-gradient-green text-white shadow-xs"
                          : "text-[#666666] hover:text-[#333333]"
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      12 Masa Listesi
                    </button>
                  </div>

                  {leftView === "3d" ? (
                    <LibraryScene3D
                      ref={scene3DRef}
                      tables={libraryTables}
                      selectedTableId={selectedTable?.table_id ?? "LIB-04"}
                      routeTargetTableId={routeTargetTableId}
                      limitMinutes={libraryStats.unattended_limit_minutes}
                      simRunning={!snapshot.clock.paused}
                      onSelectTable={handleSelectTable}
                      onRequestRoute={handleShowRoute}
                      onClearRoute={() => setRouteTargetTableId(null)}
                      onAutonomousScenarioChange={handleAutonomousScenarioChange}
                      onAnalyzeLive3D={handleAnalyzeLive3D}
                      analyzing3D={analyzing3D}
                    />
                  ) : (
                    <TableGrid
                      tables={libraryTables}
                      limitMinutes={libraryStats.unattended_limit_minutes}
                      selectedTableId={selectedTable?.table_id ?? null}
                      onSelectTable={handleSelectTable}
                      onScenarioChange={handleScenarioChange}
                    />
                  )}
                </div>

                {/* Wide Desktop Right Column (4 cols): Bankist White CCTV + Blue & Yellow Cards */}
                <div className="xl:col-span-4">
                  <CameraMonitor
                    table={selectedTable}
                    stats={libraryStats}
                    clock={snapshot.clock}
                    visionStatus={snapshot.vision_status}
                    busy={busy}
                    liveScan={liveScan}
                    onClearLiveScan={() => setLiveScan(null)}
                    onStaffAction={handleStaffAction}
                    onShowRoute={handleShowRoute}
                    onScenarioChange={handleScenarioChange}
                    onAdvance={handleAdvance}
                    onThresholdChange={handleThresholdChange}
                    onSpeedChange={handleSpeedChange}
                    onVisionModeChange={handleVisionModeChange}
                    onPreset={handlePreset}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
