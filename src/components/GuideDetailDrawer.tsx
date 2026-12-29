"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { Badge, Button, Spinner } from "@/components/ui";
import { usePlacePhotos } from "@/lib/placePhotos";
import type { GuideDetailResponse } from "@/lib/schema";

export interface GuideDetailDrawerProps {
  isOpen: boolean;
  city: string;
  stopName: string;
  detail: GuideDetailResponse | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
}

/** Metni paragraflara ayırarak dergi okunabilirliğiyle sunar. */
function EditorialParagraphs({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3 text-[15px] leading-7 text-foreground/90">
      {paragraphs.map((paragraph, idx) => (
        <p key={idx}>{paragraph}</p>
      ))}
    </div>
  );
}

/**
 * Kültür dergisi / köşe yazısı estetiğinde açılan "Rehber Köşesi" yan paneli.
 * Masaüstünde sağdan, mobilde alttan açılır; Web Speech API ile Türkçe sesli dinleme sunar.
 */
export function GuideDetailDrawer({
  isOpen,
  city,
  stopName,
  detail,
  isLoading,
  error,
  onClose,
  onRetry,
}: GuideDetailDrawerProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const { photos, isLoading: isPhotosLoading } = usePlacePhotos(
    stopName,
    city,
    isOpen
  );

  const validPhotos = useMemo(
    () => photos.filter((photo) => !brokenUrls[photo.url]),
    [photos, brokenUrls]
  );

  useEffect(() => {
    setActivePhotoIndex(0);
    setBrokenUrls({});
    setLightboxOpen(false);
  }, [stopName, city, isOpen]);

  const speechSupported = useSyncExternalStore(
    () => () => {},
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false
  );

  // Panel kapandığında veya bileşen unmount olduğunda sesli okumayı durdur.
  useEffect(() => {
    if (!isOpen && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen, stopName]);

  // Escape tuşu ile kapatma ve arka plan kaydırmasını kilitleme.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !lightboxOpen) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, lightboxOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleToggleSpeech = () => {
    if (!speechSupported || !detail) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const fullNarration = [
      `${detail.stopName}. ${detail.subtitle}.`,
      `Giriş ve önemi: ${detail.introduction}`,
      `Tarihsel yolculuk ve mimari: ${detail.historicalJourney}`,
      `Efsanesi ve hikayesi: ${detail.legendOrStory}`,
      `Tur rehberi ipuçları. Mutlaka görün: ${detail.guideTips.mustSee}.`,
      `En iyi ziyaret saati: ${detail.guideTips.bestTime}.`,
      `Biliyor muydunuz? ${detail.guideTips.funFact}`,
    ].join(" ");

    const utterance = new SpeechSynthesisUtterance(fullNarration);
    utterance.lang = "tr-TR";
    utterance.rate = 0.98;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-drawer-title"
    >
      {/* Arka plan karartması */}
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Yan panel (Mobilde alttan, masaüstünde sağdan) */}
      <aside className="relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-surface shadow-2xl sm:max-h-none sm:max-w-xl sm:rounded-none sm:rounded-l-3xl md:max-w-2xl">
        {/* Mobilde üst tutamaç */}
        <div className="flex justify-center pt-3 sm:hidden" aria-hidden="true">
          <span className="h-1.5 w-12 rounded-full bg-border" />
        </div>

        {/* Dergi başlık alanı */}
        <header className="flex flex-col gap-3 border-b border-border bg-surface-muted/40 px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">Rehber Köşesi</Badge>
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {city} · Kültür &amp; Tarih
              </span>
              {detail?.readingTimeMin && (
                <span className="text-xs text-muted-foreground">
                  · {detail.readingTimeMin} dk okuma
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Rehber panelini kapat"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <h2
              id="guide-drawer-title"
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              {stopName}
            </h2>
            {detail?.subtitle && !isLoading && !error && (
              <p className="text-sm italic leading-relaxed text-muted-foreground">
                “{detail.subtitle}”
              </p>
            )}
          </div>

          {detail && !isLoading && !error && speechSupported && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant={isSpeaking ? "primary" : "outline"}
                onClick={handleToggleSpeech}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  {isSpeaking ? (
                    <rect x="6" y="6" width="12" height="12" rx="2" />
                  ) : (
                    <>
                      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </>
                  )}
                </svg>
                {isSpeaking ? "Anlatımı Durdur" : "Sesli Dinle"}
              </Button>
            </div>
          )}
        </header>

        {/* İçerik alanı */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {/* Mekan Fotoğraf Galerisi */}
          <section
            aria-label="Mekan fotoğraf galerisi"
            className="mb-6 flex flex-col gap-2.5"
          >
            {isPhotosLoading ? (
              <div className="flex flex-col gap-2.5" aria-busy="true">
                <div className="h-52 w-full animate-pulse rounded-2xl bg-surface-muted sm:h-64" />
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((item) => (
                    <div
                      key={item}
                      className="h-14 w-20 shrink-0 animate-pulse rounded-xl bg-surface-muted"
                    />
                  ))}
                </div>
              </div>
            ) : validPhotos.length > 0 ? (
              (() => {
                const safeIndex =
                  activePhotoIndex < validPhotos.length ? activePhotoIndex : 0;
                const activePhoto = validPhotos[safeIndex];

                return (
                  <>
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={`${stopName} fotoğrafını tam ekran büyüt`}
                      className="group relative h-52 w-full overflow-hidden rounded-2xl border border-border bg-surface-muted text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-64"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activePhoto.url}
                        alt={activePhoto.alt}
                        onError={() =>
                          setBrokenUrls((prev) => ({
                            ...prev,
                            [activePhoto.url]: true,
                          }))
                        }
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs transition-colors group-hover:bg-black/80">
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          aria-hidden="true"
                        >
                          <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                        </svg>
                        Büyüt ({safeIndex + 1}/{validPhotos.length})
                      </span>
                    </button>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="line-clamp-1">
                        {activePhoto.caption || activePhoto.alt}
                      </span>
                      <span className="shrink-0 rounded-md border border-border bg-surface-muted/60 px-2 py-0.5 text-[11px]">
                        {activePhoto.source}
                      </span>
                    </div>

                    {validPhotos.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {validPhotos.map((photo, idx) => {
                          const isCurrent = idx === safeIndex;
                          return (
                            <button
                              key={`${photo.url}-${idx}`}
                              type="button"
                              onClick={() => setActivePhotoIndex(idx)}
                              aria-label={`${idx + 1}. fotoğrafı seç`}
                              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                                isCurrent
                                  ? "border-primary ring-2 ring-primary/30"
                                  : "border-border opacity-75 hover:opacity-100"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photo.thumbUrl}
                                alt={photo.alt}
                                loading="lazy"
                                onError={() =>
                                  setBrokenUrls((prev) => ({
                                    ...prev,
                                    [photo.url]: true,
                                  }))
                                }
                                className="h-full w-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()
            ) : (
              <div className="flex items-center gap-3.5 rounded-2xl border border-dashed border-border bg-surface-muted/40 p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <circle cx="8.5" cy="9.5" r="1.5" />
                    <path d="m21 16-5-5-6 6-2-2-5 5" />
                  </svg>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-foreground">
                    {stopName}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {city} · Bu mekan için arşiv fotoğrafı bulunamadı.
                  </span>
                </div>
              </div>
            )}
          </section>

          {isLoading && (
            <div className="flex flex-col gap-6" aria-busy="true">
              <div className="flex items-center gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4">
                <Spinner size="md" label="Rehber hazırlanıyor" />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">
                    Rehber hazırlanıyor...
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {stopName} için tarihçe, mimari ve efsaneler derleniyor.
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="h-5 w-48 animate-pulse rounded-lg bg-surface-muted" />
                <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
                <div className="h-4 w-11/12 animate-pulse rounded bg-surface-muted" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-surface-muted" />
              </div>

              <div className="space-y-4 pt-2">
                <div className="h-5 w-56 animate-pulse rounded-lg bg-surface-muted" />
                <div className="h-28 w-full animate-pulse rounded-2xl bg-surface-muted/80" />
              </div>

              <div className="space-y-4 pt-2">
                <div className="h-5 w-44 animate-pulse rounded-lg bg-surface-muted" />
                <div className="h-24 w-full animate-pulse rounded-2xl bg-surface-muted/70" />
              </div>
            </div>
          )}

          {!isLoading && error && (
            <div
              role="alert"
              className="flex flex-col items-start gap-4 rounded-2xl border border-danger/30 bg-danger/10 p-5"
            >
              <div className="flex items-start gap-3">
                <svg
                  className="mt-0.5 h-5 w-5 shrink-0 text-danger"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4m0 4h.01" />
                </svg>
                <div className="flex flex-col gap-1">
                  <h3 className="text-sm font-semibold text-foreground">
                    Rehber içeriği yüklenemedi
                  </h3>
                  <p className="text-sm text-muted-foreground">{error}</p>
                </div>
              </div>
              <Button type="button" variant="primary" size="sm" onClick={onRetry}>
                Tekrar Dene
              </Button>
            </div>
          )}

          {!isLoading && !error && detail && (
            <article className="flex flex-col gap-7 pb-4">
              {/* 1. Giriş / Neden Önemli? */}
              <section className="flex flex-col gap-2.5 border-l-3 border-primary pl-4">
                <h3 className="text-xs font-bold tracking-wider text-primary uppercase">
                  Giriş / Neden Önemli?
                </h3>
                <EditorialParagraphs text={detail.introduction} />
              </section>

              {/* 2. Tarihsel Yolculuk & Mimari */}
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2 border-b border-border pb-2">
                  <svg
                    className="h-4 w-4 text-primary"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6" />
                  </svg>
                  <h3 className="text-base font-bold text-foreground">
                    Tarihsel Yolculuk &amp; Mimari
                  </h3>
                </div>
                <EditorialParagraphs text={detail.historicalJourney} />
              </section>

              {/* 3. Efsanesi & Hikayesi */}
              <section className="flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/8 p-5">
                <div className="flex items-center gap-2">
                  <svg
                    className="h-4 w-4 text-amber-600 dark:text-amber-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                  </svg>
                  <h3 className="text-base font-bold text-foreground">
                    Efsanesi &amp; Hikayesi
                  </h3>
                </div>
                <EditorialParagraphs text={detail.legendOrStory} />
              </section>

              {/* 4. Tur Rehberi İpuçları */}
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-border pb-2">
                  <svg
                    className="h-4 w-4 text-primary"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z" />
                  </svg>
                  <h3 className="text-base font-bold text-foreground">
                    Tur Rehberi İpuçları
                  </h3>
                </div>

                <div className="grid gap-3">
                  <div className="rounded-xl border border-border bg-surface-muted/40 p-4">
                    <h4 className="text-xs font-bold tracking-wide text-foreground uppercase">
                      Mutlaka Görün
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {detail.guideTips.mustSee}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-muted/40 p-4">
                    <h4 className="text-xs font-bold tracking-wide text-foreground uppercase">
                      En İyi Ziyaret &amp; Fotoğraf Saati
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {detail.guideTips.bestTime}
                    </p>
                  </div>

                  <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
                    <h4 className="text-xs font-bold tracking-wide text-primary uppercase">
                      Biliyor muydunuz?
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                      {detail.guideTips.funFact}
                    </p>
                  </div>
                </div>
              </section>
            </article>
          )}
        </div>

        {/* Alt bilgi */}
        <footer className="flex items-center justify-between gap-3 border-t border-border bg-surface-muted/30 px-5 py-3.5 sm:px-7">
          <span className="text-xs text-muted-foreground">
            Yapay zekâ destekli Dijital Tur Rehberi
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Kapat
          </Button>
        </footer>
      </aside>

      <PhotoLightbox
        isOpen={lightboxOpen}
        photos={validPhotos}
        initialIndex={activePhotoIndex}
        title={stopName}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
