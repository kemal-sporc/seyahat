import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

/** Uygulama üst menüsü. */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            R
          </span>
          <span>Akıllı Seyahat</span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-6">
          <Link
            href="/#ozellikler"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Özellikler
          </Link>
          <Link
            href="/#nasil-calisir"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Nasıl Çalışır?
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
