# Faz 4 — Gemini API (Hafta 2)
Dosyalar: `src/lib/gemini.ts`, `src/app/api/plan/route.ts`
- POST; Zod ile girdi doğrula (400).
- `ai.models.generateContent`, `responseMimeType: "application/json"`, `responseJsonSchema: z.toJSONSchema(...)`.
- Prompt: her gün tek bölge; duraklar yakınlık sırasında; tempoya göre 3-7 durak; 09:00-21:00; yemek molaları; bütçeye uygun kişi başı TRY; yalnızca gerçek mekan ve koordinat.
- Yanıtı Zod ile doğrula, toplamları `cost.ts` ile hesapla.
- Hatalar Türkçe (429: kota doldu).


## Ek görevler
- Prompt'u `lib/prompt.ts` dosyasına ayır; kullanıcı metnini talimat değil veri olarak ele al.
- Geçersiz JSON veya şema hatasında 1 kez yeniden dene; 429 ve 503 için bekleyerek tekrar.
- 60 sn zaman aşımı; aynı istek için bellek içi önbellek.
- Şehirden 50 km'den uzak koordinatları ele (ağırlık merkezine göre, haversine `lib/geo.ts`).
- `lib/geo.ts` için testler.

## Kontrol
Test isteği geçerli JSON döndürüyor (komutu sen ver).
