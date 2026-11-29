import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Sparkles, X } from "lucide-react";
import type { VisionStatusInfo } from "../types/simulation";

interface ApiKeyModalProps {
  open: boolean;
  visionStatus: VisionStatusInfo | undefined;
  onClose: () => void;
  onSaveKey: (apiKey: string, model: string) => Promise<void>;
}

const MODEL_OPTIONS = [
  { id: "gemini-3.5-flash-lite", label: "gemini-3.5-flash-lite (Önerilen)" },
  { id: "gemini-2.5-flash-lite", label: "gemini-2.5-flash-lite" },
  { id: "gemini-2.5-flash", label: "gemini-2.5-flash" },
];

export function ApiKeyModal({
  open,
  visionStatus,
  onClose,
  onSaveKey,
}: ApiKeyModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(visionStatus?.gemini_model || "gemini-3.5-flash-lite");
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKey.trim().length < 8) {
      setError("Lütfen geçerli bir Google Gemini API anahtarı girin.");
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await onSaveKey(apiKey.trim(), model);
      setFeedback("Gemini API anahtarı aktifleştirildi! Artık tüm taramalar canlı çalışıyor.");
      setApiKey("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "API anahtarı kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#e5e5e5] p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bankist-gradient-green flex items-center justify-center text-white">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#333333]">
                Gemini AI API Anahtarı Ayarla
              </h2>
              <p className="text-xs text-[#777777]">
                Projeyi deneyen herkes kendi Google AI Studio anahtarını buradan girebilir.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#f3f3f3] text-[#666666] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Status Pill */}
        <div className="rounded-xl bg-[#f7f7f7] border border-[#e8e8e8] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                visionStatus?.gemini_configured ? "bg-[#2bb74c]" : "bg-[#ffcb03]"
              }`}
            />
            <span className="font-medium text-[#333333]">
              {visionStatus?.gemini_configured
                ? `Aktif Anahtar: ${visionStatus.api_key_masked || "Tanımlı"}`
                : "Henüz API anahtarı girilmedi (Fallback aktif)"}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#666666]">
            {visionStatus?.gemini_model}
          </span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#444444]">
              Google Gemini API Anahtarı
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIza... veya AQ..."
                className="w-full rounded-xl border border-[#d4d4d8] bg-white px-4 py-2.5 pr-10 text-sm font-mono text-[#222222] focus:outline-none focus:border-[#2bb74c]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#333333] cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-[#888888]">
              Ücretsiz anahtar almak için{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#177f2f] font-medium hover:underline"
              >
                aistudio.google.com/apikey ↗
              </a>{" "}
              adresini kullanabilirsiniz.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#444444]">
              Vision Modeli
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-xl border border-[#d4d4d8] bg-white px-3.5 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#2bb74c]"
            >
              {MODEL_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="text-xs rounded-xl bg-[#fff1f2] border border-[#fecdd3] text-[#be123c] px-3.5 py-2.5">
              {error}
            </div>
          )}

          {feedback && (
            <div className="text-xs rounded-xl bg-[#eefbf1] border border-[#bfe8c8] text-[#177f2f] px-3.5 py-2.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {feedback}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-xs font-medium text-[#555555] hover:bg-[#f3f3f3] cursor-pointer"
            >
              Kapat
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bankist-gradient-green text-white text-xs font-semibold shadow-sm hover:opacity-95 transition cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {saving ? "Kaydediliyor..." : "Kaydet ve Aktifleştir"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
