import type { TableState } from "../types/simulation";

interface StudentFloorPlanProps {
  tables: TableState[];
  selectedId: string | null;
  onlyAvailable: boolean;
  onSelectTable: (tableId: string) => void;
}

// Top-down architectural coordinates inside a 960x580 viewBox (3 rows x 4 cols)
function getDeskLayout(index: number) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  const x = 145 + col * 200;
  const y = 138 + row * 145;
  return { x, y, w: 124, h: 66 };
}

export function StudentFloorPlan({
  tables,
  selectedId,
  onlyAvailable,
  onSelectTable,
}: StudentFloorPlanProps) {
  const selectedIndex = tables.findIndex((t) => t.table_id === selectedId);
  const selectedTable = selectedIndex >= 0 ? tables[selectedIndex] : null;
  const selectedFree = selectedTable?.status === "GREEN";

  // Build simple orthogonal corridor path from Main Entrance (bottom-left) to selected free desk
  let pathPoints = "";
  if (selectedTable && selectedFree && selectedIndex >= 0) {
    const { x, y, w, h } = getDeskLayout(selectedIndex);
    const targetX = x + w / 2;
    const targetY = y + h + 20;
    const corridorY = y + h + 38;
    // Entrance at (85, 530) -> walk up main left aisle -> turn right along desk row -> desk chair
    pathPoints = `85,530 85,${corridorY} ${targetX},${corridorY} ${targetX},${targetY}`;
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-[#f8fafc] border border-[#e5e7eb] overflow-hidden">
        <svg
          viewBox="0 0 960 580"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Kütüphane Tavandan Kuş Bakışı Masa Krokisi"
        >
          {/* Room Floor */}
          <rect x="20" y="20" width="920" height="540" rx="18" fill="#ffffff" stroke="#d4d4d8" strokeWidth="2" />

          {/* Subtle Walking Aisles */}
          <rect x="44" y="95" width="76" height="430" rx="10" fill="#f4f4f5" />
          <rect x="120" y="218" width="750" height="32" rx="6" fill="#f4f4f5" />
          <rect x="120" y="363" width="750" height="32" rx="6" fill="#f4f4f5" />
          <rect x="120" y="505" width="750" height="36" rx="6" fill="#f4f4f5" />

          {/* Back Wall Bookshelves (Top) */}
          <g>
            {[0, 1, 2, 3, 4].map((s) => (
              <g key={s} transform={`translate(${135 + s * 150}, 34)`}>
                <rect width="128" height="34" rx="6" fill="#e7e5e4" stroke="#d6d3d1" />
                <text
                  x="64"
                  y="22"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fill="#57534e"
                >
                  Kitaplık
                </text>
              </g>
            ))}
          </g>

          {/* Right Wall Windows */}
          <g>
            {[0, 1, 2].map((wIdx) => (
              <g key={wIdx} transform={`translate(908, ${115 + wIdx * 130})`}>
                <rect width="18" height="94" rx="5" fill="#e0f2fe" stroke="#7dd3fc" />
              </g>
            ))}
            <text
              x="894"
              y="300"
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#64748b"
              transform="rotate(-90 894 300)"
            >
              PENCERE KENARI (DOĞAL IŞIK)
            </text>
          </g>

          {/* Entrance Door (Bottom Left) */}
          <g transform="translate(38, 522)">
            <rect width="110" height="34" rx="10" fill="#eefbf1" stroke="#2bb74c" strokeWidth="1.5" />
            <text x="55" y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill="#177f2f">
              GİRİŞ KAPISI
            </text>
          </g>

          {/* Quiet Zone Label */}
          <text x="82" y="76" textAnchor="middle" fontSize="11" fontWeight="600" fill="#94a3b8">
            KORİDOR
          </text>

          {/* Walking Route from Entrance to Selected Available Desk */}
          {pathPoints && (
            <g>
              <polyline
                points={pathPoints}
                fill="none"
                stroke="#2bb74c"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="10 8"
              />
              <circle cx="85" cy="522" r="6" fill="#2bb74c" />
            </g>
          )}

          {/* 12 Desks (Top-Down View — strictly Green=Available, Gray=Unavailable) */}
          {tables.map((table, idx) => {
            const { x, y, w, h } = getDeskLayout(idx);
            const free = table.status === "GREEN";
            const dimmed = onlyAvailable && !free;
            const isSelected = selectedId === table.table_id;

            const fill = free ? "#eefbf1" : "#f4f4f5";
            const stroke = isSelected
              ? free
                ? "#177f2f"
                : "#71717a"
              : free
              ? "#2bb74c"
              : "#d4d4d8";
            const badgeFill = free ? "#2bb74c" : "#a1a1aa";
            const textColor = free ? "#14532d" : "#71717a";

            return (
              <g
                key={table.table_id}
                onClick={() => onSelectTable(table.table_id)}
                style={{
                  cursor: "pointer",
                  opacity: dimmed ? 0.32 : 1,
                  transition: "opacity 0.2s",
                }}
              >
                {/* Desk surface */}
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="12"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? "3.5" : "2"}
                />

                {/* Top-down Chair silhouette */}
                <rect
                  x={x + w / 2 - 22}
                  y={y + h + 6}
                  width="44"
                  height="16"
                  rx="6"
                  fill={free ? "#bbf7d0" : "#e4e4e7"}
                  stroke={free ? "#4ade80" : "#d4d4d8"}
                />

                {/* Desk Name */}
                <text
                  x={x + w / 2}
                  y={y + 27}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="700"
                  fill={textColor}
                >
                  {table.label}
                </text>

                {/* Status Pill */}
                <rect
                  x={x + w / 2 - 42}
                  y={y + 37}
                  width="84"
                  height="20"
                  rx="10"
                  fill={badgeFill}
                />
                <text
                  x={x + w / 2}
                  y={y + 51}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#ffffff"
                >
                  {free ? "Müsait" : "Dolu"}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {selectedTable && selectedFree && (
        <div className="rounded-xl bg-[#eefbf1] border border-[#bfe8c8] px-4 py-2.5 text-xs text-[#177f2f] flex items-center justify-between">
          <span>
            <strong>{selectedTable.label}</strong> için giriş kapısından en kısa yürüyüş rotası
            haritada gösterildi.
          </span>
          <span className="font-mono font-semibold">{selectedTable.table_id}</span>
        </div>
      )}
    </div>
  );
}
