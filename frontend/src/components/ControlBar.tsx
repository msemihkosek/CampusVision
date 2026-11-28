import {
  Clock,
  Cpu,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type {
  AIMode,
  ClockState,
  DemoPreset,
  VisionStatusInfo,
  ZoneStats,
} from "../types/simulation";

interface ControlBarProps {
  stats: ZoneStats;
  clock: ClockState;
  visionStatus: VisionStatusInfo;
  busy: boolean;
  onThresholdChange: (threshold: number) => void;
  onTogglePause: () => void;
  onSpeedChange: (minsPerSec: number) => void;
  onAdvance: (minutes: number) => void;
  onVisionModeChange: (mode: AIMode) => void;
  onPreset: (preset: DemoPreset) => void;
}

export function ControlBar({
  stats,
  clock,
  visionStatus,
  busy,
  onThresholdChange,
  onTogglePause,
  onSpeedChange,
  onAdvance,
  onVisionModeChange,
  onPreset,
}: ControlBarProps) {
  const occPct = Math.round(stats.occupancy_ratio * 100);
  const thresholdPct = Math.round(stats.occupancy_threshold * 100);
  const aboveThreshold = stats.occupancy_ratio >= stats.occupancy_threshold;

  return (
    <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* 1. Occupancy & Threshold Slider */}
        <div className="lg:col-span-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
              Genel Doluluk / Mavi Eşiği
            </span>
            <span
              className={`font-mono font-bold px-2 py-0.5 rounded ${
                aboveThreshold
                  ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                  : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
              }`}
            >
              Doluluk %{occPct} {aboveThreshold ? "≥" : "<"} Eşik %{thresholdPct}
            </span>
          </div>

          <div className="relative h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-300 ${
                aboveThreshold
                  ? "bg-gradient-to-r from-rose-500 to-sky-400"
                  : "bg-emerald-500"
              }`}
              style={{ width: `${occPct}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
              style={{ left: `${thresholdPct}%` }}
              title={`Mavi Uyarı Eşiği: %${thresholdPct}`}
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-500 font-mono">%50</span>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={thresholdPct}
              onChange={(e) => onThresholdChange(Number(e.target.value) / 100)}
              className="w-full accent-sky-500 cursor-pointer h-1.5"
            />
            <span className="text-[11px] text-slate-500 font-mono">%100</span>
          </div>
        </div>

        {/* 2. Simulation Clock & Time-Warp */}
        <div className="lg:col-span-5 flex flex-wrap items-center gap-2 lg:justify-center border-y lg:border-y-0 lg:border-x border-slate-800 py-3 lg:py-0 lg:px-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
            <Clock className="w-4 h-4 text-sky-400" />
            <span className="font-mono text-base font-bold text-white tracking-wider">
              {clock.formatted_time}
            </span>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onTogglePause}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              clock.paused
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25"
                : "bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25"
            }`}
          >
            {clock.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {clock.paused ? "Başlat" : "Duraklat"}
          </button>

          <select
            value={clock.minutes_per_second}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-sky-500"
            title="Zaman Hızlandırma Çarpanı"
          >
            <option value={1}>1sn = 1dk</option>
            <option value={5}>1sn = 5dk</option>
            <option value={10}>1sn = 10dk</option>
          </select>

          <div className="flex items-center gap-1.5">
            {[5, 15, 60].map((m) => (
              <button
                key={m}
                type="button"
                disabled={busy}
                onClick={() => onAdvance(m)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <FastForward className="w-3 h-3" />+{m} dk
              </button>
            ))}
          </div>
        </div>

        {/* 3. Active AI Engine Selector */}
        <div className="lg:col-span-3 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              AI Vision Motoru
            </span>
            <span className="font-mono text-[11px] text-indigo-300 truncate max-w-[150px]">
              {visionStatus.active_engine}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {(
              [
                { id: "gemini", label: "Gemini 3.5" },
                { id: "cache_only", label: "Cache" },
                { id: "yolo", label: "YOLO" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onVisionModeChange(opt.id)}
                className={`py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  visionStatus.requested_mode === opt.id
                    ? "bg-indigo-500 text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom strip: Demo presets + status summary + any fallback notice */}
      <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Hızlı Demo:
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => onPreset("default")}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Varsayılan (%75)
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onPreset("library_blue_demo")}
            className="px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 transition cursor-pointer"
          >
            Yoğun Mavi Demo (%83)
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onPreset("below_threshold_demo")}
            className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition cursor-pointer"
          >
            Eşik Altı Testi (%50 &lt; %70)
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            Boş: {stats.green_count}
          </span>
          <span className="flex items-center gap-1.5 text-rose-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            Dolu: {stats.red_count}
          </span>
          <span className="flex items-center gap-1.5 text-sky-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            Mavi Uyarı: {stats.blue_count}
          </span>
        </div>
      </div>

      {visionStatus.last_error && (
        <div className="text-[11px] px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-200 flex items-center justify-between">
          <span>ℹ️ {visionStatus.last_error}</span>
          <span className="font-mono text-amber-300/80">Adapter Fallback Aktif</span>
        </div>
      )}
    </section>
  );
}
