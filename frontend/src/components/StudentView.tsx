import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FastForward,
  Gauge,
  LayoutGrid,
  Lock,
  Map,
  MapPin,
  Pause,
  Play,
  Plug,
  VolumeX,
} from "lucide-react";
import type { ClockState, TableState, ZoneStats } from "../types/simulation";
import { StudentFloorPlan } from "./StudentFloorPlan";

interface StudentViewProps {
  stats: ZoneStats;
  tables: TableState[];
  clock: ClockState;
  busy: boolean;
  onTogglePause: () => void;
  onSpeedChange: (minsPerSec: number) => void;
  onAdvance: (minutes: number) => void;
  onThresholdChange: (threshold: number) => void;
}

const SPEED_OPTIONS = [1, 5, 10, 30] as const;
const DENSITY_PRESETS = [50, 60, 75] as const;

export function StudentView({
  stats,
  tables,
  clock,
  busy,
  onTogglePause,
  onSpeedChange,
  onAdvance,
  onThresholdChange,
}: StudentViewProps) {
  const [viewMode, setViewMode] = useState<"map" | "cards">("map");
  const [filterMode, setFilterMode] = useState<"all" | "available">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const availableCount = stats.green_count;
  const totalCount = stats.total_tables;
  const occPct = Math.round(stats.occupancy_ratio * 100);
  const thresholdPct = Math.round(stats.occupancy_threshold * 100);
  const isCrowded = occPct > thresholdPct;

  const visibleTables = useMemo(() => {
    if (filterMode === "available") {
      return tables.filter((t) => t.status === "GREEN");
    }
    return tables;
  }, [tables, filterMode]);

  const selectedTable = useMemo(
    () => tables.find((t) => t.table_id === selectedId) ?? null,
    [tables, selectedId]
  );

  // Student privacy rule: BOTH RED and BLUE look identical (Gray / Unavailable).
  // No cameras, no radars, no unattended timers, no item lists.
  const isAvailable = (t: TableState) => t.status === "GREEN";

  return (
    <div className="max-w-[1680px] mx-auto px-6 xl:px-10 py-6 space-y-6">
      {/* Bankist "Balance" Hero Summary */}
      <section className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#e2e2e2]">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#177f2f]">
            Canlı Kütüphane Durumu · Saat {clock.formatted_time}
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#333333] mt-1 tracking-tight">
            Bugün kütüphanede{" "}
            <span className="bankist-highlight">
              {availableCount > 0 ? "yerin hazır" : "yoğunluk yüksek"}
            </span>
          </h1>
          <p className="text-sm text-[#666666] mt-2">
            Yola çıkmadan tavandan kütüphane krokisinde boş masaları gör; vize haftasında boşuna zaman kaybetme.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-xs font-medium text-[#777777] uppercase tracking-wider">
            Anlık Müsait Masa
          </div>
          <div className="text-4xl sm:text-5xl font-semibold text-[#177f2f] tracking-tight mt-0.5">
            {availableCount}{" "}
            <span className="text-xl font-normal text-[#888888]">/ {totalCount}</span>
          </div>
        </div>
      </section>

      {/* Compact Bankist Simulation & Time Speed Strip for Student Testing */}
      <section className="bankist-card px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onTogglePause}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold shadow-xs transition cursor-pointer ${
              clock.paused
                ? "bankist-gradient-green text-white hover:opacity-95"
                : "bankist-gradient-red text-white hover:opacity-95"
            }`}
          >
            {clock.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {clock.paused ? "Simülasyonu Başlat" : "Duraklat"}
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f3f3f3] text-xs font-mono font-semibold text-[#333333]">
            <Clock className="w-3.5 h-3.5 text-[#2bb74c]" />
            {clock.formatted_time}
          </div>

          <span className="text-xs text-[#777777] hidden md:inline">
            {clock.paused
              ? "Başlat'a basarak gün içi doluluk değişimini canlı izleyebilirsiniz."
              : "Öğrenciler kütüphaneye girip çıkıyor..."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Density Threshold Selector (%50 / %60 / %75) */}
          <div className="inline-flex items-center gap-1 bg-[#f3f3f3] p-1 rounded-full border border-[#e5e5e5]">
            <span className="px-2 text-[11px] font-medium text-[#666666]">
              Yoğunluk Eşiği:
            </span>
            {DENSITY_PRESETS.map((pct) => (
              <button
                key={pct}
                type="button"
                disabled={busy}
                onClick={() => onThresholdChange(pct / 100)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold transition cursor-pointer ${
                  thresholdPct === pct
                    ? isCrowded
                      ? "bankist-gradient-red text-white shadow-xs"
                      : "bg-[#2bb74c] text-white shadow-xs"
                    : "text-[#555555] hover:text-[#222222]"
                }`}
              >
                %{pct}
              </button>
            ))}
          </div>

          {/* Speed Selector: 1x, 5x, 10x, 30x */}
          <div className="inline-flex items-center gap-1 bg-[#f3f3f3] p-1 rounded-full border border-[#e5e5e5]">
            <span className="inline-flex items-center gap-1 px-2 text-[11px] font-medium text-[#666666]">
              <Gauge className="w-3.5 h-3.5 text-[#2bb74c]" />
              Hız:
            </span>
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                type="button"
                disabled={busy}
                onClick={() => onSpeedChange(spd)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold transition cursor-pointer ${
                  clock.minutes_per_second === spd
                    ? "bg-[#333333] text-white shadow-xs"
                    : "text-[#555555] hover:text-[#222222]"
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Quick Forward Steps */}
          <div className="inline-flex items-center gap-1.5">
            {[15, 60].map((m) => (
              <button
                key={m}
                type="button"
                disabled={busy}
                onClick={() => onAdvance(m)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#fff8dc] hover:bg-[#ffefad] border border-[#f5d042] text-[#5c4500] text-xs font-semibold transition cursor-pointer"
              >
                <FastForward className="w-3 h-3" />+{m} dk
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Wide Desktop 12-Column Bankist Layout (8 cols Left Map/Grid + 4 cols Right Info) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* Left: Top-Down Floor Map OR Cards (Radar-Free, Green = Available, Gray = Unavailable) */}
        <section className="xl:col-span-8 bankist-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#333333]">
                1. Kat Çalışma Salonu — Tavandan Bakış
              </h2>
              <p className="text-xs text-[#777777]">
                Yeşil masaya tıklayarak giriş kapısından yerini görebilirsin; gri masalar şu an doludur.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* View Switch: Top-Down Map vs Cards */}
              <div className="inline-flex p-1 rounded-full bg-[#f3f3f3] border border-[#e6e6e6]">
                <button
                  type="button"
                  onClick={() => setViewMode("map")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                    viewMode === "map"
                      ? "bg-[#333333] text-white shadow-xs"
                      : "text-[#666666] hover:text-[#333333]"
                  }`}
                >
                  <Map className="w-3.5 h-3.5" />
                  Tavandan Harita
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                    viewMode === "cards"
                      ? "bg-[#333333] text-white shadow-xs"
                      : "text-[#666666] hover:text-[#333333]"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Masa Kartları
                </button>
              </div>

              {/* Filter: All vs Only Available */}
              <div className="inline-flex p-1 rounded-full bg-[#f3f3f3] border border-[#e6e6e6]">
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                    filterMode === "all"
                      ? "bg-white text-[#333333] shadow-xs"
                      : "text-[#666666] hover:text-[#333333]"
                  }`}
                >
                  Tümü ({totalCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("available")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                    filterMode === "available"
                      ? "bg-[#2bb74c] text-white shadow-xs"
                      : "text-[#666666] hover:text-[#333333]"
                  }`}
                >
                  Sadece Müsait ({availableCount})
                </button>
              </div>
            </div>
          </div>

          {viewMode === "map" ? (
            <StudentFloorPlan
              tables={tables}
              selectedId={selectedId}
              onlyAvailable={filterMode === "available"}
              onSelectTable={setSelectedId}
            />
          ) : visibleTables.length === 0 ? (
            <div className="rounded-2xl bg-[#f7f7f7] border border-[#e5e5e5] p-10 text-center space-y-2">
              <p className="text-base font-semibold text-[#444444]">
                Şu an tüm masalar dolu görünüyor
              </p>
              <p className="text-xs text-[#777777]">
                Masalardan biri boşaldığında ekran otomatik olarak yeşile dönecektir.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {visibleTables.map((table) => {
                const free = isAvailable(table);
                const selected = selectedId === table.table_id;

                return (
                  <button
                    key={table.table_id}
                    type="button"
                    onClick={() => setSelectedId(table.table_id)}
                    className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between min-h-[108px] ${
                      free
                        ? selected
                          ? "bg-[#eefbf1] border-[#2bb74c] ring-2 ring-[#2bb74c]/30 shadow-sm"
                          : "bg-[#f3fcf5] border-[#bfe8c8] hover:border-[#2bb74c]"
                        : selected
                        ? "bg-[#efefef] border-[#999999] ring-2 ring-[#999999]/25"
                        : "bg-[#f4f4f5] border-[#e4e4e7] text-[#888888] hover:border-[#d4d4d8]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className={`text-sm font-semibold ${
                          free ? "text-[#175e29]" : "text-[#6b7280]"
                        }`}
                      >
                        {table.label}
                      </span>
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 ${
                          free ? "bg-[#2bb74c]" : "bg-[#b4b7be]"
                        }`}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 w-full">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          free
                            ? "bg-[#2bb74c] text-white"
                            : "bg-[#e4e4e7] text-[#6b7280]"
                        }`}
                      >
                        {free ? "Müsait" : "Müsait Değil"}
                      </span>

                      <span className="text-[11px] text-[#888888] font-mono">
                        {table.table_id}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Clean legend */}
          <div className="pt-3 border-t border-[#efefef] flex flex-wrap items-center justify-between gap-3 text-xs text-[#666666]">
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#2bb74c]" />
                <strong>Yeşil:</strong> Müsait (Oturulabilir)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#b4b7be]" />
                <strong>Gri:</strong> Müsait Değil
              </span>
            </div>
            <span>Genel Doluluk: %{occPct}</span>
          </div>
        </section>

        {/* Right: Bankist Gradient Info Cards (No Camera, No Technical Clutter) */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Card 1: Bankist Recommendation Card — turns Red/Amber when > selected threshold ("Yoğun") */}
          <div
            className={`${
              isCrowded ? "bankist-gradient-red" : "bankist-gradient-green"
            } rounded-2xl p-6 text-white shadow-sm space-y-4 transition-all`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
                {isCrowded ? `YOĞUN (%${occPct} > %${thresholdPct})` : `RAHAT (%${occPct} ≤ %${thresholdPct})`}
              </span>
              <span className="text-xs font-mono opacity-90">{clock.formatted_time}</span>
            </div>

            <h3 className="text-2xl font-semibold leading-snug">
              {availableCount === 0
                ? "Kütüphane tamamen dolu"
                : isCrowded
                ? `Kütüphane yoğun — ${availableCount} boş masa kaldı`
                : "Şu an rahatça yer bulabilirsin"}
            </h3>

            <p className="text-sm text-white/90 leading-relaxed">
              {availableCount === 0
                ? "Şu an tüm masalar dolu. Kısa süre içinde boşalan masalar bu ekranda otomatik olarak yeşile dönecektir."
                : isCrowded
                ? `Doluluk oranı seçili %${thresholdPct} sınırını geçti (%${occPct}). Yine de ${availableCount} boş masadan birini haritadan seçebilirsin.`
                : `1. Kat Çalışma Salonu'nda şu an ${availableCount} adet müsait masa bulunuyor. Tavandan haritada yeşil bir masaya tıklayıp yerini görebilirsin.`}
            </p>

            {/* Clean occupancy progress bar with threshold marker */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs font-medium text-white/90">
                <span>Salon Doluluk Oranı (Eşik: %{thresholdPct})</span>
                <span>%{occPct}</span>
              </div>
              <div className="relative h-2.5 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-300"
                  style={{ width: `${occPct}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#333333]/80"
                  style={{ left: `${thresholdPct}%` }}
                  title={`Yoğunluk Eşiği: %${thresholdPct}`}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Selected Desk Details (Zero Camera Info) */}
          <div className="bankist-card p-6 space-y-3">
            <h3 className="text-base font-semibold text-[#333333] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#2bb74c]" />
              {selectedTable ? `${selectedTable.label} Bilgisi` : "Masa Detayı"}
            </h3>

            {!selectedTable ? (
              <p className="text-sm text-[#777777] leading-relaxed">
                Soldaki tavandan krokiden bir masaya tıklayarak yerini ve özelliklerini görebilirsin.
              </p>
            ) : isAvailable(selectedTable) ? (
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#177f2f] bg-[#eefbf1] px-3 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Bu masa şu an müsait · Haritada yol çizildi
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs text-[#555555]">
                  <div className="rounded-xl bg-[#f7f7f7] p-3 flex items-center gap-2">
                    <VolumeX className="w-4 h-4 text-[#2bb74c]" />
                    Sessiz Çalışma Alanı
                  </div>
                  <div className="rounded-xl bg-[#f7f7f7] p-3 flex items-center gap-2">
                    <Plug className="w-4 h-4 text-[#2bb74c]" />
                    Priz Mevcut
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#f4f4f5] p-4 text-sm text-[#555555] leading-relaxed">
                <strong>{selectedTable.label}</strong> şu an <strong>müsait değil</strong>.
                Lütfen haritadaki yeşil renkli masalardan birini seçin.
              </div>
            )}
          </div>

          {/* Card 3: Privacy Assurance */}
          <div className="bankist-card p-5 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-full bg-[#f3f3f3] flex items-center justify-center shrink-0 text-[#555555]">
              <Lock className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-[#333333]">
                Gizlilik &amp; KVKK Güvencesi
              </h4>
              <p className="text-xs text-[#777777] leading-relaxed">
                Öğrenci arayüzünde kamera görüntülerine erişim yoktur. Sistem yalnızca anonim
                olarak masanın müsait olup olmadığını paylaşır.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
