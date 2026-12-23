"use client";

import { useEffect, useState } from "react";
import { BudgetSummary } from "@/components/BudgetSummary";
import { MapWrapper } from "@/components/MapWrapper";
import { Timeline } from "@/components/Timeline";
import { TripForm } from "@/components/TripForm";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { CATEGORY_LABELS, formatCurrencyTRY, formatDuration } from "@/lib/format";
import { SAMPLE_IZMIT_PLAN, SAMPLE_IZMIT_REQUEST } from "@/lib/sample";
import { moveStopInDay, removeStopFromDay } from "@/lib/schedule";
import type { TripPlan, TripRequest } from "@/lib/schema";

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
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedStop, setSelectedStop] = useState<number | null>(null);
  const [mobileTab, setMobileTab] = useState<"list" | "map">("list");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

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
      const response = await fetch("/api/plan", {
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
  };

  const activeDayObj =
    plan?.days.find((d) => d.day === selectedDay) ?? plan?.days[0] ?? null;
  const activeStopObj =
    activeDayObj && selectedStop !== null
      ? activeDayObj.stops[selectedStop] ?? null
      : null;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6 sm:py-16">
      <section className="grid items-start gap-10 lg:grid-cols-12">
        <div className="flex flex-col items-start gap-5 lg:col-span-5">
          <Badge variant="primary">Akıllı Seyahat Planlayıcı</Badge>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Seyahatinizi dakikalar içinde{" "}
            <span className="text-primary">akıllı rotalara</span> dönüştürün.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            İlgi alanlarınıza, bütçenize ve temponuza göre hazırlanmış günlük
            gezi programları ile hem zamandan kazanın hem de şehrin en özel
            duraklarını keşfedin.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="outline"
              onClick={handleShowSample}
              disabled={isLoading}
            >
              Örnek planı göster
            </Button>
            <a href="#ozellikler">
              <Button variant="ghost">Özellikleri İncele</Button>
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
        </div>

        <div className="flex items-center gap-2 lg:hidden">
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
                ? "lg:col-span-7"
                : "hidden lg:block lg:col-span-7"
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
                ? "flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-5"
                : "hidden lg:sticky lg:top-20 lg:col-span-5 lg:flex lg:flex-col lg:gap-4"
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
          <BudgetSummary
            plan={plan}
            people={activeRequest?.people ?? 2}
            onSelectStop={(day, stopIndex) => {
              setSelectedDay(day);
              setSelectedStop(stopIndex);
            }}
          />
        )}
      </section>

      <section id="ozellikler" className="flex flex-col gap-6">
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

      <section id="nasil-calisir" className="flex flex-col gap-6">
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
    </div>
  );
}
