import { describe, expect, it } from "vitest";
import {
  applyCostCalculations,
  calculateCategoryBreakdown,
  calculateDayCost,
  calculateTotalCost,
} from "./cost";
import { SAMPLE_IZMIT_PLAN, SAMPLE_IZMIT_REQUEST } from "./sample";

describe("cost calculations", () => {
  it("gün maliyetini kişi sayısıyla çarparak hesaplar", () => {
    const stops = SAMPLE_IZMIT_PLAN.days[0].stops;
    const perPersonSum = stops.reduce((sum, s) => sum + s.cost, 0);
    expect(calculateDayCost(stops, 1)).toBe(perPersonSum);
    expect(calculateDayCost(stops, 3)).toBe(perPersonSum * 3);
  });

  it("genel toplamı gün toplamlarından hesaplar", () => {
    const expected = SAMPLE_IZMIT_PLAN.days.reduce(
      (sum, d) => sum + d.dayCost,
      0
    );
    expect(calculateTotalCost(SAMPLE_IZMIT_PLAN.days)).toBe(expected);
  });

  it("applyCostCalculations yapay zekâdan gelen hatalı toplamları düzeltir", () => {
    const corrupted = {
      ...SAMPLE_IZMIT_PLAN,
      totalCost: 999999,
      days: SAMPLE_IZMIT_PLAN.days.map((d) => ({ ...d, dayCost: 1 })),
    };

    const recalculated = applyCostCalculations(
      corrupted,
      SAMPLE_IZMIT_REQUEST.people
    );

    expect(recalculated.days[0].dayCost).toBe(
      calculateDayCost(corrupted.days[0].stops, SAMPLE_IZMIT_REQUEST.people)
    );
    expect(recalculated.totalCost).toBe(calculateTotalCost(recalculated.days));
  });

  it("kategori dağılımını toplamla tutarlı şekilde hesaplar", () => {
    const breakdown = calculateCategoryBreakdown(
      SAMPLE_IZMIT_PLAN,
      SAMPLE_IZMIT_REQUEST.people
    );
    const sumByCategories = breakdown.reduce((sum, b) => sum + b.totalCost, 0);
    expect(sumByCategories).toBe(SAMPLE_IZMIT_PLAN.totalCost);
    expect(breakdown.length).toBeGreaterThan(0);
  });
});
