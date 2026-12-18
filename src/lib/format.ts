import type { BudgetLevel, PaceLevel, StopCategory } from "./schema";

export const CATEGORY_LABELS: Record<StopCategory, string> = {
  tarih: "Tarih",
  yemek: "Yemek",
  doga: "Doğa",
  sanat: "Sanat",
  alisveris: "Alışveriş",
  eglence: "Eğlence",
};

export const CATEGORY_COLORS: Record<
  StopCategory,
  { hex: string; badgeClass: string; dotClass: string }
> = {
  tarih: {
    hex: "#b45309",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    dotClass: "bg-amber-600",
  },
  yemek: {
    hex: "#dc2626",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    dotClass: "bg-rose-600",
  },
  doga: {
    hex: "#16a34a",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    dotClass: "bg-emerald-600",
  },
  sanat: {
    hex: "#7c3aed",
    badgeClass: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
    dotClass: "bg-violet-600",
  },
  alisveris: {
    hex: "#0284c7",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    dotClass: "bg-sky-600",
  },
  eglence: {
    hex: "#db2777",
    badgeClass: "bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30",
    dotClass: "bg-pink-600",
  },
};

export const BUDGET_LABELS: Record<BudgetLevel, string> = {
  ekonomik: "Ekonomik",
  orta: "Orta",
  luks: "Lüks",
};

export const PACE_LABELS: Record<PaceLevel, string> = {
  rahat: "Rahat",
  normal: "Normal",
  yogun: "Yoğun",
};

const tryFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Tutarı TRY para birimiyle biçimlendirir (ör. ₺1.250). */
export function formatCurrencyTRY(amount: number): string {
  return tryFormatter.format(Math.round(amount));
}

/** Dakika cinsinden süreyi okunabilir Türkçe metne çevirir. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} dk`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hours} sa` : `${hours} sa ${mins} dk`;
}

/** YYYY-AA-GG biçimindeki tarihi Türkçe uzun tarihe çevirir. */
export function formatDateTR(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return dateFormatter.format(parsed);
}

/** Başlangıç tarihine gün sırasını ekleyerek ilgili günün tarihini döndürür. */
export function formatDayDateTR(
  startDate: string | undefined,
  dayNumber: number
): string | null {
  if (!startDate) return null;
  const parsed = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setUTCDate(parsed.getUTCDate() + Math.max(0, dayNumber - 1));
  return dateFormatter.format(parsed);
}
