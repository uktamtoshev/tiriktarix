"use client";

import { useT, type Texts } from "@/lib/lang";
import Panel from "./Panel";

const TXT: Texts<{ loading: string }> = {
  uz: { loading: "Yuklanmoqda…" },
  ru: { loading: "Загрузка…" },
};

/*
  Yuklanish uchun bo'sh joylar. Sahifa shakli oldindan ko'rinadi, shuning
  uchun ma'lumot kelganda ekran sakramaydi, «ro'yxat bo'sh» yozuvi esa
  yuklanish paytida chiqib bolani aldamaydi.
  Yengil rejimda (html[data-lite]) animate-pulse o'chadi — globals.css.
*/

/** Jadval/ro'yxat shaklidagi qatorlar (leaderboard'dagi Skeleton'ning umumiy nusxasi). */
export function SkeletonRows({ rows = 6, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <Panel corners className="space-y-3 p-5">
        <span className="sr-only">{label}</span>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4" aria-hidden>
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-sm bg-steel-2/70" />
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-steel-2/70" />
            <div className="h-3 flex-1 animate-pulse rounded-sm bg-steel-2/60" />
            <div className="h-3 w-14 shrink-0 animate-pulse rounded-sm bg-steel-2/60" />
          </div>
        ))}
      </Panel>
    </div>
  );
}

/** Kartochkalar to'ri shaklidagi qorachiqlar (ajdodlar, kutubxona, filmlar...). */
export function SkeletonCards({ count = 6, label }: { count?: number; label?: string }) {
  const t = useT(TXT);
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label ?? t.loading}</span>
      <div className="grid gap-4 sm:grid-cols-2" aria-hidden>
        {Array.from({ length: count }).map((_, i) => (
          <Panel key={i} className="h-32 animate-pulse p-5">
            <div className="h-3 w-1/3 rounded-sm bg-steel-2/70" />
            <div className="mt-4 h-3 w-5/6 rounded-sm bg-steel-2/60" />
            <div className="mt-2 h-3 w-2/3 rounded-sm bg-steel-2/60" />
          </Panel>
        ))}
      </div>
    </div>
  );
}
