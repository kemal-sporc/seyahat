import { z } from "zod";
import {
  GuideDetailResponseSchema,
  SavedTripSchema,
  type GuideDetailResponse,
  type SavedTrip,
  type TripPlan,
  type TripRequest,
} from "./schema";

const STORAGE_KEY = "seyahat_saved_trips_v1";
const GUIDE_CACHE_KEY = "seyahat_guide_details_v1";
const MAX_GUIDE_CACHE_ENTRIES = 50;

function createTripId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `trip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getDefaultTripName(plan: TripPlan): string {
  return `${plan.city} (${plan.days.length} Gün)`;
}

function writeTripsToStorage(trips: SavedTrip[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
  } catch {
    throw new Error(
      "Plan tarayıcı depolama alanına kaydedilemedi. Depolama alanı dolu veya devre dışı olabilir."
    );
  }
}

/** localStorage'dan kayıtlı planları try/catch ve Zod doğrulaması ile okur. */
export function loadSavedTrips(): SavedTrip[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const validTrips: SavedTrip[] = [];
    for (const item of parsed) {
      const result = SavedTripSchema.safeParse(item);
      if (result.success) {
        validTrips.push(result.data);
      }
    }
    return validTrips;
  } catch {
    return [];
  }
}

/** Yeni bir planı doğrular ve localStorage'a ekler. */
export function saveTrip(
  request: TripRequest,
  plan: TripPlan,
  name?: string
): { trip: SavedTrip; trips: SavedTrip[] } {
  const candidate: SavedTrip = {
    id: createTripId(),
    name: name?.trim() || getDefaultTripName(plan),
    createdAt: new Date().toISOString(),
    request,
    plan,
  };

  const validated = SavedTripSchema.safeParse(candidate);
  if (!validated.success) {
    throw new Error(
      validated.error.issues[0]?.message ?? "Plan verisi doğrulamadan geçemedi."
    );
  }

  const existing = loadSavedTrips();
  const nextTrips = [validated.data, ...existing];
  writeTripsToStorage(nextTrips);
  return { trip: validated.data, trips: nextTrips };
}

/** Belirtilen kimliğe sahip planı siler ve güncel listeyi döndürür. */
export function deleteSavedTrip(id: string): SavedTrip[] {
  const existing = loadSavedTrips();
  const nextTrips = existing.filter((trip) => trip.id !== id);
  writeTripsToStorage(nextTrips);
  return nextTrips;
}

/** Belirtilen planın adını günceller. */
export function renameSavedTrip(id: string, newName: string): SavedTrip[] {
  const trimmed = newName.trim();
  if (!trimmed) {
    throw new Error("Plan adı boş bırakılamaz.");
  }
  if (trimmed.length > 120) {
    throw new Error("Plan adı en fazla 120 karakter olabilir.");
  }

  const existing = loadSavedTrips();
  const nextTrips = existing.map((trip) =>
    trip.id === id ? { ...trip, name: trimmed } : trip
  );
  writeTripsToStorage(nextTrips);
  return nextTrips;
}

/** Belirtilen planın bir kopyasını oluşturur. */
export function duplicateSavedTrip(id: string): {
  duplicated: SavedTrip | null;
  trips: SavedTrip[];
} {
  const existing = loadSavedTrips();
  const source = existing.find((trip) => trip.id === id);
  if (!source) {
    return { duplicated: null, trips: existing };
  }

  const baseName = source.name ?? getDefaultTripName(source.plan);
  const copyName = `${baseName} (Kopya)`.slice(0, 120);

  const duplicated: SavedTrip = {
    ...source,
    id: createTripId(),
    name: copyName,
    createdAt: new Date().toISOString(),
  };

  const validated = SavedTripSchema.safeParse(duplicated);
  if (!validated.success) {
    throw new Error("Plan kopyalanırken doğrulama hatası oluştu.");
  }

  const nextTrips = [validated.data, ...existing];
  writeTripsToStorage(nextTrips);
  return { duplicated: validated.data, trips: nextTrips };
}

/** Kayıtlı planları biçimlendirilmiş JSON metnine dönüştürür. */
export function exportSavedTripsJson(trips: SavedTrip[]): string {
  return JSON.stringify(trips, null, 2);
}

const SavedTripListSchema = z.array(SavedTripSchema).min(1);

/**
 * JSON metnini ayrıştırır, Zod ile doğrular ve mevcut kayıtların başına ekler.
 * Tek bir SavedTrip nesnesi veya SavedTrip dizisi kabul eder.
 */
export function importSavedTripsJson(jsonText: string): {
  addedCount: number;
  trips: SavedTrip[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Geçersiz JSON dosyası. Lütfen geçerli bir JSON seçin.");
  }

  let importedItems: SavedTrip[] = [];

  if (Array.isArray(parsed)) {
    const validatedList = SavedTripListSchema.safeParse(parsed);
    if (!validatedList.success) {
      throw new Error(
        `JSON doğrulama hatası: ${validatedList.error.issues[0]?.message ?? "geçersiz plan listesi"}`
      );
    }
    importedItems = validatedList.data;
  } else {
    const validatedSingle = SavedTripSchema.safeParse(parsed);
    if (!validatedSingle.success) {
      throw new Error(
        `JSON doğrulama hatası: ${validatedSingle.error.issues[0]?.message ?? "geçersiz plan biçimi"}`
      );
    }
    importedItems = [validatedSingle.data];
  }

  const existing = loadSavedTrips();
  const existingIds = new Set(existing.map((trip) => trip.id));

  const normalized = importedItems.map((item) => {
    const nextId = existingIds.has(item.id) ? createTripId() : item.id;
    existingIds.add(nextId);
    return {
      ...item,
      id: nextId,
      name: item.name ?? getDefaultTripName(item.plan),
    };
  });

  const nextTrips = [...normalized, ...existing];
  writeTripsToStorage(nextTrips);

  return {
    addedCount: normalized.length,
    trips: nextTrips,
  };
}

/** Detaylı rehber önbelleği için normalize edilmiş anahtar üretir. */
export function makeGuideDetailCacheKey(city: string, stopName: string): string {
  return `${city.trim().toLocaleLowerCase("tr-TR")}::${stopName.trim().toLocaleLowerCase("tr-TR")}`;
}

/** localStorage'dan önbelleğe alınmış detaylı tur rehberlerini okur. */
export function loadGuideDetailsCache(): Record<string, GuideDetailResponse> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(GUIDE_CACHE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const result: Record<string, GuideDetailResponse> = {};
    for (const [key, value] of Object.entries(parsed)) {
      const validated = GuideDetailResponseSchema.safeParse(value);
      if (validated.success) {
        result[key] = validated.data;
      }
    }
    return result;
  } catch {
    return {};
  }
}

/** Tek bir durağın detaylı tur rehberini localStorage önbelleğine kaydeder. */
export function saveGuideDetailToCache(detail: GuideDetailResponse): void {
  if (typeof window === "undefined") return;
  try {
    const current = loadGuideDetailsCache();
    const key = makeGuideDetailCacheKey(detail.city, detail.stopName);
    const entries = Object.entries(current).filter(([k]) => k !== key);
    if (entries.length >= MAX_GUIDE_CACHE_ENTRIES) {
      entries.splice(0, entries.length - MAX_GUIDE_CACHE_ENTRIES + 1);
    }
    const nextCache: Record<string, GuideDetailResponse> = {
      ...Object.fromEntries(entries),
      [key]: detail,
    };
    window.localStorage.setItem(GUIDE_CACHE_KEY, JSON.stringify(nextCache));
  } catch {
    // Önbellek yazma hatası uygulama akışını bozmamalıdır.
  }
}
