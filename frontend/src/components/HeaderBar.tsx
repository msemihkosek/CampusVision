import { useState } from "react";
import {
  Bell,
  GraduationCap,
  KeyRound,
  Navigation,
  Shield,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { TableState, VisionStatusInfo } from "../types/simulation";

export type UserRoleView = "student" | "admin";

interface HeaderBarProps {
  role: UserRoleView;
  onRoleChange: (role: UserRoleView) => void;
  wsConnected: boolean;
  visionStatus: VisionStatusInfo | undefined;
  blueTables: TableState[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenApiModal: () => void;
  onShowAlertRoute: (tableId: string) => void;
}

export function HeaderBar({
  role,
  onRoleChange,
  wsConnected,
  visionStatus,
  blueTables,
  soundEnabled,
  onToggleSound,
  onOpenApiModal,
  onShowAlertRoute,
}: HeaderBarProps) {
  const [bellOpen, setBellOpen] = useState(false);
  const apiReady = Boolean(visionStatus?.gemini_configured);
  const blueCount = blueTables.length;

  return (
    <header className="bg-[#f3f3f3]/95 backdrop-blur border-b border-[#e2e2e2] sticky top-0 z-30">
      <div className="max-w-[1680px] mx-auto px-6 xl:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Clean Brand: CampusVision */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bankist-gradient-green flex items-center justify-center text-white font-bold text-lg shadow-sm">
            C
          </div>
          <div>
            <div className="text-lg font-semibold text-[#333333] tracking-tight leading-tight">
              Campus<span className="text-[#177f2f]">Vision</span>
            </div>
            <div className="text-xs text-[#777777]">
              Merkez Kütüphane · Akıllı Doluluk Platformu
            </div>
          </div>
        </div>

        {/* Role Switcher Pill (Student vs Admin Panel with live Blue Alert badge) */}
        <div
          className="inline-flex items-center p-1 rounded-full bg-white border border-[#e2e2e2] shadow-xs"
          role="tablist"
          aria-label="Görünüm Seçici"
        >
          <button
            type="button"
            onClick={() => onRoleChange("student")}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
              role === "student"
                ? "bankist-gradient-green text-white shadow-sm"
                : "text-[#555555] hover:text-[#222222]"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Öğrenci Görünümü
          </button>

          <button
            type="button"
            onClick={() => onRoleChange("admin")}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
              role === "admin"
                ? "bg-[#222222] text-white shadow-sm"
                : "text-[#555555] hover:text-[#222222]"
            }`}
          >
            <Shield className="w-4 h-4" />
            Yönetim Paneli
            {blueCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#2563eb] text-white text-[11px] font-bold">
                {blueCount}
              </span>
            )}
          </button>
        </div>

        {/* Right Controls: Notification Bell (Admin) + API Key + Live Status */}
        <div className="flex items-center gap-2.5 relative">
          {/* Staff Notification Bell */}
          {role === "admin" && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((v) => !v)}
                className={`relative inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-full border transition cursor-pointer shadow-xs ${
                  blueCount > 0
                    ? "bg-[#eff6ff] text-[#1d4ed8] border-[#93c5fd] hover:bg-[#dbeafe]"
                    : "bg-white text-[#555555] border-[#dcdcdc] hover:bg-[#fafafa]"
                }`}
                title="Mavi Masa Görevli Bildirimleri"
              >
                <Bell className={`w-4 h-4 ${blueCount > 0 ? "animate-bounce" : ""}`} />
                <span className="hidden sm:inline">Bildirimler</span>
                {blueCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#2563eb] text-white text-[10px] font-bold leading-none">
                    {blueCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-[#e5e5e5] p-4 space-y-3 z-50">
                  <div className="flex items-center justify-between border-b border-[#efefef] pb-2.5">
                    <span className="text-xs font-semibold text-[#333333]">
                      Görevli Mavi Uyarı Bildirimleri ({blueCount})
                    </span>
                    <button
                      type="button"
                      onClick={onToggleSound}
                      className="inline-flex items-center gap-1 text-[11px] text-[#666666] hover:text-[#222222] cursor-pointer"
                    >
                      {soundEnabled ? (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-[#2bb74c]" /> Ses Açık
                        </>
                      ) : (
                        <>
                          <VolumeX className="w-3.5 h-3.5" /> Sessiz
                        </>
                      )}
                    </button>
                  </div>

                  {blueCount === 0 ? (
                    <p className="text-xs text-[#777777] py-3 text-center">
                      Şu an aktif Mavi masa uyarısı bulunmuyor.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {blueTables.map((t) => (
                        <div
                          key={t.table_id}
                          className="rounded-xl bg-[#eff6ff] border border-[#bfdbfe] p-2.5 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#1e3a8a]">
                              {t.label} ({t.table_id})
                            </div>
                            <div className="text-[11px] text-[#3b82f6]">
                              {Math.round(t.unattended_minutes)} dk ·{" "}
                              {t.vision.items.slice(0, 2).join(", ") || "Eşya"}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onShowAlertRoute(t.table_id);
                              setBellOpen(false);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[11px] font-semibold cursor-pointer shrink-0"
                          >
                            <Navigation className="w-3 h-3" />
                            Yol
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenApiModal}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#333333] bg-white hover:bg-[#fafafa] px-3.5 py-2 rounded-full border border-[#dcdcdc] transition cursor-pointer shadow-xs"
            title="Kendi Google Gemini API anahtarınızı girerek yapay zekâyı aktifleştirin"
          >
            <KeyRound className={`w-3.5 h-3.5 ${apiReady ? "text-[#2bb74c]" : "text-[#d97706]"}`} />
            <span>API Anahtarı</span>
            <span
              className={`w-2 h-2 rounded-full ${
                apiReady ? "bg-[#2bb74c]" : "bg-[#ffcb03]"
              }`}
            />
          </button>

          <div className="flex items-center gap-2 text-xs font-medium text-[#555555] bg-white px-3.5 py-2 rounded-full border border-[#e2e2e2]">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                wsConnected ? "bg-[#2bb74c]" : "bg-[#ffcb03]"
              }`}
            />
            {wsConnected ? "Canlı" : "Bağlanıyor..."}
          </div>
        </div>
      </div>
    </header>
  );
}
