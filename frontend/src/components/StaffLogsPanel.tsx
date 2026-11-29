import { ClipboardCheck, Clock, Database } from "lucide-react";
import type { StaffActionLog } from "../types/simulation";

interface StaffLogsPanelProps {
  logs: StaffActionLog[];
}

export function StaffLogsPanel({ logs }: StaffLogsPanelProps) {
  return (
    <div className="bankist-card overflow-hidden">
      <div className="px-6 py-4 border-b border-[#efefef] flex items-center justify-between bg-white">
        <div className="flex items-center gap-2.5">
          <ClipboardCheck className="w-5 h-5 text-[#2bb74c]" />
          <h2 className="text-base font-semibold text-[#333333]">
            Görevli İşlem Geçmişi
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#666666] bg-[#f3f3f3] px-3 py-1 rounded-full">
          <Database className="w-3.5 h-3.5 text-[#2bb74c]" />
          SQLite ({logs.length} kayıt)
        </span>
      </div>

      {logs.length === 0 ? (
        <div className="p-10 text-center text-sm text-[#777777]">
          Henüz görevli müdahale kaydı yok. Mavi uyarı yanan bir masada{" "}
          <strong>&ldquo;Eşyaları Kaldırdım&rdquo;</strong> butonuna bastığınızda kayıt
          burada listelenir.
        </div>
      ) : (
        <div className="divide-y divide-[#efefef]">
          {logs.map((log) => (
            <div
              key={log.id}
              className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#fafafa] transition"
            >
              <div className="flex items-center gap-4">
                <span className="bankist-gradient-green text-white text-xs font-semibold px-3 py-1 rounded-full">
                  {log.table_id}
                </span>
                <div>
                  <div className="text-sm font-medium text-[#333333]">
                    {log.action_label}
                  </div>
                  <div className="text-xs text-[#777777]">
                    Sahipsiz süre: <strong>{Math.round(log.unattended_minutes)} dk</strong> ·
                    Eşyalar: {log.detected_items.join(", ") || "-"}
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#555555] bg-[#f3f3f3] px-3 py-1 rounded-full">
                <Clock className="w-3.5 h-3.5" />
                {log.sim_time}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
