import { describe, expect, it } from "vitest";
import { computeCentroid, filterOutlierStops, haversineKm } from "./geo";
import { SAMPLE_IZMIT_PLAN } from "./sample";

describe("geo helpers", () => {
  it("haversineKm İstanbul - İzmit arasını yaklaşık 80-95 km hesaplar", () => {
    const km = haversineKm(41.0082, 28.9784, 40.7654, 29.9195);
    expect(km).toBeGreaterThan(75);
    expect(km).toBeLessThan(100);
  });

  it("aynı nokta için mesafeyi 0 döndürür", () => {
    expect(haversineKm(40.76, 29.92, 40.76, 29.92)).toBe(0);
  });

  it("computeCentroid medyan koordinatı döndürür ve uç değerden etkilenmez", () => {
    const centroid = computeCentroid([
      { lat: 40.76, lng: 29.92 },
      { lat: 40.77, lng: 29.93 },
      { lat: 40.75, lng: 29.91 },
      { lat: 10.0, lng: 10.0 }, // uç değer
      { lat: 40.765, lng: 29.925 },
    ]);
    expect(centroid).not.toBeNull();
    expect(centroid!.lat).toBeGreaterThan(40.7);
    expect(centroid!.lng).toBeGreaterThan(29.8);
  });

  it("filterOutlierStops 50 km dışındaki durakları eler", () => {
    const withOutlier = {
      ...SAMPLE_IZMIT_PLAN,
      days: SAMPLE_IZMIT_PLAN.days.map((day, idx) =>
        idx === 0
          ? {
              ...day,
              stops: [
                ...day.stops,
                {
                  ...day.stops[0],
                  name: "Uzak Hatalı Durak (Ankara)",
                  lat: 39.9334,
                  lng: 32.8597,
                },
              ],
            }
          : day
      ),
    };

    const filtered = filterOutlierStops(withOutlier, 50);
    const day1Names = filtered.days[0].stops.map((s) => s.name);
    expect(day1Names).not.toContain("Uzak Hatalı Durak (Ankara)");
    expect(filtered.days[0].stops.length).toBe(
      SAMPLE_IZMIT_PLAN.days[0].stops.length
    );
  });
});
