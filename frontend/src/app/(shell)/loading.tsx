"use client";

import Logo from "@/components/ui/Logo";
import { useT, type Texts } from "@/lib/lang";

const TXT: Texts<{ loading: string }> = {
  uz: { loading: "Yuklanmoqda…" },
  ru: { loading: "Загрузка…" },
  en: { loading: "Loading…" },
};

/**
 * Shell sahifalari orasida o'tishda Next.js shuni ko'rsatadi. Logotip
 * `tt-rise` bilan yengil ko'tariladi (yengil rejimda animatsiya o'chadi).
 */
export default function Loading() {
  const t = useT(TXT);
  return (
    // Tashqi qatlam ekran balandligida: serverdan oqim bilan kelgan sahifa shu zaxira o'rnini
    // egallaganda futer birinchi kadrda ko'rinib, keyin pastga sakramasin (Lighthouse CLS 0,25
    // — /testlar va boshqa qobiq sahifalari). Logotip avvalgidek yuqori yarimda.
    <div className="min-h-[100dvh]">
      <div role="status" aria-live="polite" className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <div className="tt-rise">
          <Logo size="lg" />
        </div>
        <p className="font-display text-xs font-semibold uppercase tracking-[0.25em] text-dust">{t.loading}</p>
      </div>
    </div>
  );
}
