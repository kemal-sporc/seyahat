"use client";

import { useEffect, useRef, useState } from "react";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { CATEGORY_COLORS, CATEGORY_LABELS, formatCurrencyTRY, formatDuration } from "@/lib/format";
import type { StopTravelEstimate } from "@/lib/geo";
import { usePlacePhotos } from "@/lib/placePhotos";
import type { Stop, StopCategory } from "@/lib/schema";

export interface StopCardProps {
  stop: Stop;
  city?: string;
  index: number;
  people: number;
  isSelected: boolean;
  isLast: boolean;
  travelFromPrev?: StopTravelEstimate | null;
  onSelect: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDelete?: () => void;
  onSuggestAlternatives?: () => void;
  isSuggestingAlternatives?: boolean;
  onOpenGuideDetail?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  canDelete?: boolean;
}

function CategoryIcon({ category }: { category: StopCategory }) {
  const common = "h-3.5 w-3.5 shrink-0";
  switch (category) {
    case "tarih":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6" />
        </svg>
      );
    case "yemek":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M16 3v18m0-12a3 3 0 0 1 3-3v6a3 3 0 0 1-3-3Z" />
        </svg>
      );
    case "doga":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 3 5 13h4l-3 6h12l-3-6h4L12 3Z" />
        </svg>
      );
    case "sanat":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="9" cy="10" r="1" fill="currentColor" />
          <circle cx="15" cy="10" r="1" fill="currentColor" />
          <circle cx="12" cy="15" r="1" fill="currentColor" />
        </svg>
      );
    case "alisveris":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 7h12l-1 13H7L6 7Z" />
          <path d="M9 7V6a3 3 0 0 1 6 0v1" />
        </svg>
      );
    case "eglence":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="m12 3 2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9L12 3Z" />
        </svg>
      );
  }
}

/** Tek bir rota durağını dikey zaman çizgisi düğümü ve açılır detaylarıyla gösterir. */
export function StopCard({
  stop,
  city = "",
  index,
  people,
  isSelected,
  isLast,
  travelFromPrev,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDelete,
  onSuggestAlternatives,
  isSuggestingAlternatives = false,
  onOpenGuideDetail,
  canMoveUp = false,
  canMoveDown = false,
  canDelete = false,
}: StopCardProps) {
  const isCulturalOrHistorical =
    stop.category === "tarih" ||
    stop.category === "sanat" ||
    stop.category === "doga";
  const [isExpanded, setIsExpanded] = useState(false);
  const [thumbBroken, setThumbBroken] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { photos, isLoading: isPhotosLoading } = usePlacePhotos(
    stop.name,
    city
  );

  useEffect(() => {
    setThumbBroken(false);
  }, [stop.name, city]);

  useEffect(() => {
    if (isSelected && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [isSelected]);
  const categoryColor = CATEGORY_COLORS[stop.category];
  const categoryLabel = CATEGORY_LABELS[stop.category];
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${stop.lat},${stop.lng}`
  )}`;

  const totalStopCost = stop.cost * people;
  const expanded = isExpanded || isSelected;

  return (
    <div className="relative pl-9">
      {/* Dikey zaman çizgisi hattı */}
      {!isLast && (
        <span
          className="absolute top-7 bottom-0 left-[13px] w-0.5 bg-border"
          aria-hidden="true"
        />
      )}

      {/* Sıra numarası düğümü */}
      <span
        className={`absolute top-2 left-0 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold shadow-xs transition-colors ${
          isSelected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-surface text-foreground"
        }`}
      >
        {index + 1}
      </span>

      {/* Önceki duraktan ulaşım bilgisi */}
      {travelFromPrev && (
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted/70 px-2.5 py-0.5 text-xs text-muted-foreground">
          {travelFromPrev.mode === "walk" ? (
            <svg className="h-3.5 w-3.5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="13" cy="4" r="2" />
              <path d="m10 21 2-7 3 3v4M9 12l2-4 4 2 2 3" />
            </svg>
          ) : (
            <svg className="h-3.5 w-3.5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 17h14v-5l-2-5H7l-2 5v5Z" />
              <circle cx="7.5" cy="17.5" r="1.5" />
              <circle cx="16.5" cy="17.5" r="1.5" />
            </svg>
          )}
          <span>Önceki duraktan {travelFromPrev.label}</span>
        </div>
      )}

      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => {
          onSelect();
          setIsExpanded((prev) => !prev);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect();
            setIsExpanded((prev) => !prev);
          }
        }}
        className={`group rounded-2xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
          isSelected
            ? "border-primary bg-primary/5 shadow-sm ring-2 ring-primary/25"
            : "border-border bg-surface hover:border-primary/40 hover:bg-surface-muted/40"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-surface-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
              {stop.time}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatDuration(stop.durationMin)}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${categoryColor.badgeClass}`}
            >
              <CategoryIcon category={stop.category} />
              {categoryLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold tabular-nums text-foreground">
              {stop.cost === 0 ? "Ücretsiz" : formatCurrencyTRY(stop.cost)}
            </span>

            {(onMoveUp || onMoveDown || onDelete) && (
              <div
                className="flex items-center gap-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                {onMoveUp && (
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={onMoveUp}
                    aria-label="Durağı yukarı taşı"
                    title="Yukarı taşı"
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m18 15-6-6-6 6" />
                    </svg>
                  </button>
                )}
                {onMoveDown && (
                  <button
                    type="button"
                    disabled={!canMoveDown}
                    onClick={onMoveDown}
                    aria-label="Durağı aşağı taşı"
                    title="Aşağı taşı"
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    disabled={!canDelete}
                    onClick={onDelete}
                    aria-label="Durağı sil"
                    title={canDelete ? "Durağı sil" : "Günde en az 1 durak kalmalıdır"}
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
                    </svg>
                  </button>
                )}
              </div>
            )}

            <svg
              className={`h-4 w-4 text-muted-foreground transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>

        <div className="mt-2.5 flex items-start gap-3.5">
          {/* Mekan önizleme fotoğrafı / skeleton / kategori placeholder */}
          <div className="flex shrink-0 flex-col items-center gap-1">
            <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-border bg-surface-muted sm:h-20 sm:w-20">
              {isPhotosLoading ? (
                <div
                  className="h-full w-full animate-pulse bg-surface-muted"
                  aria-hidden="true"
                />
              ) : photos.length > 0 && !thumbBroken ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxOpen(true);
                  }}
                  aria-label={`${stop.name} fotoğraflarını büyüt`}
                  title="Fotoğrafları büyüt"
                  className="group/thumb relative h-full w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photos[0].thumbUrl}
                    alt={photos[0].alt}
                    loading="lazy"
                    onError={() => setThumbBroken(true)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover/thumb:scale-105"
                  />
                  {photos.length > 1 && (
                    <span className="absolute right-1 bottom-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white backdrop-blur-xs">
                      +{photos.length - 1}
                    </span>
                  )}
                </button>
              ) : (
                <div
                  className={`flex h-full w-full flex-col items-center justify-center gap-1 p-1 text-center ${categoryColor.badgeClass}`}
                  aria-label={`${stop.name} - ${categoryLabel}`}
                >
                  <CategoryIcon category={stop.category} />
                  <span className="text-[10px] font-medium leading-tight">
                    {categoryLabel}
                  </span>
                </div>
              )}
            </div>
            {!isPhotosLoading && photos.length > 0 && !thumbBroken && (
              <span className="max-w-16 truncate text-[10px] text-muted-foreground sm:max-w-20">
                {photos[0].source}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="text-base font-semibold text-foreground">
              {stop.name}
            </h4>

            <p
              className={`mt-1 text-sm leading-relaxed text-muted-foreground ${
                expanded ? "" : "line-clamp-2"
              }`}
            >
              {stop.description}
            </p>
          </div>
        </div>

        {onOpenGuideDetail && isCulturalOrHistorical && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenGuideDetail();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary/60 hover:bg-primary/15 cursor-pointer"
            >
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              </svg>
              Detaylı Tarihçe &amp; Efsane
            </button>
          </div>
        )}

        {expanded && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              {stop.cost > 0 && people > 1 && (
                <span>
                  {people} kişi toplam:{" "}
                  <strong className="text-foreground">
                    {formatCurrencyTRY(totalStopCost)}
                  </strong>
                </span>
              )}
              <span className="tabular-nums">
                Konum: {stop.lat.toFixed(4)}, {stop.lng.toFixed(4)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {onSuggestAlternatives && (
                <button
                  type="button"
                  disabled={isSuggestingAlternatives}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSuggestAlternatives();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-muted/60 px-2.5 py-1 font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {isSuggestingAlternatives
                    ? "Öneriler getiriliyor..."
                    : "Alternatif öner"}
                </button>
              )}

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                Google Haritalar&apos;da aç
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M14 3h7v7M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
                </svg>
              </a>
            </div>
          </div>
        )}
      </div>

      <PhotoLightbox
        isOpen={lightboxOpen}
        photos={photos}
        initialIndex={0}
        title={stop.name}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
