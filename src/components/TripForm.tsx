"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { BUDGET_LABELS, PACE_LABELS, formatDateTR } from "@/lib/format";
import {
  TripRequestSchema,
  type BudgetLevel,
  type PaceLevel,
  type TripRequest,
} from "@/lib/schema";

const STORAGE_KEY = "seyahat-last-form-v1";
const MAX_NOTES_LENGTH = 300;

const POPULAR_CITIES = [
  "İstanbul",
  "İzmir",
  "Antalya",
  "Kapadokya",
  "Van",
  "Diyarbakır",
  "Gaziantep",
  "Kastamonu",
];

const BUDGET_OPTIONS: Array<{
  value: BudgetLevel;
  title: string;
  description: string;
}> = [
  {
    value: "ekonomik",
    title: "Ekonomik",
    description: "Ücretsiz parklar, halk plajları ve uygun fiyatlı yerel lezzetler.",
  },
  {
    value: "orta",
    title: "Orta",
    description: "Müzeler, dengeli restoranlar ve konforlu şehir içi ulaşım.",
  },
  {
    value: "luks",
    title: "Lüks",
    description: "Özel deneyimler, seçkin restoranlar ve premium duraklar.",
  },
];

const PACE_OPTIONS: Array<{
  value: PaceLevel;
  title: string;
  description: string;
}> = [
  {
    value: "rahat",
    title: "Rahat",
    description: "Günde 3-4 durak, bol dinlenme ve keşif süresi.",
  },
  {
    value: "normal",
    title: "Normal",
    description: "Günde 5 durak, dengeli kültür ve yemek molaları.",
  },
  {
    value: "yogun",
    title: "Yoğun",
    description: "Günde 6+ durak, şehri baştan sona dolu dolu gezme.",
  },
];

const INTEREST_OPTIONS = [
  "Tarih",
  "Yemek",
  "Doğa",
  "Sanat",
  "Alışveriş",
  "Eğlence",
  "Fotoğraf",
  "Müze",
  "Sahil",
];

const STEP_TITLES = [
  "Yer ve Süre",
  "Bütçe ve Tempo",
  "İlgi Alanları ve Özet",
] as const;

interface FormState {
  city: string;
  days: number;
  people: number;
  startDate: string;
  budget: BudgetLevel;
  pace: PaceLevel;
  interests: string[];
  notes: string;
}

const DEFAULT_STATE: FormState = {
  city: "",
  days: 3,
  people: 2,
  startDate: "",
  budget: "orta",
  pace: "normal",
  interests: ["Tarih", "Yemek"],
  notes: "",
};

export interface TripFormProps {
  onSubmit: (request: TripRequest) => void;
  isSubmitting?: boolean;
}

/** 3 adımlı seyahat planı oluşturma sihirbazı. */
export function TripForm({ onSubmit, isSubmitting = false }: TripFormProps) {
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<FormState>(DEFAULT_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<FormState>;
        setForm((prev) => ({
          ...prev,
          city: typeof parsed.city === "string" ? parsed.city : prev.city,
          days:
            typeof parsed.days === "number" && parsed.days >= 1 && parsed.days <= 5
              ? parsed.days
              : prev.days,
          people:
            typeof parsed.people === "number" &&
            parsed.people >= 1 &&
            parsed.people <= 10
              ? parsed.people
              : prev.people,
          startDate:
            typeof parsed.startDate === "string" ? parsed.startDate : prev.startDate,
          budget:
            parsed.budget === "ekonomik" ||
            parsed.budget === "orta" ||
            parsed.budget === "luks"
              ? parsed.budget
              : prev.budget,
          pace:
            parsed.pace === "rahat" ||
            parsed.pace === "normal" ||
            parsed.pace === "yogun"
              ? parsed.pace
              : prev.pace,
          interests: Array.isArray(parsed.interests)
            ? parsed.interests.filter((item): item is string => typeof item === "string")
            : prev.interests,
          notes:
            typeof parsed.notes === "string"
              ? parsed.notes.slice(0, MAX_NOTES_LENGTH)
              : prev.notes,
        }));
      } catch {
        // Depolama okunamazsa varsayılan değerlerle devam et
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Depolama yazılamazsa sessizce devam et
    }
  }, [form]);

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      const trimmedCity = form.city.trim();
      if (trimmedCity.length < 2) {
        nextErrors.city = "Lütfen en az 2 karakterlik bir şehir adı girin.";
      } else if (trimmedCity.length > 80) {
        nextErrors.city = "Şehir adı en fazla 80 karakter olabilir.";
      } else if (
        !/^[\p{L}\p{N}\s.,'’()-]+$/u.test(trimmedCity) ||
        !/\p{L}/u.test(trimmedCity)
      ) {
        nextErrors.city = "Lütfen geçerli bir şehir adı girin.";
      }
      if (form.days < 1 || form.days > 5) {
        nextErrors.days = "Gün sayısı 1 ile 5 arasında olmalıdır.";
      }
      if (form.people < 1 || form.people > 10) {
        nextErrors.people = "Kişi sayısı 1 ile 10 arasında olmalıdır.";
      }
      if (form.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(form.startDate)) {
        nextErrors.startDate = "Geçerli bir başlangıç tarihi seçin.";
      }
    }

    if (targetStep === 3) {
      if (form.interests.length === 0) {
        nextErrors.interests = "En az 1 ilgi alanı seçmeniz önerilir.";
      }
      if (form.notes.length > MAX_NOTES_LENGTH) {
        nextErrors.notes = `Özel istekler en fazla ${MAX_NOTES_LENGTH} karakter olabilir.`;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(3, s + 1));
    }
  };

  const handleBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
  };

  const toggleInterest = (interest: string) => {
    setForm((prev) => {
      const exists = prev.interests.includes(interest);
      const next = exists
        ? prev.interests.filter((item) => item !== interest)
        : [...prev.interests, interest];
      return { ...prev, interests: next };
    });
    if (errors.interests) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.interests;
        return copy;
      });
    }
  };

  const buildPayload = (): TripRequest => ({
    city: form.city.trim(),
    days: form.days,
    people: form.people,
    budget: form.budget,
    pace: form.pace,
    interests: form.interests,
    startDate: form.startDate ? form.startDate : undefined,
    notes: form.notes.trim() ? form.notes.trim() : undefined,
  });

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }

    if (!validateStep(1)) {
      setStep(1);
      return;
    }
    if (!validateStep(3)) {
      return;
    }

    const parsed = TripRequestSchema.safeParse(buildPayload());
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrors({
        form: firstIssue?.message ?? "Lütfen form alanlarını kontrol edin.",
      });
      return;
    }

    setErrors({});
    onSubmit(parsed.data);
  };

  const progressPercent = Math.round((step / 3) * 100);

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="primary">Adım {step} / 3</Badge>
          <span className="text-xs font-medium text-muted-foreground">
            {STEP_TITLES[step - 1]}
          </span>
        </div>
        <CardTitle className="mt-1 text-xl font-bold tracking-normal">
          Seyahat Planını Oluştur
        </CardTitle>
        <CardDescription>
          Tercihlerini seç, sana özel günlük rota ve bütçe planını hazırlayalım.
        </CardDescription>

        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Form ilerleme durumu"
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <ol className="mt-2 grid grid-cols-3 gap-2 text-xs">
          {STEP_TITLES.map((title, idx) => {
            const stepNum = idx + 1;
            const isActive = step === stepNum;
            const isDone = step > stepNum;
            return (
              <li
                key={title}
                className={`truncate rounded-lg px-2 py-1 text-center font-medium transition-colors ${
                  isActive
                    ? "bg-primary/15 text-primary"
                    : isDone
                    ? "text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {stepNum}. {title}
              </li>
            );
          })}
        </ol>
      </CardHeader>

      <form onSubmit={handleFormSubmit} noValidate className="mt-4 flex flex-col gap-6">
        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div>
              <Input
                id="trip-city"
                label="Nereye gitmek istiyorsun?"
                placeholder="Örn. İzmit, İstanbul, Kapadokya"
                value={form.city}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, city: e.target.value }));
                  if (errors.city) {
                    setErrors((prev) => {
                      const copy = { ...prev };
                      delete copy.city;
                      return copy;
                    });
                  }
                }}
                error={errors.city}
                required
              />
              <div className="mt-3 flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Popüler Rotalar
                </span>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {POPULAR_CITIES.map((city) => {
                    const selected =
                      form.city.trim().toLowerCase() === city.toLowerCase();
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, city }));
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.city;
                            return copy;
                          });
                        }}
                        className={`truncate rounded-lg border px-2.5 py-1.5 text-center text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? "border-primary bg-primary/15 text-primary shadow-xs"
                            : "border-border bg-surface-muted/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        }`}
                        title={city}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-foreground">
                  Gün Sayısı (1-5)
                </span>
                <div
                  className="grid grid-cols-5 gap-2"
                  role="radiogroup"
                  aria-label="Gün sayısı"
                >
                  {[1, 2, 3, 4, 5].map((dayCount) => {
                    const active = form.days === dayCount;
                    return (
                      <button
                        key={dayCount}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() =>
                          setForm((prev) => ({ ...prev, days: dayCount }))
                        }
                        className={`h-10 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        {dayCount}
                      </button>
                    );
                  })}
                </div>
                {errors.days && (
                  <p className="text-xs text-danger">{errors.days}</p>
                )}
              </div>

              <Input
                id="trip-people"
                type="number"
                min={1}
                max={10}
                label="Kişi Sayısı (1-10)"
                value={form.people}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  setForm((prev) => ({
                    ...prev,
                    people: Number.isNaN(val) ? 1 : Math.min(10, Math.max(1, val)),
                  }));
                }}
                error={errors.people}
              />
            </div>

            <Input
              id="trip-start-date"
              type="date"
              label="Başlangıç Tarihi (İsteğe bağlı)"
              value={form.startDate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, startDate: e.target.value }))
              }
              error={errors.startDate}
            />
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">
                Bütçe Düzeyi
              </span>
              <div
                className="grid gap-3 sm:grid-cols-3"
                role="radiogroup"
                aria-label="Bütçe düzeyi"
              >
                {BUDGET_OPTIONS.map((option) => {
                  const active = form.budget === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, budget: option.value }))
                      }
                      className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        active
                          ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                          : "border-border bg-surface hover:bg-surface-muted"
                      }`}
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {option.title}
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">
                Gezi Temposu
              </span>
              <div
                className="grid gap-3 sm:grid-cols-3"
                role="radiogroup"
                aria-label="Gezi temposu"
              >
                {PACE_OPTIONS.map((option) => {
                  const active = form.pace === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, pace: option.value }))
                      }
                      className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        active
                          ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                          : "border-border bg-surface hover:bg-surface-muted"
                      }`}
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {option.title}
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-foreground">
                İlgi Alanları
              </span>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((interest) => {
                  const selected = form.interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleInterest(interest)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:bg-surface-muted"
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
              {errors.interests && (
                <p className="text-xs text-danger">{errors.interests}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="trip-notes"
                  className="text-sm font-medium text-foreground"
                >
                  Özel İstekler (İsteğe bağlı)
                </label>
                <span className="text-xs text-muted-foreground">
                  {form.notes.length}/{MAX_NOTES_LENGTH}
                </span>
              </div>
              <textarea
                id="trip-notes"
                rows={3}
                maxLength={MAX_NOTES_LENGTH}
                placeholder="Örn. Çocuk dostu duraklar olsun, deniz kenarında akşam yemeği ekleyelim..."
                value={form.notes}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    notes: e.target.value.slice(0, MAX_NOTES_LENGTH),
                  }))
                }
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              {errors.notes && (
                <p className="text-xs text-danger">{errors.notes}</p>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface-muted/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Gönderim Öncesi Özet
              </p>
              <dl className="mt-2.5 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Şehir</dt>
                  <dd className="font-medium text-foreground">
                    {form.city.trim() || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Süre & Kişi</dt>
                  <dd className="font-medium text-foreground">
                    {form.days} gün · {form.people} kişi
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Bütçe & Tempo</dt>
                  <dd className="font-medium text-foreground">
                    {BUDGET_LABELS[form.budget]} · {PACE_LABELS[form.pace]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Başlangıç</dt>
                  <dd className="font-medium text-foreground">
                    {form.startDate ? formatDateTR(form.startDate) : "Belirtilmedi"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">İlgi Alanları</dt>
                  <dd className="font-medium text-foreground">
                    {form.interests.length > 0
                      ? form.interests.join(", ")
                      : "Seçilmedi"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {errors.form && (
          <p role="alert" className="text-sm font-medium text-danger">
            {errors.form}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={step === 1 || isSubmitting}
          >
            Geri
          </Button>

          {step < 3 ? (
            <Button type="button" onClick={handleNext}>
              Devam Et
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Plan Hazırlanıyor..." : "Rota Oluştur"}
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
