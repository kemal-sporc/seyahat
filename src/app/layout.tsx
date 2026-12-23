import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Akıllı Seyahat ve Rota Planlayıcı",
    template: "%s | Akıllı Seyahat",
  },
  description:
    "Gemini yapay zekâ, etkileşimli Leaflet harita, Open-Meteo hava durumu ve bütçe analizi ile kişiselleştirilmiş Türkçe günlük seyahat ve rota planlayıcı.",
  keywords: [
    "seyahat planlayıcı",
    "rota planlayıcı",
    "yapay zekâ gezi rehberi",
    "akıllı seyahat",
    "günlük gezi planı",
  ],
  openGraph: {
    title: "Akıllı Seyahat ve Rota Planlayıcı",
    description:
      "Şehir, gün, bütçe ve ilgi alanlarınıza göre saatlik akıllı rota ve bütçe planı oluşturun.",
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Akıllı Seyahat ve Rota Planlayıcı",
    description:
      "Yapay zekâ ve harita destekli kişisel seyahat ve günlük rota planlayıcı.",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico" },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const themeInitScript = `
  try {
    var saved = localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#ana-icerik"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Ana içeriğe atla
        </a>
        <Header />
        <main id="ana-icerik" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
