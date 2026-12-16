import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";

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
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-14 sm:px-6 sm:py-20">
      <section className="flex flex-col items-start gap-6">
        <Badge variant="primary">Faz 1 · Kurulum Tamamlandı</Badge>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Seyahatinizi dakikalar içinde{" "}
          <span className="text-primary">akıllı rotalara</span> dönüştürün.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          İlgi alanlarınıza, bütçenize ve temponuza göre hazırlanmış günlük
          gezi programları ile hem zamandan kazanın hem de şehrin en özel
          duraklarını harita üzerinde keşfedin.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a href="#ozellikler">
            <Button size="lg">Özellikleri İncele</Button>
          </a>
          <a href="#nasil-calisir">
            <Button variant="outline" size="lg">
              Nasıl Çalışır?
            </Button>
          </a>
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
