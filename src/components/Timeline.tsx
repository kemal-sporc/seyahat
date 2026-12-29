"use client";

import { useState } from "react";
import { DayCard } from "@/components/DayCard";
import { Badge, Button, Card, Spinner } from "@/components/ui";
import { CATEGORY_LABELS, formatCurrencyTRY } from "@/lib/format";
import type { Stop, StopCategory, TripPlan } from "@/lib/schema";

const ALL_CATEGORIES: StopCategory[] = [
  "tarih",
  "yemek",
  "doga",
  "sanat",
  "alisveris",
  "eglence",
];

export interface TimelineProps {
  plan: TripPlan | null;
  people: number;
  startDate?: string;
  selectedDay: number;
  selectedStop: number | null;
  onSelectDay: (day: number) => void;
  onSelectStop: (stopIndex: number | null) => void;
  onMoveStop?: (day: number, fromIndex: number, toIndex: number) => void;
  onDeleteStop?: (day: number, stopIndex: number) => void;
  onRegenerateDay?: (day: number) => void;
  regeneratingDay?: number | null;
  onSuggestAlternatives?: (day: number, stopIndex: number) => void;
  suggestingStop?: { day: number; stopIndex: number } | null;
  stopAlternatives?: { day: number; stopIndex: number; options: Stop[] } | null;
  onSelectAlternative?: (day: number, stopIndex: number, stop: Stop) => void;
  onDismissAlternatives?: () => void;
  onOpenGuideDetail?: (stop: Stop) => void;
  canUndo?: boolean;
  onUndo?: () => void;
  isLoading?: boolean;
  loadingMessage?: string;
  onShowSample?: () => void;
}

/** Gün sekmeleri, kategori filtresi ve yapay zekâ uyarısı ile zaman çizelgesi görünümü. */
export function Timeline({
  plan,
  people,
  startDate,
  selectedDay,
  selectedStop,
  onSelectDay,
  onSelectStop,
  onMoveStop,
  onDeleteStop,
  onRegenerateDay,
  regeneratingDay = null,
  onSuggestAlternatives,
  suggestingStop = null,
  stopAlternatives = null,
  onSelectAlternative,
  onDismissAlternatives,
  onOpenGuideDetail,
  canUndo = false,
  onUndo,
  isLoading = false,
  loadingMessage = "Rota oluşturuluyor...",
  onShowSample,
}: TimelineProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    StopCategory | "all"
  >("all");

  if (isLoading) {
    return (
      <Card className="flex flex-col gap-5 p-6">
        <div className="flex items-center gap-3">
          <Spinner size="md" label={loadingMessage} />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">
              {loadingMessage}
            </span>
            <span className="text-xs text-muted-foreground">
              Bu işlem genellikle 5-15 saniye sürer.
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-9 w-24 animate-pulse rounded-xl bg-surface-muted"
            />
          ))}
        </div>

        <div className="flex flex-col gap-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 w-full animate-pulse rounded-2xl border border-border bg-surface-muted/60"
            />
          ))}
        </div>
      </Card>
    );
  }

  if (!plan) {
    return (
      <Card className="flex flex-col items-center justify-center gap-4 border-dashed p-8 text-center sm:p-12">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 21s-6-4.35-6-10a6 6 0 1 1 12 0c0 5.65-6 10-6 10Z" />
            <circle cx="12" cy="11" r="2" />
          </svg>
        </div>
        <div className="flex max-w-md flex-col gap-1.5">
          <h3 className="text-lg font-semibold text-foreground">
            Henüz bir rota oluşturulmadı
          </h3>
          <p className="text-sm text-muted-foreground">
            Yukarıdaki formu doldurarak size özel günlük gezi planı
            oluşturabilir veya örnek İzmit rotasını inceleyebilirsiniz.
          </p>
        </div>
        {onShowSample && (
          <Button variant="outline" onClick={onShowSample}>
            Örnek planı göster
          </Button>
        )}
      </Card>
    );
  }

  const activeDayPlan =
    plan.days.find((d) => d.day === selectedDay) ?? plan.days[0];

  const categoryCounts = activeDayPlan.stops.reduce<
    Partial<Record<StopCategory, number>>
  >((acc, stop) => {
    acc[stop.category] = (acc[stop.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-4">
      {/* Plan özet başlığı */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-foreground">{plan.city}</h2>
            <Badge variant="accent">{plan.days.length} günlük rota</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {people} kişi için hesaplanan toplam tahmini bütçe
          </p>
        </div>

        <div className="text-right">
          <span className="text-xs text-muted-foreground">Toplam Maliyet</span>
          <p className="text-xl font-bold tabular-nums text-primary">
            {formatCurrencyTRY(plan.totalCost)}
          </p>
        </div>
      </Card>

      {/* Yapay zekâ tahmini uyarısı */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200"
      >
        <svg
          className="mt-0.5 h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 8v4m0 4h.01" />
        </svg>
        <span>
          <strong>Yapay Zekâ Tahmini:</strong> Koordinat, saat, mesafe ve
          maliyet bilgileri yapay zekâ tahminidir. Ziyaret öncesinde güncel
          açılış saatlerini ve ücretleri kontrol etmeniz önerilir.
        </span>
      </div>

      {/* Gün sekmeleri ve geri alma */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Seyahat günleri"
          className="flex flex-wrap gap-2"
        >
          {plan.days.map((day) => {
            const isActive = day.day === activeDayPlan.day;
            return (
              <button
                key={day.day}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  onSelectDay(day.day);
                  onSelectStop(null);
                  setSelectedCategory("all");
                }}
                className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-surface text-foreground hover:bg-surface-muted"
                }`}
              >
                {day.day}. Gün
              </button>
            );
          })}
        </div>

        {canUndo && onUndo && (
          <Button type="button" variant="outline" size="sm" onClick={onUndo}>
            Son değişikliği geri al
          </Button>
        )}
      </div>

      {/* Kategori filtresi */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory("all");
            onSelectStop(null);
          }}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
            selectedCategory === "all"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border bg-surface text-muted-foreground hover:text-foreground"
          }`}
        >
          Tümü ({activeDayPlan.stops.length})
        </button>

        {ALL_CATEGORIES.map((category) => {
          const count = categoryCounts[category] ?? 0;
          if (count === 0) return null;
          const isActive = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              onClick={() => {
                setSelectedCategory(category);
                onSelectStop(null);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              {CATEGORY_LABELS[category]} ({count})
            </button>
          );
        })}
      </div>

      {/* Aktif gün kartı */}
      <DayCard
        dayPlan={activeDayPlan}
        city={plan.city}
        people={people}
        startDate={startDate}
        selectedStop={selectedStop}
        selectedCategory={selectedCategory}
        onSelectStop={(stopIndex) => onSelectStop(stopIndex)}
        onMoveStop={
          onMoveStop
            ? (fromIndex, toIndex) =>
                onMoveStop(activeDayPlan.day, fromIndex, toIndex)
            : undefined
        }
        onDeleteStop={
          onDeleteStop
            ? (stopIndex) => onDeleteStop(activeDayPlan.day, stopIndex)
            : undefined
        }
        onRegenerateDay={
          onRegenerateDay
            ? () => onRegenerateDay(activeDayPlan.day)
            : undefined
        }
        isRegeneratingDay={regeneratingDay === activeDayPlan.day}
        onSuggestAlternatives={
          onSuggestAlternatives
            ? (stopIndex) => onSuggestAlternatives(activeDayPlan.day, stopIndex)
            : undefined
        }
        suggestingStopIndex={
          suggestingStop?.day === activeDayPlan.day
            ? suggestingStop.stopIndex
            : null
        }
        stopAlternatives={
          stopAlternatives?.day === activeDayPlan.day
            ? {
                stopIndex: stopAlternatives.stopIndex,
                options: stopAlternatives.options,
              }
            : null
        }
        onSelectAlternative={
          onSelectAlternative
            ? (stopIndex, stop) =>
                onSelectAlternative(activeDayPlan.day, stopIndex, stop)
            : undefined
        }
        onDismissAlternatives={onDismissAlternatives}
        onOpenGuideDetail={onOpenGuideDetail}
      />
    </div>
  );
}
