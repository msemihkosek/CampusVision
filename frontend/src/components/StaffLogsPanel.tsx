import { ClipboardCheck, Clock, Database } from "lucide-react";
import type { StaffActionLog } from "../types/simulation";

interface StaffLogsPanelProps {
  logs: StaffActionLog[];
}

export function StaffLogsPanel({ logs }: StaffLogsPanelProps) {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-emerald-400" />
          Görevli İşlem Geçmişi
        </h2>
        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
          <Database className="w-3 h-3 text-emerald-400" />
          SQLite ({logs.length} kayıt)
        </span>
      </div>

      {logs.length === 0 ? (
        <div className="text-xs text-slate-500 bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 text-center">
          Henüz görevli aksiyonu yok. Mavi uyarı yanan bir masada{" "}
          <span className="text-sky-300 font-medium">
            &ldquo;Eşyaları Kaldırdım (Masayı Sıfırla)&rdquo;
          </span>{" "}
          butonuna bastığınızda kayıt anında SQLite&rsquo;a işlenir.
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {logs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl bg-slate-950/90 border border-slate-800 p-2.5 flex items-start justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sky-300">{log.table_id}</span>
                  <span className="text-emerald-300 font-medium">{log.action_label}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Sahipsiz süre: {Math.round(log.unattended_minutes)} dk</span>
                  <span>·</span>
                  <span>Eşyalar: {log.detected_items.join(", ") || "-"}</span>
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                <Clock className="w-3 h-3" />
                {log.sim_time}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
