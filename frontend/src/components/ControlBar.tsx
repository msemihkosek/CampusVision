import { ClipboardList, HelpCircle, LayoutDashboard, Pause, Play } from "lucide-react";
import type { ClockState, VisionStatusInfo, ZoneStats } from "../types/simulation";

export type AdminTab = "live" | "logs" | "how";

interface ControlBarProps {
  stats: ZoneStats;
  clock: ClockState;
  visionStatus: VisionStatusInfo;
  activeTab: AdminTab;
  busy: boolean;
  onTabChange: (tab: AdminTab) => void;
  onTogglePause: () => void;
}

export function ControlBar({
  stats,
  clock,
  visionStatus,
  activeTab,
  busy,
  onTabChange,
  onTogglePause,
}: ControlBarProps) {
  const occPct = Math.round(stats.occupancy_ratio * 100);
  const thresholdPct = Math.round(stats.occupancy_threshold * 100);
  const isCrowded = occPct > thresholdPct;

  return (
    <section className="space-y-5 pb-4 border-b border-[#e2e2e2]">
      {/* Bankist Balance Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#177f2f]">
            Yönetim Paneli · Saat {clock.formatted_time}
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#333333] mt-1 tracking-tight">
            Kütüphane Anlık Doluluk &amp; AI Denetimi
          </h1>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[#666666]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2bb74c]" />
              Boş: <strong>{stats.green_count}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff585f]" />
              Dolu: <strong>{stats.red_count}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" />
              Mavi Uyarı: <strong>{stats.blue_count}</strong>
            </span>
            <span className="text-[#999999]">|</span>
            <span className="font-mono text-[#555555]">
              AI: {visionStatus.active_engine} · Cache Hit: {visionStatus.cache_hits}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#777777]">
                Genel Doluluk
              </span>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  isCrowded
                    ? "bankist-gradient-red text-white"
                    : "bg-[#eefbf1] text-[#177f2f]"
                }`}
              >
                {isCrowded ? `YOĞUN (>%${thresholdPct})` : `NORMAL (≤%${thresholdPct})`}
              </span>
            </div>
            <div className="text-4xl font-semibold text-[#333333] tracking-tight leading-none mt-1">
              %{occPct}
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onTogglePause}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold shadow-sm transition cursor-pointer ${
              clock.paused
                ? "bankist-gradient-green text-white hover:opacity-95"
                : "bankist-gradient-red text-white hover:opacity-95"
            }`}
          >
            {clock.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            {clock.paused ? "Simülasyonu Başlat" : "Duraklat"}
          </button>
        </div>
      </div>

      {/* Clean Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "live", label: "Canlı Panel (3D & Kamera)", icon: LayoutDashboard },
            { id: "logs", label: "Görevli Geçmişi (SQLite)", icon: ClipboardList },
            { id: "how", label: "Nasıl Çalışır?", icon: HelpCircle },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition cursor-pointer ${
                active
                  ? "bg-[#333333] text-white shadow-xs"
                  : "bg-white text-[#555555] border border-[#e4e4e4] hover:text-[#222222]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
