"use client";

import { Badge, Button, Card, Spinner } from "@/components/ui";
import { StopCard } from "@/components/StopCard";
import {
  CATEGORY_LABELS,
  formatCurrencyTRY,
  formatDayDateTR,
  formatDuration,
} from "@/lib/format";
import {
  calculateDayTotalDistanceKm,
  estimateTravelBetweenStops,
  formatDistanceKm,
} from "@/lib/geo";
import type { DayPlan, Stop, StopCategory } from "@/lib/schema";

export interface DayCardProps {
  dayPlan: DayPlan;
  city?: string;
  people: number;
  startDate?: string;
  selectedStop: number | null;
  selectedCategory: StopCategory | "all";
  onSelectStop: (stopIndex: number) => void;
  onMoveStop?: (fromIndex: number, toIndex: number) => void;
  onDeleteStop?: (stopIndex: number) => void;
  onRegenerateDay?: () => void;
  isRegeneratingDay?: boolean;
  onSuggestAlternatives?: (stopIndex: number) => void;
  suggestingStopIndex?: number | null;
  stopAlternatives?: { stopIndex: number; options: Stop[] } | null;
  onSelectAlternative?: (stopIndex: number, stop: Stop) => void;
  onDismissAlternatives?: () => void;
  onOpenGuideDetail?: (stop: Stop) => void;
}

/** Tek bir günün özet bilgilerini ve dikey durak zaman çizelgesini gösterir. */
export function DayCard({
  dayPlan,
  city,
  people,
  startDate,
  selectedStop,
  selectedCategory,
  onSelectStop,
  onMoveStop,
  onDeleteStop,
  onRegenerateDay,
  isRegeneratingDay = false,
  onSuggestAlternatives,
  suggestingStopIndex = null,
  stopAlternatives = null,
  onSelectAlternative,
  onDismissAlternatives,
  onOpenGuideDetail,
}: DayCardProps) {
  const dayDateLabel = formatDayDateTR(startDate, dayPlan.day);
  const totalDurationMin = dayPlan.stops.reduce(
    (sum, stop) => sum + stop.durationMin,
    0
  );
  const totalDistanceKm = calculateDayTotalDistanceKm(dayPlan.stops);

  const visibleStops = dayPlan.stops
    .map((stop, originalIndex) => ({ stop, originalIndex }))
    .filter(
      ({ stop }) =>
        selectedCategory === "all" || stop.category === selectedCategory
    );

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">{dayPlan.day}. Gün</Badge>
            {dayDateLabel && (
              <span className="text-xs font-medium text-muted-foreground">
                {dayDateLabel}
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            {dayPlan.area}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onRegenerateDay && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRegeneratingDay}
              onClick={onRegenerateDay}
            >
              {isRegeneratingDay ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner size="sm" label="Gün yenileniyor" />
                  Yenileniyor...
                </span>
              ) : (
                "Bu günü yenile"
              )}
            </Button>
          )}

          <div className="flex flex-col items-end gap-0.5">
            <span className="text-xs text-muted-foreground">
              Günlük toplam ({people} kişi)
            </span>
            <span className="text-base font-bold tabular-nums text-foreground">
              {formatCurrencyTRY(dayPlan.dayCost)}
            </span>
          </div>
        </div>
      </div>

      {/* Gün özeti: durak sayısı, toplam süre, toplam mesafe */}
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-surface-muted/50 p-3 text-center sm:text-left">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs text-muted-foreground">Durak:</span>
          <span className="text-xs font-semibold text-foreground">
            {dayPlan.stops.length} durak
          </span>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs text-muted-foreground">Toplam süre:</span>
          <span className="text-xs font-semibold text-foreground">
            {formatDuration(totalDurationMin)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs text-muted-foreground">Mesafe:</span>
          <span className="text-xs font-semibold text-foreground">
            {formatDistanceKm(totalDistanceKm)}
          </span>
        </div>
      </div>

      {visibleStops.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-muted/30 p-6 text-center text-sm text-muted-foreground">
          Seçili kategoride bu gün için durak bulunmuyor.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleStops.map(({ stop, originalIndex }, visibleIndex) => {
            const prevStop =
              visibleIndex > 0 ? visibleStops[visibleIndex - 1].stop : null;
            const travelFromPrev = prevStop
              ? estimateTravelBetweenStops(prevStop, stop)
              : null;

            const hasAlternatives =
              stopAlternatives !== null &&
              stopAlternatives.stopIndex === originalIndex;

            return (
              <div key={`${dayPlan.day}-${originalIndex}-${stop.time}-${stop.name}`} className="flex flex-col gap-3">
                <StopCard
                  stop={stop}
                  city={city}
                  index={originalIndex}
                  people={people}
                  isSelected={selectedStop === originalIndex}
                  isLast={visibleIndex === visibleStops.length - 1}
                  travelFromPrev={travelFromPrev}
                  onSelect={() => onSelectStop(originalIndex)}
                  canMoveUp={selectedCategory === "all" && originalIndex > 0}
                  canMoveDown={
                    selectedCategory === "all" &&
                    originalIndex < dayPlan.stops.length - 1
                  }
                  canDelete={dayPlan.stops.length > 1}
                  onMoveUp={
                    onMoveStop
                      ? () => onMoveStop(originalIndex, originalIndex - 1)
                      : undefined
                  }
                  onMoveDown={
                    onMoveStop
                      ? () => onMoveStop(originalIndex, originalIndex + 1)
                      : undefined
                  }
                  onDelete={
                    onDeleteStop ? () => onDeleteStop(originalIndex) : undefined
                  }
                  onSuggestAlternatives={
                    onSuggestAlternatives
                      ? () => onSuggestAlternatives(originalIndex)
                      : undefined
                  }
                  isSuggestingAlternatives={
                    suggestingStopIndex === originalIndex
                  }
                  onOpenGuideDetail={
                    onOpenGuideDetail ? () => onOpenGuideDetail(stop) : undefined
                  }
                />

                {hasAlternatives && stopAlternatives && (
                  <div className="ml-9 rounded-2xl border border-primary/30 bg-primary/5 p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">
                        Alternatif Durak Önerileri ({stopAlternatives.options.length})
                      </span>
                      {onDismissAlternatives && (
                        <button
                          type="button"
                          onClick={onDismissAlternatives}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          Kapat
                        </button>
                      )}
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {stopAlternatives.options.map((alt, altIdx) => (
                        <div
                          key={`${alt.name}-${altIdx}`}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-surface p-3"
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                              <Badge variant="default">
                                {CATEGORY_LABELS[alt.category]}
                              </Badge>
                              <span className="tabular-nums">
                                {alt.cost === 0
                                  ? "Ücretsiz"
                                  : formatCurrencyTRY(alt.cost)}
                              </span>
                            </div>
                            <h5 className="text-sm font-semibold text-foreground">
                              {alt.name}
                            </h5>
                            <p className="text-xs text-muted-foreground line-clamp-3">
                              {alt.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                            <span>
                              {alt.time} · {formatDuration(alt.durationMin)}
                            </span>
                            {onSelectAlternative && (
                              <Button
                                type="button"
                                size="sm"
                                variant="primary"
                                onClick={() =>
                                  onSelectAlternative(originalIndex, alt)
                                }
                              >
                                Bunu seç
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
