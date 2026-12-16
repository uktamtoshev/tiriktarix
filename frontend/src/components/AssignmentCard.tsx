"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Star } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { fetchMyAssignments, getToken, MyAssignment } from "@/lib/api";
import {
  ASSIGNMENT_KIND_LABEL,
  daysLeft,
  GAME_GOAL_TXT,
  goalPct,
  HONEST_TXT,
  selectAssignments,
} from "@/lib/assignments";
import { formatDue } from "@/lib/todo";

/**
 * «Ustoz topshirig'i» kartasi (B27) — bosh sahifada va /sinfim da.
 *
 * Sinfdagi bola o'qituvchi bergan topshiriqni muddati bilan ko'radi va
 * «Boshlash» bilan to'g'ri kerakli sinovga/sahifaga o'tadi. Bajarilganini
 * bola «topshirmaydi»: server uni natijalardan o'zi hisoblaydi. Shu so'rov
 * (GET mine) bajarilganini yozadi va bonus XP beradi.
 *
 * Ko'rinish sharti: token bor, sinfda va ko'rsatadigan topshiriq bor.
 * Aks holda hech narsa chizilmaydi va xato ko'rsatilmaydi: topshiriqsiz bola
 * uchun bu karta yo'q bo'lgani ma'qul, «xato» emas. Token tashqi ombor
 * sifatida o'qiladi (ContinueCard bilan bir xil) — gidratatsiya buzilmaydi.
 */
const NO_SUBSCRIBE = () => () => {};
const hasToken = () => getToken() !== null;
const noToken = () => false;

const TXT = {
  uz: {
    overline: "Ustoz topshirig'i",
    start: "Boshlash",
    retry: "Qayta urinish",
    minScore: (n: number) => `Kamida ${n}% kerak`,
    left: (n: number) => (n > 0 ? `${n} kun qoldi` : n === 0 ? "Bugun oxirgi kun" : `Muddat o'tdi (${-n} kun)`),
    doneOnTime: (xp: number) => `Bajarildi ✓ +${xp} XP`,
    doneLate: (xp: number) => `Bajarildi (kech) +${xp} XP`,
    lower: (pct: number | null) => (pct === null ? "Natija pastroq" : `Natija pastroq: ${pct}%`),
    region: "Ustoz topshiriqlari",
  },
  ru: {
    overline: "Задание учителя",
    start: "Начать",
    retry: "Попробовать ещё",
    minScore: (n: number) => `Нужно минимум ${n}%`,
    left: (n: number) => {
      const a = Math.abs(n);
      const word = a % 100 > 10 && a % 100 < 20 ? "дней" : a % 10 === 1 ? "день" : a % 10 > 1 && a % 10 < 5 ? "дня" : "дней";
      // 1, 21, 31… — «остался», остальные — «осталось»
      const verb = n % 10 === 1 && n % 100 !== 11 ? "остался" : "осталось";
      return n > 0 ? `${verb} ${n} ${word}` : n === 0 ? "Сегодня последний день" : `Срок вышел (${a} ${word})`;
    },
    doneOnTime: (xp: number) => `Выполнено ✓ +${xp} XP`,
    doneLate: (xp: number) => `Выполнено (с опозданием) +${xp} XP`,
    lower: (pct: number | null) => (pct === null ? "Результат ниже порога" : `Результат ниже порога: ${pct}%`),
    region: "Задания учителя",
  },
  en: {
    overline: "Teacher's assignment",
    start: "Start",
    retry: "Try more",
    minScore: (n: number) => `At least ${n}% needed`,
    left: (n: number) => {
      const a = Math.abs(n);
      const word = a === 1 ? "day" : "days";
      return n > 0 ? `${n} ${word} left` : n === 0 ? "Today is the last day" : `Overdue (${a} ${word})`;
    },
    doneOnTime: (xp: number) => `Done ✓ +${xp} XP`,
    doneLate: (xp: number) => `Done (late) +${xp} XP`,
    lower: (pct: number | null) => (pct === null ? "Result below the threshold" : `Result below the threshold: ${pct}%`),
    region: "Teacher's assignments",
  },
};

export default function AssignmentCard({ compact = false }: { compact?: boolean }) {
  const t = useT(TXT);
  const kindLabel = useT(ASSIGNMENT_KIND_LABEL);
  const goalTxt = useT(GAME_GOAL_TXT);
  const honestTxt = useT(HONEST_TXT);
  const { lang } = useLang();
  const lite = useLite();
  const signedIn = useSyncExternalStore(NO_SUBSCRIBE, hasToken, noToken);
  const [items, setItems] = useState<MyAssignment[]>([]);

  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    fetchMyAssignments()
      .then((r) => {
        if (live) setItems(Array.isArray(r) ? r : []);
      })
      .catch(() => {
        // Sinfsiz yoki tarmoq xatosi — karta shunchaki chizilmaydi
        if (live) setItems([]);
      });
    return () => {
      live = false;
    };
  }, [signedIn]);

  const shown = signedIn ? selectAssignments(items, compact ? 2 : 3) : [];
  if (shown.length === 0) return null;

  return (
    <section aria-label={t.region} data-testid="assignment-card" className={compact ? "py-10" : "mt-6"}>
      <Panel corners girih className={`${compact ? "p-5 sm:p-6" : "p-6 sm:p-8"} ${lite ? "" : "tt-reveal"}`}>
        <p className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.34em] text-zar/90">
          <Star className="h-3 w-3" />
          {t.overline}
        </p>
        <ul className="mt-4 space-y-4">
          {shown.map((a) => {
            const left = daysLeft(a.dueAt);
            const title = lang === "ru" && a.titleRu ? a.titleRu : a.titleUz;
            const done = a.status === "DONE_THRESHOLD";
            const xp = a.late ? Math.floor(a.bonusXp / 2) : a.bonusXp;
            // O'yin-topshiriq (B90): foiz chegarasi o'rniga ballar yig'indisi va polosa; «yiqilish» yo'q
            const game = a.kind === "GAME";
            const goal = game && a.goalPoints ? a.goalPoints : null;
            const pointsText = goal !== null ? goalTxt.points(a.points ?? 0, goal) : null;
            const pct = goal !== null ? goalPct(a.points, goal) : 0;
            // Halol nazorat (B91): yuborilgan — natija muddatgacha yopiq, qayta urinish yo'q;
            // muddatdan keyin — «Javoblarni ko'rish»
            const hidden = !!a.answersHidden;
            const reviewReady = !!a.reviewReady;
            const action = reviewReady
              ? honestTxt.seeAnswers
              : game
                ? a.status === "DONE" ? goalTxt.keepPlaying : goalTxt.play
                : a.status === "DONE" ? t.retry : t.start;
            return (
              <li
                key={a.id}
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-relaxed text-marble sm:text-base">
                    {/* Bajarilganda muddat qatori chalg'itadi («Muddat o'tdi» + «Bajarildi») */}
                    {/* Nazorat tahlili ochilgan — ish topshirilgan, «Muddat o'tdi» qarzdek ko'rinmasin */}
                    {done || hidden || reviewReady ? title : `${title} — ${t.left(left)}`}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-dust">
                    <Badge tone="dust">{kindLabel[a.kind] ?? a.kind}</Badge>
                    {!game && a.minScore !== null && !done && !hidden && <span>{t.minScore(a.minScore)}</span>}
                    {pointsText !== null && <Badge tone="zar">{pointsText}</Badge>}
                    {done && <Badge tone="feruza">{a.late ? t.doneLate(xp) : t.doneOnTime(xp)}</Badge>}
                    {hidden && <Badge tone="dust">{honestTxt.sealedBadge(formatDue(a.dueAt))}</Badge>}
                    {reviewReady && <Badge tone="dust">{honestTxt.reviewReady}</Badge>}
                    {!game && !hidden && !reviewReady && a.status === "DONE" && (
                      <Badge tone="qon">{t.lower(a.bestScorePct)}</Badge>
                    )}
                  </div>
                  {pointsText !== null && (
                    <div
                      role="progressbar"
                      aria-label={pointsText}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-steel-2/70"
                    >
                      <div
                        className={`h-full rounded-full ${done ? "bg-feruza" : "bg-zar"} ${lite ? "" : "transition-[width] duration-500"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
                {((!done && !hidden) || reviewReady) && (
                  <ButtonLink
                    href={a.href}
                    variant={reviewReady ? "steel" : "zar"}
                    size="md"
                    className="min-h-[44px] shrink-0"
                    aria-label={`${action}: ${title}`}
                  >
                    {action}
                  </ButtonLink>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
    </section>
  );
}
