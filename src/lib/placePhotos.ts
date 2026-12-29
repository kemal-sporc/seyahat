"use client";

import { useEffect, useState } from "react";

export interface PlacePhoto {
  url: string;
  thumbUrl: string;
  alt: string;
  source: string;
  caption?: string;
}

export interface PlacePhotosResponse {
  place: string;
  city: string;
  photos: PlacePhoto[];
}

const STORAGE_KEY = "seyahat_place_photos_v1";
const CLIENT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 gün
const MAX_STORAGE_ENTRIES = 120;

interface StoredPhotoCache {
  [key: string]: {
    photos: PlacePhoto[];
    expiresAt: number;
  };
}

const memoryCache = new Map<string, PlacePhotosResponse>();
const inFlightRequests = new Map<string, Promise<PlacePhotosResponse>>();

function buildKey(place: string, city: string): string {
  return `${city.trim().toLocaleLowerCase("tr-TR")}::${place.trim().toLocaleLowerCase("tr-TR")}`;
}

function readFromStorage(key: string): PlacePhoto[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPhotoCache;
    const entry = parsed[key];
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      delete parsed[key];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      return null;
    }
    return Array.isArray(entry.photos) ? entry.photos : null;
  } catch {
    return null;
  }
}

function writeToStorage(key: string, photos: PlacePhoto[]): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: StoredPhotoCache = raw ? (JSON.parse(raw) as StoredPhotoCache) : {};

    const keys = Object.keys(parsed);
    if (keys.length >= MAX_STORAGE_ENTRIES) {
      // En eski birkaç kaydı temizle
      for (const oldKey of keys.slice(0, 20)) {
        delete parsed[oldKey];
      }
    }

    parsed[key] = {
      photos,
      expiresAt: Date.now() + CLIENT_TTL_MS,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // localStorage dolu veya erişilemez olabilir; sessizce geç
  }
}

async function fetchPlacePhotos(
  place: string,
  city: string
): Promise<PlacePhotosResponse> {
  const trimmedPlace = place.trim();
  const trimmedCity = city.trim();
  const key = buildKey(trimmedPlace, trimmedCity);

  const mem = memoryCache.get(key);
  if (mem) return mem;

  const stored = readFromStorage(key);
  if (stored) {
    const result: PlacePhotosResponse = {
      place: trimmedPlace,
      city: trimmedCity,
      photos: stored,
    };
    memoryCache.set(key, result);
    return result;
  }

  const existingRequest = inFlightRequests.get(key);
  if (existingRequest) {
    return existingRequest;
  }

  const requestPromise = (async () => {
    try {
      const params = new URLSearchParams({ place: trimmedPlace });
      if (trimmedCity) {
        params.set("city", trimmedCity);
      }
      const res = await fetch(`/api/place-photos?${params.toString()}`);
      if (!res.ok) {
        return { place: trimmedPlace, city: trimmedCity, photos: [] };
      }
      const data = (await res.json()) as PlacePhotosResponse;
      const normalized: PlacePhotosResponse = {
        place: trimmedPlace,
        city: trimmedCity,
        photos: Array.isArray(data.photos) ? data.photos : [],
      };
      memoryCache.set(key, normalized);
      writeToStorage(key, normalized.photos);
      return normalized;
    } catch {
      return { place: trimmedPlace, city: trimmedCity, photos: [] };
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, requestPromise);
  return requestPromise;
}

/**
 * Mekan ve şehir bilgisine göre gerçek Wikimedia/Wikipedia fotoğraflarını getirir.
 * Bellek ve localStorage önbelleği sayesinde aynı mekan tekrar açıldığında anında yüklenir.
 */
export function usePlacePhotos(
  place: string,
  city: string,
  enabled = true
): { photos: PlacePhoto[]; isLoading: boolean } {
  const trimmedPlace = place.trim();
  const trimmedCity = city.trim();
  const cacheKey = buildKey(trimmedPlace, trimmedCity);

  const [state, setState] = useState<{
    key: string;
    photos: PlacePhoto[];
    isLoading: boolean;
  }>(() => {
    const cached = trimmedPlace ? memoryCache.get(cacheKey) : undefined;
    return {
      key: cacheKey,
      photos: cached?.photos ?? [],
      isLoading: Boolean(enabled && trimmedPlace && !cached),
    };
  });

  useEffect(() => {
    if (!enabled || !trimmedPlace) {
      return;
    }

    const mem = memoryCache.get(cacheKey);
    if (mem) {
      setState({ key: cacheKey, photos: mem.photos, isLoading: false });
      return;
    }

    let cancelled = false;
    setState((prev) =>
      prev.key === cacheKey && !prev.isLoading
        ? prev
        : { key: cacheKey, photos: [], isLoading: true }
    );

    fetchPlacePhotos(trimmedPlace, trimmedCity).then((res) => {
      if (cancelled) return;
      setState({
        key: cacheKey,
        photos: res.photos,
        isLoading: false,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, enabled, trimmedCity, trimmedPlace]);

  if (!enabled || !trimmedPlace) {
    return { photos: [], isLoading: false };
  }

  return {
    photos: state.key === cacheKey ? state.photos : [],
    isLoading: state.key === cacheKey ? state.isLoading : true,
  };
}
