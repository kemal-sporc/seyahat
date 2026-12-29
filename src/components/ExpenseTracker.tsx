"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Input } from "@/components/ui";
import { BUDGET_LABELS, formatCurrencyTRY } from "@/lib/format";
import type { BudgetLevel, TripPlan } from "@/lib/schema";

export interface ExpenseTrackerProps {
  plan: TripPlan;
  people: number;
  budget: BudgetLevel;
}

type ExpenseCategory =
  | "konaklama"
  | "yemek"
  | "muze"
  | "ulasim"
  | "diger";

interface ActualExpenseItem {
  id: string;
  amount: number;
  category: ExpenseCategory;
  note: string;
  createdAt: string;
}

const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  konaklama: "Konaklama / Otel",
  yemek: "Yeme-İçme",
  muze: "Müze / Giriş",
  ulasim: "Ulaşım",
  diger: "Diğer",
};

const DAILY_HOTEL_PER_PERSON: Record<BudgetLevel, number> = {
  ekonomik: 950,
  orta: 1650,
  luks: 3200,
};

const DAILY_TRANSPORT_PER_PERSON: Record<BudgetLevel, number> = {
  ekonomik: 140,
  orta: 280,
  luks: 650,
};

/** Gün gün tahmini harcama dağılımı ve etkileşimli kişisel harcama takipçisi. */
export function ExpenseTracker({ plan, people, budget }: ExpenseTrackerProps) {
  const safePeople = Math.max(1, people);
  const storageKey = useMemo(
    () =>
      `seyahat_harcamalar_${plan.city.trim().toLowerCase()}_${plan.days.length}`,
    [plan.city, plan.days.length]
  );

  // Gün gün Konaklama + Yeme-İçme + Müze/Giriş + Ulaşım tahmini hesaplaması
  const dailyEstimates = useMemo(() => {
    const hotelPerDay = DAILY_HOTEL_PER_PERSON[budget] * safePeople;
    const transportPerDay = DAILY_TRANSPORT_PER_PERSON[budget] * safePeople;

    return plan.days.map((dayPlan) => {
      let foodCost = 0;
      let museumCost = 0;

      for (const stop of dayPlan.stops) {
        const stopTotal = Math.round(stop.cost * safePeople);
        if (stop.category === "yemek") {
          foodCost += stopTotal;
        } else {
          museumCost += stopTotal;
        }
      }

      const total = hotelPerDay + foodCost + museumCost + transportPerDay;
      return {
        day: dayPlan.day,
        area: dayPlan.area,
        hotel: hotelPerDay,
        food: foodCost,
        museum: museumCost,
        transport: transportPerDay,
        total,
      };
    });
  }, [plan.days, budget, safePeople]);

  const categoryTotals = useMemo(() => {
    return dailyEstimates.reduce(
      (acc, d) => ({
        hotel: acc.hotel + d.hotel,
        food: acc.food + d.food,
        museum: acc.museum + d.museum,
        transport: acc.transport + d.transport,
        grandTotal: acc.grandTotal + d.total,
      }),
      { hotel: 0, food: 0, museum: 0, transport: 0, grandTotal: 0 }
    );
  }, [dailyEstimates]);

  const [expenses, setExpenses] = useState<ActualExpenseItem[]>([]);
  const [customBudgetInput, setCustomBudgetInput] = useState<string>("");
  const [amountInput, setAmountInput] = useState<string>("");
  const [categoryInput, setCategoryInput] =
    useState<ExpenseCategory>("yemek");
  const [noteInput, setNoteInput] = useState<string>("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ActualExpenseItem[];
        if (Array.isArray(parsed)) {
          setExpenses(parsed);
          return;
        }
      }
      setExpenses([]);
    } catch {
      setExpenses([]);
    }
  }, [storageKey]);

  const persistExpenses = (next: ActualExpenseItem[]) => {
    setExpenses(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Depolama hatası durumunda sessizce devam et
    }
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return;

    const newItem: ActualExpenseItem = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: Math.round(parsedAmount),
      category: categoryInput,
      note:
        noteInput.trim() || EXPENSE_CATEGORY_LABELS[categoryInput],
      createdAt: new Date().toISOString(),
    };

    persistExpenses([newItem, ...expenses]);
    setAmountInput("");
    setNoteInput("");
  };

  const handleRemoveExpense = (id: string) => {
    persistExpenses(expenses.filter((item) => item.id !== id));
  };

  const targetBudget = useMemo(() => {
    const parsed = Number(customBudgetInput);
    if (customBudgetInput.trim() !== "" && Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed);
    }
    return categoryTotals.grandTotal;
  }, [customBudgetInput, categoryTotals.grandTotal]);

  const actualTotalSpent = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const remainingBudget = targetBudget - actualTotalSpent;
  const spentPct =
    targetBudget > 0
      ? Math.min(100, Math.round((actualTotalSpent / targetBudget) * 100))
      : 0;
  const isOver = remainingBudget < 0;

  return (
    <Card className="flex flex-col gap-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">
            Bütçe &amp; Harcama Takipçisi
          </h3>
          <p className="text-xs text-muted-foreground">
            {safePeople} kişi ve {BUDGET_LABELS[budget].toLowerCase()} bütçe
            düzeyi için konaklama, yeme-içme, müze ve ulaşım dahil günlük
            tahmin ile canlı harcama takibi.
          </p>
        </div>
        <Badge variant="primary">
          Tahmini Toplam: {formatCurrencyTRY(categoryTotals.grandTotal)}
        </Badge>
      </div>

      {/* 4 Temel Kategori Dağılımı */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <span className="text-xs text-muted-foreground">Konaklama / Otel</span>
          <p className="mt-1 text-base font-bold tabular-nums text-foreground">
            {formatCurrencyTRY(categoryTotals.hotel)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <span className="text-xs text-muted-foreground">Yeme-İçme</span>
          <p className="mt-1 text-base font-bold tabular-nums text-foreground">
            {formatCurrencyTRY(categoryTotals.food)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <span className="text-xs text-muted-foreground">
            Müze / Giriş &amp; Aktivite
          </span>
          <p className="mt-1 text-base font-bold tabular-nums text-foreground">
            {formatCurrencyTRY(categoryTotals.museum)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <span className="text-xs text-muted-foreground">Şehir İçi Ulaşım</span>
          <p className="mt-1 text-base font-bold tabular-nums text-foreground">
            {formatCurrencyTRY(categoryTotals.transport)}
          </p>
        </div>
      </div>

      {/* Gün Gün Tahmini Dağılım */}
      <div className="flex flex-col gap-2.5">
        <h4 className="text-sm font-semibold text-foreground">
          Günlük Tahmini Harcama Planı
        </h4>
        <div className="grid gap-2.5 md:grid-cols-2">
          {dailyEstimates.map((d) => (
            <div
              key={d.day}
              className="flex flex-col gap-2 rounded-xl border border-border bg-surface-muted/25 p-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {d.day}. Gün · {d.area}
                </span>
                <span className="font-bold tabular-nums text-primary">
                  {formatCurrencyTRY(d.total)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <span>Otel: {formatCurrencyTRY(d.hotel)}</span>
                <span>Yemek: {formatCurrencyTRY(d.food)}</span>
                <span>Müze/Gezi: {formatCurrencyTRY(d.museum)}</span>
                <span>Ulaşım: {formatCurrencyTRY(d.transport)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gerçek Harcama Ekleme ve Canlı Kalan Bütçe */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface-muted/30 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              Gerçek Harcama Takibi
            </h4>
            <p className="text-xs text-muted-foreground">
              Gezi sırasında yaptığınız harcamaları ekleyin, kalan bütçenizi
              anlık görün.
            </p>
          </div>
          <div className="w-full sm:w-48">
            <Input
              id="tracker-budget-target"
              type="number"
              min={0}
              step={100}
              label="Hedef Bütçe (₺)"
              placeholder={String(categoryTotals.grandTotal)}
              value={customBudgetInput}
              onChange={(e) => setCustomBudgetInput(e.target.value)}
            />
          </div>
        </div>

        {/* İlerleme Çubuğu ve Kalan Bütçe */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">
              Harcanan:{" "}
              <strong className="text-foreground tabular-nums">
                {formatCurrencyTRY(actualTotalSpent)}
              </strong>{" "}
              / {formatCurrencyTRY(targetBudget)}
            </span>
            <span
              className={`font-semibold tabular-nums ${
                isOver ? "text-danger" : "text-primary"
              }`}
            >
              {isOver
                ? `Bütçe ${formatCurrencyTRY(Math.abs(remainingBudget))} aşıldı`
                : `Kalan: ${formatCurrencyTRY(remainingBudget)}`}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isOver ? "bg-danger" : "bg-primary"
              }`}
              style={{ width: `${spentPct}%` }}
            />
          </div>
        </div>

        {/* Harcama Ekleme Formu */}
        <form
          onSubmit={handleAddExpense}
          className="grid gap-2.5 sm:grid-cols-12 print:hidden"
        >
          <div className="sm:col-span-3">
            <Input
              id="expense-amount"
              type="number"
              min={1}
              step={10}
              placeholder="Tutar (₺)"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-3">
            <select
              aria-label="Harcama Kategorisi"
              value={categoryInput}
              onChange={(e) =>
                setCategoryInput(e.target.value as ExpenseCategory)
              }
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              {Object.entries(EXPENSE_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <Input
              id="expense-note"
              type="text"
              maxLength={80}
              placeholder="Kısa not (ör. Akşam yemeği)"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" className="h-10 w-full text-xs">
              Ekle
            </Button>
          </div>
        </form>

        {/* Eklenen Harcamalar Listesi */}
        {expenses.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            {expenses.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Badge variant="default" className="shrink-0">
                    {EXPENSE_CATEGORY_LABELS[item.category]}
                  </Badge>
                  <span className="truncate font-medium text-foreground">
                    {item.note}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-bold tabular-nums text-foreground">
                    {formatCurrencyTRY(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveExpense(item.id)}
                    aria-label={`${item.note} harcamasını sil`}
                    className="rounded px-1.5 py-0.5 text-muted-foreground hover:bg-danger/10 hover:text-danger cursor-pointer print:hidden"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
