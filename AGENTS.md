# Proje kuralları
- Akıllı Seyahat ve Rota Planlayıcı. Next.js App Router, TypeScript, Tailwind, src/ dizini.
- Arayüz dili Türkçe.
- Yalnızca istenen fazı yap; sonraki faza geçme.
- Fazda adı geçen dosyalarla ve ek görevlerin gerektirdiği dosyalarla sınırlı kal; tüm projeyi tarama.
- Kısa cevap ver; değişmeyen kodu tekrar yazma.
- Fazda belirtilmeyen paket kurma.
- Gemini için yalnızca `@google/genai`; model adı `process.env.GEMINI_MODEL`.
- API anahtarı yalnızca sunucuda; `NEXT_PUBLIC_` kullanma.
- Mimari ve veri sözleşmesi: PLAN.md (gerektiğinde oku).
- Fazdaki ana görevleri ve "Ek görevler"i tamamla; sonunda `npm run build` ile doğrula.
- İzin verilen ek paket yalnızca fazda adı geçendir.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
