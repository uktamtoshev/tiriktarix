"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ClassReport, Period, PERIOD_LABEL, pupilName, pupilShortName, rankPupils, teacherApi, xpFor } from "@/lib/teacher";
import { useT } from "@/lib/lang";
import { AdminButton, Empty, Notice, Spinner } from "@/components/admin/ui";
import AvatarFigure from "@/components/ui/AvatarFigure";

const TXT = {
  uz: {
    loading: "Yuklanmoqda…",
    back: "← Sinf",
    title: "Haftalik podium",
    titleAll: "Eng yaxshilar",
    fullscreen: "To'liq ekran",
    exitFullscreen: "Ekrandan chiqish",
    periodLabel: "Reyting davri",
    empty: "Bu davrda hali hech kim XP olmadi.",
    others: "Qolganlar",
    placeLabel: (n: number) => `${n}-o'rin`,
    autoRefresh: "Har daqiqada yangilanadi",
  },
  ru: {
    loading: "Загрузка…",
    back: "← Класс",
    title: "Подиум недели",
    titleAll: "Лучшие за всё время",
    fullscreen: "Во весь экран",
    exitFullscreen: "Выйти из полноэкранного режима",
    periodLabel: "Период рейтинга",
    empty: "За этот период никто ещё не набрал XP.",
    others: "Остальные",
    placeLabel: (n: number) => `${n}-е место`,
    autoRefresh: "Обновляется каждую минуту",
  },
  en: {
    loading: "Loading…",
    back: "← Class",
    title: "Podium of the week",
    titleAll: "Best of all time",
    fullscreen: "Full screen",
    exitFullscreen: "Exit full screen",
    periodLabel: "Ranking period",
    empty: "Nobody has earned XP in this period yet.",
    others: "Others",
    placeLabel: (n: number) => `Place ${n}`,
    autoRefresh: "Refreshes every minute",
  },
};

/** Podium faqat ikki davrni ko'rsatadi: hafta va butun vaqt. */
const SHOWN: Period[] = ["WEEK", "ALL"];

/** Ekran yangilanish oralig'i: proyektor oldida sahifani qo'lda yangilash shart bo'lmasin. */
const REFRESH_MS = 60_000;

const MEDALS = ["🥇", "🥈", "🥉"];

/** Chapdan o'ngga 2-1-3; balandlik 1-o'rinda eng katta. */
const PODIUM_LAYOUT = [
  { index: 1, height: "h-28 sm:h-36" },
  { index: 0, height: "h-40 sm:h-52" },
  { index: 2, height: "h-24 sm:h-28" },
] as const;

/**
 * Proyektor uchun podium (B25): sinfning eng yaxshi uchligi katta ismlar va
 * qahramonlari bilan, ostida 4–10-o'rinlar. Sahifa o'zi yangilanadi — dars
 * paytida doskada osilib turadi.
 */
export default function PodiumPage() {
  const t = useT(TXT);
  const periodLabel = useT(PERIOD_LABEL);
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ClassReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("WEEK");
  const [full, setFull] = useState(false);

  const load = useCallback(() => {
    teacherApi<ClassReport>(`/api/teacher/classes/${id}`)
      .then((r) => {
        setReport(r);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  // To'liq ekran holati brauzer tomonidan ham o'zgaradi (Esc) — tugma matni shunga ergashadi
  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      // Ba'zi brauzerlar (iOS Safari) rad etadi — jim: sahifa baribir ishlaydi
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const ranked = useMemo(() => rankPupils(report?.pupils ?? [], period), [report, period]);
  const top = ranked.slice(0, 3);
  const rest = ranked.slice(3, 10);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/oqituvchi/sinf/${id}`}
          className="inline-flex min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble"
        >
          {t.back}
        </Link>
        <div role="group" aria-label={t.periodLabel} className="ml-auto flex flex-wrap gap-2">
          {SHOWN.map((p) => (
            <AdminButton
              key={p}
              size="sm"
              className="min-h-[44px]"
              variant={period === p ? "zar" : undefined}
              onClick={() => setPeriod(p)}
              aria-pressed={period === p}
            >
              {periodLabel[p]}
            </AdminButton>
          ))}
          <AdminButton size="sm" className="min-h-[44px]" onClick={toggleFullscreen}>
            {full ? t.exitFullscreen : t.fullscreen}
          </AdminButton>
        </div>
      </div>

      {error && <Notice>{error}</Notice>}
      {!report && !error && <Spinner label={t.loading} />}

      {report && (
        <section aria-labelledby="podium-title" className="rounded-md bg-obsidian px-4 py-8 sm:px-10">
          <header className="text-center">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-zar/90">
              {report.classroom.nameUz}
            </p>
            <h1
              id="podium-title"
              className="mt-2 font-display text-3xl font-bold uppercase tracking-[0.08em] text-zar-bright sm:text-5xl"
            >
              {period === "WEEK" ? t.title : t.titleAll}
            </h1>
          </header>

          {top.length === 0 ? (
            <Empty>{t.empty}</Empty>
          ) : (
            <ol className="mt-10 grid grid-cols-3 items-end gap-3 sm:gap-8">
              {PODIUM_LAYOUT.map(({ index, height }) => {
                const p = top[index];
                if (!p) return <li key={index} aria-hidden />;
                return (
                  <li key={p.profileId} className="flex min-w-0 flex-col items-center text-center">
                    <AvatarFigure avatar={p.avatar} size={112} mascotSize={104} />
                    <p
                      className="mt-2 w-full break-words font-display text-2xl font-bold leading-tight text-marble sm:text-5xl"
                      aria-label={`${t.placeLabel(index + 1)}: ${pupilName(p)}`}
                    >
                      {pupilShortName(p)}
                    </p>
                    <p className="mt-1 font-display text-lg font-bold text-zar-bright sm:text-3xl">
                      {xpFor(p, period)} XP
                    </p>
                    <div
                      aria-hidden
                      className={`mt-3 grid w-full place-items-start justify-center rounded-t-md border border-zar/50 bg-zar/15 pt-3 text-5xl ${height}`}
                    >
                      {MEDALS[index]}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {rest.length > 0 && (
            <div className="mt-10">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.24em] text-zar/85">{t.others}</h2>
              <ol start={4} className="mt-3 grid gap-2 sm:grid-cols-2">
                {rest.map((p, i) => (
                  <li
                    key={p.profileId}
                    className="flex items-center gap-3 rounded-sm border border-steel-2 bg-steel/40 px-4 py-3"
                  >
                    <span className="w-8 shrink-0 text-center font-display text-xl font-bold text-zar-bright">{i + 4}</span>
                    <span className="min-w-0 flex-1 truncate text-lg text-marble" title={pupilName(p)}>{pupilShortName(p)}</span>
                    <span className="shrink-0 font-display text-lg font-bold text-zar-bright">{xpFor(p, period)} XP</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <p className="mt-8 text-center text-[11px] text-dust">{t.autoRefresh}</p>
        </section>
      )}
    </div>
  );
}
