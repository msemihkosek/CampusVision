import { AlertTriangle, Briefcase, CheckCircle2, Clock, User } from "lucide-react";
import type { ScenarioType, TableState } from "../types/simulation";

interface TableCardProps {
  table: TableState;
  limitMinutes: number;
  selected: boolean;
  onSelect: () => void;
  onScenarioChange: (scenario: ScenarioType) => void;
}

export function TableCard({
  table,
  limitMinutes,
  selected,
  onSelect,
  onScenarioChange,
}: TableCardProps) {
  const isGreen = table.status === "GREEN";
  const isBlue = table.status === "BLUE";
  const isItemsTimerActive = !table.vision.person_detected && table.vision.items.length > 0;
  const timerPct = Math.min(100, Math.round((table.unattended_minutes / limitMinutes) * 100));

  const statusStyles = isGreen
    ? {
        border: selected
          ? "border-emerald-400 ring-2 ring-emerald-400/35"
          : "border-emerald-500/30 hover:border-emerald-400/60",
        bg: "bg-emerald-950/25",
        dot: "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]",
        badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        statusText: "BOŞ",
      }
    : isBlue
    ? {
        border: selected
          ? "border-sky-400 ring-2 ring-sky-400/50"
          : "border-sky-400/70 hover:border-sky-300",
        bg: "bg-sky-950/40 blue-alert-pulse",
        dot: "bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,1)]",
        badge: "bg-sky-500/20 text-sky-200 border-sky-400/50",
        statusText: "MAVİ UYARI",
      }
    : {
        border: selected
          ? "border-rose-400 ring-2 ring-rose-400/35"
          : "border-rose-500/35 hover:border-rose-400/60",
        bg: "bg-rose-950/25",
        dot: "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.85)]",
        badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
        statusText: isItemsTimerActive ? "SAYAÇ AKTİF" : "DOLU",
      };

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      className={`rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${statusStyles.border} ${statusStyles.bg}`}
    >
      {/* Top row: Table ID + Status LED */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${statusStyles.dot}`} />
            <span className="font-bold text-sm text-white">{table.label}</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">{table.table_id}</span>
        </div>

        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-wide ${statusStyles.badge}`}
        >
          {statusStyles.statusText}
        </span>
      </div>

      {/* Middle: Detected entities & timer */}
      <div className="space-y-1.5 min-h-[54px]">
        <div className="flex flex-wrap gap-1">
          {table.vision.person_detected && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 border border-rose-500/30">
              <User className="w-2.5 h-2.5" /> Öğrenci
            </span>
          )}
          {table.vision.items.slice(0, 3).map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-200 border border-slate-700"
            >
              <Briefcase className="w-2.5 h-2.5 text-sky-400" />
              {item}
            </span>
          ))}
          {isGreen && (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300/80">
              <CheckCircle2 className="w-3.5 h-3.5" /> Kullanıma hazır
            </span>
          )}
        </div>

        {/* Unattended Timer Bar */}
        {isItemsTimerActive && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 text-slate-300 font-mono">
                <Clock className="w-3 h-3 text-sky-400" />
                {Math.round(table.unattended_minutes)} / {limitMinutes} dk
              </span>
              {table.threshold_blocked && (
                <span
                  className="text-[10px] text-amber-300 flex items-center gap-0.5 font-medium"
                  title="Kütüphane genel doluluğu eşiğin altında olduğu için Mavi yanmaz"
                >
                  <AlertTriangle className="w-3 h-3" /> Eşik altı
                </span>
              )}
            </div>
            <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  isBlue ? "bg-sky-400" : table.threshold_blocked ? "bg-amber-400" : "bg-rose-400"
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom: Quick Mock Camera Scenario Switcher */}
      <div
        className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-800/70"
        onClick={(e) => e.stopPropagation()}
      >
        {(
          [
            { id: "empty", label: "Boş", active: "bg-emerald-500/25 text-emerald-200 border-emerald-500/50" },
            { id: "occupied", label: "Kişi", active: "bg-rose-500/25 text-rose-200 border-rose-500/50" },
            { id: "items_only", label: "Eşya", active: "bg-sky-500/25 text-sky-200 border-sky-500/50" },
          ] as const
        ).map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => onScenarioChange(btn.id)}
            className={`py-1 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
              table.scenario === btn.id
                ? btn.active
                : "bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
