"use client";

import { Badge, Button, Card } from "@/components/ui";
import { BUDGET_LABELS } from "@/lib/format";
import type { BudgetLevel, LocalFood } from "@/lib/schema";

export interface LocalFoodGuideProps {
  city: string;
  budget: BudgetLevel;
  foods?: LocalFood[];
}

function buildMapsUrl(food: LocalFood, city: string, mode: "search" | "dir"): string {
  const hasCoords =
    typeof food.lat === "number" &&
    typeof food.lng === "number" &&
    Number.isFinite(food.lat) &&
    Number.isFinite(food.lng);

  const destination = hasCoords
    ? `${food.lat},${food.lng}`
    : `${food.venue}, ${city}`;

  if (mode === "dir") {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      destination
    )}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    destination
  )}`;
}

/** Şehre özgü bölgesel lezzetler ve bütçeye uygun gastronomi mekan önerileri. */
export function LocalFoodGuide({ city, budget, foods }: LocalFoodGuideProps) {
  if (!foods || foods.length === 0) {
    return null;
  }

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-foreground">
              Yerel Lezzetler &amp; Yemek Rehberi
            </h3>
            <Badge variant="accent">Gastronomi</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {city} mutfağının öne çıkan tatları ve{" "}
            {BUDGET_LABELS[budget].toLowerCase()} bütçeye uygun mekan
            önerileri.
          </p>
        </div>
        <Badge variant="default">{foods.length} Öneri</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {foods.map((food) => (
          <div
            key={`${food.name}-${food.venue}`}
            className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface-muted/35 p-4 transition-colors hover:border-primary/40"
          >
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-base font-semibold text-foreground">
                  {food.name}
                </h4>
                <Badge variant="primary" className="shrink-0">
                  {food.priceLevel}
                </Badge>
              </div>

              <p className="text-xs font-medium text-primary">{food.venue}</p>

              <div className="rounded-lg border border-border/80 bg-surface px-3 py-2 text-xs">
                <span className="font-semibold text-foreground">
                  Ne Yenmeli:{" "}
                </span>
                <span className="text-muted-foreground">{food.dish}</span>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                {food.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
              <a
                href={buildMapsUrl(food, city, "search")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1"
              >
                <Button variant="outline" size="sm" className="w-full text-xs">
                  Haritada Göster
                </Button>
              </a>
              <a
                href={buildMapsUrl(food, city, "dir")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1"
              >
                <Button variant="secondary" size="sm" className="w-full text-xs">
                  Yol Tarifi
                </Button>
              </a>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
