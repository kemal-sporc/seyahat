# Faz 6 — Harita (Hafta 2)
Dosyalar: `components/MapView.tsx`, `MapWrapper.tsx`, `page.tsx`
- `MapWrapper` client component; `dynamic(..., { ssr: false })`.
- Leaflet CSS, sabit yükseklik, OpenStreetMap karoları ve atfı.
- Numaralı `L.divIcon` işaretçiler, popup, sıra çizgisi, gün değişince `fitBounds`.


## Ek görevler
- Kategoriye göre işaretçi rengi ve lejant.
- "Tüm günler" görünümü: her gün farklı renkte.
- Tam ekran düğmesi ve "rotayı sığdır" düğmesi.
- Geniş ekranda harita sabit (sticky); mobilde Liste/Harita sekmeleri.
- Koyu temaya uyumlu popup ve kontroller.

## Kontrol
Gün değişince harita güncelleniyor.
