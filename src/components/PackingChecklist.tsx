"use client";

import { useEffect, useMemo, useState } from "react";
import type { WeatherDay } from "@/app/api/weather/route";
import { Badge, Card } from "@/components/ui";
import { buildPackingItems } from "@/lib/export";
import type { TripPlan, TripRequest } from "@/lib/schema";

export interface PackingChecklistProps {
  plan: TripPlan;
  request: TripRequest | null;
  weatherDays: WeatherDay[];
}

/** Hava durumu ve gün sayısına göre "Yanına Ne Almalısın?" (Bavul Kontrol Listesi) bileşeni. */
export function PackingChecklist({
  plan,
  request,
  weatherDays,
}: PackingChecklistProps) {
  const storageKey = useMemo(
    () => `seyahat_valiz_${plan.city.trim().toLowerCase()}_${plan.days.length}`,
    [plan.city, plan.days.length]
  );

  const items = useMemo(
    () => buildPackingItems(plan, request, weatherDays),
    [plan, request, weatherDays]
  );

  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        setCheckedIds(JSON.parse(raw) as Record<string, boolean>);
      } else {
        setCheckedIds({});
      }
    } catch {
      setCheckedIds({});
    }
  }, [storageKey]);

  const handleToggle = (itemId: string) => {
    setCheckedIds((prev) => {
      const next = { ...prev, [itemId]: !prev[itemId] };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Depolama doluysa sessizce devam et
      }
      return next;
    });
  };

  if (items.length === 0) return null;

  const completedCount = items.filter((item) => checkedIds[item.id]).length;
  const progressPct = Math.round((completedCount / items.length) * 100);

  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Yanına Ne Almalısın? (Bavul Kontrol Listesi)
          </h3>
          <p className="text-xs text-muted-foreground">
            {plan.city} rotanızdaki duraklara, {plan.days.length} günlük süreye ve
            hava durumuna göre otomatik hazırlanan liste.
          </p>
        </div>
        <Badge variant={completedCount === items.length ? "accent" : "primary"}>
          {completedCount} / {items.length} hazır
        </Badge>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {items.map((item) => {
          const checked = Boolean(checkedIds[item.id]);
          return (
            <label
              key={item.id}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                checked
                  ? "border-primary/40 bg-primary/5"
                  : "border-border bg-surface-muted/30 hover:bg-surface-muted/60"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => handleToggle(item.id)}
                className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
              />
              <div className="flex flex-col gap-0.5">
                <span
                  className={`text-sm font-medium ${
                    checked
                      ? "line-through text-muted-foreground"
                      : "text-foreground"
                  }`}
                >
                  {item.label}
                </span>
                <span className="text-xs text-muted-foreground">
                  {item.reason}
                </span>
              </div>
            </label>
          );
        })}
      </div>
    </Card>
  );
}
