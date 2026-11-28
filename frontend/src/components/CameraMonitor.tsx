import { useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Code2,
  Database,
  Eye,
  EyeOff,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { ScenarioType, TableState, VisionResult } from "../types/simulation";

export interface Live3DScanState {
  imageDataUrl: string;
  vision: VisionResult;
  imageSha256: string;
}

interface CameraMonitorProps {
  table: TableState | undefined;
  actionButtonLabel: string;
  limitMinutes: number;
  busy: boolean;
  liveScan: Live3DScanState | null;
  onClearLiveScan: () => void;
  onStaffAction: (tableId: string) => void;
  onScenarioChange: (tableId: string, scenario: ScenarioType) => void;
}

export function CameraMonitor({
  table,
  actionButtonLabel,
  limitMinutes,
  busy,
  liveScan,
  onClearLiveScan,
  onStaffAction,
  onScenarioChange,
}: CameraMonitorProps) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [showRawJson, setShowRawJson] = useState(false);

  if (!table) {
    return (
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 text-center text-slate-400 text-sm">
        3D sahneden bir masa seçin.
      </div>
    );
  }

  // Default: always show the selected desk's state-matched real CCTV photo & Gemini detections.
  // If user explicitly clicked "3D Kareyi Gemini AI ile Tara", show that until desk changes or user returns.
  const isShowingLive3D = liveScan !== null;
  const activeImageSrc = isShowingLive3D ? liveScan.imageDataUrl : table.image_url;
  const activeVision = isShowingLive3D ? liveScan.vision : table.vision;
  const activeSha = isShowingLive3D ? liveScan.imageSha256 : table.image_sha256;

  const statusMeta =
    table.status === "GREEN"
      ? {
          text: "YEŞİL (Boş Masa)",
          color: "text-emerald-400",
          camBorder: "border-emerald-500/40",
          pill: "bg-emerald-500/20 text-emerald-200 border-emerald-500/40",
        }
      : table.status === "BLUE"
      ? {
          text: `MAVİ (Sahipsiz Eşya · ${Math.round(table.unattended_minutes)} dk)`,
          color: "text-sky-400",
          camBorder: "border-sky-400/70",
          pill: "bg-sky-500/25 text-sky-200 border-sky-400/50",
        }
      : table.vision.person_detected
      ? {
          text: "KIRMIZI (Öğrenci Çalışıyor)",
          color: "text-rose-400",
          camBorder: "border-rose-500/45",
          pill: "bg-rose-500/20 text-rose-200 border-rose-500/40",
        }
      : {
          text: `KIRMIZI (Eşya Bırakıldı · ${Math.round(table.unattended_minutes)}/${limitMinutes} dk)`,
          color: "text-rose-400",
          camBorder: "border-rose-500/45",
          pill: "bg-amber-500/20 text-amber-200 border-amber-500/40",
        };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-sky-400" />
          <h2 className="text-sm font-bold text-white">
            {isShowingLive3D
              ? "Canlı 3D Kare AI Taraması"
              : `Canlı Masa Kamerası · ${table.label} (${table.table_id})`}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {isShowingLive3D && (
            <button
              type="button"
              onClick={onClearLiveScan}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" /> Masa CCTV
            </button>
          )}

          <span
            className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
              activeVision.cache_hit
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                : "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
            }`}
          >
            {activeVision.cache_hit ? (
              <>
                <Database className="w-3 h-3" /> CACHE ({activeVision.latency_ms}ms)
              </>
            ) : (
              <>
                <Zap className="w-3 h-3" /> {activeVision.engine}
              </>
            )}
          </span>

          <button
            type="button"
            onClick={() => setShowBoxes((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            {showBoxes ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            Kutu
          </button>
        </div>
      </div>

      {/* Selected Desk Status + Manual Scenario Override */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/90 border border-slate-800">
        <div className="text-xs text-slate-300">
          Durum: <span className={`font-bold ${statusMeta.color}`}>{statusMeta.text}</span>
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              { id: "empty", label: "Boşalt" },
              { id: "occupied", label: "Öğrenci Oturt" },
              { id: "items_only", label: "Eşya Bırak" },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              disabled={busy}
              onClick={() => onScenarioChange(table.table_id, btn.id)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                table.scenario === btn.id
                  ? "bg-sky-500/25 text-sky-200 border-sky-400/50"
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Realistic CCTV Camera Feed matching selected desk's live state + Gemini Bounding Boxes */}
      <div
        className={`relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 border-2 transition-colors ${statusMeta.camBorder}`}
      >
        {activeImageSrc ? (
          <img
            src={activeImageSrc}
            alt={`${table.label} CCTV`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
            Kamera görüntüsü yükleniyor...
          </div>
        )}

        {/* Top-left CCTV HUD */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur text-[10px] font-mono text-slate-200 border border-slate-700/80">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          {isShowingLive3D ? "3D CCTV → GEMINI" : `CAM-${table.table_id}`}
          <span className="text-slate-600">|</span>
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-emerald-300">KVKK Anonim</span>
        </div>

        {/* Top-right live state pill */}
        {!isShowingLive3D && (
          <div
            className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg backdrop-blur text-[10px] font-bold border ${statusMeta.pill}`}
          >
            {table.scenario === "empty"
              ? "BOŞ GÖRÜNTÜ"
              : table.scenario === "occupied"
              ? "DOLU · ÖĞRENCİ"
              : "SAHİPSİZ EŞYA"}
          </div>
        )}

        {/* SVG Bounding Boxes (0-1000 normalized from Gemini 3.5 Flash-Lite) */}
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
              const stroke = isPerson ? "#fb7185" : "#38bdf8";
              const fill = isPerson
                ? "rgba(244,63,94,0.16)"
                : "rgba(56,189,248,0.18)";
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
                    fill="#020617"
                    fontSize="24"
                    fontWeight="800"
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

      {/* Staff Intervention CTA when BLUE */}
      {table.status === "BLUE" && (
        <div className="p-3.5 rounded-xl bg-sky-500/15 border border-sky-400/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-sky-200 uppercase tracking-wide">
              Görevli Müdahalesi Gerekiyor ({Math.round(table.unattended_minutes)} dk &ge;{" "}
              {limitMinutes} dk)
            </p>
            <p className="text-xs text-sky-100/80 mt-0.5">
              Tespit edilen eşyalar:{" "}
              <span className="font-semibold">
                {table.vision.items.join(", ") || "laptop, çanta, kitap"}
              </span>
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => onStaffAction(table.table_id)}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs shadow-lg shadow-sky-500/25 transition cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {actionButtonLabel}
          </button>
        </div>
      )}

      {/* Structured AI Output Summary */}
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">
            Gemini 3.5 Flash-Lite Vision Çıktısı (Structured JSON)
          </span>
          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            {showRawJson ? "Özeti Göster" : "Ham JSON"}
          </button>
        </div>

        {showRawJson ? (
          <pre className="text-[11px] font-mono text-sky-200 overflow-x-auto max-h-44 p-2 rounded-lg bg-slate-900/90 border border-slate-800">
            {JSON.stringify(
              {
                table_id: table.table_id,
                scenario: table.scenario,
                image_sha256: activeSha.slice(0, 16) + "...",
                person_detected: activeVision.person_detected,
                items: activeVision.items,
                scene_summary: activeVision.scene_summary,
                detections: activeVision.detections,
                cache_hit: activeVision.cache_hit,
                engine: activeVision.engine,
              },
              null,
              2
            )}
          </pre>
        ) : (
          <div className="space-y-1.5 text-xs">
            <p className="text-slate-200 leading-relaxed">{activeVision.scene_summary}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono">
              <span
                className={`px-2 py-0.5 rounded ${
                  activeVision.person_detected
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                person_detected: {String(activeVision.person_detected)}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300">
                detections: {activeVision.detections.length} kutu
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                sha256: {activeSha.slice(0, 10)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
