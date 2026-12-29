import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export interface WeatherDay {
  date: string;
  weatherCode: number;
  label: string;
  isRainy: boolean;
  tempMax: number;
  tempMin: number;
  precipitationProb: number;
  precipitationSum: number;
}

export interface WeatherResponse {
  available: boolean;
  city: string;
  resolvedName?: string;
  days: WeatherDay[];
  isDateFallback?: boolean;
  message?: string;
}

function describeWeatherCode(code: number): { label: string; isRainy: boolean } {
  if (code === 0) return { label: "Açık", isRainy: false };
  if (code === 1) return { label: "Az bulutlu", isRainy: false };
  if (code === 2) return { label: "Parçalı bulutlu", isRainy: false };
  if (code === 3) return { label: "Çok bulutlu", isRainy: false };
  if (code === 45 || code === 48) return { label: "Sisli", isRainy: false };
  if (code >= 51 && code <= 57) return { label: "Çisenti", isRainy: true };
  if (code >= 61 && code <= 67) return { label: "Yağmurlu", isRainy: true };
  if (code >= 71 && code <= 77) return { label: "Karlı", isRainy: true };
  if (code >= 80 && code <= 82) return { label: "Sağanak yağışlı", isRainy: true };
  if (code === 85 || code === 86) return { label: "Kar sağanağı", isRainy: true };
  if (code >= 95) return { label: "Fırtınalı", isRainy: true };
  return { label: "Değişken", isRainy: false };
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`weather:${ip}`, 20, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        available: false,
        city: "",
        days: [],
        message: "Çok fazla hava durumu isteği gönderildi. Lütfen biraz bekleyin.",
      } satisfies WeatherResponse,
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city")?.trim() ?? "";
  const rawDays = Number(searchParams.get("days") ?? "3");
  const days = Number.isFinite(rawDays)
    ? Math.min(5, Math.max(1, Math.round(rawDays)))
    : 3;
  const startDateParam = searchParams.get("startDate")?.trim() ?? "";

  if (city.length < 2 || city.length > 80 || !/\p{L}/u.test(city)) {
    return NextResponse.json(
      {
        available: false,
        city,
        days: [],
        message: "Geçerli bir şehir adı gerekli.",
      } satisfies WeatherResponse,
      { status: 400 }
    );
  }

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city
    )}&count=1&language=tr&format=json`;
    const geoRes = await fetch(geoUrl, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 3600 },
    });

    if (!geoRes.ok) {
      return NextResponse.json({
        available: false,
        city,
        days: [],
        message: "Şehir konumu alınamadı.",
      } satisfies WeatherResponse);
    }

    const geoData = (await geoRes.json()) as {
      results?: Array<{
        latitude: number;
        longitude: number;
        name: string;
        country?: string;
      }>;
    };

    const first = geoData.results?.[0];
    if (!first) {
      return NextResponse.json({
        available: false,
        city,
        days: [],
        message: "Şehir için hava durumu konumu bulunamadı.",
      } satisfies WeatherResponse);
    }

    let dateRangeQuery = `forecast_days=${days}`;
    let isDateFallback = false;

    if (/^\d{4}-\d{2}-\d{2}$/.test(startDateParam)) {
      const start = new Date(`${startDateParam}T00:00:00Z`);
      const now = new Date();
      const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      const diffDays = Math.round((start.getTime() - todayUtc) / 86_400_000);
      if (diffDays >= 0 && diffDays + days <= 15) {
        const end = new Date(start.getTime() + (days - 1) * 86_400_000);
        const endIso = end.toISOString().slice(0, 10);
        dateRangeQuery = `start_date=${startDateParam}&end_date=${endIso}`;
      } else {
        isDateFallback = true;
      }
    }

    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${first.latitude}&longitude=${first.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&timezone=auto&${dateRangeQuery}`;
    const forecastRes = await fetch(forecastUrl, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 1800 },
    });

    if (!forecastRes.ok) {
      return NextResponse.json({
        available: false,
        city,
        days: [],
        message: "Hava durumu tahmini şu anda alınamıyor.",
      } satisfies WeatherResponse);
    }

    const forecastData = (await forecastRes.json()) as {
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
        precipitation_sum?: number[];
      };
    };

    const daily = forecastData.daily;
    const dates = daily?.time ?? [];
    if (dates.length === 0) {
      return NextResponse.json({
        available: false,
        city,
        days: [],
        message: "Günlük hava verisi boş döndü.",
      } satisfies WeatherResponse);
    }

    const parsedDays: WeatherDay[] = dates.slice(0, days).map((date, idx) => {
      const code = daily?.weather_code?.[idx] ?? 0;
      const prob = daily?.precipitation_probability_max?.[idx] ?? 0;
      const sum = daily?.precipitation_sum?.[idx] ?? 0;
      const desc = describeWeatherCode(code);
      const isRainy = desc.isRainy || prob >= 55 || sum >= 1.5;

      return {
        date,
        weatherCode: code,
        label: desc.label,
        isRainy,
        tempMax: Math.round(daily?.temperature_2m_max?.[idx] ?? 0),
        tempMin: Math.round(daily?.temperature_2m_min?.[idx] ?? 0),
        precipitationProb: Math.round(prob),
        precipitationSum: Number(sum.toFixed(1)),
      };
    });

    const resolvedName = first.country
      ? `${first.name}, ${first.country}`
      : first.name;

    return NextResponse.json({
      available: true,
      city,
      resolvedName,
      days: parsedDays,
      ...(isDateFallback ? { isDateFallback: true } : {}),
    } satisfies WeatherResponse);
  } catch {
    return NextResponse.json({
      available: false,
      city,
      days: [],
      message: "Hava durumu servisine erişilemedi.",
    } satisfies WeatherResponse);
  }
}
