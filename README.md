# Akıllı Seyahat ve Rota Planlayıcı

Şehir, gün sayısı, kişi sayısı, bütçe, tempo ve ilgi alanlarına göre **Gemini Yapay Zekâ** destekli günlük seyahat rotaları oluşturan; **Leaflet** harita, **Open-Meteo** hava durumu tahmini, bütçe analizi, `.ics` takvim çıktısı, URL paylaşımı ve yazdırma desteği sunan Next.js uygulaması.

## Özellikler

- **Kişiselleştirilmiş Rota Üretimi**: 1–5 gün arası, bölge bazlı gruplanmış, saatli ve tahmini maliyetli durak planları (`POST /api/plan`).
- **Etkileşimli Harita & Zaman Çizelgesi**: Durakları liste ve harita üzerinde karşılıklı seçme, sıralama, silme, geri alma (`undo`) ve Google Haritalar'da açma.
- **Akıllı Yenileme**: Tek günü yeniden üretme, durak için 3 alternatif önerisi alma (`POST /api/regenerate-day`) ve yağışlı günlerde **kapalı mekan ağırlıklı yenileme**.
- **Hava Durumu Entegrasyonu**: Open-Meteo geocoding + günlük tahmin (`GET /api/weather`, API anahtarı gerektirmez). Hava servisi erişilemezse plan çalışmaya devam eder.
- **Bütçe Özeti**: Kategori bazlı maliyet dağılımı ve kişi başı / toplam tutar hesaplaması.
- **Dışa Aktarım & Paylaşım**:
  - **Yazdır / PDF** (`window.print`, form ve harita yazdırmada gizli)
  - **Takvime Ekle (`.ics`)** (`startDate` destekli)
  - **Paylaşım Bağlantısı** (`CompressionStream` API ile URL hash sıkıştırma)
  - **Valiz ve Hazırlık Listesi** (şehre, kategorilere ve hava durumuna göre işaretlenebilir)
  - **Kayıtlı Planlar**: `localStorage` üzerinde kaydetme, yeniden adlandırma, kopyalama ve JSON içe/dışa aktarım.
- **Güvenlik & Hız Sınırlama**: API anahtarı yalnızca sunucuda tutulur; `/api/plan` ve `/api/regenerate-day` rotalarında IP başına dakikada 5 istek sınırı uygulanır.

## Mimari Şema

```mermaid
flowchart LR
  User["Kullanıcı (Tarayıcı)"] --> Form["TripForm + SavedTrips"]
  Form -->|"POST /api/plan"| PlanAPI["API Route + Rate Limit"]
  PlanAPI -->|"Structured JSON"| Gemini["@google/genai (GEMINI_MODEL)"]
  Gemini --> Zod["Zod Şema + Geo Filtre + Maliyet"]
  Zod --> UI["Timeline + MapWrapper + BudgetSummary"]
  UI -->|"GET /api/weather"| WeatherAPI["Open-Meteo Geocoding & Forecast"]
  UI -->|"POST /api/regenerate-day"| RegenAPI["Tek Gün / Alternatif / Kapalı Mekan"]
  UI --> Export["Yazdır / .ics / CompressionStream / Valiz"]
```

## Kurulum

1. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```

2. Proje kökünde `.env.local` dosyası oluşturun:
   ```env
   GEMINI_API_KEY=buraya_gemini_api_anahtariniz
   GEMINI_MODEL=gemini-2.5-flash
   ```

3. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```
   Tarayıcıda `http://localhost:3000` adresini açın.

## Test ve Doğrulama Komutları

```bash
# Birim ve sahte (mock) API route testlerini çalıştırır (Vitest)
npm test

# ESLint kontrollerini çalıştırır
npm run lint

# Üretim derlemesini (TypeScript + Next.js) doğrular
npm run build
```

## 2 Dakikalık Demo Akışı

1. **0:00 – 0:25 | Hızlı Başlangıç / Form**: Ana sayfada **"Örnek planı göster"** ile hazır İzmit rotasını açın veya forma `İstanbul`, `3 gün`, `2 kişi`, `Orta` bütçe, `Normal` tempo girip **"Rota Oluştur"** düğmesine basın.
2. **0:25 – 0:55 | Zaman Çizelgesi & Harita Etkileşimi**: Bir durağa tıklayarak haritada odaklanmasını ve sağ paneldeki **Durak Özeti**'ni gösterin; bir durağı yukarı/aşağı taşıyın ve **Geri Al** düğmesini deneyin.
3. **0:55 – 1:20 | Yapay Zekâ Düzenleme & Hava Durumu**: Bir gün kartında **"Günü Yenile"** veya yağış uyarısı varsa **"Kapalı mekan ağırlıklı yenile"** düğmesini, durak kartında **"Alternatif Öner"** akışını gösterin.
4. **1:20 – 1:45 | Bütçe, Valiz & Çıktılar**: **Bütçe Özeti** ve **Valiz Listesi**'ni gösterin; **"Takvime Ekle (.ics)"**, **"Paylaşım Linki"** ve **"Yazdır / PDF"** önizlemesini açın (form ve haritanın gizlendiğini vurgulayın).
5. **1:45 – 2:00 | Mobil & Hata Senaryoları**: Mobil görünümde **Liste / Harita** sekmelerini ve geçersiz şehir (ör. tek harf) girişinde dönen Türkçe doğrulama mesajını gösterin.

## Ekran Görüntüleri

- **Masaüstü Ana Ekran & Rota Oluşturma**: Form, 2 sütunlu zaman çizelgesi ve Leaflet harita görünümü.
- **Hava Durumu & Bütçe Özeti**: Open-Meteo günlük tahmin kartları, yağış uyarısı ve kategori bazlı maliyet dağılımı.
- **Yazdırma Önizlemesi & Mobil Görünüm**: Form ve haritasız temiz PDF çıktısı ile mobilde Liste/Harita sekme geçişi.
