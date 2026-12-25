import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

/** Uygulama üst menüsü. */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 whitespace-nowrap font-semibold tracking-tight text-foreground"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            R
          </span>
          <span className="text-sm sm:text-base">Akıllı Seyahat</span>
        </Link>

        <nav className="flex items-center gap-2.5 sm:gap-6">
          <Link
            href="/#ozellikler"
            className="hidden whitespace-nowrap text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
          >
            Özellikler
          </Link>
          <Link
            href="/#nasil-calisir"
            className="hidden whitespace-nowrap text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
          >
            Nasıl Çalışır?
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
