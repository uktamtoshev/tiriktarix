// O'qituvchi topshiriqlari (B27): o'quvchi kartasi va o'qituvchi paneli uchun umumiy sof yordamchilar.
//
// Bu yerda API/DOM yo'q — shu sabab o'quvchi kartasi lib/teacher.ts (u sessiya
// kalitlarini o'qiydi) ni tortmaydi va testlarda mock kerak emas.

import type { AssignmentKind, MyAssignment } from "@/lib/api";
import type { GameKind } from "@/lib/games";
import { ruPlural, type Texts } from "@/lib/lang";

/** Topshiriq turlari nomi — o'qituvchi paneli ham, o'quvchi kartasi ham shuni ishlatadi. */
export const ASSIGNMENT_KIND_LABEL: Texts<Record<AssignmentKind, string>> = {
  uz: {
    QUIZ_ERA: "Davr testi",
    QUIZ_HERO: "Ajdod testi",
    FILM: "Film",
    HERO_TALK: "Ajdod bilan suhbat",
    CARDS: "Flesh-kartalar",
    QUESTIONS: "Savollar ro'yxati",
    GAME: "O'yin",
  },
  ru: {
    QUIZ_ERA: "Тест по эпохе",
    QUIZ_HERO: "Тест о предке",
    FILM: "Фильм",
    HERO_TALK: "Беседа с предком",
    CARDS: "Флеш-карточки",
    QUESTIONS: "Список вопросов",
    GAME: "Игра",
  },
  en: {
    QUIZ_ERA: "Era quiz",
    QUIZ_HERO: "Quiz about an ancestor",
    FILM: "Film",
    HERO_TALK: "Chat with an ancestor",
    CARDS: "Flashcards",
    QUESTIONS: "List of questions",
    GAME: "Game",
  },
};

/**
 * Muddatgacha necha kun qoldi: kalendar kunlari bo'yicha (soat hisobga olinmaydi).
 * 0 — bugun oxirgi kun, manfiy — muddat o'tgan. Yaroqsiz sana — 0.
 */
export function daysLeft(dueAt: string | Date, now: Date = new Date()): number {
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return 0;
  const a = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((a - b) / 86_400_000);
}

/** Bajarilgan topshiriq («Bajarildi ✓ +XP») shuncha kun ko'rinib turadi. */
export const DONE_VISIBLE_DAYS = 7;

/**
 * O'quvchi kartasida ko'rsatiladigan topshiriqlar: avval bajarilmaganlar —
 * muddati o'tganlari birinchi, so'ng muddati yaqinlari; keyin yaqinda
 * bajarilganlar (bonus ko'rinsin), eng yangisi birinchi. `limit` tagacha.
 */
export function selectAssignments(items: MyAssignment[], limit: number, now: Date = new Date()): MyAssignment[] {
  const time = (iso: string | null) => {
    const t = iso ? new Date(iso).getTime() : NaN;
    return Number.isNaN(t) ? 0 : t;
  };
  const open = items
    .filter((a) => a.status !== "DONE_THRESHOLD")
    .sort((a, b) => time(a.dueAt) - time(b.dueAt));
  const cutoff = now.getTime() - DONE_VISIBLE_DAYS * 86_400_000;
  const done = items
    .filter((a) => a.status === "DONE_THRESHOLD" && time(a.completedAt) >= cutoff)
    .sort((a, b) => time(b.completedAt) - time(a.completedAt));
  return [...open, ...done].slice(0, limit);
}

// ============================ O'yin-topshiriq (B90) ============================

/** «Odatiy raund» balli — server AssignmentService.roundPoints bilan bir xil. */
export const GAME_ROUND_POINTS: Record<GameKind, number> = {
  juftlash: 6,
  tartibla: 5,
  "qaysi-davr": 8,
  tezkor: 10,
  xaritada: 5,
  qachon: 5,
};

/** Maqsad ko'rsatilmasa — shuncha «odatiy raund». */
export const GAME_DEFAULT_ROUNDS = 3;
/** Maqsad chegarasi (server va V351 dagi CHECK bilan bir xil). */
export const MAX_GOAL_POINTS = 200;

const GAME_SCOPE_RE = /^game:([a-z-]{2,20}):([A-Za-z0-9_-]{1,80})$/;

function isKnownGame(code: string): code is GameKind {
  return Object.prototype.hasOwnProperty.call(GAME_ROUND_POINTS, code);
}

/** O'yin scope'i: qaysi-davr doim «all». */
export function gameScope(kind: GameKind, era: string): string {
  return `game:${kind}:${kind === "qaysi-davr" ? "all" : era}`;
}

/** «game:juftlash:temuriylar» → { kind, era }; noto'g'ri — null. */
export function parseGameScope(scope: string | null | undefined): { kind: GameKind; era: string } | null {
  if (!scope) return null;
  const m = GAME_SCOPE_RE.exec(scope);
  if (!m || !isKnownGame(m[1])) return null;
  return { kind: m[1], era: m[2] };
}

/** Maqsad: GAME_DEFAULT_ROUNDS × «odatiy raund». */
export function defaultGoal(kind: GameKind): number {
  return GAME_DEFAULT_ROUNDS * GAME_ROUND_POINTS[kind];
}

/** Maqsad presetlari: 2, 3, 5 raund (takrorsiz, ≤ MAX_GOAL_POINTS). */
export function goalPresets(kind: GameKind): { rounds: number; points: number }[] {
  const out: { rounds: number; points: number }[] = [];
  for (const rounds of [2, 3, 5]) {
    const points = rounds * GAME_ROUND_POINTS[kind];
    if (points <= MAX_GOAL_POINTS && !out.some((p) => p.points === points)) out.push({ rounds, points });
  }
  return out;
}

/** Progress foizi 0..100 (goal ≤ 0 yoki null — 0). */
export function goalPct(points: number | null | undefined, goal: number | null | undefined): number {
  if (!goal || goal <= 0 || !points || points <= 0) return 0;
  return Math.min(100, Math.round((100 * points) / goal));
}

/** O'yin-topshiriq progressi matnlari (AssignmentCard, «Vazifalar» va o'yin ustidagi polosa). */
export const GAME_GOAL_TXT: Texts<{
  points: (p: number, g: number) => string;
  play: string;
  keepPlaying: string;
  goalShort: (g: number) => string;
}> = {
  uz: {
    points: (p, g) => `${p} / ${g} ball`,
    play: "O'ynash",
    keepPlaying: "O'ynashni davom ettirish",
    goalShort: (g) => `maqsad ${g} ball`,
  },
  ru: {
    points: (p, g) => `${p} / ${g} ${ruPlural(g, "очко", "очка", "очков")}`,
    play: "Играть",
    keepPlaying: "Продолжить игру",
    goalShort: (g) => `цель ${g} ${ruPlural(g, "очко", "очка", "очков")}`,
  },
  en: {
    points: (p, g) => `${p} / ${g} ${g === 1 ? "point" : "points"}`,
    play: "Play",
    keepPlaying: "Keep playing",
    goalShort: (g) => `goal ${g} ${g === 1 ? "point" : "points"}`,
  },
};

// ============================ Halol nazorat (B91) ============================

/** Bir variantdagi savollar soni (server: AssignmentService.VARIANT_SIZE). */
export const VARIANT_SIZE = 10;
/** Puldagi savollar bundan kam bo'lsa «o'z varianti» berilmaydi (server: MIN_VARIANT_POOL). */
export const MIN_VARIANT_POOL = 15;

/** Halol nazorat faqat sinovlarda (server: Kind.isQuiz). */
export const canBeHonest = (kind: AssignmentKind): boolean => kind === "QUIZ_ERA" || kind === "QUIZ_HERO";

/** Topshiriq halol nazoratmi: javoblar muddatdan keyin yoki har kimga o'z varianti. */
export const isHonest = (a: { revealAfterDue?: boolean | null; perPupilVariant?: boolean | null }): boolean =>
  !!a.revealAfterDue || !!a.perPupilVariant;

/** Pul holati: null — noma'lum (hali so'ralmagan / xato), small — variant chiqmaydi (< MIN), ok. */
export function poolState(pool: number | null | undefined): "unknown" | "small" | "ok" {
  if (pool == null || !Number.isFinite(pool)) return "unknown";
  return pool < MIN_VARIANT_POOL ? "small" : "ok";
}

/** O'quvchi kartasi va «Vazifalar» uchun halol nazorat matnlari (sana chaqiruvchida formatDue bilan). */
export const HONEST_TXT: Texts<{
  sealedBadge: (date: string) => string;
  reviewReady: string;
  seeAnswers: string;
  honestPill: string;
  variantPill: string;
  resultOn: (date: string) => string;
}> = {
  uz: {
    sealedBadge: (date) => `🔒 Yuborildi · natija ${date}`,
    reviewReady: "Javoblar ochildi",
    seeAnswers: "Javoblarni ko'rish →",
    honestPill: "🔒 Muddatdan keyin",
    variantPill: "🎲 Variantlar",
    resultOn: (date) => `🔒 Natija ${date}`,
  },
  ru: {
    sealedBadge: (date) => `🔒 Отправлено · результат ${date}`,
    reviewReady: "Ответы открыты",
    seeAnswers: "Посмотреть ответы →",
    honestPill: "🔒 После срока",
    variantPill: "🎲 Варианты",
    resultOn: (date) => `🔒 Результат ${date}`,
  },
  en: {
    sealedBadge: (date) => `🔒 Sent · result ${date}`,
    reviewReady: "Answers are open",
    seeAnswers: "See the answers →",
    honestPill: "🔒 After the deadline",
    variantPill: "🎲 Variants",
    resultOn: (date) => `🔒 Result ${date}`,
  },
};
