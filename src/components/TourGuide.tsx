"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Badge, Button, Card } from "@/components/ui";
import { formatDistanceKm, haversineKm } from "@/lib/geo";
import type { HistoricalGuide } from "@/lib/schema";

const PROXIMITY_THRESHOLD_KM = 1.5;

export interface TourGuideProps {
  city: string;
  guides?: HistoricalGuide[];
  userLocation?: { lat: number; lng: number } | null;
  isLocating?: boolean;
  onRequestLocation?: () => void;
  onOpenGuideDetail?: (stopName: string, shortDescription?: string) => void;
}

/** Tarihi ve kültürel duraklar için sesli okuma ve konum bazlı Dijital Tur Rehberi. */
export function TourGuide({
  city,
  guides,
  userLocation = null,
  isLocating = false,
  onRequestLocation,
  onOpenGuideDetail,
}: TourGuideProps) {
  const [speakingStop, setSpeakingStop] = useState<string | null>(null);
  const speechSupported = useSyncExternalStore(
    () => () => {},
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const enrichedGuides = useMemo(() => {
    if (!guides || guides.length === 0) return [];
    return guides
      .map((guide) => {
        const distanceKm = userLocation
          ? haversineKm(userLocation.lat, userLocation.lng, guide.lat, guide.lng)
          : null;
        return {
          ...guide,
          distanceKm,
          isNearby:
            distanceKm !== null && distanceKm <= PROXIMITY_THRESHOLD_KM,
        };
      })
      .sort((a, b) => {
        if (a.isNearby && !b.isNearby) return -1;
        if (!a.isNearby && b.isNearby) return 1;
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        return 0;
      });
  }, [guides, userLocation]);

  const nearbyGuide = useMemo(
    () => enrichedGuides.find((item) => item.isNearby) ?? null,
    [enrichedGuides]
  );

  if (enrichedGuides.length === 0) {
    return null;
  }

  const handleToggleSpeech = (guide: HistoricalGuide) => {
    if (!speechSupported) return;

    if (speakingStop === guide.stopName) {
      window.speechSynthesis.cancel();
      setSpeakingStop(null);
      return;
    }

    window.speechSynthesis.cancel();
    const textToRead = `${guide.stopName}. Kim tarafından yapıldı? ${guide.builtBy}. Hangi medeniyetler kullandı? ${guide.civilizations}. Tarihi önemi: ${guide.historicalSignificance}. Efsane ve hikayesi: ${guide.legendOrStory}`;

    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = "tr-TR";
    utterance.rate = 0.98;
    utterance.onend = () => setSpeakingStop(null);
    utterance.onerror = () => setSpeakingStop(null);

    setSpeakingStop(guide.stopName);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-foreground">
              Dijital Tur Rehberi
            </h3>
            <Badge variant="primary">Tarih &amp; Efsaneler</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {city} rotasındaki tarihi noktaların geçmişi, medeniyet izleri ve
            sesli anlatımları.
          </p>
        </div>

        {onRequestLocation && (
          <Button
            type="button"
            variant={userLocation ? "secondary" : "outline"}
            size="sm"
            onClick={onRequestLocation}
            disabled={isLocating}
          >
            {isLocating
              ? "Konum kontrol ediliyor..."
              : userLocation
              ? "Konumla Yakınlığı Güncelle"
              : "Yakınımdaki Tarihi Yerleri Bul"}
          </Button>
        )}
      </div>

      {nearbyGuide && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Şu an {nearbyGuide.stopName} yakınındasınız (
                {nearbyGuide.distanceKm !== null
                  ? formatDistanceKm(nearbyGuide.distanceKm)
                  : "yakın"}
                ), tarihçesini dinleyin veya okuyun!
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Konumunuza göre bu mekanın dijital rehber kartı sizin için öne
                çıkarıldı.
              </p>
            </div>
          </div>

          {speechSupported && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => handleToggleSpeech(nearbyGuide)}
            >
              {speakingStop === nearbyGuide.stopName
                ? "Anlatımı Durdur"
                : "Tarihçesini Dinle"}
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {enrichedGuides.map((guide) => {
          const isSpeaking = speakingStop === guide.stopName;
          return (
            <article
              key={guide.stopName}
              className={`flex flex-col justify-between gap-4 rounded-xl border p-4 transition-all ${
                guide.isNearby
                  ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/25"
                  : "border-border bg-surface-muted/30"
              }`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="text-base font-semibold text-foreground">
                      {guide.stopName}
                    </h4>
                    {guide.distanceKm !== null && (
                      <span className="text-xs font-medium text-primary">
                        Konumunuza uzaklık: {formatDistanceKm(guide.distanceKm)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {guide.isNearby && (
                      <Badge variant="primary">Yakınınızda</Badge>
                    )}
                    {onOpenGuideDetail && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          onOpenGuideDetail(
                            guide.stopName,
                            guide.historicalSignificance
                          )
                        }
                      >
                        Detaylı Tarihçe &amp; Efsane
                      </Button>
                    )}
                    {speechSupported && (
                      <Button
                        type="button"
                        size="sm"
                        variant={isSpeaking ? "primary" : "outline"}
                        onClick={() => handleToggleSpeech(guide)}
                        aria-label={`${guide.stopName} sesli rehber`}
                      >
                        {isSpeaking ? "Durdur" : "Sesli Dinle"}
                      </Button>
                    )}
                  </div>
                </div>

                <dl className="grid gap-2.5 text-xs leading-relaxed">
                  <div className="rounded-lg border border-border/70 bg-surface p-2.5">
                    <dt className="font-semibold text-foreground">
                      Kim Tarafından Yapıldı?
                    </dt>
                    <dd className="mt-0.5 text-muted-foreground">
                      {guide.builtBy}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-border/70 bg-surface p-2.5">
                    <dt className="font-semibold text-foreground">
                      Medeniyetler ve Fetih Geçmişi
                    </dt>
                    <dd className="mt-0.5 text-muted-foreground">
                      {guide.civilizations}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-border/70 bg-surface p-2.5">
                    <dt className="font-semibold text-foreground">
                      Tarihi Önemi
                    </dt>
                    <dd className="mt-0.5 text-muted-foreground">
                      {guide.historicalSignificance}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5">
                    <dt className="font-semibold text-foreground">
                      Efsane ve Hikaye
                    </dt>
                    <dd className="mt-0.5 text-muted-foreground">
                      {guide.legendOrStory}
                    </dd>
                  </div>
                </dl>
              </div>
            </article>
          );
        })}
      </div>
    </Card>
  );
}
