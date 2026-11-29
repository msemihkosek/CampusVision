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
    <div className="bankist-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[#efefef] flex flex-wrap items-center justify-between gap-2 bg-white">
        <h2 className="text-base font-semibold text-[#333333]">
          12 Masa Durum Listesi
        </h2>
        <span className="text-xs text-[#888888]">
          Satıra tıkla: kamerayı aç · Sağdan senaryoyu test et
        </span>
      </div>

      <div className="max-h-[540px] overflow-y-auto divide-y divide-[#efefef]">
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
