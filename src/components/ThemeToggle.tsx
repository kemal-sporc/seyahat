"use client";

import { Button } from "@/components/ui";

/** Açık ve koyu tema arasında geçiş sağlayan düğme. */
export function ThemeToggle() {
  const toggleTheme = () => {
    const root = document.documentElement;
    const isDark = root.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      // Depolama erişimi kısıtlıysa sessizce devam et
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-label="Tema değiştir"
      title="Açık / koyu tema"
    >
      <span className="dark:hidden">Koyu Tema</span>
      <span className="hidden dark:inline">Açık Tema</span>
    </Button>
  );
}
