import { GraduationCap, KeyRound, Shield } from "lucide-react";
import type { VisionStatusInfo } from "../types/simulation";

export type UserRoleView = "student" | "admin";

interface HeaderBarProps {
  role: UserRoleView;
  onRoleChange: (role: UserRoleView) => void;
  wsConnected: boolean;
  visionStatus: VisionStatusInfo | undefined;
  onOpenApiModal: () => void;
}

export function HeaderBar({
  role,
  onRoleChange,
  wsConnected,
  visionStatus,
  onOpenApiModal,
}: HeaderBarProps) {
  const apiReady = Boolean(visionStatus?.gemini_configured);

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

        {/* Role Switcher Pill (Student vs Admin Panel) */}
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
          </button>
        </div>

        {/* Right Controls: Gemini API Key Button + Live Status */}
        <div className="flex items-center gap-2.5">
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
