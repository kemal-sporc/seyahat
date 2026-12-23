"use client";

import { useMemo, useState } from "react";
import { Badge, Card, Input } from "@/components/ui";
import { calculateCategoryBreakdown } from "@/lib/cost";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  formatCurrencyTRY,
} from "@/lib/format";
import type { Stop, TripPlan } from "@/lib/schema";

export interface BudgetSummaryProps {
  plan: TripPlan;
  people: number;
  onSelectStop?: (day: number, stopIndex: number) => void;
}

interface ExpensiveStopItem {
  day: number;
  stopIndex: number;
  stop: Stop;
  totalCost: number;
}

const DONUT_RADIUS = 44;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

/** Genel toplam, kişi başı, günlük dağılım, kategori grafiği ve bütçe limiti uyarısı gösterir. */
export function BudgetSummary({
  plan,
  people,
  onSelectStop,
}: BudgetSummaryProps) {
  const [budgetLimitInput, setBudgetLimitInput] = useState<string>("");

  const safePeople = Math.max(1, people);
  const perPersonTotal = Math.round(plan.totalCost / safePeople);
  const dailyAverage = Math.round(
    plan.totalCost / Math.max(1, plan.days.length)
  );

  const parsedLimit = Number(budgetLimitInput);
  const hasValidLimit =
    budgetLimitInput.trim() !== "" &&
    !Number.isNaN(parsedLimit) &&
    parsedLimit > 0;
  const isOverBudget = hasValidLimit && plan.totalCost > parsedLimit;
  const limitDiff = hasValidLimit ? Math.abs(plan.totalCost - parsedLimit) : 0;
  const limitUsagePct = hasValidLimit
    ? Math.min(100, Math.round((plan.totalCost / parsedLimit) * 100))
    : 0;

  const maxDayCost = useMemo(
    () => Math.max(1, ...plan.days.map((d) => d.dayCost)),
    [plan.days]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(plan, safePeople),
    [plan, safePeople]
  );

  const donutSegments = useMemo(() => {
    if (plan.totalCost <= 0) return [];
    let offset = 0;
    return categoryBreakdown
      .filter((item) => item.totalCost > 0)
      .map((item) => {
        const dash = (item.totalCost / plan.totalCost) * DONUT_CIRCUMFERENCE;
        const segment = {
          ...item,
          dash,
          offset,
          hex: CATEGORY_COLORS[item.category].hex,
        };
        offset += dash;
        return segment;
      });
  }, [categoryBreakdown, plan.totalCost]);

  const topExpensiveStops = useMemo<ExpensiveStopItem[]>(() => {
    const items: ExpensiveStopItem[] = [];
    for (const dayPlan of plan.days) {
      dayPlan.stops.forEach((stop, stopIndex) => {
        if (stop.cost > 0) {
          items.push({
            day: dayPlan.day,
            stopIndex,
            stop,
            totalCost: Math.round(stop.cost * safePeople),
          });
        }
      });
    }
    return items.sort((a, b) => b.totalCost - a.totalCost).slice(0, 3);
  }, [plan.days, safePeople]);

  return (
    <Card className="flex flex-col gap-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Bütçe Özeti</h3>
          <p className="text-xs text-muted-foreground">
            {safePeople} kişi, {plan.days.length} gün için tahmini maliyet
            dağılımı
          </p>
        </div>
        <Badge variant="primary">{plan.currency}</Badge>
      </div>

      {/* Üst metrikler: genel toplam, kişi başı, günlük ortalama */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <span className="text-xs text-muted-foreground">Genel Toplam</span>
          <p className="mt-1 text-xl font-bold tabular-nums text-primary">
            {formatCurrencyTRY(plan.totalCost)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <span className="text-xs text-muted-foreground">Kişi Başı</span>
          <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
            {formatCurrencyTRY(perPersonTotal)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <span className="text-xs text-muted-foreground">Günlük Ortalama</span>
          <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
            {formatCurrencyTRY(dailyAverage)}
          </p>
        </div>
      </div>

      {/* Bütçe limiti girişi ve aşım uyarısı */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/30 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full sm:max-w-xs">
            <Input
              id="budget-limit-input"
              type="number"
              min={0}
              step={100}
              label="Bütçe Limiti (₺)"
              placeholder="Örn. 4000"
              value={budgetLimitInput}
              onChange={(e) => setBudgetLimitInput(e.target.value)}
            />
          </div>
          {hasValidLimit && (
            <button
              type="button"
              onClick={() => setBudgetLimitInput("")}
              className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Limiti temizle
            </button>
          )}
        </div>

        {hasValidLimit && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Limit kullanımı</span>
              <span
                className={`font-semibold tabular-nums ${
                  isOverBudget ? "text-danger" : "text-foreground"
                }`}
              >
                %{Math.round((plan.totalCost / parsedLimit) * 100)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className={`h-full rounded-full transition-all ${
                  isOverBudget ? "bg-danger" : "bg-primary"
                }`}
                style={{ width: `${limitUsagePct}%` }}
              />
            </div>

            {isOverBudget ? (
              <div
                role="alert"
                className="mt-1 flex flex-col gap-3 rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-xs text-danger"
              >
                <div className="flex items-start gap-2">
                  <svg
                    className="mt-0.5 h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                    <path d="M12 9v4m0 4h.01" />
                  </svg>
                  <div>
                    <p className="font-semibold">
                      Bütçe limiti {formatCurrencyTRY(limitDiff)} aşıldı!
                    </p>
                    <p className="mt-0.5 opacity-90">
                      Maliyeti düşürmek için aşağıdaki en pahalı durakları
                      düzenleyebilir veya silebilirsiniz.
                    </p>
                  </div>
                </div>

                {topExpensiveStops.length > 0 && (
                  <div className="flex flex-col gap-1.5 border-t border-danger/20 pt-2.5">
                    <span className="font-semibold text-foreground">
                      En Pahalı 3 Durak
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {topExpensiveStops.map((item, idx) => (
                        <button
                          key={`${item.day}-${item.stopIndex}-${item.stop.name}`}
                          type="button"
                          onClick={() =>
                            onSelectStop?.(item.day, item.stopIndex)
                          }
                          className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-left text-foreground transition-colors hover:border-primary/40 cursor-pointer"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-danger/15 text-[11px] font-bold text-danger">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold">
                                {item.stop.name}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {item.day}. Gün ·{" "}
                                {CATEGORY_LABELS[item.stop.category]}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-bold tabular-nums text-danger">
                            {formatCurrencyTRY(item.totalCost)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Bütçe limiti içinde ({formatCurrencyTRY(limitDiff)} kaldı).
              </p>
            )}
          </div>
        )}
      </div>

      {/* Gün gün ve kategori dağılımı */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Gün gün dağılım */}
        <div className="flex flex-col gap-3">
          <h4 className="text-sm font-semibold text-foreground">
            Günlük Harcama
          </h4>
          <div className="flex flex-col gap-2.5">
            {plan.days.map((dayPlan) => {
              const widthPct =
                plan.totalCost > 0
                  ? Math.max(4, Math.round((dayPlan.dayCost / maxDayCost) * 100))
                  : 0;
              return (
                <div key={dayPlan.day} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-foreground">
                      {dayPlan.day}. Gün · {dayPlan.area}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-foreground">
                      {formatCurrencyTRY(dayPlan.dayCost)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kategori dağılımı: SVG halka grafik + Tailwind çubukları */}
        <div className="flex flex-col gap-3">
          <h4 className="text-sm font-semibold text-foreground">
            Kategori Dağılımı
          </h4>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            {/* Kütüphanesiz SVG halka grafik */}
            <div className="relative h-32 w-32 shrink-0">
              <svg
                viewBox="0 0 120 120"
                className="h-full w-full"
                role="img"
                aria-label="Kategori bütçe dağılımı halka grafiği"
              >
                <circle
                  cx="60"
                  cy="60"
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="16"
                  className="text-surface-muted"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.category}
                    cx="60"
                    cy="60"
                    r={DONUT_RADIUS}
                    fill="none"
                    stroke={seg.hex}
                    strokeWidth="16"
                    strokeDasharray={`${seg.dash} ${DONUT_CIRCUMFERENCE - seg.dash}`}
                    strokeDashoffset={-seg.offset}
                    transform="rotate(-90 60 60)"
                  />
                ))}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] text-muted-foreground">
                  {plan.totalCost === 0 ? "Plan" : "Kategori"}
                </span>
                <span className="text-xs font-bold text-foreground">
                  {plan.totalCost === 0
                    ? "Ücretsiz"
                    : `${donutSegments.length} kalem`}
                </span>
              </div>
            </div>

            {/* Kategori çubukları (yalnız Tailwind) */}
            <div className="flex w-full flex-1 flex-col gap-2.5">
              {categoryBreakdown.map((item) => (
                <div key={item.category} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          CATEGORY_COLORS[item.category].dotClass
                        }`}
                      />
                      <span className="font-medium text-foreground">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="text-muted-foreground">
                        ({item.stopCount})
                      </span>
                    </div>
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatCurrencyTRY(item.totalCost)} · %{item.percentage}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full transition-all ${
                        CATEGORY_COLORS[item.category].dotClass
                      }`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
