import { describe, expect, it } from "vitest";
import {
  formatMinutesToTime,
  moveStopInDay,
  parseTimeToMinutes,
  recalculateDayTimes,
  removeStopFromDay,
} from "./schedule";
import { SAMPLE_IZMIT_PLAN, SAMPLE_IZMIT_REQUEST } from "./sample";

describe("schedule calculations", () => {
  it("saat ve dakika dönüşümlerini doğru yapar", () => {
    expect(parseTimeToMinutes("09:30")).toBe(570);
    expect(formatMinutesToTime(570)).toBe("09:30");
    expect(formatMinutesToTime(9999)).toBe("23:55");
    expect(formatMinutesToTime(-10)).toBe("00:00");
  });

  it("recalculateDayTimes durak süreleri ve mesafeye göre saatleri günceller", () => {
    const stops = SAMPLE_IZMIT_PLAN.days[0].stops.slice(0, 3);
    const updated = recalculateDayTimes(stops, "09:00");

    expect(updated).toHaveLength(3);
    expect(updated[0].time).toBe("09:00");
    expect(parseTimeToMinutes(updated[1].time)).toBeGreaterThanOrEqual(
      9 * 60 + stops[0].durationMin
    );
    expect(parseTimeToMinutes(updated[2].time)).toBeGreaterThan(
      parseTimeToMinutes(updated[1].time)
    );
  });

  it("removeStopFromDay durağı siler, saatleri ve toplam maliyeti yeniden hesaplar", () => {
    const people = SAMPLE_IZMIT_REQUEST.people;
    const day1 = SAMPLE_IZMIT_PLAN.days[0];
    const removedStop = day1.stops[1];

    const updated = removeStopFromDay(SAMPLE_IZMIT_PLAN, 1, 1, people);
    const updatedDay1 = updated.days[0];

    expect(updatedDay1.stops).toHaveLength(day1.stops.length - 1);
    expect(updatedDay1.stops[0].time).toBe(day1.stops[0].time);
    expect(updatedDay1.dayCost).toBe(day1.dayCost - removedStop.cost * people);
    expect(updated.totalCost).toBe(
      SAMPLE_IZMIT_PLAN.totalCost - removedStop.cost * people
    );
  });

  it("removeStopFromDay gündeki son kalan durağı silmez", () => {
    const singleStopPlan = {
      ...SAMPLE_IZMIT_PLAN,
      days: [
        {
          ...SAMPLE_IZMIT_PLAN.days[0],
          stops: [SAMPLE_IZMIT_PLAN.days[0].stops[0]],
        },
      ],
    };

    const result = removeStopFromDay(singleStopPlan, 1, 0, 2);
    expect(result.days[0].stops).toHaveLength(1);
  });

  it("moveStopInDay durak sırasını değiştirir ve başlangıç saatini koruyarak yeniden zamanlar", () => {
    const people = SAMPLE_IZMIT_REQUEST.people;
    const day1 = SAMPLE_IZMIT_PLAN.days[0];
    const firstStopName = day1.stops[0].name;
    const secondStopName = day1.stops[1].name;

    const updated = moveStopInDay(SAMPLE_IZMIT_PLAN, 1, 0, 1, people);
    const updatedDay1 = updated.days[0];

    expect(updatedDay1.stops[0].name).toBe(secondStopName);
    expect(updatedDay1.stops[1].name).toBe(firstStopName);
    expect(updatedDay1.stops[0].time).toBe(day1.stops[0].time);
    expect(updated.totalCost).toBe(SAMPLE_IZMIT_PLAN.totalCost);
  });
});
