"use client";

import { useT, type Texts } from "@/lib/lang";
import Panel from "./Panel";

const TXT: Texts<{ loading: string }> = {
  uz: { loading: "Yuklanmoqda…" },
  ru: { loading: "Загрузка…" },
  en: { loading: "Loading…" },
};

/*
  Yuklanish uchun bo'sh joylar. Sahifa shakli oldindan ko'rinadi, shuning
  uchun ma'lumot kelganda ekran sakramaydi, «ro'yxat bo'sh» yozuvi esa
  yuklanish paytida chiqib bolani aldamaydi.
  Oltin «yaltirash» (tt-shimmer, W6.2) — yengil rejimda o'chadi, globals.css.
*/

/** Kartochkalar to'ri shaklidagi qorachiqlar (ajdodlar, kutubxona, filmlar...). */
export function SkeletonCards({ count = 6, label }: { count?: number; label?: string }) {
  const t = useT(TXT);
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label ?? t.loading}</span>
      <div className="grid gap-4 sm:grid-cols-2" aria-hidden>
        {Array.from({ length: count }).map((_, i) => (
          <Panel key={i} className="relative h-32 overflow-hidden p-5">
            <div className="tt-shimmer" />
            <div className="h-3 w-1/3 rounded-sm bg-steel-2/70" />
            <div className="mt-4 h-3 w-5/6 rounded-sm bg-steel-2/60" />
            <div className="mt-2 h-3 w-2/3 rounded-sm bg-steel-2/60" />
          </Panel>
        ))}
      </div>
    </div>
  );
}
