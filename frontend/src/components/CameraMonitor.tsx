import { useState } from "react";
import {
  Camera,
  CheckCircle2,
  Code2,
  Database,
  Eye,
  EyeOff,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { TableState } from "../types/simulation";

interface CameraMonitorProps {
  table: TableState | undefined;
  actionButtonLabel: string;
  limitMinutes: number;
  busy: boolean;
  onStaffAction: (tableId: string) => void;
}

export function CameraMonitor({
  table,
  actionButtonLabel,
  limitMinutes,
  busy,
  onStaffAction,
}: CameraMonitorProps) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [showRawJson, setShowRawJson] = useState(false);

  if (!table) {
    return (
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 text-center text-slate-400 text-sm">
        Sanal kamera akışını görmek için soldan bir masa seçin.
      </div>
    );
  }

  const { vision } = table;

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-sky-400" />
          <h2 className="text-sm font-bold text-white">
            Sanal Kamera Monitörü · {table.label} ({table.table_id})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
              vision.cache_hit
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                : "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
            }`}
          >
            {vision.cache_hit ? (
              <>
                <Database className="w-3 h-3" /> CACHE HIT ({vision.latency_ms}ms)
              </>
            ) : (
              <>
                <Zap className="w-3 h-3" /> {vision.engine} ({vision.latency_ms}ms)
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

      {/* CCTV Frame + 0-1000 Normalized SVG Bounding Box Overlay */}
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
        {table.image_url ? (
          <img
            src={table.image_url}
            alt={`${table.label} CCTV`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
            Görüntü yükleniyor...
          </div>
        )}

        {/* Privacy & CCTV Overlay Badge */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur text-[11px] font-mono text-slate-200 border border-slate-700/80">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          CAM-{table.table_id}
          <span className="text-slate-500">|</span>
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-emerald-300">KVKK Anonim</span>
        </div>

        {/* SVG Bounding Boxes (box_2d: [y_min, x_min, y_max, x_max] 0-1000) */}
        {showBoxes && vision.detections.length > 0 && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {vision.detections.map((det, idx) => {
              const [yMin, xMin, yMax, xMax] = det.box_2d;
              const w = Math.max(10, xMax - xMin);
              const h = Math.max(10, yMax - yMin);
              const isPerson = det.label.toLowerCase() === "person";
              const stroke = isPerson ? "#fb7185" : "#38bdf8";
              const fill = isPerson ? "rgba(244,63,94,0.14)" : "rgba(56,189,248,0.16)";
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
              Tespit edilen sahipsiz eşyalar:{" "}
              <span className="font-semibold">{vision.items.join(", ") || "Eşya"}</span>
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
            Yapılandırılmış Vision Çıktısı (Structured JSON)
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
          <pre className="text-[11px] font-mono text-sky-200 overflow-x-auto max-h-48 p-2 rounded-lg bg-slate-900/90 border border-slate-800">
            {JSON.stringify(
              {
                table_id: table.table_id,
                image_sha256: table.image_sha256.slice(0, 16) + "...",
                person_detected: vision.person_detected,
                items: vision.items,
                scene_summary: vision.scene_summary,
                detections: vision.detections,
                cache_hit: vision.cache_hit,
                engine: vision.engine,
              },
              null,
              2
            )}
          </pre>
        ) : (
          <div className="space-y-1.5 text-xs">
            <p className="text-slate-200 leading-relaxed">{vision.scene_summary}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono">
              <span
                className={`px-2 py-0.5 rounded ${
                  vision.person_detected
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                person_detected: {String(vision.person_detected)}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300">
                detections: {vision.detections.length} kutu
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                sha256: {table.image_sha256.slice(0, 10)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
