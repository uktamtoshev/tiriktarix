"use client";

import Link from "next/link";
import type { Era } from "@/lib/api";
import Panel from "@/components/ui/Panel";
import { formatRange } from "@/lib/eras";
import { eventCard } from "@/lib/content.ru";
import { EVENTS_IN_STRIP, pickEraEvents, useEraEvents } from "@/lib/eraTimeline";
import { useLang, useT, type Texts } from "@/lib/lang";

const TXT: Texts<{
  title: string;
  all: string;
  empty: string;
  error: string;
  retry: string;
  loading: string;
}> = {
  uz: {
    title: "Shu davrda",
    all: "Barcha voqealar →",
    empty: "Bu davr voqealari hali qo'shilmagan.",
    error: "Voqealarni yuklab bo'lmadi.",
    retry: "Qayta urinish",
    loading: "Voqealar yuklanmoqda…",
  },
  ru: {
    title: "В эту эпоху",
    all: "Все события →",
    empty: "События этой эпохи ещё не добавлены.",
    error: "Не удалось загрузить события.",
    retry: "Попробовать снова",
    loading: "События загружаются…",
  },
  en: {
    title: "In this era",
    all: "All events →",
    empty: "The events of this era have not been added yet.",
    error: "Could not load the events.",
    retry: "Try again",
    loading: "Loading the events…",
  },
  uk: {
    title: "У цю епоху",
    all: "Усі події →",
    empty: "Події цієї епохи ще не додано.",
    error: "Не вдалося завантажити події.",
    retry: "Спробувати знову",
    loading: "Події завантажуються…",
  },
};

/**
 * B87. «Shu davrda» plashkasi: davrning boshidan oxirigacha bir tekis
 * tanlangan 3 tagacha voqea. Har biri «Vaqt lentasi»ga shu davr va yil
 * bo'yicha qidiruv bilan olib boradi (yil — til va yozuvga bog'liq emas).
 * Plashka aria-live emas: davrni shkala yozuvi e'lon qiladi.
 */
export default function EraEventsStrip({ era }: { era: Era }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const { data, error, refresh } = useEraEvents(era.code);
  const shown = pickEraEvents(data ?? [], EVENTS_IN_STRIP);
  const loading = data === undefined && !error;

  return (
    <Panel tone="hollow" className="p-5">
      <section aria-labelledby="era-events-title">
        <p
          id="era-events-title"
          className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90"
        >
          {t.title}
        </p>

        {loading ? (
          <div role="status" className="mt-3 space-y-2.5">
            <span className="sr-only">{t.loading}</span>
            <div aria-hidden className="h-4 rounded-sm bg-steel-2 animate-pulse" />
            <div aria-hidden className="h-4 w-5/6 rounded-sm bg-steel-2 animate-pulse" />
            <div aria-hidden className="h-4 w-2/3 rounded-sm bg-steel-2 animate-pulse" />
          </div>
        ) : data === undefined ? (
          <div className="mt-3">
            <p className="text-sm text-dust">{t.error}</p>
            <button
              type="button"
              className="mt-2 inline-flex min-h-11 items-center rounded-sm border border-zar/30 px-3 text-sm font-semibold text-zar hover:border-zar/60"
              onClick={() => void refresh()}
            >
              {t.retry}
            </button>
          </div>
        ) : shown.length === 0 ? (
          <p className="mt-3 text-sm text-dust">{t.empty}</p>
        ) : (
          <>
            <ol data-testid="era-events" className="mt-3 space-y-1">
              {shown.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/voqealar?davr=${era.code}&q=${encodeURIComponent(String(e.yearFrom))}`}
                    className="flex min-h-11 items-start gap-3 rounded-sm px-2.5 py-2 text-sm hover:bg-steel/60"
                  >
                    <span className="shrink-0 tabular-nums text-zar-bright">
                      {formatRange(e.yearFrom, e.yearTo, lang)}
                    </span>
                    <span className="line-clamp-2 text-parchment">{eventCard(e, lang).title}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <Link
              href={`/voqealar?davr=${era.code}`}
              className="mt-1 inline-flex min-h-11 items-center px-2.5 text-sm font-semibold text-zar"
            >
              {t.all}
            </Link>
          </>
        )}
      </section>
    </Panel>
  );
}
