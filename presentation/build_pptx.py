"""Generate a crisp 16:9 widescreen PowerPoint (.pptx) presentation for KampüsVision."""
from __future__ import annotations

from pathlib import Path
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

BASE_DIR = Path(__file__).resolve().parent
ASSETS_DIR = BASE_DIR / "assets"
OUT_PPTX = BASE_DIR / "KampusVision_Sunum.pptx"

# Palette (clean modern dark executive deck)
BG = RGBColor(10, 15, 29)
CARD = RGBColor(18, 28, 48)
CARD_ALT = RGBColor(24, 36, 62)
BORDER = RGBColor(51, 65, 85)
WHITE = RGBColor(248, 250, 252)
MUTED = RGBColor(148, 163, 184)
SKY = RGBColor(56, 189, 248)
INDIGO = RGBColor(129, 140, 248)
GREEN = RGBColor(52, 211, 153)
RED = RGBColor(251, 113, 133)
AMBER = RGBColor(251, 191, 36)


def set_slide_bg(slide, color: RGBColor = BG) -> None:
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rounded_card(slide, left, top, width, height, fill_color=CARD, border_color=BORDER, border_pt=1.2):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    shape.adjustments[0] = 0.08
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.color.rgb = border_color
    shape.line.width = Pt(border_pt)
    return shape


def add_pill(slide, left, top, width, height, text, text_color=SKY, fill_color=RGBColor(14, 42, 68), border_color=SKY):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    shape.adjustments[0] = 0.5
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    shape.line.color.rgb = border_color
    shape.line.width = Pt(1.0)
    tf = shape.text_frame
    tf.word_wrap = False
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = text
    run.font.size = Pt(11)
    run.font.bold = True
    run.font.color.rgb = text_color
    run.font.name = "Segoe UI"
    return shape


def add_textbox(slide, left, top, width, height, text, size=18, bold=False, color=WHITE, align=PP_ALIGN.LEFT):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.05)
    tf.margin_right = Inches(0.05)
    tf.margin_top = Inches(0.04)
    tf.margin_bottom = Inches(0.04)
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = "Segoe UI"
    return tb


def add_notes(slide, text: str) -> None:
    notes_slide = slide.notes_slide
    notes_slide.notes_text_frame.text = text


def add_footer(slide, page_num: int, total: int = 6) -> None:
    add_textbox(
        slide, Inches(0.6), Inches(7.05), Inches(8), Inches(0.3),
        "KampüsVision · AI for Campus Hackathon", size=10, color=MUTED
    )
    add_textbox(
        slide, Inches(11.5), Inches(7.05), Inches(1.2), Inches(0.3),
        f"{page_num} / {total}", size=10, bold=True, color=SKY, align=PP_ALIGN.RIGHT
    )


def build_deck() -> None:
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # =========================================================
    # SLIDE 1: COVER & HOOK (0:00 - 0:15)
    # =========================================================
    s1 = prs.slides.add_slide(blank)
    set_slide_bg(s1)
    add_pill(s1, Inches(0.75), Inches(0.85), Inches(3.8), Inches(0.42), "AI FOR CAMPUS HACKATHON · 3 DK SUNUM")
    add_textbox(s1, Inches(0.75), Inches(1.55), Inches(11.5), Inches(1.1), "KampüsVision", size=58, bold=True, color=SKY)
    add_textbox(
        s1, Inches(0.75), Inches(2.65), Inches(11.5), Inches(0.9),
        "Akıllı Kütüphane & Kampüs Doluluk Takip Sistemi", size=34, bold=True, color=WHITE
    )
    add_textbox(
        s1, Inches(0.75), Inches(3.55), Inches(10.5), Inches(1.0),
        "Mevcut kampüs kameralarını Multimodal Yapay Zekâ ile akıllandırarak anlık masa doluluğunu takip eden ve 'eşya bırakıp gitme (hayalet masa)' sorununu çözen gerçek zamanlı simülasyon platformu.",
        size=18, color=MUTED
    )

    stats = [
        ("0 ₺", "Ek Kamera Maliyeti\n(Mevcut CCTV Katmanı)", GREEN),
        ("Gemini 3.5", "Flash-Lite Multimodal Vision\n(Structured JSON + Box)", SKY),
        ("%100 KVKK", "Görüntü Kaydı Yok\nYüz Tanıma Yok", INDIGO),
    ]
    for i, (val, lbl, col) in enumerate(stats):
        x = Inches(0.75 + i * 3.95)
        add_rounded_card(s1, x, Inches(5.0), Inches(3.65), Inches(1.55), CARD, col, 1.5)
        add_textbox(s1, x + Inches(0.25), Inches(5.18), Inches(3.2), Inches(0.6), val, size=28, bold=True, color=col)
        add_textbox(s1, x + Inches(0.25), Inches(5.78), Inches(3.2), Inches(0.65), lbl, size=13, color=MUTED)

    add_footer(s1, 1)
    add_notes(s1, "0:00-0:15 (15 sn): Merhaba, biz KampüsVision ekibiyiz. Sınav haftasında kütüphanede yer ararken sadece çanta bırakılmış, saatlerdir kimsenin oturmadığı masalar yüzünden hepimiz zaman kaybettik. Bugün bu sorunu mevcut kameralar ve yapay zekâ ile çözen canlı sistemimizi anlatacağız.")

    # =========================================================
    # SLIDE 2: 1. HANGİ PROBLEMİ ÇÖZÜYORUZ? (0:15 - 0:40)
    # =========================================================
    s2 = prs.slides.add_slide(blank)
    set_slide_bg(s2)
    add_pill(s2, Inches(0.75), Inches(0.65), Inches(3.3), Inches(0.4), "1 · HANGİ PROBLEMİ ÇÖZÜYORUZ?")
    add_textbox(
        s2, Inches(0.75), Inches(1.2), Inches(11.8), Inches(0.9),
        "Kampüste Görünmeyen Doluluk ve Hayalet Masa İşgali", size=34, bold=True, color=WHITE
    )
    add_textbox(
        s2, Inches(0.75), Inches(2.05), Inches(11.2), Inches(0.75),
        "Öğrenciler sınav haftasında boş masa aramak için kat kat dolaşıyor; ancak masaların önemli bir kısmı yalnızca bırakılmış çanta ve kitaplarla saatlerce kilitli kalıyor.",
        size=17, color=MUTED
    )

    problems = [
        ("Hayalet Masa İşgali", "Öğrenci eşyasını bırakıp 1–2 saat ortadan kayboluyor. Başka öğrenci eşyaya dokunamadığı için masa verimsizce işgal ediliyor.", RED),
        ("Anlık Doluluk Körlüğü", "Kütüphaneye veya yemekhaneye gitmeden içeride kaç boş yer olduğunu bilmek mümkün değil; ciddi zaman ve enerji kaybı yaşanıyor.", SKY),
        ("Manuel Takip İmkânsızlığı", "Görevlilerin yüzlerce masada hangisinin ne kadar süredir sahipsiz kaldığını tek tek takip edip adil müdahale etmesi mümkün değil.", GREEN),
    ]
    for i, (title, body, col) in enumerate(problems):
        x = Inches(0.75 + i * 4.0)
        add_rounded_card(s2, x, Inches(3.1), Inches(3.75), Inches(3.35), CARD, col, 1.5)
        dot = s2.shapes.add_shape(MSO_SHAPE.OVAL, x + Inches(0.28), Inches(3.42), Inches(0.26), Inches(0.26))
        dot.fill.solid()
        dot.fill.fore_color.rgb = col
        dot.line.fill.background()
        add_textbox(s2, x + Inches(0.65), Inches(3.35), Inches(2.9), Inches(0.45), title, size=19, bold=True, color=WHITE)
        add_textbox(s2, x + Inches(0.28), Inches(4.0), Inches(3.2), Inches(2.15), body, size=15, color=MUTED)

    add_footer(s2, 2)
    add_notes(s2, "0:15-0:40 (25 sn): İki somut kampüs problemine odaklandık: Ortak alanların doluluğunu gitmeden bilememek ve kütüphanedeki Hayalet Masa İşgali. Gerçekte boş olan masalar sadece çanta bırakıldığı için saatlerce kullanılamıyor.")

    # =========================================================
    # SLIDE 3: 2. ÇÖZÜMÜMÜZ NEDİR, NASIL ÇALIŞIYOR? (0:40 - 1:05)
    # =========================================================
    s3 = prs.slides.add_slide(blank)
    set_slide_bg(s3)
    add_pill(s3, Inches(0.75), Inches(0.65), Inches(3.8), Inches(0.4), "2 · ÇÖZÜMÜMÜZ NEDİR, NASIL ÇALIŞIYOR?")
    add_textbox(
        s3, Inches(0.75), Inches(1.2), Inches(11.8), Inches(0.85),
        "3 Renkli Akıllı Durum Makinesi + %70 Doluluk Eşiği", size=34, bold=True, color=WHITE
    )

    states = [
        ("YEŞİL · Boş Masa", "Öğrenci YOK + Eşya YOK.\n\nSayaç sıfırlanır. Öğrenciler haritada masayı anında kullanıma hazır görür.", GREEN, CARD),
        ("KIRMIZI · Aktif / Sayaç", "Öğrenci VAR (sayaç = 0)\nVEYA sadece eşya VAR ama < 60 dk.\n\nKısa molalarda öğrenciyi rahatsız etmez.", RED, CARD),
        ("MAVİ · Görevli Uyarısı", "Öğrenci YOK + Eşya VAR + ≥ 60 dk\nVE Genel Doluluk ≥ %70.\n\nGörevli tek tıkla masayı sıfırlar → Yeşil olur ve SQLite'a loglanır.", SKY, RGBColor(14, 38, 66)),
    ]
    for i, (title, body, col, fill_c) in enumerate(states):
        x = Inches(0.75 + i * 4.0)
        add_rounded_card(s3, x, Inches(2.25), Inches(3.75), Inches(3.35), fill_c, col, 1.8)
        dot = s3.shapes.add_shape(MSO_SHAPE.OVAL, x + Inches(0.28), Inches(2.55), Inches(0.26), Inches(0.26))
        dot.fill.solid()
        dot.fill.fore_color.rgb = col
        dot.line.fill.background()
        add_textbox(s3, x + Inches(0.65), Inches(2.48), Inches(2.9), Inches(0.45), title, size=19, bold=True, color=col)
        add_textbox(s3, x + Inches(0.28), Inches(3.1), Inches(3.2), Inches(2.3), body, size=15, color=WHITE if i == 2 else MUTED)

    add_rounded_card(s3, Inches(0.75), Inches(5.85), Inches(11.75), Inches(0.95), CARD_ALT, AMBER, 1.2)
    add_textbox(
        s3, Inches(1.0), Inches(6.02), Inches(11.2), Inches(0.65),
        "Akıllı Adalet Kuralı: Kütüphane genel doluluğu %70 eşiğinin altındaysa 60 dakika geçse bile masa MAVİ yanmaz — gereksiz müdahale engellenir. (Eşik %50–%100 arası canlı ayarlanabilir.)",
        size=15, bold=True, color=WHITE
    )

    add_footer(s3, 3)
    add_notes(s3, "0:40-1:05 (25 sn): Mevcut kameraları 3 renkli durum makinesine bağlıyoruz: Yeşil boş, Kırmızı aktif veya 60 dk dolmamış eşya. Öğrenci yok, eşya var, 60 dk doldu VE doluluk %70 üstündeyse Mavi uyarı üretilir; görevli sıfırlayınca SQLite'a loglanır.")

    # =========================================================
    # SLIDE 4: 3. YAPAY ZEKÂYI NASIL KULLANDINIZ? (1:05 - 1:30)
    # =========================================================
    s4 = prs.slides.add_slide(blank)
    set_slide_bg(s4)
    add_pill(s4, Inches(0.75), Inches(0.65), Inches(4.0), Inches(0.4), "3 · YAPAY ZEKÂYI NASIL KULLANDINIZ? (EK PUAN)")
    add_textbox(
        s4, Inches(0.75), Inches(1.2), Inches(11.8), Inches(0.85),
        "Gemini 3.5 Flash-Lite + Kota Korumalı AI Mimarisi", size=34, bold=True, color=WHITE
    )

    ai_cards = [
        ("1. Multimodal Vision & Structured JSON", "person_detected, items, Türkçe scene_summary ve 0–1000 normalize box_2d koordinatları ile canlı SVG kutu çizimi.", SKY),
        ("2. SHA-256 SQLite Cache + Event-Driven", "Sadece görüntü değişince API çağrılır; aynı kare SHA-256 önbellekten 0 API kotasıyla <2 ms'de döner.", GREEN),
        ("3. Adapter Pattern Fallback & KVKK", "İnternet/kota sorununda otomatik Cache-Only / YOLOv8n geçişi. Yüz tanıma ve görüntü kaydı kesinlikle yok.", INDIGO),
    ]
    for i, (title, body, col) in enumerate(ai_cards):
        y = Inches(2.2 + i * 1.45)
        add_rounded_card(s4, Inches(0.75), y, Inches(5.85), Inches(1.28), CARD, col, 1.3)
        add_textbox(s4, Inches(0.98), y + Inches(0.14), Inches(5.4), Inches(0.38), title, size=16, bold=True, color=col)
        add_textbox(s4, Inches(0.98), y + Inches(0.52), Inches(5.4), Inches(0.68), body, size=13.5, color=MUTED)

    # Right side: Real CCTV sample photo + flow strip
    cctv_img = ASSETS_DIR / "cctv_sample.jpg"
    add_rounded_card(s4, Inches(6.85), Inches(2.2), Inches(5.65), Inches(3.28), CARD, SKY, 1.5)
    if cctv_img.exists():
        s4.shapes.add_picture(str(cctv_img), Inches(6.95), Inches(2.3), width=Inches(5.45), height=Inches(3.08))

    # Flow bar below photo
    flow_steps = ["CCTV / 3D", "SHA-256 Cache", "Gemini 3.5", "Durum + WS"]
    for i, label in enumerate(flow_steps):
        fx = Inches(6.85 + i * 1.43)
        add_rounded_card(s4, fx, Inches(5.68), Inches(1.33), Inches(0.72), CARD_ALT, SKY if i == 2 else BORDER, 1.2)
        add_textbox(s4, fx, Inches(5.83), Inches(1.33), Inches(0.45), label, size=12, bold=True, color=WHITE, align=PP_ALIGN.CENTER)

    add_footer(s4, 4)
    add_notes(s4, "1:05-1:30 (25 sn): Merkezde Gemini 3.5 Flash-Lite Multimodal Vision var. Kareyi kaydetmeden analiz edip JSON + bounding box üretiyoruz. SHA-256 SQLite önbelleği ve event-driven kuyrukla API kotasını koruyoruz; internet kesilirse Adapter Pattern ile YOLO/Cache moduna geçiyor.")

    # =========================================================
    # SLIDE 5: CANLI SİSTEM DEMOSU + YEDEK EKRAN (1:30 - 2:45)
    # =========================================================
    s5 = prs.slides.add_slide(blank)
    set_slide_bg(s5)
    add_pill(s5, Inches(0.75), Inches(0.65), Inches(3.6), Inches(0.4), "CANLI SİSTEM DEMOSU · 75 SANİYE", GREEN, RGBColor(10, 46, 36), GREEN)
    add_textbox(
        s5, Inches(0.75), Inches(1.2), Inches(11.8), Inches(0.85),
        "Canlı 3D Kütüphane & Gemini Vision Demosu", size=34, bold=True, color=WHITE
    )

    add_rounded_card(s5, Inches(0.75), Inches(2.25), Inches(4.95), Inches(4.2), CARD, BORDER, 1.3)
    add_textbox(s5, Inches(1.0), Inches(2.45), Inches(4.5), Inches(0.45), "75 Saniyelik Canlı Demo Akışı", size=19, bold=True, color=SKY)
    demo_steps = (
        "1. Başlat → 3D öğrenciler yürüyüp masalara oturur,\n    çalışır ve eşya bırakıp gider.\n\n"
        "2. Kamera Tarama Açısı → 4 tavan CCTV tarama\n    konisi anlık açılıp kapanır.\n\n"
        "3. Masa Seç → Sağda gerçek CCTV fotoğrafı +\n    Gemini 3.5 Flash-Lite bounding box'ları.\n\n"
        "4. +15 dk → Mavi Uyarı → 'Eşyaları Kaldırdım'\n    → Yeşil'e dönüş + SQLite görevli logu."
    )
    add_textbox(s5, Inches(1.0), Inches(3.0), Inches(4.5), Inches(3.25), demo_steps, size=14.5, color=WHITE)

    backup_img = ASSETS_DIR / "live_demo_backup.png"
    add_rounded_card(s5, Inches(5.95), Inches(2.25), Inches(6.55), Inches(4.2), CARD, GREEN, 1.5)
    if backup_img.exists():
        s5.shapes.add_picture(str(backup_img), Inches(6.05), Inches(2.35), width=Inches(6.35), height=Inches(4.0))

    add_footer(s5, 5)
    add_notes(s5, "1:30-2:45 (75 sn): Şimdi canlı sistemimize geçelim (localhost:5173). 1) Başlat + Kamera Tarama Açısı, 2) Masa seç → Gemini kutuları, 3) +15 dk → Mavi geçişi, 4) Eşyaları Kaldırdım → Yeşil + SQLite Logu!")

    # =========================================================
    # SLIDE 6: 4. DEĞER & ÖLÇEKLENEBİLİRLİK (2:45 - 3:00)
    # =========================================================
    s6 = prs.slides.add_slide(blank)
    set_slide_bg(s6)
    add_pill(s6, Inches(0.75), Inches(0.65), Inches(3.5), Inches(0.4), "4 · PROJENİZ NE DEĞER YARATIYOR?")
    add_textbox(
        s6, Inches(0.75), Inches(1.2), Inches(11.8), Inches(0.85),
        "Tek Çekirdek, Tüm Kampüse Ölçeklenebilir Değer", size=34, bold=True, color=WHITE
    )

    values = [
        ("Öğrenciler İçin", "Gitmeden anlık boş masa bilgisi, adil masa kullanımı ve sınav haftalarında kaybedilen zamanın geri kazanılması.", GREEN),
        ("Üniversite Yönetimi İçin", "0 ek donanım maliyeti (mevcut CCTV'lere tak-çalıştır), KVKK uyumlu anonim analiz ve SQLite görevli müdahale kaydı.", SKY),
        ("Modüler Genişleme (ZoneConfig)", "Aynı çekirdek tek konfigürasyonla Yemekhane (10 dk tepsi/temizlik uyarısı), Kantin, Çalışma Salonları ve Otopark'a bağlanır.", INDIGO),
    ]
    for i, (title, body, col) in enumerate(values):
        x = Inches(0.75 + i * 4.0)
        add_rounded_card(s6, x, Inches(2.25), Inches(3.75), Inches(2.95), CARD, col, 1.5)
        add_textbox(s6, x + Inches(0.25), Inches(2.5), Inches(3.25), Inches(0.5), title, size=19, bold=True, color=col)
        add_textbox(s6, x + Inches(0.25), Inches(3.15), Inches(3.25), Inches(1.85), body, size=15, color=MUTED)

    add_rounded_card(s6, Inches(0.75), Inches(5.55), Inches(11.75), Inches(1.15), CARD_ALT, SKY, 1.3)
    add_textbox(
        s6, Inches(0.75), Inches(5.7), Inches(11.75), Inches(0.5),
        "Teşekkürler! · Sorularınızı Almaya Hazırız", size=24, bold=True, color=WHITE, align=PP_ALIGN.CENTER
    )
    add_textbox(
        s6, Inches(0.75), Inches(6.22), Inches(11.75), Inches(0.35),
        "KampüsVision · FastAPI · WebSocket · Three.js · Gemini 3.5 Flash-Lite · SQLite",
        size=12, color=SKY, align=PP_ALIGN.CENTER
    )

    add_footer(s6, 6)
    add_notes(s6, "2:45-3:00 (15 sn): Mevcut kameralara 0 ek donanım maliyetiyle entegre oluyor, öğrenciye zaman kazandırıyor ve ZoneConfig mimarimizle Yemekhane, Kantin ve Çalışma Salonlarına anında ölçeklenebiliyor. Teşekkürler, sorularınızı almaya hazırız!")

    prs.save(str(OUT_PPTX))
    print(f"[CREATED] {OUT_PPTX} ({OUT_PPTX.stat().st_size} bytes)")


if __name__ == "__main__":
    build_deck()
