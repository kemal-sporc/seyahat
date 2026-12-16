# Faz 9 — Hava durumu ve yazdırma (Hafta 3)
Dosyalar: `api/weather/route.ts`, `Weather.tsx`, `page.tsx`, `globals.css`
- Open-Meteo geocoding + günlük tahmin (anahtar gerekmez); bugünden başlayarak gün sayısı kadar.
- Hava alınamazsa plan yine çalışsın.
- "Yazdır / PDF" butonu (`window.print`) ve yazdırma stilleri (form ve harita gizli).


## Ek görevler
- Yağışlı günlerde uyarı ve "kapalı mekan ağırlıklı yenile" düğmesi.
- `.ics` takvim dosyası indirme (`startDate` kullanılır).
- Planı URL hash'ine sıkıştırıp paylaşım bağlantısı (tarayıcının CompressionStream API'si).
- Şehre ve plana özel işaretlenebilir valiz listesi.

## Kontrol
Tahmin görünüyor, yazdırma önizlemesi düzgün.
