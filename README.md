# CampusVision — AI Destekli Akıllı Kütüphane Doluluk & Masa İşgali Takip Sistemi

**CampusVision**, üniversite kütüphanelerinde vize/final dönemlerinde yaşanan *"boşuna gelip zaman kaybetme"* ve *"eşya bırakıp saatlerce gelmeme (hayalet masa işgali)"* sorunlarını mevcut CCTV kameraları ve yapay zekâ görüntü işleme ile çözen çift rollü gerçek zamanlı bir web simülasyonu platformudur.

---

## Temel Özellikler

### 1. İki Ayrı Kullanıcı Rolü (Tek Tıkla Geçiş)
- **🎓 Öğrenci Görünümü (Kamerasız & Radarsız · Privacy-First):**
  - **Tavandan Kuş Bakışı Kütüphane Kat Planı:** Kitaplıklar, pencere kenarı, koridorlar, giriş kapısı ve 12 masayı mimari krokide gösterir.
  - **Sadece 2 Renk:** Müsait masalar **Yeşil (`Müsait`)**, hem dolu hem sahipsiz (`RED` ve `BLUE`) masalar gizlilik için **Gri (`Müsait Değil`)** görünür. Yeşil bir masaya tıklandığında giriş kapısından o masaya yürüyüş rotası çizilir.
  - **Simülasyon & Yoğunluk Eşiği Testi:** `Simülasyonu Başlat / Duraklat`, `1x / 5x / 10x / 30x` hız seçici, `+15 dk / +60 dk` ve `%50 / %60 / %75` yoğunluk eşiği (`YOĞUN` / `RAHAT` göstergesi).
- **🛡️ Yönetim Paneli (3D Simülasyon, AI Denetimi & Görevli Müdahalesi):**
  - **Three.js Canlı 3D Kütüphane & Görevli İstasyonu:** Yürüyen/oturan 3D öğrenciler, tespit edilen nesnelere göre değişen 3D masa eşyaları (laptop, kitap, defter, matara, kupa, kulaklık, kalemlik, sırt çantası), açılıp kapanabilen 4 tavan CCTV tarama konisi ve sağ-ön köşede fiziksel **Görevli Danışma İstasyonu**.
  - **En Kısa Yol Navigasyonu (`Yolu Göster`):** Görevli istasyonundan sorunlu/seçili masaya koridorlar üzerinden en kısa yolu (`metre` ve tahmini `sn`) 3D zeminde animasyonlu rota olarak çizer.
  - **Canlı Mavi Uyarı Bildirimleri:** Herhangi bir masa Maviye düştüğünde sağ üstte **Toast Bildirimi** (ses aç/kapa ve tek tıkla 3D rota), sekme rozeti ve açılır **Bildirim Çanı** tetiklenir.
  - **Görevli Müdahalesi & SQLite Logları:** Mavi masada **"Eşyaları Kaldırdım (Masayı Sıfırla)"** aksiyonu masayı boş kareye çeker, **Yeşil** yapar ve aksiyonu kalıcı olarak **SQLite** (`staff_action_logs`) tablosuna kaydeder.

### 2. 3 Renkli Durum Makinesi (`ZoneConfig` — 12 Masa)
- 🟢 **Yeşil (`GREEN`):** Öğrenci YOK ve eşya YOK (`sayaç = 0`).
- 🔴 **Kırmızı (`RED`):** Öğrenci VAR (`sayaç = 0`) **veya** öğrenci YOK + eşya VAR ancak (`sayaç < 60 dk` veya `genel doluluk < eşik`).
- 🔵 **Mavi (`BLUE`):** Öğrenci YOK + eşya VAR + `sayaç >= 60 dk` **VE** `genel doluluk >= eşik (varsayılan %70)` → Görevli uyarısı üretilir. *(Öğrenci geri dönerse sayaç sıfırlanır ve masa tekrar aktif Kırmızı olur.)*

### 3. Kota Korumalı Yapay Zekâ Mimarisi & KVKK
- **Multimodal Vision :** `google-genai` SDK + **Structured Output** ile `person_detected`, `items`, Türkçe `scene_summary` ve `0–1000` normalize `box_2d` koordinatları üretilir; kamera görüntüsü üstüne responsive SVG kutuları çizilir.
- **Arayüzden Canlı API Anahtarı Girme:** Üst bardaki **`API Anahtarı`** butonuyla `.env` düzenlemeden kendi Google AI Studio anahtarınızı girip modeli seçebilirsiniz (`POST /api/vision/api-key`, arayüzde maskelenir).
- **SHA-256 SQLite Önbelleği (`vision_cache`):** Event-driven tetikleme + içerik bazlı SHA-256 cache sayesinde aynı kare tekrar geldiğinde `0` API çağrısıyla `<2 ms`'de yanıt döner.
- **Adapter Pattern Fallback (`VisionAnalyzer`):** İnternet veya kota sorununda `Gemini` → `Cache-Only` / opsiyonel yerel `YOLOv8n` moduna kesintisiz geçer.

---

## Teknoloji Yığını

| Katman | Teknolojiler |
|---|---|
| **Backend** | Python 3.11+, FastAPI, Uvicorn, WebSocket (`/ws`), Pydantic, SQLite (`sqlite3`) |
| **Yapay Zekâ** | `google-genai` (`gemini-3.5-flash-lite`), Adapter Pattern (`YOLOv8n` / `Cache-Only Fallback`), SHA-256 Cache |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, Three.js (`OrbitControls`), Lucide Icons |
| **Test & Sunum** | Pytest, Vitest/TSC, offline HTML5 sunum (`presentation/index.html`) |

---

## Proje Klasör Yapısı

```text
kampus/
├── backend/
│   ├── .env.example              # GEMINI_API_KEY, GEMINI_MODEL, AI_MODE şablonu
│   ├── requirements.txt
│   ├── datasets/library/         # KVKK uyumlu CCTV kareleri (empty / occupied / items_only)
│   ├── scripts/prepare_dataset.py
│   ├── app/
│   │   ├── main.py               # FastAPI girişi, CORS, /frames static mount
│   │   ├── config.py             # ZoneConfig (alan kuralları ve eşikler)
│   │   ├── models.py             # Pydantic şemaları
│   │   ├── database.py           # SQLite (vision_cache, staff_action_logs)
│   │   ├── state_machine.py      # 3 renkli durum makinesi + eşik kontrolü
│   │   ├── mock_camera.py        # 12 masa sanal kamera & round-robin frame yöneticisi
│   │   ├── simulation.py         # SimulationClock + otonom akış + orkestratör
│   │   ├── routers/{api.py,ws.py}
│   │   └── vision/               # base, gemini_analyzer, yolo_analyzer, fallback_analyzer, service
│   └── tests/                    # pytest birim testleri
├── frontend/
│   ├── index.html
│   └── src/
│       ├── App.tsx
│       ├── types/simulation.ts
│       ├── services/api.ts
│       └── components/
│           ├── HeaderBar.tsx
│           ├── ApiKeyModal.tsx
│           ├── StudentView.tsx
│           ├── StudentFloorPlan.tsx
│           ├── ControlBar.tsx
│           ├── CameraMonitor.tsx
│           ├── AdminAlertToasts.tsx
│           ├── TableGrid.tsx / TableCard.tsx
│           ├── StaffLogsPanel.tsx
│           ├── BankistInfoSection.tsx
│           └── three/{LibraryScene3D.tsx, sceneBuilders.ts}
└── presentation/                 # Sunum dosyası ve konuşma metni
```

---

## Kurulum ve Çalıştırma

### 1. Backend (Port `8000`)
```powershell
cd backend
pip install -r requirements.txt
# Opsiyonel: .env.example dosyasını .env olarak kopyalayıp GEMINI_API_KEY girin
# (veya uygulama açıldıktan sonra sağ üstteki "API Anahtarı" butonundan girin)
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (Port `5173`)
```powershell
cd frontend
npm install
npm run dev
```

Tarayıcıda **`http://localhost:5173`** adresini açın.

---

## Test ve Doğrulama

```powershell
# Backend birim testleri (durum makinesi, %70 eşik engeli, SHA-256 cache, SQLite log, API key maskeleme)
python -m pytest -v backend/tests

# Frontend TypeScript tip kontrolü ve production build
cd frontend
npm run build
```
