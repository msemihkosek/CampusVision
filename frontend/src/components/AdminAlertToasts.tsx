import { BellRing, Navigation, Volume2, VolumeX, X } from "lucide-react";

export interface StaffToastAlert {
  id: string;
  tableId: string;
  label: string;
  unattendedMinutes: number;
  items: string[];
  simTime: string;
}

interface AdminAlertToastsProps {
  toasts: StaffToastAlert[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onDismiss: (id: string) => void;
  onShowRoute: (tableId: string) => void;
}

export function playAlertChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.34);
  } catch {
    // ignore browser autoplay restrictions
  }
}

export function AdminAlertToasts({
  toasts,
  soundEnabled,
  onToggleSound,
  onDismiss,
  onShowRoute,
}: AdminAlertToastsProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-6 z-40 w-[360px] max-w-[calc(100vw-2rem)] space-y-2.5 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bankist-gradient-blue text-white rounded-2xl p-4 shadow-xl border border-white/25 space-y-2.5 animate-in fade-in slide-in-from-right-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white/90">
                  Yeni Mavi Uyarı · {toast.simTime}
                </div>
                <div className="text-sm font-semibold">
                  {toast.label} ({toast.tableId})
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleSound}
                className="p-1 rounded-full hover:bg-white/20 text-white/90 cursor-pointer"
                title={soundEnabled ? "Bildirim Sesini Kapat" : "Bildirim Sesini Aç"}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="p-1 rounded-full hover:bg-white/20 text-white/90 cursor-pointer"
                title="Bildirimi Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-xs text-white/90 leading-relaxed">
            <strong>{Math.round(toast.unattendedMinutes)} dk</strong> sahipsiz kaldı ·{" "}
            {toast.items.slice(0, 3).join(", ") || "Eşya bırakılmış"}
          </p>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                onShowRoute(toast.tableId);
                onDismiss(toast.id);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full bg-white text-[#1d4ed8] text-xs font-semibold shadow-xs hover:bg-[#f0f7ff] transition cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              Yolu Göster (3D)
            </button>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="py-1.5 px-3 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-medium transition cursor-pointer"
            >
              Tamam
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
