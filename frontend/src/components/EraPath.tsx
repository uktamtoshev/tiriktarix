"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchProgressSummary, type Hero, type ProgressSummary } from "@/lib/api";
import { gameHref } from "@/lib/games";
import { useT } from "@/lib/lang";

const TXT = {
  uz: {
    title: "Davr yo'li",
    sub: "Qadamma-qadam: har bir tugunni bosing",
    talk: "Ajdod bilan gaplash",
    talkDone: (k: number, n: number) => `${k} / ${n} ajdod bilan gaplashdingiz`,
    talkTodo: (n: number) => `Davrning ${n} ta ajdodi sizni kutmoqda`,
    talkWait: "Davr ajdodlari sizni kutmoqda",
    micro: "Mikro-dars",
    microHint: "5 karta va 3 savol — 3 daqiqa",
    quiz: "Davr testi",
    quizDone: (b: number, t: number) => `Eng yaxshi: ${b} / ${t}`,
    quizTodo: "Hali yechilmagan",
    game: "O'yin",
    gameHint: "Juftlash: ajdodlarni o'z izohlari bilan ulang",
    done: "Bajarildi",
    here: "Navbat shunda",
    step: (n: number) => `${n}-qadam`,
  },
  ru: {
    title: "Путь эпохи",
    sub: "Шаг за шагом: нажимайте на узлы",
    talk: "Поговорить с предком",
    talkDone: (k: number, n: number) => `Вы поговорили с ${k} из ${n} предков`,
    talkTodo: (n: number) => `Вас ждут предки этой эпохи: ${n}`,
    talkWait: "Вас ждут предки этой эпохи",
    micro: "Микро-урок",
    microHint: "5 карточек и 3 вопроса — 3 минуты",
    quiz: "Тест эпохи",
    quizDone: (b: number, t: number) => `Лучший результат: ${b} / ${t}`,
    quizTodo: "Пока не решён",
    game: "Игра",
    gameHint: "Пары: соедините предков с их описаниями",
    done: "Пройдено",
    here: "Следующий шаг",
    step: (n: number) => `Шаг ${n}`,
  },
  en: {
    title: "Path of the era",
    sub: "Step by step: tap the nodes",
    talk: "Talk to the ancestor",
    talkDone: (k: number, n: number) => `You talked to ${k} of ${n} ancestors`,
    talkTodo: (n: number) => `The ancestors of this era are waiting: ${n}`,
    talkWait: "The ancestors of this era are waiting",
    micro: "Micro-lesson",
    microHint: "5 cards and 3 questions — 3 minutes",
    quiz: "Era quiz",
    quizDone: (b: number, t: number) => `Best result: ${b} / ${t}`,
    quizTodo: "Not solved yet",
    game: "Game",
    gameHint: "Pairs: match the ancestors with their descriptions",
    done: "Completed",
    here: "Next step",
    step: (n: number) => `Step ${n}`,
  },
};

/** Test «o'tdi» deb sanaladigan ulush. */
export const QUIZ_PASS = 0.6;

export type PathNode = {
  id: "talk" | "micro" | "quiz" | "game";
  /** null — bu qadam uchun ma'lumot yo'q (mikro-dars, o'yin): belgi qo'yilmaydi. */
  done: boolean | null;
};

/** Yo'l tugunlari: suhbat va test — mavjud progressdan; mikro-dars va o'yin — doim ochiq. */
export function pathNodes(
  eraCode: string,
  eraHeroSlugs: string[],
  progress: ProgressSummary | null,
): { nodes: PathNode[]; talked: number; quiz: { best: number; total: number } | null } {
  const talked = progress ? eraHeroSlugs.filter((s) => progress.heroes[s]?.talked).length : 0;
  const q = progress?.eras[eraCode];
  const quiz = q && q.total > 0 ? { best: q.best, total: q.total } : null;
  const quizDone = quiz ? quiz.best / quiz.total >= QUIZ_PASS : false;
  return {
    talked,
    quiz,
    nodes: [
      { id: "talk", done: progress ? talked > 0 : null },
      { id: "micro", done: null },
      { id: "quiz", done: progress ? quizDone : null },
      { id: "game", done: null },
    ],
  };
}

/**
 * «Davr yo'li» (B93, ex-B45): davr sahifasida to'rt tugun — ajdod bilan gaplash → mikro-dars → test → o'yin.
 * Holat — progress-summary'dan; xato bo'lsa yo'l belgisiz ko'rinadi, sahifa buzilmaydi.
 */
/**
 * `heroes` — `null`, ajdodlar ro'yxati hali kelmagan bo'lsa: davr sahifasi endi serverda
 * chiziladi va ro'yxat keyinroq keladi — shu paytda «0 ta ajdod» yozilmasin, son ko'rsatilmaydi.
 */
export default function EraPath({ eraCode, heroes }: { eraCode: string; heroes: Hero[] | null }) {
  const t = useT(TXT);
  const [progress, setProgress] = useState<ProgressSummary | null>(null);

  useEffect(() => {
    let live = true;
    fetchProgressSummary()
      .then((p) => live && setProgress(p))
      .catch(() => live && setProgress(null));
    return () => {
      live = false;
    };
  }, []);

  const slugs = (heroes ?? []).map((h) => h.slug);
  const { nodes, talked, quiz } = pathNodes(eraCode, slugs, progress);
  const current = nodes.find((n) => n.done === false)?.id ?? null;

  const info: Record<PathNode["id"], { href: string; label: string; hint: string }> = {
    talk: {
      href: `/qahramonlar?davr=${encodeURIComponent(eraCode)}`,
      label: t.talk,
      hint: talked > 0 ? t.talkDone(talked, slugs.length) : heroes ? t.talkTodo(slugs.length) : t.talkWait,
    },
    micro: { href: `/mikro-dars/era/${encodeURIComponent(eraCode)}`, label: t.micro, hint: t.microHint },
    quiz: {
      href: `/testlar?era=${encodeURIComponent(eraCode)}`,
      label: t.quiz,
      hint: quiz ? t.quizDone(quiz.best, quiz.total) : t.quizTodo,
    },
    game: { href: gameHref("juftlash", eraCode), label: t.game, hint: t.gameHint },
  };

  return (
    <nav aria-label={t.title} data-testid="era-path" className="min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-4 sm:p-5">
      <p className="font-display text-[11px] font-semibold uppercase tracking-[0.34em] text-zar/90">{t.title}</p>
      <p className="mt-1 text-xs text-dust">{t.sub}</p>
      <ol className="relative mt-4 space-y-3 border-s border-zar/25 ps-5">
        {nodes.map((n, i) => {
          const x = info[n.id];
          const isCurrent = current === n.id;
          return (
            <li key={n.id} className="relative min-w-0" data-node={n.id} data-state={n.done ? "done" : isCurrent ? "current" : "open"}>
              <span
                aria-hidden
                className={`absolute -start-[1.65rem] top-3 flex h-4 w-4 items-center justify-center rounded-full border text-[11px] font-bold ${n.done ? "border-emerald-400 bg-emerald-500/30 text-emerald-200" : isCurrent ? "border-zar-bright bg-zar/30 text-zar-bright" : "border-zar/40 bg-obsidian text-dust"}`}
              >
                {n.done ? "✓" : ""}
              </span>
              <Link
                href={x.href}
                className={`flex min-h-[44px] min-w-0 flex-col justify-center rounded-sm border px-3 py-2 hover:bg-zar/10 ${isCurrent ? "border-zar-bright/60" : "border-zar/15"}`}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] uppercase tracking-[0.2em] text-dust">{t.step(i + 1)}</span>
                  <span className="min-w-0 break-words text-sm font-semibold text-parchment">{x.label}</span>
                  {n.done && <span className="text-xs font-semibold text-emerald-300">{t.done}</span>}
                  {isCurrent && <span className="text-xs font-semibold text-zar-bright">{t.here}</span>}
                </span>
                <span className="mt-0.5 break-words text-xs text-dust">{x.hint}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
