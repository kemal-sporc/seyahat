"use client";

import { useState } from "react";
import { Badge, Card } from "@/components/ui";

export interface EmergencyAndTipsProps {
  city: string;
  localTips?: string[];
}

const EMERGENCY_NUMBERS = [
  {
    number: "112",
    title: "Acil Çağrı Merkezi",
    description: "Ambulans, İtfaiye, Polis ve Jandarma tek acil hat",
  },
  {
    number: "155 / 112",
    title: "Polis & Jandarma",
    description: "Şehir içi emniyet ve kırsal bölge güvenlik desteği",
  },
  {
    number: "Alo 176",
    title: "Kültür ve Turizm Danışma",
    description: "Müze, ören yeri ve turistik bilgi hattı (7/24)",
  },
  {
    number: "114",
    title: "Ulusal Zehir Danışma",
    description: "Acil zehirlenme ve gıda güvenliği danışma hattı",
  },
];

/** Türkiye genel acil numaraları ve seçilen şehre özel pratik ulaşım/ziyaret tüyoları. */
export function EmergencyAndTips({ city, localTips }: EmergencyAndTipsProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <Card className="flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-foreground">
            Acil Durum &amp; Yerel Bilgiler
          </h3>
          <Badge variant="warning">Önemli Rehber</Badge>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="rounded-lg border border-border bg-surface-muted/50 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted cursor-pointer print:hidden"
        >
          {isExpanded ? "Daralt" : "Genişlet"}
        </button>
      </div>

      {isExpanded && (
        <div className="grid gap-5 border-t border-border pt-4 lg:grid-cols-12">
          {/* Sol: Türkiye Genel Acil Numaraları */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <h4 className="text-sm font-semibold text-foreground">
              Türkiye Acil Numaraları
            </h4>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {EMERGENCY_NUMBERS.map((item) => (
                <div
                  key={item.number}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/35 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <a
                    href={`tel:${item.number.replace(/[^0-9]/g, "").slice(0, 3)}`}
                    className="shrink-0 rounded-lg bg-danger/10 px-2.5 py-1 text-xs font-bold tabular-nums text-danger hover:bg-danger/20"
                  >
                    {item.number}
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Sağ: Şehre Özel Pratik Ulaşım ve Ziyaret Tüyoları */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <h4 className="text-sm font-semibold text-foreground">
              {city} İçin Pratik Ulaşım &amp; Ziyaret Tüyoları
            </h4>

            {localTips && localTips.length > 0 ? (
              <ul className="flex flex-col gap-2.5">
                {localTips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted/30 p-3 text-xs leading-relaxed text-foreground"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                      {idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-surface-muted/25 p-4 text-xs text-muted-foreground">
                {city} için şehir içi toplu taşıma kartı/dolmuş hatlarını
                kullanabilir, müze ve ören yerlerinin güncel açılış saatlerini
                gitmeden önce kontrol edebilirsiniz.
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
