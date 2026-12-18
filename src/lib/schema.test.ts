import { describe, expect, it } from "vitest";
import {
  SavedTripSchema,
  StopSchema,
  TripPlanSchema,
  TripRequestSchema,
} from "./schema";
import { SAMPLE_IZMIT_PLAN, SAMPLE_IZMIT_REQUEST } from "./sample";

describe("TripRequestSchema", () => {
  it("geçerli isteği doğrular", () => {
    const result = TripRequestSchema.safeParse(SAMPLE_IZMIT_REQUEST);
    expect(result.success).toBe(true);
  });

  it("gün sayısı 1-5 ve kişi sayısı 1-10 dışındaysa reddeder", () => {
    expect(
      TripRequestSchema.safeParse({ ...SAMPLE_IZMIT_REQUEST, days: 0 }).success
    ).toBe(false);
    expect(
      TripRequestSchema.safeParse({ ...SAMPLE_IZMIT_REQUEST, days: 6 }).success
    ).toBe(false);
    expect(
      TripRequestSchema.safeParse({ ...SAMPLE_IZMIT_REQUEST, people: 11 }).success
    ).toBe(false);
  });

  it("geçersiz başlangıç tarihi biçimini reddeder", () => {
    const result = TripRequestSchema.safeParse({
      ...SAMPLE_IZMIT_REQUEST,
      startDate: "15-05-2026",
    });
    expect(result.success).toBe(false);
  });
});

describe("StopSchema & TripPlanSchema", () => {
  const baseStop = SAMPLE_IZMIT_PLAN.days[0].stops[0];

  it("geçerli durak saatini ve koordinatlarını kabul eder", () => {
    expect(StopSchema.safeParse(baseStop).success).toBe(true);
  });

  it("geçersiz saat biçimini reddeder", () => {
    expect(
      StopSchema.safeParse({ ...baseStop, time: "25:00" }).success
    ).toBe(false);
    expect(
      StopSchema.safeParse({ ...baseStop, time: "9:00" }).success
    ).toBe(false);
  });

  it("enlem ve boylam sınırları dışındaki koordinatları reddeder", () => {
    expect(
      StopSchema.safeParse({ ...baseStop, lat: 95 }).success
    ).toBe(false);
    expect(
      StopSchema.safeParse({ ...baseStop, lng: -181 }).success
    ).toBe(false);
  });

  it("örnek İzmit planı 3 gün ve her günde en az 5 durakla geçerlidir", () => {
    const result = TripPlanSchema.safeParse(SAMPLE_IZMIT_PLAN);
    expect(result.success).toBe(true);
    expect(SAMPLE_IZMIT_PLAN.days).toHaveLength(3);
    for (const day of SAMPLE_IZMIT_PLAN.days) {
      expect(day.stops.length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("SavedTripSchema", () => {
  it("kayıtlı plan şemasını doğrular", () => {
    const result = SavedTripSchema.safeParse({
      id: "trip-1",
      createdAt: "2026-05-15T09:00:00.000Z",
      request: SAMPLE_IZMIT_REQUEST,
      plan: SAMPLE_IZMIT_PLAN,
    });
    expect(result.success).toBe(true);
  });
});
