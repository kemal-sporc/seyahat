import type { DayPlan, Stop, StopCategory, TripPlan } from "./schema";

export interface CategoryBreakdownItem {
  category: StopCategory;
  totalCost: number;
  percentage: number;
  stopCount: number;
}

/** Bir günün toplam maliyetini kişi sayısıyla çarparak hesaplar. */
export function calculateDayCost(stops: Stop[], people: number): number {
  const safePeople = Math.max(1, people);
  const perPerson = stops.reduce((sum, stop) => sum + stop.cost, 0);
  return Math.round(perPerson * safePeople);
}

/** Tüm günlerin toplam maliyetini hesaplar. */
export function calculateTotalCost(days: DayPlan[]): number {
  return Math.round(days.reduce((sum, day) => sum + day.dayCost, 0));
}

/** Yapay zekâdan gelen toplamları yok sayıp maliyetleri kodda yeniden hesaplar. */
export function applyCostCalculations(plan: TripPlan, people: number): TripPlan {
  const days = plan.days.map((day) => ({
    ...day,
    dayCost: calculateDayCost(day.stops, people),
  }));

  return {
    ...plan,
    currency: "TRY",
    days,
    totalCost: calculateTotalCost(days),
  };
}

/** Kategori bazlı toplam harcama, durak sayısı ve yüzde dağılımını döndürür. */
export function calculateCategoryBreakdown(
  plan: TripPlan,
  people: number
): CategoryBreakdownItem[] {
  const safePeople = Math.max(1, people);
  const totals = new Map<StopCategory, { cost: number; count: number }>();

  for (const day of plan.days) {
    for (const stop of day.stops) {
      const prev = totals.get(stop.category) ?? { cost: 0, count: 0 };
      totals.set(stop.category, {
        cost: prev.cost + Math.round(stop.cost * safePeople),
        count: prev.count + 1,
      });
    }
  }

  const grandTotal = Array.from(totals.values()).reduce(
    (sum, item) => sum + item.cost,
    0
  );

  return Array.from(totals.entries())
    .map(([category, { cost, count }]) => ({
      category,
      totalCost: cost,
      stopCount: count,
      percentage: grandTotal > 0 ? Math.round((cost / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.totalCost - a.totalCost);
}
