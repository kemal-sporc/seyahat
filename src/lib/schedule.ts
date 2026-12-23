import { applyCostCalculations } from "./cost";
import { estimateTravelBetweenStops } from "./geo";
import type { Stop, TripPlan } from "./schema";

const MAX_MINUTES_IN_DAY = 23 * 60 + 55;

/** "SS:DD" biçimindeki saati gün başlangıcından itibaren dakikaya çevirir. */
export function parseTimeToMinutes(time: string): number {
  const [hoursStr, minutesStr] = time.split(":");
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return 9 * 60;
  }
  return hours * 60 + minutes;
}

/** Dakikayı 24 saatlik "SS:DD" biçimine çevirir (00:00 - 23:55 aralığında sınırlar). */
export function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(MAX_MINUTES_IN_DAY, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** Bir günün durak saatlerini, durak süreleri ve duraklar arası ulaşım süresine göre yeniden hesaplar. */
export function recalculateDayTimes(stops: Stop[], startTime?: string): Stop[] {
  if (stops.length === 0) return [];

  const initialStartMin = parseTimeToMinutes(startTime ?? stops[0].time);
  const result: Stop[] = [];

  for (let i = 0; i < stops.length; i += 1) {
    const current = stops[i];
    if (i === 0) {
      result.push({
        ...current,
        time: formatMinutesToTime(initialStartMin),
      });
      continue;
    }

    const prev = result[i - 1];
    const prevStartMin = parseTimeToMinutes(prev.time);
    const prevEndMin = prevStartMin + prev.durationMin;
    const travel = estimateTravelBetweenStops(prev, current);
    const rawNextStart = prevEndMin + travel.durationMin;
    const roundedNextStart = Math.ceil(rawNextStart / 5) * 5;

    result.push({
      ...current,
      time: formatMinutesToTime(roundedNextStart),
    });
  }

  return result;
}

/** Belirtilen gündeki bir durağı siler; saatleri ve plan maliyetlerini yeniden hesaplar. */
export function removeStopFromDay(
  plan: TripPlan,
  dayNumber: number,
  stopIndex: number,
  people: number
): TripPlan {
  const targetDay = plan.days.find((d) => d.day === dayNumber);
  if (
    !targetDay ||
    targetDay.stops.length <= 1 ||
    stopIndex < 0 ||
    stopIndex >= targetDay.stops.length
  ) {
    return plan;
  }

  const dayStartTime = targetDay.stops[0].time;

  const updatedDays = plan.days.map((day) => {
    if (day.day !== dayNumber) return day;
    const remaining = day.stops.filter((_, idx) => idx !== stopIndex);
    return {
      ...day,
      stops: recalculateDayTimes(remaining, dayStartTime),
    };
  });

  return applyCostCalculations({ ...plan, days: updatedDays }, people);
}

/** Belirtilen gündeki bir durağı yeni sıraya taşır; saatleri ve plan maliyetlerini yeniden hesaplar. */
export function moveStopInDay(
  plan: TripPlan,
  dayNumber: number,
  fromIndex: number,
  toIndex: number,
  people: number
): TripPlan {
  const targetDay = plan.days.find((d) => d.day === dayNumber);
  if (
    !targetDay ||
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= targetDay.stops.length ||
    toIndex >= targetDay.stops.length
  ) {
    return plan;
  }

  const dayStartTime = targetDay.stops[0].time;

  const updatedDays = plan.days.map((day) => {
    if (day.day !== dayNumber) return day;
    const reordered = [...day.stops];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    return {
      ...day,
      stops: recalculateDayTimes(reordered, dayStartTime),
    };
  });

  return applyCostCalculations({ ...plan, days: updatedDays }, people);
}
