"use client";

import { useEffect, useState } from "react";
import type { WeatherDay, WeatherResponse } from "@/app/api/weather/route";
import { Badge, Button, Card } from "@/components/ui";

interface WeatherProps {
  city: string;
  daysCount: number;
  startDate?: string;
  regeneratingDay: number | null;
  onRegenerateIndoor: (day: number) => void;
  onWeatherChange?: (days: WeatherDay[]) => void;
}

function getWeatherIcon(code: number): string {
  if (code === 0) return "☀️";
  if (code === 1 || code === 2) return "⛅";
  if (code === 3) return "☁️";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 51 && code <= 67) return "🌧️";
  if (code >= 71 && code <= 77) return "❄️";
  if (code >= 80 && code <= 82) return "🌦️";
  if (code >= 85 && code <= 86) return "🌨️";
  if (code >= 95) return "⛈️";
  return "🌤️";
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    weekday: "short",
  }).format(date);
}

export function Weather({
  city,
  daysCount,
  startDate,
  regeneratingDay,
  onRegenerateIndoor,
  onWeatherChange,
}: WeatherProps) {
  const [data, setData] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchWeather() {
      setLoading(true);
      try {
        const dateParam = startDate ? `&startDate=${encodeURIComponent(startDate)}` : "";
        const res = await fetch(
          `/api/weather?city=${encodeURIComponent(city)}&days=${daysCount}${dateParam}`,
          { signal: controller.signal }
        );
        const json = (await res.json()) as WeatherResponse;
        if (controller.signal.aborted) return;
        setData(json);
        onWeatherChange?.(json.available ? json.days : []);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setData({
          available: false,
          city,
          days: [],
          message: "Hava durumu bilgisi şu anda alınamıyor.",
        });
        onWeatherChange?.([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    if (city.trim().length >= 2) {
      fetchWeather();
    }

    return () => {
      controller.abort();
    };
  }, [city, daysCount, startDate, onWeatherChange]);

  if (loading) {
    return (
      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="h-5 w-44 animate-pulse rounded bg-surface-muted" />
          <div className="h-5 w-24 animate-pulse rounded bg-surface-muted" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: daysCount }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted/50"
            />
          ))}
        </div>
      </Card>
    );
  }

  if (!data || !data.available || data.days.length === 0) {
    return (
      <Card className="border-dashed p-4 sm:p-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>
            {data?.message ?? "Hava durumu tahmini şu anda alınamıyor."}
          </span>
          <Badge variant="default">Open-Meteo</Badge>
        </div>
      </Card>
    );
  }

  const rainyDays = data.days
    .map((d, idx) => ({ ...d, dayNumber: idx + 1 }))
    .filter((d) => d.isRainy);

  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Hava Durumu Tahmini
          </h3>
          <p className="text-xs text-muted-foreground">
            {data.resolvedName ?? data.city} için{" "}
            {data.isDateFallback
              ? `seçilen tarih 14 günlük tahmin aralığı dışında olduğundan güncel ${data.days.length} günlük`
              : `${data.days.length} günlük`}{" "}
            Open-Meteo tahmini
          </p>
        </div>
        <Badge variant={rainyDays.length > 0 ? "warning" : "accent"}>
          {rainyDays.length > 0
            ? `${rainyDays.length} yağışlı gün`
            : "Açık / Uygun hava"}
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {data.days.map((day, idx) => {
          const dayNum = idx + 1;
          const isBusy = regeneratingDay !== null;
          const isThisRegenerating = regeneratingDay === dayNum;

          return (
            <div
              key={day.date}
              className={`flex flex-col justify-between gap-2 rounded-xl border p-3.5 ${
                day.isRainy
                  ? "border-warning/50 bg-warning/5"
                  : "border-border bg-surface-muted/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-primary">
                    {dayNum}. Gün
                  </span>
                  <p className="text-xs text-muted-foreground">
                    {formatShortDate(day.date)}
                  </p>
                </div>
                <span className="text-2xl leading-none" aria-hidden="true">
                  {getWeatherIcon(day.weatherCode)}
                </span>
              </div>

              <div>
                <p className="text-sm font-medium text-foreground">
                  {day.label}
                </p>
                <div className="mt-1 flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                  <span>
                    {day.tempMin}° /{" "}
                    <strong className="text-foreground">{day.tempMax}°C</strong>
                  </span>
                  <span>💧 %{day.precipitationProb}</span>
                </div>
              </div>

              {day.isRainy && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isBusy}
                  onClick={() => onRegenerateIndoor(dayNum)}
                  className="mt-1 w-full text-xs print:hidden"
                >
                  {isThisRegenerating
                    ? "Yenileniyor..."
                    : "Kapalı mekan ağırlıklı yenile"}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {rainyDays.length > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs text-foreground print:hidden"
        >
          <span>
            ⚠️{" "}
            <strong>
              {rainyDays.map((d) => `${d.dayNumber}. gün`).join(", ")}
            </strong>{" "}
            için yağış bekleniyor. İsterseniz ilgili günü kapalı mekan ağırlıklı
            olarak yenileyebilirsiniz.
          </span>
        </div>
      )}
    </Card>
  );
}
