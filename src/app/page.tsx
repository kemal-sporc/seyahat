"use client";

import { useState } from "react";
import { TripForm } from "@/components/TripForm";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { BUDGET_LABELS, PACE_LABELS } from "@/lib/format";
import type { TripRequest } from "@/lib/schema";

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
  const [lastRequest, setLastRequest] = useState<TripRequest | null>(null);

  const handleTripSubmit = (request: TripRequest) => {
    console.log("TripRequest:", request);
    setLastRequest(request);
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6 sm:py-16">
      <section className="grid items-start gap-10 lg:grid-cols-12">
        <div className="flex flex-col items-start gap-5 lg:col-span-5">
          <Badge variant="primary">Faz 3 · Akıllı Planlayıcı</Badge>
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
            <a href="#ozellikler">
              <Button variant="outline">Özellikleri İncele</Button>
            </a>
            <a href="#nasil-calisir">
              <Button variant="ghost">Nasıl Çalışır?</Button>
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-7">
          <TripForm onSubmit={handleTripSubmit} />
          {lastRequest && (
            <Card className="border-primary/40 bg-primary/5 p-4">
              <p className="text-sm font-medium text-foreground">
                Form verisi alındı ve konsola yazıldı:{" "}
                <span className="text-primary">{lastRequest.city}</span> (
                {lastRequest.days} gün, {lastRequest.people} kişi,{" "}
                {BUDGET_LABELS[lastRequest.budget]},{" "}
                {PACE_LABELS[lastRequest.pace]})
              </p>
            </Card>
          )}
        </div>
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
