import { z } from "zod";

export const BudgetLevelSchema = z.enum(["ekonomik", "orta", "luks"]);
export const PaceLevelSchema = z.enum(["rahat", "normal", "yogun"]);
export const StopCategorySchema = z.enum([
  "tarih",
  "yemek",
  "doga",
  "sanat",
  "alisveris",
  "eglence",
]);

const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_CITY_REGEX = /^[\p{L}\p{N}\s.,'’()-]+$/u;

/** Kullanıcıdan gelen seyahat planı oluşturma isteği şeması. */
export const TripRequestSchema = z.object({
  city: z
    .string()
    .trim()
    .min(2, "Şehir adı en az 2 karakter olmalıdır.")
    .max(80, "Şehir adı en fazla 80 karakter olabilir.")
    .regex(SAFE_CITY_REGEX, "Şehir adı geçersiz karakterler içeriyor.")
    .refine((val) => /\p{L}/u.test(val), "Şehir adı en az bir harf içermelidir."),
  days: z.number().int().min(1, "En az 1 gün seçilmelidir.").max(5, "En fazla 5 gün seçilebilir."),
  people: z.number().int().min(1, "En az 1 kişi olmalıdır.").max(10, "En fazla 10 kişi olabilir."),
  budget: BudgetLevelSchema,
  pace: PaceLevelSchema,
  interests: z
    .array(z.string().trim().min(1).max(40, "İlgi alanı en fazla 40 karakter olabilir."))
    .max(15, "En fazla 15 ilgi alanı seçilebilir.")
    .default([]),
  startDate: z
    .string()
    .regex(ISO_DATE_REGEX, "Başlangıç tarihi YYYY-AA-GG biçiminde olmalıdır.")
    .optional(),
  notes: z.string().trim().max(300, "Özel istekler en fazla 300 karakter olabilir.").optional(),
});

/** Tek bir rota durağı şeması. `cost` kişi başı TRY tutarıdır. */
export const StopSchema = z.object({
  time: z
    .string()
    .regex(TIME_24H_REGEX, "Saat 24 saatlik SS:DD biçiminde olmalıdır."),
  durationMin: z.number().int().min(15).max(720),
  name: z.string().trim().min(1, "Durak adı boş olamaz."),
  category: StopCategorySchema,
  description: z.string().trim().min(1, "Durak açıklaması boş olamaz."),
  lat: z.number().min(-90, "Enlem -90 ile 90 arasında olmalıdır.").max(90, "Enlem -90 ile 90 arasında olmalıdır."),
  lng: z.number().min(-180, "Boylam -180 ile 180 arasında olmalıdır.").max(180, "Boylam -180 ile 180 arasında olmalıdır."),
  cost: z.number().min(0, "Maliyet negatif olamaz."),
});

/** Tek bir günün rota planı şeması. */
export const DayPlanSchema = z.object({
  day: z.number().int().min(1).max(5),
  area: z.string().trim().min(1, "Bölge adı boş olamaz."),
  dayCost: z.number().min(0),
  stops: z.array(StopSchema).min(1, "Her günde en az 1 durak olmalıdır."),
});

/** Bütçe ve kişi sayısına göre akıllı otel önerisi şeması. */
export const HotelRecommendationSchema = z.object({
  name: z.string().trim().min(1, "Otel adı boş olamaz."),
  stars: z.number().int().min(1).max(5),
  pricePerNightRange: z.string().trim().min(1, "Fiyat aralığı boş olamaz."),
  capacityNote: z.string().trim().min(1, "Kişi kapasitesi açıklaması boş olamaz."),
  budgetFitNote: z.string().trim().min(1, "Bütçe uyumu açıklaması boş olamaz."),
  area: z.string().trim().min(1, "Konum/bölge bilgisi boş olamaz."),
  description: z.string().trim().min(1, "Otel açıklaması boş olamaz."),
});

/** Tarihi ve kültürel duraklar için dijital tur rehberi şeması. */
export const HistoricalGuideSchema = z.object({
  stopName: z.string().trim().min(1, "Durak adı boş olamaz."),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  builtBy: z.string().trim().min(1, "Yapan kişi/medeniyet bilgisi boş olamaz."),
  civilizations: z.string().trim().min(1, "Medeniyetler bilgisi boş olamaz."),
  historicalSignificance: z.string().trim().min(1, "Tarihi önem bilgisi boş olamaz."),
  legendOrStory: z.string().trim().min(1, "Efsane veya hikaye bilgisi boş olamaz."),
});

/** Bölgesel lezzet ve gastronomi mekanı önerisi şeması. */
export const LocalFoodSchema = z.object({
  name: z.string().trim().min(1, "Yemek/lezzet adı boş olamaz."),
  dish: z.string().trim().min(1, "Ne yenmeli bilgisi boş olamaz."),
  venue: z.string().trim().min(1, "Mekan/semt bilgisi boş olamaz."),
  priceLevel: z.string().trim().min(1, "Fiyat düzeyi boş olamaz."),
  description: z.string().trim().min(1, "Açıklama boş olamaz."),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

/** API yanıtı ve uygulama içi tam seyahat planı şeması. */
export const TripPlanSchema = z.object({
  city: z.string().trim().min(1, "Şehir adı boş olamaz."),
  currency: z.literal("TRY"),
  totalCost: z.number().min(0),
  days: z.array(DayPlanSchema).min(1).max(5),
  hotels: z.array(HotelRecommendationSchema).optional(),
  historicalGuides: z.array(HistoricalGuideSchema).optional(),
  localFoods: z.array(LocalFoodSchema).optional(),
  localTips: z.array(z.string().trim().min(1)).optional(),
});

/** Tarayıcıda (localStorage) saklanan kayıtlı plan şeması. */
export const SavedTripSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120).optional(),
  createdAt: z.string().datetime({ message: "Geçersiz ISO tarih biçimi." }),
  request: TripRequestSchema,
  plan: TripPlanSchema,
});

/** Tek bir günü yeniden üretme isteği şeması. */
export const RegenerateDayRequestSchema = z.object({
  request: TripRequestSchema,
  day: z.number().int().min(1).max(5),
  excludedStopNames: z.array(z.string().trim().min(1).max(120)).max(60).default([]),
  currentArea: z.string().trim().max(120).optional(),
  preferIndoor: z.boolean().optional(),
});

/** Tek bir durak için 3 alternatif öneri isteği şeması. */
export const SuggestAlternativesRequestSchema = z.object({
  mode: z.literal("alternatives"),
  request: TripRequestSchema,
  day: z.number().int().min(1).max(5),
  area: z.string().trim().min(1).max(120),
  targetStop: StopSchema,
  excludedStopNames: z.array(z.string().trim().min(1).max(120)).max(60).default([]),
});

/** Durak alternatifleri yanıt şeması. */
export const StopAlternativesResponseSchema = z.object({
  alternatives: z.array(StopSchema).min(1).max(3),
});

/** Detaylı Tur Rehberi ("Rehber Köşesi") istek şeması. */
export const GuideDetailRequestSchema = z.object({
  city: z.string().trim().min(2, "Şehir adı en az 2 karakter olmalıdır.").max(80),
  stopName: z.string().trim().min(1, "Durak adı boş olamaz.").max(160),
  category: StopCategorySchema.optional(),
  shortDescription: z.string().trim().max(500).optional(),
});

/** Detaylı Tur Rehberi ("Rehber Köşesi") yanıt şeması. */
export const GuideDetailResponseSchema = z.object({
  stopName: z.string().trim().min(1),
  city: z.string().trim().min(1),
  subtitle: z.string().trim().min(1),
  introduction: z.string().trim().min(1),
  historicalJourney: z.string().trim().min(1),
  legendOrStory: z.string().trim().min(1),
  guideTips: z.object({
    mustSee: z.string().trim().min(1),
    bestTime: z.string().trim().min(1),
    funFact: z.string().trim().min(1),
  }),
  readingTimeMin: z.number().int().min(1).max(15).optional(),
});

export type BudgetLevel = z.infer<typeof BudgetLevelSchema>;
export type PaceLevel = z.infer<typeof PaceLevelSchema>;
export type StopCategory = z.infer<typeof StopCategorySchema>;
export type TripRequest = z.infer<typeof TripRequestSchema>;
export type Stop = z.infer<typeof StopSchema>;
export type DayPlan = z.infer<typeof DayPlanSchema>;
export type TripPlan = z.infer<typeof TripPlanSchema>;
export type HotelRecommendation = z.infer<typeof HotelRecommendationSchema>;
export type HistoricalGuide = z.infer<typeof HistoricalGuideSchema>;
export type LocalFood = z.infer<typeof LocalFoodSchema>;
export type SavedTrip = z.infer<typeof SavedTripSchema>;
export type RegenerateDayRequest = z.infer<typeof RegenerateDayRequestSchema>;
export type SuggestAlternativesRequest = z.infer<typeof SuggestAlternativesRequestSchema>;
export type GuideDetailRequest = z.infer<typeof GuideDetailRequestSchema>;
export type GuideDetailResponse = z.infer<typeof GuideDetailResponseSchema>;
