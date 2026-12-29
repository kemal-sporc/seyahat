"use client";

import { useEffect, useState } from "react";
import type { PlacePhoto } from "@/lib/placePhotos";

export interface PhotoLightboxProps {
  isOpen: boolean;
  photos: PlacePhoto[];
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

/** Fotoğrafları tam ekran ortasında büyüten, klavye destekli Lightbox/Modal görüntüleyici. */
export function PhotoLightbox({
  isOpen,
  photos,
  initialIndex = 0,
  title,
  onClose,
}: PhotoLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOpen) {
      const safeIndex =
        initialIndex >= 0 && initialIndex < photos.length ? initialIndex : 0;
      setCurrentIndex(safeIndex);
    }
  }, [isOpen, initialIndex, photos.length]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      } else if (event.key === "ArrowLeft" && photos.length > 1) {
        event.preventDefault();
        setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
      } else if (event.key === "ArrowRight" && photos.length > 1) {
        event.preventDefault();
        setCurrentIndex((prev) => (prev + 1) % photos.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, onClose, photos.length]);

  if (!isOpen || photos.length === 0) {
    return null;
  }

  const activePhoto = photos[currentIndex] ?? photos[0];
  const hasMultiple = photos.length > 1;
  const isImageBroken = Boolean(failedUrls[activePhoto.url]);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} fotoğraf galerisi` : "Fotoğraf görüntüleyici"}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      {/* Arka plan karartması */}
      <div
        className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm"
        aria-hidden="true"
      />

      {/* Modal içeriği */}
      <div
        className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Üst çubuk */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {title && (
              <h3 className="truncate text-sm font-semibold text-white sm:text-base">
                {title}
              </h3>
            )}
            <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium tabular-nums text-slate-200">
              {currentIndex + 1} / {photos.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fotoğraf görüntüleyiciyi kapat"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-200 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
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

        {/* Görsel alanı */}
        <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-black/50 p-2 sm:min-h-[420px] sm:p-4">
          {isImageBroken ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-slate-400">
              <svg
                className="h-10 w-10 opacity-60"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
              <span className="text-sm">Görsel yüklenemedi.</span>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activePhoto.url}
              alt={activePhoto.alt}
              className="max-h-[65vh] w-auto max-w-full rounded-lg object-contain select-none"
              onError={() =>
                setFailedUrls((prev) => ({ ...prev, [activePhoto.url]: true }))
              }
            />
          )}

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Önceki fotoğraf"
                className="absolute left-2 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition-colors hover:bg-black/80 cursor-pointer sm:left-4"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Sonraki fotoğraf"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition-colors hover:bg-black/80 cursor-pointer sm:right-4"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </>
          )}
        </div>

        {/* Alt bilgi & küçük önizleme şeridi */}
        <div className="flex flex-col gap-2.5 border-t border-white/10 bg-slate-900/95 px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <p className="line-clamp-2 text-slate-200">
              {activePhoto.caption || activePhoto.alt}
            </p>
            <span className="shrink-0 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
              Kaynak: {activePhoto.source}
            </span>
          </div>

          {hasMultiple && (
            <div className="flex gap-2 overflow-x-auto pb-0.5">
              {photos.map((photo, idx) => {
                const isSelected = idx === currentIndex;
                return (
                  <button
                    key={`${photo.url}-${idx}`}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`${idx + 1}. fotoğrafa geç`}
                    className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary ring-2 ring-primary/40"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.thumbUrl}
                      alt={photo.alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
