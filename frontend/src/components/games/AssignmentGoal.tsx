"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Panel from "@/components/ui/Panel";
import { ButtonLink } from "@/components/ui/Button";
import { fetchMyAssignments, getToken, type MyAssignment } from "@/lib/api";
import { GAME_GOAL_TXT, gameScope, goalPct } from "@/lib/assignments";
import type { GameKind } from "@/lib/games";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { formatDue } from "@/lib/todo";

/**
 * O'yin-topshiriq polosasi (B90): /oyinlar?…&topshiriq={id} da o'yin ustida
 * «🎯 Topshiriq: … · 12 / 20 ball». Har raunddan keyin (`tirik-xp` voqeasi — uni
 * useGameFinish yuboradi) ro'yxat qayta so'raladi; shu so'rov serverda bajarilishni
 * yozadi va maqsadga yetilganda bonus XP beradi.
 *
 * Faqat kirgan o'quvchiga: mehmon, boshqa o'yin/davr yoki begona id — hech narsa
 * chizilmaydi, o'yin odatdagidek ishlaydi. Animatsiya va konfetti yo'q (bayramni
 * GameResultPanel qiladi). Bajarilganda `tirik-xp` QAYTA yuborilmaydi — aks holda sikl.
 */
const NO_SUBSCRIBE = () => () => {};
const hasToken = () => getToken() !== null;
const noToken = () => false;

const TXT = {
  uz: {
    goalTask: (title: string) => `🎯 Topshiriq: ${title}`,
    goalRule: "Har bir raund hisobga o'tadi — XP kuniga bir marta, ballar esa har safar qo'shiladi.",
    goalRuleQachon:
      "«Qachon?»da har 100 ochko — topshiriqqa 1 ball. XP kuniga bir marta, ballar esa har safar qo'shiladi.",
    goalDone: (xp: number) => `✓ Topshiriq bajarildi! +${xp} XP`,
    toTasks: "Vazifalarga →",
    due: (date: string) => `Muddat: ${date}`,
  },
  ru: {
    goalTask: (title: string) => `🎯 Задание: ${title}`,
    goalRule: "Каждый раунд засчитывается — XP раз в день, а очки копятся всегда.",
    goalRuleQachon:
      "В «Когда?» каждые 100 игровых очков — 1 очко задания. XP раз в день, а очки задания копятся всегда.",
    goalDone: (xp: number) => `✓ Задание выполнено! +${xp} XP`,
    toTasks: "К заданиям →",
    due: (date: string) => `Срок: ${date}`,
  },
  en: {
    goalTask: (title: string) => `🎯 Assignment: ${title}`,
    goalRule: "Every round counts — XP once a day, and points always add up.",
    goalRuleQachon:
      "In \"Qachon?\" every 100 game points are 1 assignment point. XP once a day, and assignment points always add up.",
    goalDone: (xp: number) => `✓ Assignment done! +${xp} XP`,
    toTasks: "To the assignments →",
    due: (date: string) => `Due: ${date}`,
  },
};

export default function AssignmentGoal({
  assignmentId,
  kind,
  era,
}: {
  assignmentId: number;
  kind: GameKind;
  era: string;
}) {
  const t = useT(TXT);
  const goalTxt = useT(GAME_GOAL_TXT);
  const { lang } = useLang();
  const lite = useLite();
  const signedIn = useSyncExternalStore(NO_SUBSCRIBE, hasToken, noToken);
  const [item, setItem] = useState<MyAssignment | null>(null);
  /** Kechikkan eski javob yangisini bosib ketmasin. */
  const seq = useRef(0);

  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    const load = () => {
      const mine = ++seq.current;
      fetchMyAssignments()
        .then((list) => {
          if (!live || mine !== seq.current) return;
          const found = Array.isArray(list)
            ? list.find((a) => a.id === assignmentId && a.kind === "GAME") ?? null
            : null;
          setItem(found);
        })
        .catch(() => {
          // Tarmoq xatosi — oldingi holat qoladi (birinchi so'rovda — polosa yo'q)
        });
    };
    load();
    window.addEventListener("tirik-xp", load);
    return () => {
      live = false;
      window.removeEventListener("tirik-xp", load);
    };
  }, [signedIn, assignmentId]);

  // Boshqa o'yin yoki davrga o'tilgan bo'lsa — «begona» progress ko'rsatilmaydi
  if (!signedIn || !item || item.scope !== gameScope(kind, era) || !item.goalPoints) return null;

  const goal = item.goalPoints;
  const points = item.points ?? 0;
  const pct = goalPct(points, goal);
  const done = item.status === "DONE_THRESHOLD";
  const xp = item.late ? Math.floor(item.bonusXp / 2) : item.bonusXp;
  const title = lang === "ru" && item.titleRu ? item.titleRu : item.titleUz;
  const pointsText = goalTxt.points(points, goal);

  return (
    <section data-testid="assignment-goal" aria-label={t.goalTask(title)}>
      <Panel tone="hollow" className="p-4">
        <p className="text-sm font-semibold text-parchment">{t.goalTask(title)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="font-display text-xl font-bold tabular-nums text-zar-bright">{pointsText}</p>
          <div
            role="progressbar"
            aria-label={pointsText}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            className="h-2 min-w-[8rem] flex-1 overflow-hidden rounded-full bg-steel-2/70"
          >
            <div
              data-testid="assignment-goal-fill"
              className={`h-full rounded-full ${done ? "bg-feruza" : "bg-zar"} ${lite ? "" : "transition-[width] duration-500"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <p role="status" aria-live="polite" className="mt-2 text-sm font-semibold text-feruza-bright empty:hidden">
          {done ? t.goalDone(xp) : ""}
        </p>
        <p className="mt-2 text-xs text-dust">
          {kind === "qachon" ? t.goalRuleQachon : t.goalRule}
          {item.dueAt && !done && <span className="ms-1">{t.due(formatDue(item.dueAt))}</span>}
        </p>
        {done && (
          <ButtonLink href="/vazifalar" size="sm" className="mt-3 min-h-[44px]">
            {t.toTasks}
          </ButtonLink>
        )}
      </Panel>
    </section>
  );
}
