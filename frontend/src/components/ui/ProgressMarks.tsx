"use client";

import Badge from "@/components/ui/Badge";
import type { EraProgress, HeroProgress, QuizDifficulty } from "@/lib/api";
import { useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";

/*
  Katalog kartalaridagi progress belgilari: davr kartasida «Eng yaxshi: 14/20 ·
  Oson» halqasi, ajdod kartasida «gaplashilgan» va «mini-test ✓» nuqtalari.
  Engil rejimda (useLite) SVG halqa va nuqtalar o'rniga faqat matn chiqadi.
*/

const TXT = {
  ru: {
    unsolved: "Ещё не решено",
    best: (n: number, total: number, level: string) => `Лучший: ${n}/${total} · ${level}`,
    levels: { EASY: "Лёгкий", MEDIUM: "Средний", HARD: "Сложный" } as Record<QuizDifficulty, string>,
    talked: "беседа была",
    quiz: "мини-тест",
    liteTalked: "✓ беседа",
    liteQuiz: "✓ тест",
    progressAria: "Прогресс по предку",
    noData: "ещё нет",
    done: "есть",
  },
  en: {
    unsolved: "Not solved yet",
    best: (n: number, total: number, level: string) => `Best: ${n}/${total} · ${level}`,
    levels: { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" } as Record<QuizDifficulty, string>,
    talked: "chatted",
    quiz: "mini-quiz",
    liteTalked: "✓ chat",
    liteQuiz: "✓ quiz",
    progressAria: "Progress with the ancestor",
    noData: "not yet",
    done: "done",
  },
  uz: {
    unsolved: "Hali yechilmagan",
    best: (n: number, total: number, level: string) => `Eng yaxshi: ${n}/${total} · ${level}`,
    levels: { EASY: "Oson", MEDIUM: "O'rta", HARD: "Qiyin" } as Record<QuizDifficulty, string>,
    talked: "gaplashilgan",
    quiz: "mini-test",
    liteTalked: "✓ suhbat",
    liteQuiz: "✓ test",
    progressAria: "Ajdod bo'yicha progress",
    noData: "hali yo'q",
    done: "bor",
  },
};

const R = 11;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** Davr kartasidagi eng yaxshi natija belgisi. Natija yo'q — «Hali yechilmagan». */
export function EraProgressBadge({ entry }: { entry: EraProgress | null | undefined }) {
  const t = useT(TXT);
  const lite = useLite();

  if (!entry) {
    return (
      <Badge tone="dust" className="mt-3">
        {t.unsolved}
      </Badge>
    );
  }

  const label = t.best(entry.best, entry.total, t.levels[entry.difficulty] ?? t.levels.EASY);
  if (lite) {
    return (
      <Badge tone="zar" className="mt-3">
        {label}
      </Badge>
    );
  }

  const ratio = entry.total > 0 ? Math.min(1, Math.max(0, entry.best / entry.total)) : 0;
  const perfect = entry.total > 0 && entry.best === entry.total;
  return (
    <Badge tone="zar" className="mt-3">
      <svg aria-hidden viewBox="0 0 28 28" className="h-7 w-7 -rotate-90">
        <circle cx="14" cy="14" r={R} fill="none" stroke="currentColor" strokeWidth="3" className="text-steel-2" />
        <circle
          cx="14"
          cy="14"
          r={R}
          fill="none"
          stroke="currentColor"
          className={perfect ? "text-feruza-bright" : "text-zar"}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - ratio)}
        />
      </svg>
      {label}
    </Badge>
  );
}

/** Ajdod kartasidagi ikki nuqta: suhbat bo'lgan va mini-test yechilgan. */
export function HeroProgressDots({ entry }: { entry: HeroProgress | null | undefined }) {
  const t = useT(TXT);
  const lite = useLite();

  const talked = !!entry?.talked;
  const quizDone = !!entry && entry.quizBest !== null;

  if (lite) {
    const parts = [talked && t.liteTalked, quizDone && t.liteQuiz].filter(Boolean);
    return (
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-dust">
        {parts.length > 0 ? parts.join(" · ") : "—"}
      </p>
    );
  }

  const items = [
    { key: "talked", label: t.talked, active: talked, on: "bg-feruza-bright" },
    { key: "quiz", label: t.quiz, active: quizDone, on: "bg-zar" },
  ];
  return (
    <ul
      aria-label={t.progressAria}
      className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
    >
      {items.map((it) => (
        <li
          key={it.key}
          data-active={it.active ? "true" : "false"}
          className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] ${
            it.active ? "text-marble" : "text-dust"
          }`}
        >
          <span
            aria-hidden
            className={`h-2.5 w-2.5 rounded-full ${it.active ? it.on : "bg-steel-2"}`}
          />
          {it.label}
          {/* Holat rang va title ga bog'liq emas: ekran o'quvchi va sensorli ekran ham ko'radi */}
          <span className="sr-only">: {it.active ? t.done : t.noData}</span>
          {it.active && <span aria-hidden>✓</span>}
        </li>
      ))}
    </ul>
  );
}
