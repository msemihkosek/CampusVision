# KampüsVision — 3 Dakikalık Sunum Konuşma Metni & Jüri Soru-Cevap Kılavuzu

> **Hazırlık Kontrolü (Sunumdan 2 Dk Önce):**
> 1. Sekme 1: `presentation/index.html` tam ekran (`F` tuşu, `03:00` sayacı hazır).
> 2. Sekme 2: `http://localhost:5173` açık, **`Varsayılan (%75)`** preset'i yüklü ve **`LIB-04`** seçili (sağda gerçek CCTV + Gemini kutuları ve Mavi *"Eşyaları Kaldırdım"* butonu görünür).

---

## Bölüm 1: Slayt Sunumu (~1 dk 45 sn)

### Slayt 1 — Açılış (0:00 – 0:15 · 15 sn)
> "Merhaba, biz **KampüsVision** ekibiyiz. Sınav haftasında kütüphanede yer ararken sadece üzerinde çanta bırakılmış, saatlerdir kimsenin oturmadığı masalar yüzünden hepimiz zaman kaybettik. Bugün bu sorunu **yerel yapay zekâ modelleri ve mevcut kampüs kameralarıyla 0 maliyetle** çözen canlı sistemimizi göstereceğiz."

### Slayt 2 — 1. Hangi Problemi Çözüyoruz? (0:15 – 0:40 · 25 sn)
> "Kampüste iki somut problem var: Birincisi kütüphane ve yemekhane gibi ortak alanlara gitmeden doluluğu bilememek. İkincisi ve en kronik olanı: **'Hayalet Masa İşgali'**. Öğrenci eşyasını bırakıp saatlerce gelmiyor; başka öğrenci eşyaya dokunamadığı için masa kilitleniyor, görevliler ise yüzlerce masada hangisinin ne kadar süredir boş olduğunu manuel takip edemiyor."

### Slayt 3 — 2. Çözümümüz Nedir, Nasıl Çalışıyor? (0:40 – 1:05 · 25 sn)
> "Çözümümüz mevcut tavan kameralarını **3 renkli akıllı durum makinesine** bağlıyor:
> - **Yeşil:** Öğrenci yok, eşya yok — boş masa.
> - **Kırmızı:** Öğrenci aktif çalışıyor ya da eşyasını yeni bırakmış (60 dakikanın altında).
> - **Mavi:** Öğrenci yok, eşya var ve **60 dakika dolduysa** — **VE kütüphane genel doluluğu %70 eşiğini aştıysa** — sistem görevliye otomatik uyarı veriyor. Kütüphane zaten boşsa gereksiz yere Mavi uyarı üretmiyor. Görevli müdahale ettiğinde aksiyon **SQLite**'a loglanıyor."

### Slayt 4 — 3. Yapay Zekâyı Nasıl Kullandınız? (1:05 – 1:30 · 25 sn)
> "Çözümümüzün merkezinde **Google Gemini 3.5 Flash-Lite Multimodal Vision** yer alıyor. Kamera karesini kaydetmeden anlık analiz ediyoruz; model garantili JSON şemasıyla kişi varlığını, eşya listesini ve **0–1000 normalize bounding box** koordinatlarını döndürüyor. Ücretsiz API kotasını korumak için **event-driven** çalışıyoruz ve **SHA-256 SQLite önbelleği** kullanıyoruz: aynı kare tekrar geldiğinde 0 API çağrısıyla 1 milisaniyede yanıt veriyor. İnternet kesilirse **Adapter Pattern** ile yerel YOLO veya Cache moduna geçiyor."

---

## Bölüm 2: Canlı Sistem Demosu (1:30 – 2:45 · 75 sn)

*(Slayt 5'ten `localhost:5173` sekmesine geçin ve sırayla şu 4 adımı yapın:)*

1. **Canlı 3D Kütüphane & Kamera Tarama Açısı (20 sn):**
   - **`Başlat`** butonuna basın → *"Gördüğünüz gibi Three.js ile modellediğimiz 12 masalık kütüphanede öğrenciler girişten yürüyüp masalara oturuyor, çalışıyor ve bir kısmı eşyalarını bırakıp gidiyor."*
   - **`Kamera Tarama Açısı: AÇIK / KAPALI`** butonuna tıklayın → *"Tavandaki 4 CCTV kamerasının masaları tarayan görüş açılarını anlık açıp kapatabiliyoruz."*
2. **Gerçek CCTV Fotoğrafı & Gemini Bounding Box (15 sn):**
   - **`LIB-04`** (Mavi) ve bir **`Kırmızı`** masaya tıklayın → *"Hangi masayı seçersek sağda o masanın kamera açısı ve **Gemini 3.5 Flash-Lite**'ın çizdiği canlı nesne kutuları ile Türkçe özet geliyor."*
3. **60 Dakika + %70 Eşik Kuralı Canlı Kanıtı (20 sn):**
   - **`+15 dk`** butonuna 1 kez basın → *"Zaman hızlandırmayla `LIB-07` 60 dakikayı geçti ve doluluk %75 olduğu için anında **Mavi** uyarıya döndü."*
4. **Görevli Müdahalesi & SQLite Logu (20 sn):**
   - **`Eşyaları Kaldırdım (Masayı Sıfırla)`** butonuna basın → *"Görevli müdahale ettiği anda masa Yeşil'e dönüyor, alttaki **Görevli İşlem Geçmişi** paneline SQLite kaydı düşüyor — ve dikkat edin, doluluk %67'ye yani %70 eşiğinin altına indiği için diğer masa akıllı kural gereği beklemeye geçiyor!"*

---

## Bölüm 3: Kapanış — Slayt 6 (2:45 – 3:00 · 15 sn)
> "4. Projeniz ne değer yaratıyor? **Yerel yapay zekâ modelleri ve mevcut kampüs kameralarıyla tamamen 0 maliyetli** bir sistem sunuyor, öğrenciye zaman kazandırıyor ve **`ZoneConfig`** modüler mimarimiz sayesinde yalnızca bir konfigürasyonla **Yemekhane** (10 dk tepsi/temizlik uyarısı), **Kantin** ve **Çalışma Salonlarına** ölçeklenebiliyor. Teşekkürler, sorularınızı almaya hazırız!"

---

## 2 Dakikalık Jüri Soru-Cevap Kılavuzu (Hazır 15 Sn Cevaplar)

1. **"Kütüphaneye kamera koymak KVKK / öğrenci gizliliği açısından sorun olmaz mı?"**
   - *Cevap:* "Kesinlikle düşündük — **Privacy-by-Design** uyguluyoruz. Yüz tanıma kesinlikle yok, ham görüntü asla diske kaydedilmiyor. Kare bellekte anlık analiz edilip sadece anonim JSON (`person_detected: false`, `items: [laptop]`) üretiliyor; üstelik mevcut tavan güvenlik kameraları kullanıldığı için yeni kamera da takılmıyor."
2. **"24 saat canlı video Gemini API'ye giderse maliyet ve kota patlamaz mı?"**
   - *Cevap:* "Hayır, çünkü sürekli video akışı göndermiyoruz. Sistem **event-driven** çalışıyor: sadece kare değiştiğinde analiz tetikleniyor ve **SHA-256 SQLite önbelleği** aynı sahneyi tekrar API'ye yollamıyor. Üretim ortamında da Adapter Pattern sayesinde yerel **YOLOv8n** ile 0 API maliyetiyle çalışabiliyor."
3. **"Öğrencinin çantasını görevli nasıl kaldıracak, hırsızlık/güvenlik riski olmaz mı?"**
   - *Cevap:* "Öğrenci değil, yalnızca yetkili kütüphane görevlisi bildirim alıyor. Zaten birçok üniversite kütüphanesinde 60 dk kuralı mevcut; görevli eşyayı emanet/kayıp eşya dolabına alıp masaya not bırakıyor ve sistemde tek tıkla **SQLite**'a zaman damgalı tutanak olarak işliyor."
4. **"Kütüphane zaten boşsa eşyasını bırakan öğrenciye neden müdahale edilsin?"**
   - *Cevap:* "Etmiyoruz! Az önce canlı demoda gösterdiğimiz gibi **%70 doluluk eşiği** kuralımız var; genel doluluk eşiğin altındaysa 60 dakika geçse bile masa Mavi yanmıyor."
5. **"Sadece kütüphanede mi çalışıyor, yemekhane gibi yerlere nasıl uyarlanır?"**
   - *Cevap:* "Tüm kurallar alan bazlı `ZoneConfig` yapısında. Örneğin yemekhane için sadece `unattended_limit_minutes: 10` ve hedef nesneler `tray, plate, bowl` olarak tanımlandığında, aynı motor masada bırakılan tepsiler için temizlik görevlisine otomatik uyarı üretebiliyor."
6. **"İnternet kesilirse sistem durur mu?"**
   - *Cevap:* "Hayır, `VisionAnalyzer` soyutlamamız (Adapter Pattern) internet veya API hatası anında otomatik olarak yerel önbellek / yerel **YOLOv8n** moduna düşerek kesintisiz çalışmaya devam ediyor."
