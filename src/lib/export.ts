import type { WeatherDay } from "@/app/api/weather/route";
import {
  TripPlanSchema,
  TripRequestSchema,
  type TripPlan,
  type TripRequest,
} from "./schema";

export interface SharedPlanPayload {
  plan: TripPlan;
  request?: TripRequest;
}

export interface PackingItem {
  id: string;
  label: string;
  reason: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function formatIcsDateTime(baseIsoDate: string, dayOffset: number, timeHHMM: string, addMinutes = 0): string {
  const [y, m, d] = baseIsoDate.split("-").map(Number);
  const [hh, mm] = timeHHMM.split(":").map(Number);
  const dt = new Date(
    y || 2026,
    (m || 1) - 1,
    (d || 1) + dayOffset,
    hh || 9,
    (mm || 0) + addMinutes,
    0
  );
  return (
    `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}` +
    `T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`
  );
}

/**
 * Planı .ics (iCalendar) formatına dönüştürür.
 * `startDate` verilmezse bugünün tarihi başlangıç olarak kullanılır.
 */
export function buildTripIcs(plan: TripPlan, startDate?: string): string {
  const today = new Date();
  const fallbackIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(
    today.getDate()
  )}`;
  const baseDate =
    startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : fallbackIso;

  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Akilli Seyahat//Rota Planlayici//TR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`${plan.city} Seyahat Planı`)}`,
  ];

  plan.days.forEach((day) => {
    const dayOffset = Math.max(0, day.day - 1);
    day.stops.forEach((stop, stopIdx) => {
      const dtStart = formatIcsDateTime(baseDate, dayOffset, stop.time, 0);
      const dtEnd = formatIcsDateTime(
        baseDate,
        dayOffset,
        stop.time,
        stop.durationMin
      );
      const uid = `seyahat-d${day.day}-s${stopIdx}-${stamp}@akilliseyahat`;
      const desc = `${stop.description} (Bölge: ${day.area}, Tahmini maliyet: ${
        stop.cost === 0 ? "Ücretsiz" : `${stop.cost} TRY/kişi`
      })`;

      lines.push(
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeIcsText(`${stop.name} (${plan.city})`)}`,
        `DESCRIPTION:${escapeIcsText(desc)}`,
        `LOCATION:${escapeIcsText(`${stop.name}, ${day.area}, ${plan.city}`)}`,
        "END:VEVENT"
      );
    });
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") +
    "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Planı tarayıcının CompressionStream API'si ile sıkıştırıp URL hash'i üretir.
 */
export async function compressPlanToHash(
  payload: SharedPlanPayload
): Promise<string> {
  const json = JSON.stringify(payload);
  const encoded = new TextEncoder().encode(json);

  if (typeof CompressionStream !== "undefined") {
    const stream = new CompressionStream("gzip");
    const writer = stream.writable.getWriter();
    await writer.write(encoded);
    await writer.close();
    const compressedBuffer = await new Response(stream.readable).arrayBuffer();
    return `#plan=gz.${bytesToBase64Url(new Uint8Array(compressedBuffer))}`;
  }

  return `#plan=raw.${bytesToBase64Url(encoded)}`;
}

/**
 * URL hash'inden sıkıştırılmış planı çözer ve Zod ile doğrular.
 */
export async function decompressPlanFromHash(
  hash: string
): Promise<SharedPlanPayload | null> {
  if (!hash || !hash.startsWith("#plan=")) return null;
  const token = hash.slice("#plan=".length);

  let jsonText = "";
  if (token.startsWith("gz.")) {
    if (typeof DecompressionStream === "undefined") return null;
    const bytes = base64UrlToBytes(token.slice(3));
    const stream = new DecompressionStream("gzip");
    const writer = stream.writable.getWriter();
    await writer.write(bytes as unknown as BufferSource);
    await writer.close();
    jsonText = await new Response(stream.readable).text();
  } else if (token.startsWith("raw.")) {
    const bytes = base64UrlToBytes(token.slice(4));
    jsonText = new TextDecoder().decode(bytes);
  } else {
    return null;
  }

  const parsed: unknown = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== "object") return null;
  const obj = parsed as { plan?: unknown; request?: unknown };
  const validPlan = TripPlanSchema.safeParse(obj.plan);
  if (!validPlan.success) return null;

  const validReq = obj.request
    ? TripRequestSchema.safeParse(obj.request)
    : null;

  return {
    plan: validPlan.data,
    request: validReq?.success ? validReq.data : undefined,
  };
}

/**
 * Şehre, plan kategorilerine ve hava durumuna özel valiz listesi üretir.
 */
export function buildPackingItems(
  plan: TripPlan,
  request: TripRequest | null,
  weatherDays: WeatherDay[]
): PackingItem[] {
  const items: PackingItem[] = [
    {
      id: "id-card",
      label: "Kimlik / Pasaport ve cüzdan",
      reason: "Temel seyahat",
    },
    {
      id: "powerbank",
      label: "Telefon şarj kablosu ve powerbank",
      reason: "Harita ve rota takibi",
    },
    {
      id: "walking-shoes",
      label: "Rahat yürüyüş ayakkabısı",
      reason: `${plan.days.length} günlük ${plan.city} gezisi`,
    },
    {
      id: "clothes",
      label: `${plan.days.length} günlük yedek kıyafet ve çorap`,
      reason: "Gün sayısına göre",
    },
  ];

  const categories = new Set(
    plan.days.flatMap((d) => d.stops.map((s) => s.category))
  );

  if (categories.has("tarih") || categories.has("sanat")) {
    items.push({
      id: "museum-card",
      label: "MüzeKart / öğrenci kimliği ve kulaklık",
      reason: "Tarih ve sanat durakları",
    });
  }

  if (categories.has("doga")) {
    items.push({
      id: "water-bottle",
      label: "Su matarası ve hafif sırt çantası",
      reason: "Doğa ve açık hava durakları",
    });
  }

  if (categories.has("alisveris")) {
    items.push({
      id: "tote-bag",
      label: "Katlanabilir bez çanta",
      reason: "Alışveriş durakları",
    });
  }

  if (categories.has("eglence")) {
    items.push({
      id: "evening-outfit",
      label: "Akşam etkinliği için uygun kıyafet",
      reason: "Eğlence durakları",
    });
  }

  const hasRain = weatherDays.some((d) => d.isRainy);
  const minTemp =
    weatherDays.length > 0
      ? Math.min(...weatherDays.map((d) => d.tempMin))
      : null;
  const maxTemp =
    weatherDays.length > 0
      ? Math.max(...weatherDays.map((d) => d.tempMax))
      : null;

  if (hasRain) {
    items.push({
      id: "umbrella",
      label: "Şemsiye veya su geçirmez yağmurluk",
      reason: "Yağışlı hava tahmini",
    });
  }

  if (minTemp !== null && minTemp <= 10) {
    items.push({
      id: "warm-layer",
      label: "Kalın mont, kazak veya termal katman",
      reason: `En düşük ${minTemp}°C tahmini`,
    });
  } else if (minTemp !== null && minTemp <= 17) {
    items.push({
      id: "light-jacket",
      label: "İnce ceket veya hırka",
      reason: `${plan.city} akşamları serin olabilir (${minTemp}°C)`,
    });
  } else if (weatherDays.length === 0) {
    items.push({
      id: "light-jacket",
      label: "İnce ceket veya mevsimlik hırka",
      reason: "Akşam serinliğine karşı önlem",
    });
  }

  if (maxTemp === null || maxTemp >= 20) {
    items.push({
      id: "sun-gear",
      label: "Güneş gözlüğü, şapka ve güneş kremi",
      reason:
        maxTemp !== null
          ? `En yüksek ${maxTemp}°C tahmini`
          : "Gündüz açık hava yürüyüşleri",
    });
  }

  if ((request?.people ?? 1) > 1) {
    items.push({
      id: "first-aid",
      label: "Küçük ilk yardım / yara bandı ve ıslak mendil",
      reason: `${request?.people} kişilik grup`,
    });
  }

  return items;
}
