# Faz 2 — Veri modeli (Hafta 1)
Dosyalar: `src/lib/schema.ts`, `src/lib/cost.ts`, `src/lib/sample.ts`
- PLAN.md'deki sözleşmeye göre Zod şemaları ve TypeScript tipleri.
- `cost.ts`: gün toplamı, genel toplam, kategori dağılımı.
- `sample.ts`: İzmit için 2 günlük örnek plan (arayüzü API harcamadan denemek için).


## Ek görevler
- İstek, yanıt ve kayıtlı plan için ayrı şemalar; enlem/boylam ve saat biçimi doğrulaması.
- `lib/format.ts`: TRY, süre ve tarih biçimleyiciler; kategori renk ve etiket sabitleri.
- `sample.ts` 3 güne çıkar, her günde en az 5 durak.
- Vitest kur (`vitest` izinli); `cost.ts` ve şemalar için testler.

## Kontrol
`npx tsc --noEmit` hatasız.
