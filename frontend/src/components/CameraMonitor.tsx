import { useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  FastForward,
  Navigation,
  RotateCcw,
} from "lucide-react";
import type {
  AIMode,
  ClockState,
  DemoPreset,
  ScenarioType,
  TableState,
  VisionResult,
  VisionStatusInfo,
  ZoneStats,
} from "../types/simulation";

export interface Live3DScanState {
  imageDataUrl: string;
  vision: VisionResult;
  imageSha256: string;
}

interface CameraMonitorProps {
  table: TableState | undefined;
  stats: ZoneStats;
  clock: ClockState;
  visionStatus: VisionStatusInfo;
  busy: boolean;
  liveScan: Live3DScanState | null;
  onClearLiveScan: () => void;
  onStaffAction: (tableId: string) => void;
  onShowRoute: (tableId: string) => void;
  onScenarioChange: (tableId: string, scenario: ScenarioType) => void;
  onAdvance: (minutes: number) => void;
  onThresholdChange: (threshold: number) => void;
  onSpeedChange: (minsPerSec: number) => void;
  onVisionModeChange: (mode: AIMode) => void;
  onPreset: (preset: DemoPreset) => void;
}

export function CameraMonitor({
  table,
  stats,
  clock,
  visionStatus,
  busy,
  liveScan,
  onClearLiveScan,
  onStaffAction,
  onShowRoute,
  onScenarioChange,
  onAdvance,
  onThresholdChange,
  onSpeedChange,
  onVisionModeChange,
  onPreset,
}: CameraMonitorProps) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [showRawJson, setShowRawJson] = useState(false);

  if (!table) {
    return (
      <div className="bankist-card p-6 text-center text-[#777777] text-sm">
        Soldan bir masa seçin.
      </div>
    );
  }

  const isShowingLive3D = liveScan !== null;
  const activeImageSrc = isShowingLive3D ? liveScan.imageDataUrl : table.image_url;
  const activeVision = isShowingLive3D ? liveScan.vision : table.vision;
  const activeSha = isShowingLive3D ? liveScan.imageSha256 : table.image_sha256;
  const thresholdPct = Math.round(stats.occupancy_threshold * 100);

  return (
    <div className="space-y-5">
      {/* Card 1: Clean White Camera & Gemini Vision Card */}
      <div className="bankist-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#2bb74c]" />
            <h2 className="text-sm font-semibold text-[#333333]">
              {isShowingLive3D
                ? "Canlı 3D Kare AI Taraması"
                : `${table.label} (${table.table_id}) · CCTV`}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {isShowingLive3D && (
              <button
                type="button"
                onClick={onClearLiveScan}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-[#f3f3f3] hover:bg-[#e8e8e8] text-[#333333] cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" /> Masa CCTV
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowBoxes((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-[#f3f3f3] hover:bg-[#e8e8e8] text-[#444444] cursor-pointer"
            >
              {showBoxes ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              Kutu
            </button>
          </div>
        </div>

        {/* CCTV Frame + SVG Bounding Boxes */}
        <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#1a1a1a] border border-[#e5e5e5]">
          {activeImageSrc ? (
            <img
              src={activeImageSrc}
              alt={`${table.label} CCTV`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#999999] text-xs">
              Kamera görüntüsü yükleniyor...
            </div>
          )}

          <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-mono">
            {isShowingLive3D ? "3D CCTV" : `CAM-${table.table_id}`} ·{" "}
            {activeVision.cache_hit ? "CACHE" : activeVision.engine}
          </div>

          {showBoxes && activeVision.detections.length > 0 && (
            <svg
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {activeVision.detections.map((det, idx) => {
                const [yMin, xMin, yMax, xMax] = det.box_2d;
                const w = Math.max(10, xMax - xMin);
                const h = Math.max(10, yMax - yMin);
                const isPerson = det.label.toLowerCase() === "person";
                const stroke = isPerson ? "#ff585f" : "#2bb74c";
                const fill = isPerson
                  ? "rgba(255,88,95,0.16)"
                  : "rgba(43,183,76,0.18)";
                const labelY = yMin > 46 ? yMin - 42 : yMin + 4;

                return (
                  <g key={`${det.label}-${idx}`}>
                    <rect
                      x={xMin}
                      y={yMin}
                      width={w}
                      height={h}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth="5"
                      rx="8"
                    />
                    <rect
                      x={xMin}
                      y={labelY}
                      width={Math.max(115, det.label.length * 16 + 24)}
                      height="38"
                      fill={stroke}
                      rx="6"
                    />
                    <text
                      x={xMin + 12}
                      y={labelY + 26}
                      fill="#ffffff"
                      fontSize="24"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {det.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Concise AI Summary + optional Raw JSON toggle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#555555]">Yapay Zekâ Özeti</span>
            <button
              type="button"
              onClick={() => setShowRawJson((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] text-[#177f2f] hover:underline cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              {showRawJson ? "Özeti Göster" : "JSON"}
            </button>
          </div>

          {showRawJson ? (
            <pre className="text-[11px] font-mono bg-[#f7f7f7] text-[#333333] p-3 rounded-xl border border-[#e5e5e5] overflow-x-auto max-h-40">
              {JSON.stringify(
                {
                  table_id: table.table_id,
                  sha256: activeSha.slice(0, 14) + "...",
                  person_detected: activeVision.person_detected,
                  items: activeVision.items,
                  detections: activeVision.detections,
                  cache_hit: activeVision.cache_hit,
                },
                null,
                2
              )}
            </pre>
          ) : (
            <p className="text-xs text-[#555555] leading-relaxed bg-[#f8f8f8] rounded-xl p-3 border border-[#ececec]">
              {activeVision.scene_summary}
            </p>
          )}
        </div>
      </div>

      {/* Card 2: Bankist Blue Gradient Operation Card — Staff Action & Desk Scenario */}
      <div className="bankist-gradient-blue rounded-2xl p-5 text-white shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">
            {table.status === "BLUE" ? "Görevli Müdahalesi Gerekiyor" : `${table.label} İşlemleri`}
          </h3>
          {table.status === "BLUE" && (
            <span className="text-xs font-mono bg-white/20 px-2.5 py-0.5 rounded-full">
              {Math.round(table.unattended_minutes)} dk
            </span>
          )}
        </div>

        {table.status === "BLUE" ? (
          <div className="space-y-3">
            <p className="text-xs text-white/90">
              Eşyalar ({table.vision.items.join(", ") || "laptop, çanta"}) {stats.unattended_limit_minutes}{" "}
              dakikadır sahipsiz.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onShowRoute(table.table_id)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white font-semibold text-xs transition cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                Yolu Göster (3D)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onStaffAction(table.table_id)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white text-[#1d4ed8] font-semibold text-xs shadow-sm hover:bg-[#f0f7ff] transition cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {stats.action_button_label}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-white/90">
              Seçili masayı test edin veya 3D yolunu görün:
            </p>
            <button
              type="button"
              onClick={() => onShowRoute(table.table_id)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-[11px] font-medium cursor-pointer"
            >
              <Navigation className="w-3 h-3" /> Yolu Göster
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-1">
          {(
            [
              { id: "empty", label: "Boşalt" },
              { id: "occupied", label: "Kişi Oturt" },
              { id: "items_only", label: "Eşya Bırak" },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              disabled={busy}
              onClick={() => onScenarioChange(table.table_id, btn.id)}
              className={`py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                table.scenario === btn.id
                  ? "bg-white text-[#1d4ed8] font-semibold shadow-xs"
                  : "bg-white/20 text-white hover:bg-white/30"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Card 3: Bankist Yellow Gradient Operation Card — Simulation Time & Threshold */}
      <div className="bankist-gradient-yellow rounded-2xl p-5 text-[#333333] shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Zaman &amp; Eşik Simülasyonu</h3>
          <select
            value={clock.minutes_per_second}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="bg-white/80 rounded-full px-2.5 py-1 text-[11px] font-mono font-semibold text-[#333333] focus:outline-none"
          >
            <option value={1}>1x (1dk/sn)</option>
            <option value={5}>5x (5dk/sn)</option>
            <option value={10}>10x (10dk/sn)</option>
            <option value={30}>30x (30dk/sn)</option>
          </select>
        </div>

        {/* +5 / +15 / +60 min buttons */}
        <div className="grid grid-cols-3 gap-2">
          {[5, 15, 60].map((m) => (
            <button
              key={m}
              type="button"
              disabled={busy}
              onClick={() => onAdvance(m)}
              className="inline-flex items-center justify-center gap-1 py-1.5 rounded-full bg-white/85 hover:bg-white text-[#333333] text-xs font-semibold transition cursor-pointer"
            >
              <FastForward className="w-3 h-3" />+{m} dk
            </button>
          ))}
        </div>

        {/* Threshold Presets (%50 / %60 / %75) + Fine Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium gap-2">
            <span>Yoğunluk &amp; Mavi Eşiği</span>
            <div className="flex items-center gap-1">
              {[50, 60, 75].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={busy}
                  onClick={() => onThresholdChange(pct / 100)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold transition cursor-pointer ${
                    thresholdPct === pct
                      ? "bg-[#333333] text-white"
                      : "bg-white/75 hover:bg-white text-[#333333]"
                  }`}
                >
                  %{pct}
                </button>
              ))}
              <span className="font-mono font-bold ml-1">%{thresholdPct}</span>
            </div>
          </div>
          <input
            type="range"
            min={50}
            max={100}
            step={5}
            value={thresholdPct}
            onChange={(e) => onThresholdChange(Number(e.target.value) / 100)}
            className="w-full accent-[#333333] cursor-pointer h-1.5"
          />
        </div>

        {/* Presets & AI Mode */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-black/10">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onPreset("default")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 hover:bg-white text-[11px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Varsayılan
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onPreset("library_blue_demo")}
              className="px-2.5 py-1 rounded-full bg-white/80 hover:bg-white text-[11px] font-medium cursor-pointer"
            >
              Mavi Demo
            </button>
          </div>

          <select
            value={visionStatus.requested_mode}
            onChange={(e) => onVisionModeChange(e.target.value as AIMode)}
            className="bg-white/80 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#333333] focus:outline-none"
            title="AI Motoru"
          >
            <option value="gemini">Gemini 3.5</option>
            <option value="cache_only">Cache-Only</option>
            <option value="yolo">Yerel YOLO</option>
          </select>
        </div>
      </div>
    </div>
  );
}
