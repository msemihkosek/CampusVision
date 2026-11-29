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

  const badgeClass = isGreen
    ? "bankist-gradient-green text-white"
    : isBlue
    ? "bankist-gradient-blue text-white"
    : "bankist-gradient-red text-white";

  const badgeLabel = isGreen
    ? "YEŞİL · BOŞ"
    : isBlue
    ? "MAVİ · UYARI"
    : isItemsTimerActive
    ? "KIRMIZI · SAYAÇ"
    : "KIRMIZI · DOLU";

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      className={`px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#efefef] last:border-b-0 transition cursor-pointer ${
        selected ? "bg-[#f3fcf5]" : "bg-white hover:bg-[#fafafa]"
      }`}
    >
      {/* Left: Bankist Movement Badge + Table Name */}
      <div className="flex items-center gap-4 min-w-[200px]">
        <span
          className={`text-[11px] font-semibold uppercase tracking-wide px-3 py-1 rounded-full shrink-0 ${badgeClass}`}
        >
          {badgeLabel}
        </span>

        <div>
          <div className="text-sm font-semibold text-[#333333]">
            {table.label}{" "}
            <span className="text-xs font-mono font-normal text-[#888888]">
              ({table.table_id})
            </span>
          </div>
          <div className="text-xs text-[#777777]">
            {isGreen
              ? "Öğrenci ve eşya yok · Kullanıma hazır"
              : table.vision.person_detected
              ? `Öğrenci çalışıyor (${table.vision.items.slice(0, 3).join(", ") || "aktif"})`
              : `Sahipsiz eşyalar: ${table.vision.items.slice(0, 3).join(", ") || "eşya"}`}
          </div>
        </div>
      </div>

      {/* Middle: Timer readout when unattended */}
      <div className="text-xs font-mono text-[#555555]">
        {isItemsTimerActive ? (
          <span
            className={`px-2.5 py-1 rounded-full ${
              isBlue
                ? "bg-[#eff6ff] text-[#1d4ed8] font-semibold"
                : table.threshold_blocked
                ? "bg-[#fffbeb] text-[#b45309]"
                : "bg-[#f4f4f5] text-[#444444]"
            }`}
          >
            {Math.round(table.unattended_minutes)} / {limitMinutes} dk
            {table.threshold_blocked ? " (Eşik altı)" : ""}
          </span>
        ) : (
          <span className="text-[#aaaaaa]">—</span>
        )}
      </div>

      {/* Right: Clean Scenario Switch Pills */}
      <div
        className="inline-flex items-center gap-1 bg-[#f3f3f3] p-1 rounded-full"
        onClick={(e) => e.stopPropagation()}
      >
        {(
          [
            { id: "empty", label: "Boş" },
            { id: "occupied", label: "Kişi" },
            { id: "items_only", label: "Eşya" },
          ] as const
        ).map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => onScenarioChange(btn.id)}
            className={`px-3 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
              table.scenario === btn.id
                ? "bg-white text-[#333333] shadow-xs font-semibold"
                : "text-[#666666] hover:text-[#222222]"
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
