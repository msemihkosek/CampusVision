# KampüsVision — Görüntü İşleme Tabanlı Akıllı Kütüphane Takip Simülasyonu

Üniversite kütüphanesindeki **12 masada** anlık doluluk ve sahipsiz eşya kaynaklı masa işgalini görüntü işleme (**Google Gemini `gemini-3.5-flash-lite`** + **SHA-256 SQLite Cache** + **Modüler Fallback**) ile tespit eden, görevli müdahale aksiyonlarını **SQLite** veritabanına loglayan yerel web simülasyonu.

## Özellikler
- **3 Renkli Durum Makinesi (`ZoneConfig` — Kütüphane 12 Masa):**
  - 🟢 **Yeşil (Boş):** Öğrenci YOK ve eşya YOK (`sayaç = 0`).
  - 🔴 **Kırmızı (Dolu / Sayaç Aktif):** Öğrenci VAR (`sayaç = 0`) veya öğrenci YOK + eşya VAR (`sayaç < 60 dk` veya `doluluk < %70`).
  - 🔵 **Mavi (Görevli Uyarısı):** Öğrenci YOK + eşya VAR + `sayaç >= 60 dk` **VE** `genel doluluk >= %70` (eşik `%50–%100` arası canlı ayarlanabilir).
- **Kota Korumalı Yapay Zekâ Mimarisi:**
  - `VisionAnalyzer` Adapter Pattern (`GeminiVisionAnalyzer` / `YoloVisionAnalyzer` / `CacheOnlyFallbackAnalyzer`).
  - Event-driven analiz + SHA-256 içerik bazlı SQLite `vision_cache` + rate-limit korumalı kuyruk.
  - 0–1000 normalize `[y_min, x_min, y_max, x_max]` koordinatlarıyla canlı SVG Bounding Box çizimi.
- **Görevli Aksiyonu ve SQLite Logları:**
  - Mavi masada **"Eşyaları Kaldırdım (Masayı Sıfırla)"** butonuna basıldığında masa boş kareye döner, Yeşil olur ve aksiyon SQLite `staff_action_logs` tablosuna kaydedilir.
- **Genişletilebilir Mimari:** `ZoneConfig` soyutlaması sayesinde zaman kalırsa Yemekhane (12 Masa, 10 dk kuralı) tek konfigürasyonla eklenebilir.

## Kurulum ve Çalıştırma

### 1. Backend (FastAPI — Port 8000)
```powershell
cd backend
# Opsiyonel: Canlı Gemini API için .env.example dosyasını .env olarak kopyalayıp GEMINI_API_KEY girin
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (React + Vite — Port 5173)
```powershell
cd frontend
npm install
npm run dev
```

Tarayıcıda **`http://localhost:5173`** adresini açın.

## Testler
```powershell
python -m pytest -v backend/tests
cd frontend; npm run build
```
