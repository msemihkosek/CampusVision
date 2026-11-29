import { useState } from "react";
import { Cpu, ShieldCheck, Layers } from "lucide-react";

const TABS = [
  {
    id: 0,
    label: "01 · 3 Renkli Durum Makinesi",
    btnClass: "bg-[#2bb74c] text-white",
    iconBg: "bg-[#eefbf1] text-[#177f2f]",
    icon: Layers,
    title: "Yeşil, Kırmızı ve Mavi ile Adil Masa Yönetimi",
    body: "Yeşil masa tamamen boştur ve öğrenci ekranında anında müsait görünür. Kırmızı masa aktif öğrenci veya henüz 60 dakikası dolmamış eşyayı gösterir. Yalnızca öğrenci yok + eşya var + 60 dakika doldu + genel doluluk %70 üstündeyse Mavi görevli uyarısı üretilir.",
  },
  {
    id: 1,
    label: "02 · Gemini Vision & KVKK",
    btnClass: "bg-[#ffcb03] text-[#333333]",
    iconBg: "bg-[#fff8dc] text-[#b45309]",
    icon: ShieldCheck,
    title: "Yüz Tanıma Yok, Görüntü Kaydı Yok",
    body: "Kamera kareleri diske kaydedilmeden Gemini 3.5 Flash-Lite ile analiz edilip sadece kişi varlığı ve eşya listesi JSON olarak alınır. Öğrenci ekranına kamera görüntüsü asla açılmaz; öğrenciler yalnızca masanın Yeşil (müsait) veya Gri (müsait değil) durumunu görür.",
  },
  {
    id: 2,
    label: "03 · Yerel 0 Maliyet & Ölçek",
    btnClass: "bg-[#ff585f] text-white",
    iconBg: "bg-[#fff1f2] text-[#be123c]",
    icon: Cpu,
    title: "Mevcut CCTV + Yerel Modellerle 0 ₺ Maliyet",
    body: "SHA-256 SQLite önbelleği gereksiz API çağrılarını sıfırlar; Adapter Pattern mimarisi sayesinde üretimde yerel YOLOv8n modeliyle tamamen internetsiz ve 0 maliyetle çalışır. ZoneConfig ile Yemekhane ve diğer kampüs alanlarına kolayca genişler.",
  },
] as const;

export function BankistInfoSection() {
  const [active, setActive] = useState(0);
  const current = TABS[active];
  const Icon = current.icon;

  return (
    <div className="bankist-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap justify-center gap-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
              active === t.id
                ? `${t.btnClass} -translate-y-0.5 shadow-sm`
                : "bg-[#f3f3f3] text-[#555555] hover:text-[#222222]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-start gap-5 pt-2">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${current.iconBg}`}
        >
          <Icon className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-[#333333]">{current.title}</h3>
          <p className="text-sm text-[#666666] leading-relaxed">{current.body}</p>
        </div>
      </div>
    </div>
  );
}
