import { LayoutGrid } from "lucide-react";
import type { ScenarioType, TableState } from "../types/simulation";
import { TableCard } from "./TableCard";

interface TableGridProps {
  tables: TableState[];
  limitMinutes: number;
  selectedTableId: string | null;
  onSelectTable: (tableId: string) => void;
  onScenarioChange: (tableId: string, scenario: ScenarioType) => void;
}

export function TableGrid({
  tables,
  limitMinutes,
  selectedTableId,
  onSelectTable,
  onScenarioChange,
}: TableGridProps) {
  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <LayoutGrid className="w-4 h-4 text-sky-400" />
          Kütüphane Kat Krokisi (12 Masa — 3×4 Düzen)
        </h2>
        <span className="text-xs text-slate-400">
          Kamerasını görmek için masaya tıklayın · Alt butonlardan senaryo değiştirin
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
        {tables.map((table) => (
          <TableCard
            key={table.table_id}
            table={table}
            limitMinutes={limitMinutes}
            selected={table.table_id === selectedTableId}
            onSelect={() => onSelectTable(table.table_id)}
            onScenarioChange={(scenario) => onScenarioChange(table.table_id, scenario)}
          />
        ))}
      </div>
    </div>
  );
}
