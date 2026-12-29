"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { WeatherDay } from "@/app/api/weather/route";
import { BudgetSummary } from "@/components/BudgetSummary";
import { EmergencyAndTips } from "@/components/EmergencyAndTips";
import { ExpenseTracker } from "@/components/ExpenseTracker";
import { GuideDetailDrawer } from "@/components/GuideDetailDrawer";
import { HotelRecommendations } from "@/components/HotelRecommendations";
import { LocalFoodGuide } from "@/components/LocalFoodGuide";
import { MapWrapper } from "@/components/MapWrapper";
import { PackingChecklist } from "@/components/PackingChecklist";
import { SavedTrips } from "@/components/SavedTrips";
import { Timeline } from "@/components/Timeline";
import { TourGuide } from "@/components/TourGuide";
import { TripForm } from "@/components/TripForm";
import { Weather } from "@/components/Weather";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ToastContainer,
  type ToastItem,
  type ToastVariant,
} from "@/components/ui";
import { applyCostCalculations } from "@/lib/cost";
import {
  buildTripIcs,
  compressPlanToHash,
  decompressPlanFromHash,
} from "@/lib/export";
import { CATEGORY_LABELS, formatCurrencyTRY, formatDuration } from "@/lib/format";
import { haversineKm } from "@/lib/geo";
import { SAMPLE_IZMIT_PLAN, SAMPLE_IZMIT_REQUEST } from "@/lib/sample";
import { moveStopInDay, removeStopFromDay } from "@/lib/schedule";
import type {
  DayPlan,
  GuideDetailResponse,
  SavedTrip,
  Stop,
  StopCategory,
  TripPlan,
  TripRequest,
} from "@/lib/schema";
import {
  deleteSavedTrip,
  duplicateSavedTrip,
  exportSavedTripsJson,
  importSavedTripsJson,
  loadGuideDetailsCache,
  loadSavedTrips,
  makeGuideDetailCacheKey,
  renameSavedTrip,
  saveGuideDetailToCache,
  saveTrip,
} from "@/lib/storage";

const CLIENT_REQUEST_TIMEOUT_MS = 65_000;

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs = CLIENT_REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "İstek zaman aşımına uğradı. Sunucu yoğun olabilir, lütfen tekrar deneyin."
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        "İnternet bağlantısı kurulamadı. Lütfen ağ bağlantınızı kontrol edip tekrar deneyin."
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timerId);
  }
}

const LOADING_MESSAGES = [
  "Şehir ve ilgi alanları analiz ediliyor...",
  "Günlük bölgeler ve duraklar planlanıyor...",
  "Saatler, mesafeler ve tahmini maliyetler hesaplanıyor...",
];

const features = [
  {
    badge: "Yapay Zekâ",
    title: "Kişiselleştirilmiş Rota",
    description:
      "Şehir, gün sayısı, bütçe ve ilgi alanlarınıza göre saat saat dengeli günlük gezi planları oluşturur.",
  },
  {
    badge: "Harita",
    title: "İnteraktif Durak Görünümü",
    description:
      "Önerilen tüm durakları harita üzerinde görün, yakınlık sırasına göre rotanızı kolayca takip edin.",
  },
  {
    badge: "Esnek Düzenleme",
    title: "Canlı Plan Güncelleme",
    description:
      "İstediğiniz durağı çıkarın, yenisini ekleyin veya günler arasında taşıyarak planınızı özelleştirin.",
  },
];

const steps = [
  "Gideceğiniz şehri, tarih aralığını ve seyahat temanızı seçin.",
  "Yapay zekâ sizin için optimize edilmiş günlük rota ve duraklar üretsin.",
  "Harita üzerinde inceleyin, düzenleyin ve gezinize hazır hale getirin.",
];

export default function Home() {
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const [undoStack, setUndoStack] = useState<TripPlan[]>([]);
  const [activeRequest, setActiveRequest] = useState<TripRequest | null>(null);
  const [guideDetailsCache, setGuideDetailsCache] = useState<
    Record<string, GuideDetailResponse>
  >({});
  const [guideDrawerTarget, setGuideDrawerTarget] = useState<{
    city: string;
    stopName: string;
    category?: StopCategory;
    shortDescription?: string;
  } | null>(null);
  const [isGuideDetailLoading, setIsGuideDetailLoading] = useState(false);
  const [guideDetailError, setGuideDetailError] = useState<string | null>(null);

  useEffect(() => {
    setGuideDetailsCache(loadGuideDetailsCache());
  }, []);

  const fetchGuideDetail = useCallback(
    async (target: {
      city: string;
      stopName: string;
      category?: StopCategory;
      shortDescription?: string;
    }) => {
      const cacheKey = makeGuideDetailCacheKey(target.city, target.stopName);
      if (guideDetailsCache[cacheKey]) {
        setGuideDetailError(null);
        setIsGuideDetailLoading(false);
        return;
      }

      setIsGuideDetailLoading(true);
      setGuideDetailError(null);

      try {
        const res = await fetchWithTimeout("/api/guide-detail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            city: target.city,
            stopName: target.stopName,
            ...(target.category ? { category: target.category } : {}),
            ...(target.shortDescription
              ? { shortDescription: target.shortDescription }
              : {}),
          }),
        });

        const payload = (await res.json().catch(() => null)) as
          | GuideDetailResponse
          | { error?: string }
          | null;

        if (!res.ok) {
          const message =
            payload && "error" in payload && payload.error
              ? payload.error
              : "Detaylı rehber şu anda alınamadı. Lütfen tekrar deneyin.";
          throw new Error(message);
        }

        const detail = payload as GuideDetailResponse;
        saveGuideDetailToCache(detail);
        setGuideDetailsCache((prev) => ({
          ...prev,
          [cacheKey]: detail,
        }));
      } catch (err) {
        setGuideDetailError(
          err instanceof Error
            ? err.message
            : "Detaylı rehber yüklenirken beklenmeyen bir hata oluştu."
        );
      } finally {
        setIsGuideDetailLoading(false);
      }
    },
    [guideDetailsCache]
  );

  const handleOpenGuideDetail = useCallback(
    (target: {
      city: string;
      stopName: string;
      category?: StopCategory;
      shortDescription?: string;
    }) => {
      setGuideDrawerTarget(target);
      void fetchGuideDetail(target);
    },
    [fetchGuideDetail]
  );
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedStop, setSelectedStop] = useState<number | null>(null);
  const [mobileTab, setMobileTab] = useState<"list" | "map">("list");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [regeneratingDay, setRegeneratingDay] = useState<number | null>(null);
  const [suggestingStop, setSuggestingStop] = useState<{
    day: number;
    stopIndex: number;
  } | null>(null);
  const [stopAlternatives, setStopAlternatives] = useState<{
    day: number;
    stopIndex: number;
    options: Stop[];
  } | null>(null);
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [weatherDays, setWeatherDays] = useState<WeatherDay[]>([]);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3500);
    },
    [dismissToast]
  );

  const requestUserLocation = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setLocationError(
        "Tarayıcınız konum servislerini desteklemiyor."
      );
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(coords);
        setIsLocating(false);

        const nearbyGuide = plan?.historicalGuides?.find(
          (g) => haversineKm(coords.lat, coords.lng, g.lat, g.lng) <= 1.5
        );
        if (nearbyGuide) {
          addToast(
            `Şu an ${nearbyGuide.stopName} yakınındasınız, tarihçesini dinleyin/okuyun.`,
            "info"
          );
        } else {
          addToast("Konumunuz harita ve rehber için güncellendi.", "success");
        }
      },
      (geoError) => {
        setIsLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setLocationError(
            "Konum izni reddedildi. Navigasyon ve yakın yer uyarıları için tarayıcıdan konum izni verin."
          );
        } else {
          setLocationError(
            "Konum bilgisi alınamadı. Lütfen konum servislerinizi kontrol edin."
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    );
  }, [addToast, plan]);

  useEffect(() => {
    queueMicrotask(() => {
      setSavedTrips(loadSavedTrips());
    });

    const hash = window.location.hash;
    if (hash.startsWith("#plan=")) {
      decompressPlanFromHash(hash)
        .then((restored) => {
          if (!restored) return;
          setPlan(restored.plan);
          setActiveRequest(restored.request ?? null);
          setUndoStack([]);
          setSelectedDay(restored.plan.days[0]?.day ?? 1);
          setSelectedStop(null);
          addToast("Paylaşılan seyahat planı yüklendi.", "success");
        })
        .catch(() => {
          addToast("Paylaşım bağlantısı çözümlenemedi.", "error");
        });
    }
  }, [addToast]);

  useEffect(() => {
    if (!isLoading) return;

    const interval = setInterval(() => {
      setLoadingStep((prev) =>
        prev < LOADING_MESSAGES.length - 1 ? prev + 1 : prev
      );
    }, 2800);

    return () => clearInterval(interval);
  }, [isLoading]);

  const handleTripSubmit = async (request: TripRequest) => {
    setIsLoading(true);
    setLoadingStep(0);
    setError(null);
    setSelectedDay(1);
    setSelectedStop(null);

    try {
      const response = await fetchWithTimeout("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      const data = (await response.json().catch(() => null)) as
        | (TripPlan & { error?: string })
        | { error?: string }
        | null;

      if (!response.ok) {
        throw new Error(
          data?.error ?? "Rota oluşturulurken beklenmeyen bir hata oluştu."
        );
      }

      if (!data || !("days" in data)) {
        throw new Error("Sunucudan geçerli bir rota yanıtı alınamadı.");
      }

      setPlan(data);
      setUndoStack([]);
      setActiveRequest(request);
      setActiveTripId(null);
      setStopAlternatives(null);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Rota oluşturulurken bir hata oluştu.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowSample = () => {
    setError(null);
    setPlan(SAMPLE_IZMIT_PLAN);
    setUndoStack([]);
    setActiveRequest(SAMPLE_IZMIT_REQUEST);
    setActiveTripId(null);
    setStopAlternatives(null);
    setSelectedDay(1);
    setSelectedStop(null);
  };

  const handleMoveStop = (day: number, fromIndex: number, toIndex: number) => {
    if (!plan) return;
    const people = activeRequest?.people ?? 2;
    const nextPlan = moveStopInDay(plan, day, fromIndex, toIndex, people);
    if (nextPlan === plan) return;

    setUndoStack((prev) => [...prev, plan]);
    setPlan(nextPlan);

    if (selectedDay === day && selectedStop !== null) {
      if (selectedStop === fromIndex) {
        setSelectedStop(toIndex);
      } else if (selectedStop === toIndex) {
        setSelectedStop(fromIndex);
      }
    }
  };

  const handleDeleteStop = (day: number, stopIndex: number) => {
    if (!plan) return;
    const people = activeRequest?.people ?? 2;
    const nextPlan = removeStopFromDay(plan, day, stopIndex, people);
    if (nextPlan === plan) return;

    setUndoStack((prev) => [...prev, plan]);
    setPlan(nextPlan);

    if (selectedDay === day && selectedStop !== null) {
      if (selectedStop === stopIndex) {
        setSelectedStop(null);
      } else if (selectedStop > stopIndex) {
        setSelectedStop(selectedStop - 1);
      }
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setPlan(previous);
    setSelectedStop(null);
    setStopAlternatives(null);
  };

  const buildFallbackRequest = (currentPlan: TripPlan): TripRequest => ({
    city: currentPlan.city,
    days: currentPlan.days.length,
    people: 2,
    budget: "orta",
    pace: "normal",
    interests: [],
  });

  const handleRegenerateDay = async (day: number, preferIndoor = false) => {
    if (!plan || regeneratingDay !== null) return;
    const requestPayload = activeRequest ?? buildFallbackRequest(plan);
    const currentDayObj = plan.days.find((d) => d.day === day);
    const excludedStopNames = plan.days
      .filter((d) => d.day !== day)
      .flatMap((d) => d.stops.map((s) => s.name));

    setRegeneratingDay(day);
    setStopAlternatives(null);

    try {
      const response = await fetchWithTimeout("/api/regenerate-day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request: requestPayload,
          day,
          excludedStopNames,
          currentArea: currentDayObj?.area,
          preferIndoor,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | (DayPlan & { error?: string })
        | { error?: string }
        | null;

      if (!response.ok || !data || !("stops" in data)) {
        throw new Error(
          data && "error" in data && data.error
            ? data.error
            : "Gün yenilenirken bir hata oluştu."
        );
      }

      const nextPlanRaw: TripPlan = {
        ...plan,
        days: plan.days.map((d) => (d.day === day ? { ...data, day } : d)),
      };
      const nextPlan = applyCostCalculations(
        nextPlanRaw,
        requestPayload.people
      );

      setUndoStack((prev) => [...prev, plan]);
      setPlan(nextPlan);
      setSelectedStop(null);
      addToast(
        `${day}. gün ${
          preferIndoor ? "kapalı mekan ağırlıklı olarak " : ""
        }başarıyla yenilendi.`,
        "success"
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gün yenilenemedi.";
      addToast(message, "error");
    } finally {
      setRegeneratingDay(null);
    }
  };

  const handleSuggestAlternatives = async (day: number, stopIndex: number) => {
    if (!plan || suggestingStop !== null) return;
    const dayObj = plan.days.find((d) => d.day === day);
    const targetStop = dayObj?.stops[stopIndex];
    if (!dayObj || !targetStop) return;

    const requestPayload = activeRequest ?? buildFallbackRequest(plan);
    const excludedStopNames = plan.days.flatMap((d) =>
      d.stops.map((s) => s.name)
    );

    setSuggestingStop({ day, stopIndex });

    try {
      const response = await fetchWithTimeout("/api/regenerate-day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "alternatives",
          request: requestPayload,
          day,
          area: dayObj.area,
          targetStop,
          excludedStopNames,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | { alternatives?: Stop[]; error?: string }
        | null;

      if (!response.ok || !data?.alternatives?.length) {
        throw new Error(
          data?.error ?? "Alternatif duraklar getirilemedi."
        );
      }

      setStopAlternatives({
        day,
        stopIndex,
        options: data.alternatives.slice(0, 3),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Alternatif önerilemedi.";
      addToast(message, "error");
    } finally {
      setSuggestingStop(null);
    }
  };

  const handleSelectAlternative = (
    day: number,
    stopIndex: number,
    newStop: Stop
  ) => {
    if (!plan) return;
    const people = activeRequest?.people ?? 2;

    const nextPlanRaw: TripPlan = {
      ...plan,
      days: plan.days.map((d) =>
        d.day === day
          ? {
              ...d,
              stops: d.stops.map((s, idx) => (idx === stopIndex ? newStop : s)),
            }
          : d
      ),
    };
    const nextPlan = applyCostCalculations(nextPlanRaw, people);

    setUndoStack((prev) => [...prev, plan]);
    setPlan(nextPlan);
    setStopAlternatives(null);
    setSelectedStop(stopIndex);
    addToast(`"${newStop.name}" durağı seçildi.`, "success");
  };

  const handleSaveCurrentTrip = () => {
    if (!plan) return;
    try {
      const req = activeRequest ?? buildFallbackRequest(plan);
      const { trip, trips } = saveTrip(req, plan);
      setSavedTrips(trips);
      setActiveTripId(trip.id);
      addToast("Plan tarayıcıya kaydedildi.", "success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Plan kaydedilemedi.";
      addToast(message, "error");
    }
  };

  const handleLoadSavedTrip = (trip: SavedTrip) => {
    setError(null);
    setPlan(trip.plan);
    setActiveRequest(trip.request);
    setActiveTripId(trip.id);
    setUndoStack([]);
    setStopAlternatives(null);
    setSelectedDay(trip.plan.days[0]?.day ?? 1);
    setSelectedStop(null);
    addToast(
      `"${trip.name ?? trip.plan.city}" planı açıldı.`,
      "info"
    );
  };

  const handleDeleteSavedTrip = (id: string) => {
    try {
      const nextTrips = deleteSavedTrip(id);
      setSavedTrips(nextTrips);
      if (activeTripId === id) {
        setActiveTripId(null);
      }
      addToast("Kayıtlı plan silindi.", "info");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Plan silinemedi.";
      addToast(message, "error");
    }
  };

  const handleRenameSavedTrip = (id: string, newName: string) => {
    try {
      const nextTrips = renameSavedTrip(id, newName);
      setSavedTrips(nextTrips);
      addToast("Plan adı güncellendi.", "success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Plan adı güncellenemedi.";
      addToast(message, "error");
    }
  };

  const handleDuplicateSavedTrip = (id: string) => {
    try {
      const { trips } = duplicateSavedTrip(id);
      setSavedTrips(trips);
      addToast("Plan kopyalandı.", "success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Plan kopyalanamadı.";
      addToast(message, "error");
    }
  };

  const triggerJsonDownload = (content: string, fileName: string) => {
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportAllJson = () => {
    const json = exportSavedTripsJson(savedTrips);
    triggerJsonDownload(json, "seyahat-planlarim.json");
    addToast("Kayıtlı planlar JSON olarak indirildi.", "success");
  };

  const handleExportSingleJson = (trip: SavedTrip) => {
    const json = exportSavedTripsJson([trip]);
    const safeCity = trip.plan.city.toLowerCase().replace(/[^a-z0-9]+/gi, "-");
    triggerJsonDownload(json, `seyahat-${safeCity || "plan"}.json`);
    addToast("Plan JSON olarak indirildi.", "success");
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const { addedCount, trips } = importSavedTripsJson(text);
      setSavedTrips(trips);
      addToast(`${addedCount} plan başarıyla içe aktarıldı.`, "success");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "JSON içe aktarılamadı.";
      addToast(message, "error");
    }
  };

  const handleDownloadIcs = () => {
    if (!plan) return;
    const ics = buildTripIcs(plan, activeRequest?.startDate);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeCity = plan.city.toLowerCase().replace(/[^a-z0-9]+/gi, "-");
    link.href = url;
    link.download = `seyahat-${safeCity || "rota"}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast("Takvim dosyası (.ics) indirildi.", "success");
  };

  const handleShareLink = async () => {
    if (!plan) return;
    try {
      const hash = await compressPlanToHash({
        plan,
        request: activeRequest ?? undefined,
      });
      window.history.replaceState(null, "", hash);
      const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        addToast("Paylaşım bağlantısı panoya kopyalandı.", "success");
      } else {
        addToast("Paylaşım bağlantısı adres çubuğuna eklendi.", "info");
      }
    } catch {
      addToast("Paylaşım bağlantısı oluşturulamadı.", "error");
    }
  };

  const activeDayObj =
    plan?.days.find((d) => d.day === selectedDay) ?? plan?.days[0] ?? null;
  const activeStopObj =
    activeDayObj && selectedStop !== null
      ? activeDayObj.stops[selectedStop] ?? null
      : null;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6 sm:py-16">
      <section className="no-print rounded-3xl border border-border/80 bg-gradient-to-br from-surface via-surface to-surface-muted/60 p-6 shadow-sm sm:p-8 lg:p-10">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-6 lg:col-span-5 lg:pt-2">
            <Badge variant="primary">
              Kurumsal Seyahat &amp; Dijital Rehberlik Platformu
            </Badge>
            <h1 className="text-3xl font-bold leading-[1.18] tracking-normal text-foreground sm:text-4xl lg:text-[2.6rem]">
              Seyahatinizi dakikalar içinde{" "}
              <span className="text-primary">planlı ve güvenli rotalara</span>{" "}
              dönüştürün.
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Gideceğiniz şehre, kişi sayısına ve bütçe düzeyinize uygun günlük
              gezi programları, konaklama önerileri ve konum bazlı dijital tur
              rehberi ile seyahatinizi baştan sona profesyonelce yönetin.
            </p>

            <ul className="grid w-full gap-2.5 text-sm text-foreground">
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <span>Saatlik optimize edilmiş rota ve canlı navigasyon</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <span>Kişi sayısı ve bütçeye özel akıllı otel önerileri</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <span>Tarihi duraklar için sesli dijital tur rehberi</span>
              </li>
            </ul>

            <div className="flex w-full flex-wrap items-center gap-3 pt-1">
              <Button
                variant="outline"
                size="md"
                className="min-w-[168px]"
                onClick={handleShowSample}
                disabled={isLoading}
              >
                Örnek planı göster
              </Button>
              <a
                href="#ozellikler"
                className="inline-flex h-10 min-w-[168px] items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                Özellikleri İncele
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:col-span-7">
            <TripForm onSubmit={handleTripSubmit} isSubmitting={isLoading} />

            {error && (
              <Card
                role="alert"
                className="border-danger/40 bg-danger/10 p-4 text-sm text-danger"
              >
                <p className="font-semibold">Rota oluşturulamadı</p>
                <p className="mt-1">{error}</p>
              </Card>
            )}
          </div>
        </div>
      </section>

      {/* İki sütunlu zaman çizelgesi ve durak/harita alanı */}
      <section id="rota-sonucu" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Seyahat Zaman Çizelgesi
            </h2>
            <p className="text-sm text-muted-foreground">
              Günlere göre sıralanmış duraklar, süreler ve tahmini maliyetler.
            </p>
          </div>
          {!plan && !isLoading && (
            <Button variant="outline" size="sm" onClick={handleShowSample}>
              Örnek planı göster
            </Button>
          )}
          {plan && !isLoading && (
            <div className="no-print flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                Yazdır / PDF
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadIcs}>
                Takvime Ekle (.ics)
              </Button>
              <Button variant="outline" size="sm" onClick={handleShareLink}>
                Paylaşım Linki
              </Button>
            </div>
          )}
        </div>

        <div className="no-print flex items-center gap-2 lg:hidden">
          <div className="inline-flex w-full rounded-xl border border-border bg-surface-muted/60 p-1">
            <button
              type="button"
              onClick={() => setMobileTab("list")}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                mobileTab === "list"
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Liste
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("map")}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                mobileTab === "map"
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Harita
            </button>
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div
            className={
              mobileTab === "list"
                ? "print-full-width lg:col-span-7"
                : "print-full-width hidden lg:block lg:col-span-7"
            }
          >
            <Timeline
              plan={plan}
              people={activeRequest?.people ?? 2}
              startDate={activeRequest?.startDate}
              selectedDay={selectedDay}
              selectedStop={selectedStop}
              onSelectDay={(day) => {
                setSelectedDay(day);
                setSelectedStop(null);
              }}
              onSelectStop={setSelectedStop}
              onMoveStop={handleMoveStop}
              onDeleteStop={handleDeleteStop}
              onRegenerateDay={handleRegenerateDay}
              regeneratingDay={regeneratingDay}
              onSuggestAlternatives={handleSuggestAlternatives}
              suggestingStop={suggestingStop}
              stopAlternatives={stopAlternatives}
              onSelectAlternative={handleSelectAlternative}
              onDismissAlternatives={() => setStopAlternatives(null)}
              onOpenGuideDetail={
                plan
                  ? (stop) =>
                      handleOpenGuideDetail({
                        city: plan.city,
                        stopName: stop.name,
                        category: stop.category,
                        shortDescription: stop.description,
                      })
                  : undefined
              }
              canUndo={undoStack.length > 0}
              onUndo={handleUndo}
              isLoading={isLoading}
              loadingMessage={LOADING_MESSAGES[loadingStep]}
              onShowSample={handleShowSample}
            />
          </div>

          <div
            className={
              mobileTab === "map"
                ? "no-print flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-5"
                : "no-print hidden lg:sticky lg:top-20 lg:col-span-5 lg:flex lg:flex-col lg:gap-4"
            }
          >
            <MapWrapper
              plan={plan}
              selectedDay={selectedDay}
              selectedStop={selectedStop}
              onSelectDay={(day) => {
                setSelectedDay(day);
                setSelectedStop(null);
              }}
              onSelectStop={setSelectedStop}
              userLocation={userLocation}
              isLocating={isLocating}
              locationError={locationError}
              onRequestLocation={requestUserLocation}
            />

            <Card className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-base font-semibold text-foreground">
                  Durak Özeti
                </h3>
                <Badge variant="default">
                  {activeDayObj ? `${activeDayObj.day}. Gün` : "Hazır"}
                </Badge>
              </div>

              {activeStopObj ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="primary">
                      {CATEGORY_LABELS[activeStopObj.category]}
                    </Badge>
                    <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                      {activeStopObj.time} ·{" "}
                      {formatDuration(activeStopObj.durationMin)}
                    </span>
                  </div>
                  <h4 className="text-lg font-semibold text-foreground">
                    {activeStopObj.name}
                  </h4>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {activeStopObj.description}
                  </p>
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface-muted/50 p-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">Kişi başı:</span>
                      <p className="font-semibold text-foreground">
                        {activeStopObj.cost === 0
                          ? "Ücretsiz"
                          : formatCurrencyTRY(activeStopObj.cost)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Koordinat:</span>
                      <p className="font-semibold tabular-nums text-foreground">
                        {activeStopObj.lat.toFixed(4)},{" "}
                        {activeStopObj.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${activeStopObj.lat},${activeStopObj.lng}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" className="w-full">
                      Google Haritalar&apos;da aç
                    </Button>
                  </a>
                </div>
              ) : (
                <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-surface-muted/30 p-6 text-center text-sm text-muted-foreground">
                  <p>
                    {plan
                      ? "Detaylarını incelemek için zaman çizelgesinden bir durak kartına tıklayın."
                      : "Bir rota oluşturduğunuzda veya örnek planı açtığınızda seçili durak özeti burada görüntülenir."}
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>

        {plan && !isLoading && (
          <Weather
            city={plan.city}
            daysCount={plan.days.length}
            startDate={activeRequest?.startDate}
            regeneratingDay={regeneratingDay}
            onRegenerateIndoor={(day) => handleRegenerateDay(day, true)}
            onWeatherChange={setWeatherDays}
          />
        )}

        {plan && !isLoading && (
          <BudgetSummary
            plan={plan}
            people={activeRequest?.people ?? 2}
            onSelectStop={(day, stopIndex) => {
              setSelectedDay(day);
              setSelectedStop(stopIndex);
            }}
          />
        )}

        {plan && !isLoading && (
          <ExpenseTracker
            plan={plan}
            people={activeRequest?.people ?? 2}
            budget={activeRequest?.budget ?? "orta"}
          />
        )}

        {plan && !isLoading && (
          <LocalFoodGuide
            city={plan.city}
            budget={activeRequest?.budget ?? "orta"}
            foods={plan.localFoods}
          />
        )}

        {plan && !isLoading && (
          <HotelRecommendations
            city={plan.city}
            people={activeRequest?.people ?? 2}
            budget={activeRequest?.budget ?? "orta"}
            hotels={plan.hotels}
          />
        )}

        {plan && !isLoading && (
          <TourGuide
            city={plan.city}
            guides={plan.historicalGuides}
            userLocation={userLocation}
            isLocating={isLocating}
            onRequestLocation={requestUserLocation}
            onOpenGuideDetail={(stopName, shortDescription) =>
              handleOpenGuideDetail({
                city: plan.city,
                stopName,
                category: "tarih",
                shortDescription,
              })
            }
          />
        )}

        {plan && !isLoading && (
          <PackingChecklist
            plan={plan}
            request={activeRequest}
            weatherDays={weatherDays}
          />
        )}

        {plan && !isLoading && (
          <EmergencyAndTips city={plan.city} localTips={plan.localTips} />
        )}

        <div className="no-print">
          <SavedTrips
            trips={savedTrips}
            activeTripId={activeTripId}
            canSaveCurrent={Boolean(plan && !isLoading)}
            onSaveCurrent={handleSaveCurrentTrip}
            onLoadTrip={handleLoadSavedTrip}
            onDeleteTrip={handleDeleteSavedTrip}
            onRenameTrip={handleRenameSavedTrip}
            onDuplicateTrip={handleDuplicateSavedTrip}
            onExportAllJson={handleExportAllJson}
            onExportSingleJson={handleExportSingleJson}
            onImportJson={handleImportJson}
          />
        </div>
      </section>

      <section id="ozellikler" className="no-print flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Öne Çıkan Özellikler
          </h2>
          <p className="text-sm text-muted-foreground">
            Rota planlama sürecini baştan sona kolaylaştıran temel yetenekler.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {features.map((item) => (
            <Card key={item.title} className="flex flex-col justify-between">
              <CardHeader>
                <div className="mb-2">
                  <Badge variant="accent">{item.badge}</Badge>
                </div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section id="nasil-calisir" className="no-print flex flex-col gap-6">
        <Card className="bg-surface-muted/60">
          <CardHeader>
            <CardTitle>Nasıl Çalışır?</CardTitle>
            <CardDescription>
              Üç adımda kişisel seyahat planınız hazır.
            </CardDescription>
          </CardHeader>
          <ol className="mt-2 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step}
                className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4"
              >
                <span className="text-xs font-semibold text-primary">
                  Adım {index + 1}
                </span>
                <p className="text-sm text-foreground">{step}</p>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <GuideDetailDrawer
        isOpen={guideDrawerTarget !== null}
        city={guideDrawerTarget?.city ?? ""}
        stopName={guideDrawerTarget?.stopName ?? ""}
        detail={
          guideDrawerTarget
            ? guideDetailsCache[
                makeGuideDetailCacheKey(
                  guideDrawerTarget.city,
                  guideDrawerTarget.stopName
                )
              ] ?? null
            : null
        }
        isLoading={isGuideDetailLoading}
        error={guideDetailError}
        onClose={() => setGuideDrawerTarget(null)}
        onRetry={() => {
          if (guideDrawerTarget) {
            void fetchGuideDetail(guideDrawerTarget);
          }
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
