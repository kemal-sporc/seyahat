"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { Badge, Button, Card } from "@/components/ui";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  formatCurrencyTRY,
  formatDuration,
} from "@/lib/format";
import { estimateTravelBetweenStops } from "@/lib/geo";
import type { Stop, StopCategory, TripPlan } from "@/lib/schema";

const DAY_COLORS = [
  "#0f766e", // 1. Gün: Teal
  "#2563eb", // 2. Gün: Mavi
  "#d97706", // 3. Gün: Kehribar
  "#7c3aed", // 4. Gün: Mor
  "#db2777", // 5. Gün: Pembe
] as const;

const ALL_CATEGORIES: StopCategory[] = [
  "tarih",
  "yemek",
  "doga",
  "sanat",
  "alisveris",
  "eglence",
];

export interface UserCoordinates {
  lat: number;
  lng: number;
}

export interface MapViewProps {
  plan: TripPlan | null;
  selectedDay: number;
  selectedStop: number | null;
  onSelectDay?: (day: number) => void;
  onSelectStop?: (stopIndex: number | null) => void;
  userLocation?: UserCoordinates | null;
  isLocating?: boolean;
  locationError?: string | null;
  onRequestLocation?: () => void;
}

interface VisibleStopItem {
  day: number;
  stopIndex: number;
  stop: Stop;
  color: string;
}

function createUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: "custom-user-location-marker",
    html: `<div style="
      width:18px;
      height:18px;
      border-radius:9999px;
      background:#2563eb;
      border:3px solid #ffffff;
      box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.28), 0 2px 8px rgba(15, 23, 42, 0.35);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });
}

function createNumberedIcon(
  number: number,
  color: string,
  isSelected: boolean
): L.DivIcon {
  const size = isSelected ? 34 : 28;
  const ring = isSelected
    ? "box-shadow: 0 0 0 4px rgba(20, 184, 166, 0.35), 0 4px 12px rgba(15, 23, 42, 0.35);"
    : "box-shadow: 0 2px 8px rgba(15, 23, 42, 0.3);";

  return L.divIcon({
    className: "custom-numbered-marker",
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${color};
      color:#ffffff;
      border:2.5px solid #ffffff;
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:700;
      font-size:${isSelected ? 13 : 12}px;
      line-height:1;
      transition:transform 0.15s ease;
      ${ring}
    ">${number}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2) - 4],
  });
}

interface MapControllerProps {
  positions: [number, number][];
  fitKey: string;
  isFullscreen: boolean;
  selectedPosition: [number, number] | null;
  selectedMarkerKey: string | null;
  markerRefs: React.MutableRefObject<Record<string, L.Marker | null>>;
}

function MapController({
  positions,
  fitKey,
  isFullscreen,
  selectedPosition,
  selectedMarkerKey,
  markerRefs,
}: MapControllerProps) {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [map, isFullscreen]);

  useEffect(() => {
    const container = map.getContainer();
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    if (positions.length === 0 || selectedPosition !== null) return;

    const bounds = L.latLngBounds(positions);
    map.fitBounds(bounds, {
      padding: [36, 36],
      maxZoom: 15,
      animate: true,
    });
  }, [map, positions, fitKey, selectedPosition]);

  useEffect(() => {
    if (!selectedPosition || !selectedMarkerKey) return;

    map.flyTo(selectedPosition, Math.max(map.getZoom(), 15), {
      animate: true,
      duration: 0.7,
    });

    const timer = window.setTimeout(() => {
      const marker = markerRefs.current[selectedMarkerKey];
      if (marker) {
        marker.openPopup();
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [map, selectedPosition, selectedMarkerKey, markerRefs]);

  return null;
}

/** Etkileşimli Leaflet rota haritası bileşeni. */
export function MapView({
  plan,
  selectedDay,
  selectedStop,
  onSelectDay,
  onSelectStop,
  userLocation = null,
  isLocating = false,
  locationError = null,
  onRequestLocation,
}: MapViewProps) {
  const [viewMode, setViewMode] = useState<"day" | "all">("day");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fitCounter, setFitCounter] = useState<number>(0);
  const [showNavRoute, setShowNavRoute] = useState<boolean>(false);
  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen]);

  const visibleDays = useMemo(() => {
    if (!plan) return [];
    if (viewMode === "all") return plan.days;
    const active =
      plan.days.find((d) => d.day === selectedDay) ?? plan.days[0];
    return active ? [active] : [];
  }, [plan, selectedDay, viewMode]);

  const visibleStops = useMemo<VisibleStopItem[]>(() => {
    const items: VisibleStopItem[] = [];
    for (const dayPlan of visibleDays) {
      const dayColor = DAY_COLORS[(dayPlan.day - 1) % DAY_COLORS.length];
      dayPlan.stops.forEach((stop, index) => {
        const color =
          viewMode === "all"
            ? dayColor
            : CATEGORY_COLORS[stop.category].hex;
        items.push({
          day: dayPlan.day,
          stopIndex: index,
          stop,
          color,
        });
      });
    }
    return items;
  }, [visibleDays, viewMode]);

  const allPositions = useMemo<[number, number][]>(
    () => visibleStops.map((item) => [item.stop.lat, item.stop.lng]),
    [visibleStops]
  );

  const presentCategories = useMemo<StopCategory[]>(() => {
    const set = new Set(visibleStops.map((item) => item.stop.category));
    return ALL_CATEGORIES.filter((cat) => set.has(cat));
  }, [visibleStops]);

  const fitKey = `${plan?.city ?? "none"}-${selectedDay}-${viewMode}-${fitCounter}`;

  const selectedItem = useMemo(
    () =>
      selectedStop !== null
        ? visibleStops.find(
            (item) =>
              item.day === selectedDay && item.stopIndex === selectedStop
          ) ?? null
        : null,
    [visibleStops, selectedDay, selectedStop]
  );

  const selectedPosition = useMemo<[number, number] | null>(
    () =>
      selectedItem
        ? [selectedItem.stop.lat, selectedItem.stop.lng]
        : null,
    [selectedItem]
  );

  const navTargetStop = useMemo<Stop | null>(
    () => selectedItem?.stop ?? visibleStops[0]?.stop ?? null,
    [selectedItem, visibleStops]
  );

  const navTravel = useMemo(() => {
    if (!userLocation || !navTargetStop) return null;
    return estimateTravelBetweenStops(userLocation, navTargetStop);
  }, [userLocation, navTargetStop]);

  const handleDrawRouteFromUser = () => {
    if (!userLocation) {
      setShowNavRoute(true);
      onRequestLocation?.();
      return;
    }
    setShowNavRoute((prev) => !prev);
    setFitCounter((n) => n + 1);
  };

  const selectedMarkerKey = selectedItem
    ? `${selectedItem.day}-${selectedItem.stopIndex}`
    : null;

  const defaultCenter: [number, number] =
    allPositions[0] ?? [40.7654, 29.9408];

  const mapContent = (
    <Card
      className={
        isFullscreen
          ? "flex h-full w-full flex-col gap-3 rounded-2xl p-4 sm:p-5"
          : "flex flex-col gap-3 p-4 sm:p-5"
      }
    >
      {/* Üst kontrol çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-foreground">
            Rota Haritası
          </h3>
          {plan && (
            <Badge variant="default">
              {viewMode === "all" ? "Tüm günler" : `${selectedDay}. Gün`}
            </Badge>
          )}
        </div>

        {plan && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-xl border border-border bg-surface-muted/60 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("day")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === "day"
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Seçili gün
              </button>
              <button
                type="button"
                onClick={() => setViewMode("all")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === "all"
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Tüm günler
              </button>
            </div>

            <Button
              type="button"
              variant={showNavRoute && userLocation ? "primary" : "outline"}
              size="sm"
              onClick={handleDrawRouteFromUser}
              disabled={isLocating}
              title="Anlık konumunuzdan seçili durağa rota çizin"
            >
              {isLocating
                ? "Konum alınıyor..."
                : showNavRoute && userLocation
                ? "Rotayı Gizle"
                : "Konumumdan Rota Çiz"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onSelectStop?.(null);
                setFitCounter((n) => n + 1);
              }}
              title="Rotayı haritaya sığdır"
            >
              Rotayı sığdır
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? "Tam ekrandan çık" : "Tam ekran"}
            >
              {isFullscreen ? "Küçült" : "Tam ekran"}
            </Button>
          </div>
        )}
      </div>

      {/* Harita veya boş durum */}
      {!plan || visibleStops.length === 0 ? (
        <div className="flex h-[360px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-muted/30 p-6 text-center text-sm text-muted-foreground">
          <p className="font-medium text-foreground">
            Harita görünümü hazır
          </p>
          <p>
            Bir rota oluşturduğunuzda veya örnek planı açtığınızda duraklar ve
            günlük rota çizgisi burada görüntülenir.
          </p>
        </div>
      ) : (
        <div
          className={
            isFullscreen
              ? "relative min-h-0 flex-1 overflow-hidden rounded-xl border border-border"
              : "relative h-[380px] overflow-hidden rounded-xl border border-border sm:h-[420px]"
          }
        >
          <MapContainer
            center={defaultCenter}
            zoom={13}
            scrollWheelZoom={true}
            className="h-full w-full z-0"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıda bulunanları'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapController
              positions={
                showNavRoute && userLocation && navTargetStop
                  ? [
                      ...allPositions,
                      [userLocation.lat, userLocation.lng],
                      [navTargetStop.lat, navTargetStop.lng],
                    ]
                  : allPositions
              }
              fitKey={`${fitKey}-${showNavRoute && userLocation ? "nav" : "std"}`}
              isFullscreen={isFullscreen}
              selectedPosition={showNavRoute && userLocation ? null : selectedPosition}
              selectedMarkerKey={selectedMarkerKey}
              markerRefs={markerRefs}
            />

            {userLocation && (
              <Marker
                position={[userLocation.lat, userLocation.lng]}
                icon={createUserLocationIcon()}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold text-foreground">
                      Mevcut Konumunuz
                    </p>
                    <p className="text-muted-foreground tabular-nums">
                      {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}

            {showNavRoute && userLocation && navTargetStop && (
              <Polyline
                positions={[
                  [userLocation.lat, userLocation.lng],
                  [navTargetStop.lat, navTargetStop.lng],
                ]}
                pathOptions={{
                  color: "#2563eb",
                  weight: 4,
                  opacity: 0.9,
                  dashArray: "8 6",
                }}
              />
            )}

            {visibleDays.map((dayPlan) => {
              const positions = dayPlan.stops.map(
                (stop) => [stop.lat, stop.lng] as [number, number]
              );
              const lineColor =
                viewMode === "all"
                  ? DAY_COLORS[(dayPlan.day - 1) % DAY_COLORS.length]
                  : "#0f766e";

              return (
                <Polyline
                  key={`line-day-${dayPlan.day}`}
                  positions={positions}
                  pathOptions={{
                    color: lineColor,
                    weight: 3.5,
                    opacity: 0.8,
                    dashArray: viewMode === "all" ? undefined : "6 6",
                  }}
                />
              );
            })}

            {visibleStops.map(({ day, stopIndex, stop, color }) => {
              const isSelected =
                day === selectedDay && selectedStop === stopIndex;
              const markerKey = `${day}-${stopIndex}`;

              return (
                <Marker
                  key={`marker-${day}-${stopIndex}-${stop.name}`}
                  ref={(ref) => {
                    markerRefs.current[markerKey] = ref;
                  }}
                  position={[stop.lat, stop.lng]}
                  icon={createNumberedIcon(stopIndex + 1, color, isSelected)}
                  eventHandlers={{
                    click: () => {
                      if (day !== selectedDay) {
                        onSelectDay?.(day);
                      }
                      onSelectStop?.(stopIndex);
                    },
                  }}
                >
                  <Popup>
                    <div className="flex min-w-[200px] max-w-[240px] flex-col gap-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-primary">
                          {viewMode === "all"
                            ? `${day}. Gün · #${stopIndex + 1}`
                            : `Durak #${stopIndex + 1}`}
                        </span>
                        <span className="rounded-md bg-surface-muted px-1.5 py-0.5 font-medium text-foreground">
                          {CATEGORY_LABELS[stop.category]}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        {stop.name}
                      </p>
                      <p className="text-muted-foreground">
                        {stop.time} · {formatDuration(stop.durationMin)} ·{" "}
                        {stop.cost === 0
                          ? "Ücretsiz"
                          : formatCurrencyTRY(stop.cost)}
                      </p>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${stop.lat},${stop.lng}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex font-medium text-primary underline underline-offset-2"
                      >
                        Google Haritalar&apos;da aç
                      </a>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      )}

      {/* Canlı Navigasyon Bilgi Çubuğu */}
      {locationError && (
        <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          {locationError}
        </p>
      )}

      {plan && navTargetStop && (showNavRoute || userLocation) && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-foreground">
                Hedef: {navTargetStop.name}
              </span>
              {navTravel && (
                <p className="mt-0.5 text-muted-foreground">
                  Konumunuza uzaklık: <strong>{navTravel.label}</strong>
                </p>
              )}
            </div>
            {!userLocation && onRequestLocation && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onRequestLocation}
                disabled={isLocating}
              >
                {isLocating ? "Konum alınıyor..." : "Konumumu Güncelle"}
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={
                userLocation
                  ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${navTargetStop.lat},${navTargetStop.lng}`
                  : `https://www.google.com/maps/dir/?api=1&destination=${navTargetStop.lat},${navTargetStop.lng}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg border border-border bg-surface px-2.5 py-1.5 font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              Google Maps Yol Tarifi
            </a>
            <a
              href={
                userLocation
                  ? `https://yandex.com.tr/maps/?rtext=${userLocation.lat},${userLocation.lng}~${navTargetStop.lat},${navTargetStop.lng}&rtt=auto`
                  : `https://yandex.com.tr/maps/?pt=${navTargetStop.lng},${navTargetStop.lat}&z=15&l=map`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg border border-border bg-surface px-2.5 py-1.5 font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              Yandex Maps
            </a>
            <a
              href={
                userLocation
                  ? `https://maps.apple.com/?saddr=${userLocation.lat},${userLocation.lng}&daddr=${navTargetStop.lat},${navTargetStop.lng}`
                  : `https://maps.apple.com/?daddr=${navTargetStop.lat},${navTargetStop.lng}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg border border-border bg-surface px-2.5 py-1.5 font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              Apple Maps
            </a>
          </div>
        </div>
      )}

      {/* Lejant */}
      {plan && visibleStops.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-muted-foreground">
          {viewMode === "day"
            ? presentCategories.map((category) => (
                <span
                  key={category}
                  className="inline-flex items-center gap-1.5"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[category].hex }}
                  />
                  <span>{CATEGORY_LABELS[category]}</span>
                </span>
              ))
            : plan.days.map((dayPlan) => {
                const color =
                  DAY_COLORS[(dayPlan.day - 1) % DAY_COLORS.length];
                return (
                  <button
                    key={dayPlan.day}
                    type="button"
                    onClick={() => {
                      onSelectDay?.(dayPlan.day);
                      onSelectStop?.(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-surface-muted hover:text-foreground"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span>{dayPlan.day}. Gün</span>
                  </button>
                );
              })}
        </div>
      )}
    </Card>
  );

  if (isFullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 bg-background/95 p-3 backdrop-blur-xs sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Tam ekran rota haritası"
      >
        {mapContent}
      </div>
    );
  }

  return mapContent;
}
