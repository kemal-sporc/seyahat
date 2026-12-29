"use client";

import { Badge, Card } from "@/components/ui";
import { BUDGET_LABELS } from "@/lib/format";
import type { BudgetLevel, HotelRecommendation } from "@/lib/schema";

export interface HotelRecommendationsProps {
  city: string;
  people: number;
  budget: BudgetLevel;
  hotels?: HotelRecommendation[];
}

function renderStars(count: number) {
  const safeCount = Math.max(1, Math.min(5, Math.round(count)));
  return (
    <span
      className="inline-flex items-center gap-0.5 text-amber-500"
      aria-label={`${safeCount} yıldızlı`}
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <svg
          key={idx}
          className={`h-3.5 w-3.5 ${
            idx < safeCount ? "fill-current" : "text-border fill-none"
          }`}
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="m12 3 2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3Z" />
        </svg>
      ))}
    </span>
  );
}

/** Bütçe ve kişi sayısına göre akıllı otel önerileri kart listesi. */
export function HotelRecommendations({
  city,
  people,
  budget,
  hotels,
}: HotelRecommendationsProps) {
  if (!hotels || hotels.length === 0) {
    return null;
  }

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Akıllı Konaklama ve Otel Önerileri
          </h3>
          <p className="text-xs text-muted-foreground">
            {city} için {people} kişi ve {BUDGET_LABELS[budget].toLowerCase()}{" "}
            bütçe düzeyine göre seçilen konaklama seçenekleri.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">{people} Kişi İçin</Badge>
          <Badge variant="default">{BUDGET_LABELS[budget]} Bütçe</Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {hotels.map((hotel) => (
          <div
            key={hotel.name}
            className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface-muted/35 p-4 transition-colors hover:border-primary/40"
          >
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {renderStars(hotel.stars)}
                  <span className="text-xs font-medium text-muted-foreground">
                    {hotel.stars} Yıldızlı
                  </span>
                </div>
                <Badge variant="accent">{hotel.budgetFitNote}</Badge>
              </div>

              <div>
                <h4 className="text-base font-semibold text-foreground">
                  {hotel.name}
                </h4>
                <p className="text-xs font-medium text-primary">{hotel.area}</p>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                {hotel.description}
              </p>
            </div>

            <div className="flex flex-col gap-1.5 rounded-lg border border-border/80 bg-surface p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Tahmini Fiyat:</span>
                <span className="font-semibold text-foreground">
                  {hotel.pricePerNightRange}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-medium text-primary">
                <svg
                  className="h-3.5 w-3.5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>{hotel.capacityNote}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
