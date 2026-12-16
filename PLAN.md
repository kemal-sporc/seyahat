# Mimari Plan

## Özellikler
- Şehir, gün, bütçe, ilgi alanı, tempo ve kişi sayısı formu
- Gemini ile bölgelere göre gruplanmış, saatli ve maliyetli rota
- Zaman çizelgesi + Leaflet harita (karşılıklı etkileşim)
- Tek günü yeniden üretme
- Bütçe özeti (kategori dağılımı)
- Hava durumu (Open-Meteo, anahtarsız)
- Planı tarayıcıda kaydetme, yazdırma / PDF

## Akış
Form → POST /api/plan → Gemini (JSON) → Zod doğrulama → Çizelge + Harita

## Teknolojiler
Next.js (App Router, TypeScript), Tailwind CSS, @google/genai, Zod, Leaflet + react-leaflet.
Veritabanı ve üyelik yok; kayıt için localStorage.

## Klasör yapısı
    src/
      app/
        layout.tsx
        page.tsx
        api/plan/route.ts
        api/regenerate-day/route.ts
        api/weather/route.ts
      components/
        TripForm.tsx  Timeline.tsx  DayCard.tsx  StopCard.tsx
        MapView.tsx  MapWrapper.tsx
        BudgetSummary.tsx  Weather.tsx  SavedTrips.tsx
      lib/
        schema.ts  gemini.ts  cost.ts  storage.ts
    .env.local

## Veri sözleşmesi
İstek: `{ city, days: 1-5, people: 1-10, budget: "ekonomik"|"orta"|"luks", pace: "rahat"|"normal"|"yogun", interests: string[] }`

Yanıt:

    { city, currency: "TRY", totalCost,
      days: [{ day, area, dayCost,
        stops: [{ time, durationMin, name,
          category: "tarih"|"yemek"|"doga"|"sanat"|"alisveris"|"eglence",
          description, lat, lng, cost }] }] }

`cost` kişi başıdır. dayCost ve totalCost kodda, kişi sayısıyla çarpılarak hesaplanır.

## Bilinen sınırlar
Koordinat, fiyat ve saat bilgileri yapay zekâ tahminidir; arayüzde uyarı gösterilir.

## Ek modüller
lib/prompt.ts, geo.ts, format.ts, schedule.ts; components/ui/.
Veri sözleşmesine eklenenler: `startDate`, `notes` (isteğe bağlı).
