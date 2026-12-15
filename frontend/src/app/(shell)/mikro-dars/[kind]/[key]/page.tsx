"use client";

/**
 * Mikro-dars sahifasi (B71): /mikro-dars/era/{code} yoki /mikro-dars/hero/{slug}.
 * Dars serverdan bitta so'rovda keladi (≈10 KB), qolgan hamma ish
 * `MicroLesson` da. Davr darsida fon — shu davr manzarasi.
 */

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { ApiError, Lesson, fetchNextLesson, rememberLastEra } from "@/lib/api";
import { useBackdropEra } from "@/lib/backdrop";
import { useT } from "@/lib/lang";
import MicroLesson from "@/components/MicroLesson";
import Panel from "@/components/ui/Panel";
import OfflineNotice from "@/components/ui/OfflineNotice";

const TXT = {
  uz: {
    loading: "Dars tayyorlanmoqda…",
    noLesson: "Bu mavzuda dars hali yo'q",
    backEra: "Davrga qaytish",
    backHero: "Ajdodga qaytish",
    home: "Bosh sahifa",
  },
  ru: {
    loading: "Готовим урок…",
    noLesson: "Для этой темы урока пока нет",
    backEra: "К эпохе",
    backHero: "К предку",
    home: "На главную",
  },
  en: {
    loading: "Preparing the lesson…",
    noLesson: "There is no lesson for this topic yet",
    backEra: "Back to the era",
    backHero: "Back to the ancestor",
    home: "Home",
  },
};

export default function MicroLessonPage({
  params,
}: {
  params: Promise<{ kind: string; key: string }>;
}) {
  const t = useT(TXT);
  const { kind, key } = use(params);
  const valid = kind === "era" || kind === "hero";
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [reload, setReload] = useState(0);

  // Fon: davr darsida shu davrning manzarasi
  useBackdropEra(kind === "era" ? key : null);

  useEffect(() => {
    if (kind === "era") rememberLastEra(key);
  }, [kind, key]);

  const load = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    if (kind !== "era" && kind !== "hero") return;
    let live = true;
    fetchNextLesson(kind, key)
      .then((l) => {
        if (!live) return;
        setError(null);
        setLesson(l);
      })
      .catch((e: unknown) => {
        if (live) setError(e ?? new Error("lesson"));
      });
    return () => {
      live = false;
    };
  }, [kind, key, reload]);

  const backHref = kind === "hero" ? `/qahramonlar/${encodeURIComponent(key)}` : `/davrlar/${encodeURIComponent(key)}`;
  const notFound = !valid || (error instanceof ApiError && error.status === 404);

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      {notFound ? (
        <Panel corners className="space-y-4 p-7 text-center">
          <p role="alert" className="text-base text-parchment">
            {t.noLesson}
          </p>
          <Link
            href={valid ? backHref : "/"}
            className="inline-flex min-h-[44px] items-center font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar transition-colors hover:text-zar-bright"
          >
            {valid ? (kind === "hero" ? t.backHero : t.backEra) : t.home}
          </Link>
        </Panel>
      ) : error ? (
        <OfflineNotice error={error} onRetry={load} />
      ) : !lesson ? (
        <p className="py-20 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">
          {t.loading}
        </p>
      ) : (
        <MicroLesson lesson={lesson} backHref={backHref} />
      )}
    </div>
  );
}
