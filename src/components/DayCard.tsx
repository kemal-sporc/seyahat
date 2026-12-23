"use client";

import { Badge, Card } from "@/components/ui";
import { StopCard } from "@/components/StopCard";
import {
  formatCurrencyTRY,
  formatDayDateTR,
  formatDuration,
} from "@/lib/format";
import {
  calculateDayTotalDistanceKm,
  estimateTravelBetweenStops,
  formatDistanceKm,
} from "@/lib/geo";
import type { DayPlan, StopCategory } from "@/lib/schema";

export interface DayCardProps {
  dayPlan: DayPlan;
  people: number;
  startDate?: string;
  selectedStop: number | null;
  selectedCategory: StopCategory | "all";
  onSelectStop: (stopIndex: number) => void;
  onMoveStop?: (fromIndex: number, toIndex: number) => void;
  onDeleteStop?: (stopIndex: number) => void;
}

/** Tek bir günün özet bilgilerini ve dikey durak zaman çizelgesini gösterir. */
export function DayCard({
  dayPlan,
  people,
  startDate,
  selectedStop,
  selectedCategory,
  onSelectStop,
  onMoveStop,
  onDeleteStop,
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

        <div className="flex flex-col items-end gap-0.5">
          <span className="text-xs text-muted-foreground">
            Günlük toplam ({people} kişi)
          </span>
          <span className="text-base font-bold tabular-nums text-foreground">
            {formatCurrencyTRY(dayPlan.dayCost)}
          </span>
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

            return (
              <StopCard
                key={`${dayPlan.day}-${originalIndex}-${stop.time}-${stop.name}`}
                stop={stop}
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
              />
            );
          })}
        </div>
      )}
    </Card>
  );
}
