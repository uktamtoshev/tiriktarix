"use client";

import { useEffect, useState } from "react";
import { ClassLeaderboard as ClassBoard, fetchClassLeaderboard, LeaderboardRow } from "@/lib/api";
import { useLang, useT } from "@/lib/lang";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import FilterChip from "@/components/ui/FilterChip";
import AvatarFigure from "@/components/ui/AvatarFigure";
import { rankText } from "@/lib/pickText";

const TXT = {
  uz: {
    title: "Sinf reytingi",
    place: (n: number, total: number) => `Sinfda ${n}-o'rin (${total} tadan)`,
    periodLabel: "Reyting davri",
    week: "Hafta",
    all: "Hammasi",
    podiumTitle: "Haftalik podium",
    podiumEmpty: "Bu hafta hali hech kim XP olmadi — birinchi bo'l!",
    podiumSpot: (n: number, name: string, xp: number) => `${n}-o'rin: ${name}, ${xp} XP`,
    listLabel: "Sinf o'quvchilari",
    you: "Sen",
    level: (n: number) => `${n}-daraja`,
    streak: (n: number) => `🔥 ${n}`,
    loading: "Sinf reytingi yuklanmoqda",
    offlineTitle: "Aloqa yo'q",
    offlineHint: "Reytingni yuklab bo'lmadi. Internetni tekshirib, qayta urinib ko'r.",
    retry: "Qayta urinish",
  },
  ru: {
    title: "Рейтинг класса",
    place: (n: number, total: number) => `${n}-е место в классе (из ${total})`,
    periodLabel: "Период рейтинга",
    week: "Неделя",
    all: "Всё время",
    podiumTitle: "Подиум недели",
    podiumEmpty: "На этой неделе ещё никто не набрал XP — будь первым!",
    podiumSpot: (n: number, name: string, xp: number) => `${n}-е место: ${name}, ${xp} XP`,
    listLabel: "Ученики класса",
    you: "Ты",
    level: (n: number) => `${n}-й уровень`,
    streak: (n: number) => `🔥 ${n}`,
    loading: "Рейтинг класса загружается",
    offlineTitle: "Нет связи",
    offlineHint: "Не удалось загрузить рейтинг. Проверь интернет и попробуй ещё раз.",
    retry: "Попробовать снова",
  },
  en: {
    title: "Class ranking",
    place: (n: number, total: number) => `Place ${n} in the class (of ${total})`,
    periodLabel: "Ranking period",
    week: "Week",
    all: "All time",
    podiumTitle: "Podium of the week",
    podiumEmpty: "Nobody has earned XP this week yet — be the first!",
    podiumSpot: (n: number, name: string, xp: number) => `Place ${n}: ${name}, ${xp} XP`,
    listLabel: "Pupils of the class",
    you: "You",
    level: (n: number) => `Level ${n}`,
    streak: (n: number) => `🔥 ${n}`,
    loading: "The class ranking is loading",
    offlineTitle: "No connection",
    offlineHint: "Could not load the ranking. Check your internet and try again.",
    retry: "Try again",
  },
};

type Period = "WEEK" | "ALL";
type Status = "loading" | "ready" | "error";

/** Podium tartibi chapdan o'ngga: 2-1-3, balandliklar 24/32/20 (tailwind h-*). */
const PODIUM_LAYOUT = [
  { index: 1, place: 2, height: "h-24" },
  { index: 0, place: 1, height: "h-32" },
  { index: 2, place: 3, height: "h-20" },
] as const;

/** Medal ranglari faqat mavjud tokenlardan: oltin — zar, kumush — marble, bronza — zar-deep. */
function blockTone(place: number): string {
  if (place === 1) return "border-zar/70 bg-zar/20 text-zar-bright";
  if (place === 2) return "border-marble/40 bg-marble/10 text-marble";
  return "border-zar-deep/70 bg-zar-deep/15 text-zar";
}

/**
 * «Sinf reytingi» (B25): o'quvchining sinfdagi o'rni, haftalik podium va
 * sinf ro'yxati. Sinfsiz o'quvchi uchun (server `null` qaytaradi) hech narsa
 * chizilmaydi — sahifaning o'zi kirish formasini ko'rsatadi.
 *
 * Faqat taxallus ko'rinadi: haqiqiy ismlar bolalar tomonida chiqmaydi.
 */
export default function ClassLeaderboard() {
  const t = useT(TXT);
  const { lang } = useLang();
  const [period, setPeriod] = useState<Period>("WEEK");
  const [board, setBoard] = useState<ClassBoard | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  /** «Qayta urinish» bosilganda oshadi — so'rov qayta yuboriladi. */
  const [reloadKey, setReloadKey] = useState(0);

  // setState faqat `await` dan keyin — effekt ichida sinxron setState kaskad render beradi
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const fresh = await fetchClassLeaderboard(period);
        if (!alive) return;
        setBoard(fresh);
        setStatus("ready");
      } catch {
        if (alive) setStatus("error");
      }
    })();
    return () => {
      alive = false;
    };
  }, [period, reloadKey]);

  const changePeriod = (next: Period) => {
    if (next === period) return;
    setStatus("loading");
    setPeriod(next);
  };

  const retry = () => {
    setStatus("loading");
    setReloadKey((k) => k + 1);
  };

  if (status === "ready" && !board) return null;

  const rankLabel = (r: LeaderboardRow) => rankText(lang, r.rankUz, r.rankRu);

  return (
    <section className="mt-10" aria-labelledby="sinf-reytingi">
      <h2
        id="sinf-reytingi"
        className="font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85"
      >
        {t.title}
      </h2>

      {status === "error" ? (
        <Panel corners className="mt-4 p-8 text-center">
          <div role="alert">
            <p className="font-display text-sm uppercase tracking-[0.2em] text-[#e0a094]">{t.offlineTitle}</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-dust">{t.offlineHint}</p>
          </div>
          <div className="mt-5">
            <Button variant="zar" size="sm" className="min-h-[44px]" onClick={retry}>
              {t.retry}
            </Button>
          </div>
        </Panel>
      ) : status === "loading" && !board ? (
        <Panel corners className="mt-4 p-5">
          <div className="space-y-3" aria-busy="true" aria-live="polite">
            <span className="sr-only">{t.loading}</span>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="h-9 w-9 shrink-0 animate-pulse rounded-sm bg-steel-2/70" />
                <div className="h-3 flex-1 animate-pulse rounded-sm bg-steel-2/60" />
                <div className="h-3 w-14 shrink-0 animate-pulse rounded-sm bg-steel-2/60" />
              </div>
            ))}
          </div>
        </Panel>
      ) : board ? (
        <div className="mt-4 space-y-6" aria-busy={status === "loading"}>
          <p className="font-display text-2xl font-bold text-marble sm:text-3xl" aria-live="polite">
            {t.place(board.classRank, board.classSize)}
          </p>

          <div role="group" aria-label={t.periodLabel} className="flex gap-2">
            <FilterChip active={period === "WEEK"} onClick={() => changePeriod("WEEK")}>
              {t.week}
            </FilterChip>
            <FilterChip active={period === "ALL"} onClick={() => changePeriod("ALL")}>
              {t.all}
            </FilterChip>
          </div>

          <Panel corners className="p-5">
            <h3 className="text-center font-display text-xs font-bold uppercase tracking-[0.24em] text-zar-bright">
              {t.podiumTitle}
            </h3>
            {board.podium.length === 0 ? (
              <p className="mx-auto mt-4 max-w-sm text-center text-sm text-dust">{t.podiumEmpty}</p>
            ) : (
              <ol className="mt-4 grid grid-cols-3 items-end gap-2 sm:gap-4">
                {PODIUM_LAYOUT.map(({ index, place, height }) => {
                  const r = board.podium[index];
                  if (!r) return <li key={place} aria-hidden />;
                  return (
                    <li
                      key={place}
                      className="flex min-w-0 flex-col items-center"
                      aria-label={t.podiumSpot(place, r.displayName, r.xp)}
                    >
                      <AvatarFigure avatar={r.avatar} size={64} mascotSize={60} />
                      <p className={`mt-1 w-full truncate text-center text-sm ${r.me ? "text-feruza-bright" : "text-marble"}`}>
                        {r.displayName}
                      </p>
                      <p className="text-xs text-dust">{r.xp} XP</p>
                      <div
                        aria-hidden
                        className={`mt-2 grid w-full place-items-start justify-center rounded-t-sm border pt-2 font-display text-2xl font-bold ${height} ${blockTone(place)}`}
                      >
                        {place}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>

          <ol aria-label={t.listLabel} className="space-y-2">
            {board.rows.map((r) => (
              <li
                key={`${r.clientId}-${r.rank}`}
                aria-current={r.me ? "true" : undefined}
                className={`flex min-h-[44px] items-center gap-3 rounded-sm border px-3 py-2 ${
                  r.me ? "border-zar bg-zar/10" : "border-steel-2 bg-steel/40"
                }`}
              >
                <span className="w-7 shrink-0 text-center font-display text-sm font-bold text-zar-bright">{r.rank}</span>
                <span aria-hidden className="shrink-0 text-lg">
                  {r.rankEmoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm ${r.me ? "font-semibold text-zar-bright" : "text-marble"}`}>
                    {r.displayName}
                    {r.me && <span className="ml-2 text-[11px] uppercase tracking-[0.2em] text-zar">{t.you}</span>}
                  </span>
                  <span className="block truncate text-[11px] text-dust">
                    {t.level(r.level)} · {rankLabel(r)}
                  </span>
                </span>
                {r.streakDays > 0 && <span className="shrink-0 text-xs text-dust">{t.streak(r.streakDays)}</span>}
                <span className="shrink-0 text-right font-display text-sm font-bold text-zar-bright">{r.xp} XP</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
