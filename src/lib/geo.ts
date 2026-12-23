import type { Stop, TripPlan } from "./schema";

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** İki koordinat arasındaki Haversine mesafesini km cinsinden hesaplar. */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/** Verilen durakların ağırlık merkezini (medyan/ortalama koordinat) hesaplar. */
export function computeCentroid(
  stops: Pick<Stop, "lat" | "lng">[]
): { lat: number; lng: number } | null {
  if (stops.length === 0) return null;

  // Tekil uç koordinatların ortalamayı bozmaması için medyan kullan
  const sortedLat = [...stops].map((s) => s.lat).sort((a, b) => a - b);
  const sortedLng = [...stops].map((s) => s.lng).sort((a, b) => a - b);
  const mid = Math.floor(stops.length / 2);

  const lat =
    stops.length % 2 === 0
      ? (sortedLat[mid - 1] + sortedLat[mid]) / 2
      : sortedLat[mid];
  const lng =
    stops.length % 2 === 0
      ? (sortedLng[mid - 1] + sortedLng[mid]) / 2
      : sortedLng[mid];

  return { lat, lng };
}

/** Ağırlık merkezinden maxKm (varsayılan 50 km) daha uzak durakları eler. */
export function filterOutlierStops(
  plan: TripPlan,
  maxKm = 50
): TripPlan {
  const allStops = plan.days.flatMap((d) => d.stops);
  const centroid = computeCentroid(allStops);
  if (!centroid) return plan;

  const days = plan.days.map((day) => {
    const filtered = day.stops.filter(
      (stop) =>
        haversineKm(centroid.lat, centroid.lng, stop.lat, stop.lng) <= maxKm
    );
    // Gün tamamen boş kalırsa en yakın durağı koru
    if (filtered.length === 0 && day.stops.length > 0) {
      const closest = [...day.stops].sort(
        (a, b) =>
          haversineKm(centroid.lat, centroid.lng, a.lat, a.lng) -
          haversineKm(centroid.lat, centroid.lng, b.lat, b.lng)
      )[0];
      return { ...day, stops: [closest] };
    }
    return { ...day, stops: filtered };
  });

  return { ...plan, days };
}

export interface StopTravelEstimate {
  distanceKm: number;
  mode: "walk" | "drive";
  durationMin: number;
  label: string;
}

/** Mesafeyi metre veya kilometre cinsinden Türkçe metne dönüştürür. */
export function formatDistanceKm(km: number): string {
  if (km < 1) {
    return `${Math.max(10, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1).replace(".", ",")} km`;
}

/** İki durak arasındaki kuş uçuşu mesafeyi ve tahmini yürüme/araç süresini hesaplar. */
export function estimateTravelBetweenStops(
  from: Pick<Stop, "lat" | "lng">,
  to: Pick<Stop, "lat" | "lng">
): StopTravelEstimate {
  const distanceKm = haversineKm(from.lat, from.lng, to.lat, to.lng);
  const isWalking = distanceKm <= 1.2;

  if (isWalking) {
    // Ortalama şehir içi yürüyüş hızı ~4.5 km/sa
    const durationMin = Math.max(1, Math.round((distanceKm / 4.5) * 60));
    return {
      distanceKm,
      mode: "walk",
      durationMin,
      label: `${formatDistanceKm(distanceKm)} · ~${durationMin} dk yürüyüş`,
    };
  }

  // Ortalama şehir içi araç/toplu taşıma hızı ~25 km/sa
  const durationMin = Math.max(3, Math.round((distanceKm / 25) * 60));
  return {
    distanceKm,
    mode: "drive",
    durationMin,
    label: `${formatDistanceKm(distanceKm)} · ~${durationMin} dk araç`,
  };
}

/** Bir gündeki ardışık duraklar arasındaki toplam mesafeyi (km) hesaplar. */
export function calculateDayTotalDistanceKm(
  stops: Pick<Stop, "lat" | "lng">[]
): number {
  if (stops.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < stops.length; i += 1) {
    total += haversineKm(
      stops[i - 1].lat,
      stops[i - 1].lng,
      stops[i].lat,
      stops[i].lng
    );
  }
  return total;
}
