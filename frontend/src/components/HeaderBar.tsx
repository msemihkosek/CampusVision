import { BellRing, BookOpen, Cpu, Radio, UtensilsCrossed } from "lucide-react";
import type { VisionStatusInfo, ZoneStats } from "../types/simulation";

interface HeaderBarProps {
  libraryStats: ZoneStats | undefined;
  wsConnected: boolean;
  visionStatus: VisionStatusInfo | undefined;
}

export function HeaderBar({ libraryStats, wsConnected, visionStatus }: HeaderBarProps) {
  const occPct = libraryStats ? Math.round(libraryStats.occupancy_ratio * 100) : 0;
  const blueCount = libraryStats?.blue_count ?? 0;

  return (
    <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-20">
      <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
              KampüsVision
              <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                AI Simülasyon
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Görüntü İşleme Tabanlı Akıllı Kütüphane Doluluk &amp; Masa İşgali Takibi
            </p>
          </div>
        </div>

        {/* Zone Tabs (Library active, Cafeteria ready for Phase 5) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-800 border border-sky-500/50 text-white shadow-sm"
          >
            <BookOpen className="w-4 h-4 text-sky-400" />
            <span className="text-sm font-semibold">Kütüphane (12 Masa)</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-900 text-slate-200 border border-slate-700">
              %{occPct}
            </span>
            {blueCount > 0 && (
              <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-sky-500 text-slate-950 blue-alert-pulse">
                <BellRing className="w-3 h-3" />
                {blueCount} Mavi
              </span>
            )}
          </button>

          <div
            title="Mimari hazır — Kütüphane MVP sonrası ZoneConfig ile eklenecek"
            className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-500 cursor-not-allowed"
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span className="text-xs font-medium">Yemekhane (Faz 5)</span>
          </div>
        </div>

        {/* Live status pills */}
        <div className="flex items-center gap-2.5">
          {visionStatus && (
            <div className="hidden sm:flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
              <span className="text-slate-500">Cache:</span>
              <span className="font-mono font-semibold text-emerald-400">
                {visionStatus.cache_hits} hit
              </span>
              <span className="text-slate-700">|</span>
              <span className="text-slate-500">API:</span>
              <span className="font-mono font-semibold text-sky-400">
                {visionStatus.api_calls_made}
              </span>
            </div>
          )}

          <div
            className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border ${
              wsConnected
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-amber-500/10 border-amber-500/30 text-amber-300"
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${wsConnected ? "animate-pulse" : ""}`} />
            {wsConnected ? "Canlı WS" : "Bağlanıyor..."}
          </div>
        </div>
      </div>
    </header>
  );
}
