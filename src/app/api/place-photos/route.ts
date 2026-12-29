import { NextResponse } from "next/server";
import type { PlacePhoto, PlacePhotosResponse } from "@/lib/placePhotos";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 saat
const MAX_CACHE_ENTRIES = 500;
const FETCH_TIMEOUT_MS = 5000;
const MAX_PHOTOS = 5;

const USER_AGENT =
  "AkilliSeyahatPlanlayici/1.0 (https://github.com/akilli-seyahat; travel-planner)";

interface CacheEntry {
  data: PlacePhotosResponse;
  expiresAt: number;
}

const serverPhotoCache = new Map<string, CacheEntry>();

function getCacheKey(place: string, city: string): string {
  return `${city.trim().toLocaleLowerCase("tr-TR")}::${place.trim().toLocaleLowerCase("tr-TR")}`;
}

function getFromCache(key: string): PlacePhotosResponse | null {
  const entry = serverPhotoCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    serverPhotoCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key: string, data: PlacePhotosResponse): void {
  if (serverPhotoCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = serverPhotoCache.keys().next().value;
    if (oldestKey) {
      serverPhotoCache.delete(oldestKey);
    }
  }
  serverPhotoCache.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

const EXCLUDED_FILENAME_TERMS = [
  "flag",
  "bayrak",
  "logo",
  "icon",
  "map",
  "harita",
  "locator",
  "coat_of_arms",
  "arma",
  "commons-logo",
  "wikimedia",
  "ambox",
  "question_book",
  "padlock",
  "signature",
  "imza",
  "blank",
  "placeholder",
  "symbol",
  "chart",
  "diagram",
];

function isAcceptableImageUrl(url: string, title?: string): boolean {
  const lowerUrl = url.toLowerCase();
  if (
    lowerUrl.endsWith(".svg") ||
    lowerUrl.endsWith(".ogg") ||
    lowerUrl.endsWith(".ogv") ||
    lowerUrl.endsWith(".webm") ||
    lowerUrl.endsWith(".pdf") ||
    lowerUrl.endsWith(".tif") ||
    lowerUrl.endsWith(".tiff") ||
    lowerUrl.includes(".svg/")
  ) {
    return false;
  }

  const combined = `${lowerUrl} ${(title ?? "").toLowerCase()}`;
  return !EXCLUDED_FILENAME_TERMS.some((term) => combined.includes(term));
}

function normalizeUrl(url: string): string {
  if (url.startsWith("//")) {
    return `https:${url}`;
  }
  return url;
}

function stripHtml(html?: string): string | undefined {
  if (!html) return undefined;
  const cleaned = html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return undefined;
  return cleaned.length > 140 ? `${cleaned.slice(0, 137)}...` : cleaned;
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface WikiSearchResponse {
  query?: {
    search?: Array<{ title: string }>;
  };
}

interface WikiSummaryResponse {
  title?: string;
  description?: string;
  thumbnail?: { source?: string };
  originalimage?: { source?: string };
}

interface WikiMediaListResponse {
  items?: Array<{
    type?: string;
    title?: string;
    caption?: { text?: string };
    srcset?: Array<{ src?: string; scale?: string }>;
    original?: { source?: string };
  }>;
}

async function searchWikipediaTitle(
  lang: "tr" | "en",
  place: string,
  city: string
): Promise<string | null> {
  const queries = city.trim() ? [`${place} ${city}`, place] : [place];

  for (const q of queries) {
    const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      q
    )}&srlimit=3&format=json`;
    const data = await fetchJson<WikiSearchResponse>(searchUrl);
    const firstTitle = data?.query?.search?.[0]?.title;
    if (firstTitle) {
      return firstTitle;
    }
  }
  return null;
}

async function fetchWikipediaPhotos(
  lang: "tr" | "en",
  place: string,
  city: string
): Promise<PlacePhoto[]> {
  const title = await searchWikipediaTitle(lang, place, city);
  if (!title) return [];

  const encodedTitle = encodeURIComponent(title.replace(/\s+/g, "_"));
  const sourceLabel = lang === "tr" ? "Wikipedia (TR)" : "Wikipedia (EN)";

  const [summary, mediaList] = await Promise.all([
    fetchJson<WikiSummaryResponse>(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`
    ),
    fetchJson<WikiMediaListResponse>(
      `https://${lang}.wikipedia.org/api/rest_v1/page/media-list/${encodedTitle}`
    ),
  ]);

  const photos: PlacePhoto[] = [];

  if (summary?.originalimage?.source) {
    const orig = normalizeUrl(summary.originalimage.source);
    const thumb = normalizeUrl(summary.thumbnail?.source ?? orig);
    if (isAcceptableImageUrl(orig, summary.title)) {
      photos.push({
        url: orig,
        thumbUrl: thumb,
        alt: `${place}${city ? ` (${city})` : ""} - ${summary.title ?? place}`,
        source: sourceLabel,
        caption: summary.description,
      });
    }
  }

  if (mediaList?.items) {
    for (const item of mediaList.items) {
      if (photos.length >= MAX_PHOTOS) break;
      if (item.type !== "image") continue;

      const srcset = item.srcset ?? [];
      const bestSrc =
        srcset[srcset.length - 1]?.src ??
        srcset[0]?.src ??
        item.original?.source;
      const thumbSrc = srcset[0]?.src ?? bestSrc;

      if (!bestSrc) continue;
      const url = normalizeUrl(bestSrc);
      const thumbUrl = normalizeUrl(thumbSrc ?? bestSrc);

      if (!isAcceptableImageUrl(url, item.title)) continue;

      photos.push({
        url,
        thumbUrl,
        alt: `${place}${city ? ` (${city})` : ""} fotoğrafı`,
        source: "Wikimedia Commons",
        caption: stripHtml(item.caption?.text),
      });
    }
  }

  return photos;
}

interface CommonsSearchResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        imageinfo?: Array<{
          url?: string;
          thumburl?: string;
          mime?: string;
          extmetadata?: {
            ImageDescription?: { value?: string };
            ObjectName?: { value?: string };
          };
        }>;
      }
    >;
  };
}

async function fetchWikimediaCommonsPhotos(
  place: string,
  city: string
): Promise<PlacePhoto[]> {
  const query = city.trim() ? `${place} ${city}` : place;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=1000&format=json`;

  const data = await fetchJson<CommonsSearchResponse>(url);
  const pages = data?.query?.pages;
  if (!pages) return [];

  const photos: PlacePhoto[] = [];
  for (const page of Object.values(pages)) {
    if (photos.length >= MAX_PHOTOS) break;
    const info = page.imageinfo?.[0];
    if (!info?.url) continue;

    if (
      info.mime &&
      !["image/jpeg", "image/png", "image/webp"].includes(info.mime)
    ) {
      continue;
    }

    const fullUrl = normalizeUrl(info.thumburl ?? info.url);
    const thumbUrl = normalizeUrl(info.thumburl ?? info.url);
    if (!isAcceptableImageUrl(fullUrl, page.title)) continue;

    const caption =
      stripHtml(info.extmetadata?.ObjectName?.value) ??
      stripHtml(info.extmetadata?.ImageDescription?.value);

    photos.push({
      url: fullUrl,
      thumbUrl,
      alt: `${place}${city ? ` (${city})` : ""} - Wikimedia Commons`,
      source: "Wikimedia Commons",
      caption,
    });
  }

  return photos;
}

function deduplicatePhotos(photos: PlacePhoto[]): PlacePhoto[] {
  const seen = new Set<string>();
  const result: PlacePhoto[] = [];

  for (const photo of photos) {
    // Dosya adını URL'den çıkararak aynı görselin farklı boyutlarını tekilleştir
    const fileKey =
      photo.url.split("/").pop()?.split("?")[0]?.toLowerCase() ?? photo.url;
    if (seen.has(fileKey) || seen.has(photo.url)) continue;
    seen.add(fileKey);
    seen.add(photo.url);
    result.push(photo);
    if (result.length >= MAX_PHOTOS) break;
  }

  return result;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const place = (searchParams.get("place") ?? "").trim();
  const city = (searchParams.get("city") ?? "").trim();

  if (!place) {
    return NextResponse.json(
      { error: "Mekan adı (place) parametresi gereklidir." },
      { status: 400 }
    );
  }

  const cacheKey = getCacheKey(place, city);
  const cached = getFromCache(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  try {
    let collected: PlacePhoto[] = await fetchWikipediaPhotos("tr", place, city);

    if (collected.length < 2) {
      const enPhotos = await fetchWikipediaPhotos("en", place, city);
      collected = deduplicatePhotos([...collected, ...enPhotos]);
    }

    if (collected.length < 3) {
      const commonsPhotos = await fetchWikimediaCommonsPhotos(place, city);
      collected = deduplicatePhotos([...collected, ...commonsPhotos]);
    } else {
      collected = deduplicatePhotos(collected);
    }

    const response: PlacePhotosResponse = {
      place,
      city,
      photos: collected,
    };

    setCache(cacheKey, response);

    return NextResponse.json(response, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("[GET /api/place-photos] Fotoğraf getirme hatası:", error);
    return NextResponse.json(
      { place, city, photos: [] } satisfies PlacePhotosResponse,
      { status: 200 }
    );
  }
}
