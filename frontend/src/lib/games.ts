/**
 * O'yin shablonlari (B73): Juftlash, Tartibla, Qaysi davr?, Tezkor takror, Xaritada top
 * va Qachon? (B86: yilni surgichda top, yaqinlik uchun ball).
 *
 * Raundni server tuzadi va javobni server tekshiradi (`/api/games`); bu fayl — turlar,
 * so'rovlar, matnlar va sof yordamchilar (soat, tartib almashtirish, rekord).
 * Yechim mijozga hech qachon kelmaydi: tekshirish uchun `gameApi.check` / `submit`.
 */

import { api, AnswerReview, getClientId, QuizQuestion, UnlockedItem } from "@/lib/api";
import type { Lang, Texts } from "@/lib/lang";

export type GameKind = "juftlash" | "tartibla" | "qaysi-davr" | "tezkor" | "xaritada" | "qachon";

/** Juftlash varianti: ajdod ↔ unvon yoki voqea ↔ yil. */
/** Juftlash: ajdod ↔ unvon (hero) yoki voqea ↔ yil (event). Xaritada: oddiy (hero) yoki «qiyin» (B94). */
export type GameMode = "hero" | "event" | "qiyin";

export const GAME_KINDS: GameKind[] = ["juftlash", "tartibla", "qaysi-davr", "tezkor", "xaritada", "qachon"];

export function isGameKind(value: string | null | undefined): value is GameKind {
  return !!value && (GAME_KINDS as string[]).includes(value);
}

/** Raund elementi. `kind`: hero | event | title | year | city | era | birth (qachon: ajdodning tug'ilgani). */
export type RoundItem = {
  id: string;
  labelUz: string;
  labelRu: string | null;
  kind: string;
};

export type RoundDto = {
  roundId: string;
  kind: GameKind;
  /** Davr kodi yoki «all». */
  era: string;
  items: RoundItem[];
  /** Juftlashda o'ng ustun, qaysi-davrda davrlar (id = davr kodi). */
  targets: RoundItem[];
  /** Faqat tezkor: to'g'ri javobsiz savollar. */
  questions: QuizQuestion[];
  /** xaritada — viewBox birligi; qachon — «aniq» dopuski, yil. */
  tolerance: number;
  /** Faqat qachon: yil shkalasi chegaralari (server har doim yuboradi, boshqalarda 0). */
  yearMin?: number;
  yearMax?: number;
  /** Faqat xaritada: bir shaharga urinishlar soni (oddiy 2, «qiyin» 1). */
  attempts?: number;
};

export type Verdict = {
  itemId: string;
  expected: string;
  got: string | null;
  ok: boolean;
  /** Tartiblashda — voqea yili (raqam satri); qachon: ball (0..100). */
  note: string | null;
};

export type GameResult = {
  score: number;
  total: number;
  xpEarned: number;
  totalXp: number;
  streakDays: number;
  /** false — mashq: natija bor, XP kuniga bir marta. */
  firstAttempt: boolean;
  verdicts: Verdict[];
  newlyUnlocked: UnlockedItem[];
};

export type GameAnswer = { itemId: string; value: string };

/** `points` — faqat qachon: shu fakt uchun ball (0..100); boshqalarda null. */
export type GameCheck = { ok: boolean; expected: string | null; points?: number | null };

export type GameInfo = {
  kind: GameKind;
  emoji: string;
  /** Davr tanlash shart. false bo'lsa faqat «barcha davrlar» ham mumkin (qaysi-davr — faqat shu). */
  needsEra: boolean;
  /** «Barcha davrlar» chipi bor. */
  allowAll: boolean;
  /** Faqat «barcha davrlar» (davr tanlanmaydi). */
  allOnly?: boolean;
  modes?: GameMode[];
};

export const GAMES: GameInfo[] = [
  { kind: "juftlash", emoji: "🔗", needsEra: true, allowAll: false, modes: ["hero", "event"] },
  { kind: "tartibla", emoji: "⏳", needsEra: true, allowAll: false },
  { kind: "qaysi-davr", emoji: "🗂️", needsEra: false, allowAll: true, allOnly: true },
  { kind: "tezkor", emoji: "⚡", needsEra: false, allowAll: true },
  { kind: "xaritada", emoji: "📍", needsEra: true, allowAll: false, modes: ["hero", "qiyin"] },
  { kind: "qachon", emoji: "📅", needsEra: true, allowAll: false },
];

export function gameInfo(kind: GameKind): GameInfo {
  return GAMES.find((g) => g.kind === kind) ?? GAMES[0];
}

export const GAME_TXT: Texts<Record<GameKind, { title: string; desc: string }>> = {
  uz: {
    juftlash: { title: "Juftlash", desc: "Juftini top: ajdod ↔ ishi, sana ↔ voqea" },
    tartibla: { title: "Tartibla", desc: "5 voqeani vaqt tartibida ter" },
    "qaysi-davr": { title: "Qaysi davr?", desc: "8 ta ajdod va voqeani davrlarga sarala" },
    tezkor: { title: "Tezkor takror", desc: "60 soniya, 4 variant, 3 jon" },
    xaritada: { title: "Xaritada top", desc: "Shaharni xaritada bos" },
    qachon: { title: "Qachon?", desc: "Yilni top: qanchalik yaqin — shuncha ko'p ochko" },
  },
  ru: {
    juftlash: { title: "Пары", desc: "Найди пару: предок ↔ дело, дата ↔ событие" },
    tartibla: { title: "По порядку", desc: "Расставь 5 событий по времени" },
    "qaysi-davr": { title: "Какая эпоха?", desc: "Разложи 8 предков и событий по эпохам" },
    tezkor: { title: "Быстрое повторение", desc: "60 секунд, 4 варианта, 3 жизни" },
    xaritada: { title: "Найди на карте", desc: "Нажми на город на карте" },
    qachon: { title: "Когда?", desc: "Угадай год: чем ближе — тем больше очков" },
  },
  en: {
    juftlash: { title: "Pairs", desc: "Find the pair: ancestor ↔ deed, date ↔ event" },
    tartibla: { title: "In order", desc: "Arrange 5 events in time order" },
    "qaysi-davr": { title: "Which era?", desc: "Sort 8 ancestors and events into eras" },
    tezkor: { title: "Quick review", desc: "60 seconds, 4 options, 3 lives" },
    xaritada: { title: "Find on the map", desc: "Tap the city on the map" },
    qachon: { title: "When?", desc: "Guess the year: the closer, the more points" },
  },
};

/** Barcha o'yinlarga umumiy matnlar. */
export type GameUi = {
  overline: string;
  title: string;
  subtitle: string;
  pickEra: string;
  allEras: string;
  juftlashMode: { hero: string; event: string };
  /** Xaritada top rejimlari (B94): oddiy / qiyin. */
  mapMode: { hero: string; qiyin: string };
  start: string;
  loading: string;
  notEnough: string;
  roundExpired: string;
  retry: string;
  timeUp: string;
  lives: string;
  check: string;
  next: string;
  playAgain: string;
  otherGame: string;
  practice: string;
  projector: string;
  record: (clock: string) => string;
  newRecord: string;
  result: string;
  errorTitle: string;
  /** Natijani yuborib bo'lmadi (o'yin yuklangan, javoblar saqlangan). */
  sendFailed: string;
  perfect: string;
  good: string;
  tryMore: string;
  unlocked: (name: string) => string;
};

export const GAME_UI: Texts<GameUi> = {
  uz: {
    overline: "O'yin zali",
    title: "O'yinlar",
    subtitle: "Bilganlaringni o'yin bilan mustahkamla: oltita o'yin, bitta mavzu.",
    pickEra: "Davrni tanla",
    allEras: "Barcha davrlar",
    juftlashMode: { hero: "Ajdod ↔ ishi", event: "Voqea ↔ yil" },
    mapMode: { hero: "Oddiy", qiyin: "Qiyin: 1 urinish" },
    start: "Boshlash",
    loading: "Raund tayyorlanmoqda…",
    notEnough: "Bu davr uchun ma'lumot kam — boshqasini tanla",
    roundExpired: "Raund eskirdi, qaytadan",
    retry: "Qaytadan urinish",
    timeUp: "Vaqt tugadi!",
    lives: "Jonlar",
    check: "Tekshirish",
    next: "Keyingi",
    playAgain: "Yana o'ynash",
    otherGame: "Boshqa o'yin",
    practice: "Mashq rejimi — XP kuniga bir marta",
    projector: "Proyektor rejimi",
    record: (clock) => `Rekord: ${clock}`,
    newRecord: "Yangi rekord!",
    result: "O'yin natijasi",
    errorTitle: "O'yinni yuklab bo'lmadi",
    sendFailed: "Natijani yuborib bo'lmadi — javoblaring saqlangan",
    perfect: "Benuqson!",
    good: "Yaxshi natija!",
    tryMore: "Yana urinib ko'r — albatta chiqadi.",
    unlocked: (name) => `Yangi jihoz ochildi: ${name}`,
  },
  ru: {
    overline: "Зал игр",
    title: "Игры",
    subtitle: "Закрепи знания игрой: шесть игр, одна тема.",
    pickEra: "Выбери эпоху",
    allEras: "Все эпохи",
    juftlashMode: { hero: "Предок ↔ дело", event: "Событие ↔ год" },
    mapMode: { hero: "Обычный", qiyin: "Сложный: 1 попытка" },
    start: "Начать",
    loading: "Готовим раунд…",
    notEnough: "Для этой эпохи мало данных — выбери другую",
    roundExpired: "Раунд устарел, начни заново",
    retry: "Попробовать ещё раз",
    timeUp: "Время вышло!",
    lives: "Жизни",
    check: "Проверить",
    next: "Дальше",
    playAgain: "Играть ещё",
    otherGame: "Другая игра",
    practice: "Режим тренировки — XP раз в день",
    projector: "Режим проектора",
    record: (clock) => `Рекорд: ${clock}`,
    newRecord: "Новый рекорд!",
    result: "Итог игры",
    errorTitle: "Не удалось загрузить игру",
    sendFailed: "Не удалось отправить результат — ответы сохранены",
    perfect: "Без единой ошибки!",
    good: "Хороший результат!",
    tryMore: "Попробуй ещё — обязательно получится.",
    unlocked: (name) => `Открыт новый предмет: ${name}`,
  },
  en: {
    overline: "Hall of games",
    title: "Games",
    subtitle: "Reinforce what you know with a game: six games, one topic.",
    pickEra: "Pick an era",
    allEras: "All eras",
    juftlashMode: { hero: "Ancestor ↔ deed", event: "Event ↔ year" },
    mapMode: { hero: "Normal", qiyin: "Hard: 1 attempt" },
    start: "Start",
    loading: "Preparing the round…",
    notEnough: "There is too little data for this era — pick another",
    roundExpired: "The round has expired, start again",
    retry: "Try again",
    timeUp: "Time is up!",
    lives: "Lives",
    check: "Check",
    next: "Next",
    playAgain: "Play again",
    otherGame: "Another game",
    practice: "Practice mode — XP once a day",
    projector: "Projector mode",
    record: (clock) => `Record: ${clock}`,
    newRecord: "New record!",
    result: "Game result",
    errorTitle: "Could not load the game",
    sendFailed: "Could not send the result — the answers are saved",
    perfect: "Not a single mistake!",
    good: "A good result!",
    tryMore: "Try again — you will definitely get it.",
    unlocked: (name) => `New item unlocked: ${name}`,
  },
};

// ============================ So'rovlar ============================

export const gameApi = {
  /** Yangi raund. `era` — davr kodi yoki «all». */
  round: (kind: GameKind, era: string, mode?: GameMode) =>
    api<RoundDto>(
      `/api/games/${kind}?era=${encodeURIComponent(era)}${mode ? `&mode=${mode}` : ""}`,
    ),

  /** Bitta javobni darhol tekshirish. `reveal` — oxirgi urinish: to'g'ri nuqta ham qaytadi (xarita). */
  check: (kind: GameKind, roundId: string, itemId: string, value: string, reveal = false) =>
    api<GameCheck>(`/api/games/${kind}/check`, {
      method: "POST",
      body: JSON.stringify({ roundId, itemId, value, reveal }),
    }),

  /** Raundni yakunlash: ball va XP serverda hisoblanadi. */
  submit: (kind: GameKind, roundId: string, answers: GameAnswer[]) =>
    api<GameResult>(`/api/games/${kind}/submit`, {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId(), roundId, answers }),
    }),

  /** Tezkor takrorda savolga darhol javob (XP yo'q, yozuv yo'q). */
  checkQuestion: (questionId: number, chosenIndex: number) =>
    api<AnswerReview>("/api/quiz/check", {
      method: "POST",
      body: JSON.stringify({ questionId, chosenIndex }),
    }),
};

/** `404` — raund eskirgan (server qayta ishga tushgan yoki 30 daqiqa o'tgan). */
export function isRoundExpired(err: unknown): boolean {
  return (err as { status?: number } | null)?.status === 404;
}

/** Matn sarlavhasi: ruscha bo'sh bo'lsa o'zbekcha. */
export function itemLabel(item: { labelUz: string; labelRu: string | null }, lang: Lang): string {
  return lang === "ru" && item.labelRu && item.labelRu.trim() !== "" ? item.labelRu : item.labelUz;
}

/** B64 («Bugungi dars») va proyektor uchun havola. */
export function gameHref(
  kind: GameKind,
  era: string | null,
  opts: { projector?: boolean; mode?: GameMode } = {},
): string {
  const q = new URLSearchParams({ kind });
  if (era) q.set("era", era);
  if (opts.mode) q.set("mode", opts.mode);
  if (opts.projector) q.set("projector", "1");
  return `/oyinlar?${q.toString()}`;
}

// ============================ Sof yordamchilar ============================

/** Millisekund → «m:ss» (61000 → «1:01»). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** `order` ning `from` o'rnidagi elementini `to` ga ko'chiradi (yangi massiv). Chegaradan chiqsa — o'zgarmaydi. */
export function tartiblaMove<T>(order: readonly T[], from: number, to: number): T[] {
  const copy = [...order];
  if (from === to || from < 0 || to < 0 || from >= copy.length || to >= copy.length) return copy;
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

/** Tartibla javobi: har elementning joriy o'rni (0..n-1) — serverga `value` bo'lib ketadi. */
export function tartiblaAnswers(order: readonly string[]): GameAnswer[] {
  return order.map((itemId, index) => ({ itemId, value: String(index) }));
}

/** Xarita tapi: ekran koordinatasi → viewBox birligi. `ctm` — `svg.getScreenCTM()`. */
export function toViewBox(
  clientX: number,
  clientY: number,
  ctm: { a: number; b: number; c: number; d: number; e: number; f: number } | null,
): { x: number; y: number } | null {
  if (!ctm) return null;
  const det = ctm.a * ctm.d - ctm.b * ctm.c;
  if (det === 0) return null;
  const dx = clientX - ctm.e;
  const dy = clientY - ctm.f;
  return {
    x: (ctm.d * dx - ctm.c * dy) / det,
    y: (-ctm.b * dx + ctm.a * dy) / det,
  };
}

/** «x,y» → [x, y]; noto'g'ri bo'lsa null. */
export function parsePoint(text: string | null | undefined): [number, number] | null {
  if (!text) return null;
  const parts = text.split(",");
  if (parts.length !== 2) return null;
  const x = Number(parts[0]);
  const y = Number(parts[1]);
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
}

// ============================ Shaxsiy rekord ============================

const RECORD_PREFIX = "tirik-game-rec:";

/** Rekord kaliti: o'yin + davr (+ juftlash varianti). */
export function recordKey(kind: GameKind, era: string, mode?: GameMode): string {
  return `${RECORD_PREFIX}${kind}:${era}${mode ? `:${mode}` : ""}`;
}

/** Saqlangan eng yaxshi vaqt (ms); yo'q yoki localStorage yopiq bo'lsa null. */
export function readRecord(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/**
 * Natijani yozadi, agar u avvalgisidan tezroq bo'lsa. `true` — yangi rekord
 * (birinchi natija ham rekord). Saqlab bo'lmasa — natija baribir hisoblanadi.
 */
export function saveRecord(key: string, ms: number): boolean {
  if (!Number.isFinite(ms) || ms <= 0) return false;
  const best = readRecord(key);
  if (best !== null && ms >= best) return false;
  try {
    localStorage.setItem(key, String(Math.round(ms)));
  } catch {
    // maxfiy rejim yoki joy yo'q — rekord shu seansdagina ko'rinadi
  }
  return true;
}

// ============================ Qachon? (B86) ============================

/** Surgich: yilning shkaladagi o'rni, 0..100 (%). Shkaladan tashqarisi chetga qisiladi. */
export function yearPct(year: number, min: number, max: number): number {
  if (!(max > min)) return 0;
  const pct = ((year - min) / (max - min)) * 100;
  return Math.min(100, Math.max(0, pct));
}

/** «±» tugmalarining katta qadami: shkala ≤ 200 yil — 10, ≤ 1000 — 50, aks holda 100. */
export function qachonBigStep(min: number, max: number): number {
  const span = Math.abs(max - min);
  if (span <= 200) return 10;
  if (span <= 1000) return 50;
  return 100;
}

/** Surgichning boshlang'ich o'rni — shkala o'rtasi (ishorasiz), butun son. */
export function qachonStart(min: number, max: number): number {
  return Math.round((min + max) / 2);
}

/** Raund ballari yig'indisi `Verdict.note` dan (son bo'lmagani — 0). */
export function qachonTotal(verdicts: Verdict[]): number {
  return verdicts.reduce((sum, v) => {
    const n = v.note === null || v.note.trim() === "" ? NaN : Number(v.note);
    return sum + (Number.isFinite(n) ? n : 0);
  }, 0);
}

/**
 * «Ko'p — yaxshi» rekord (qachon ballari). `true` — yangi rekord (birinchisi ham).
 * 0 saqlanmaydi; localStorage xatolari yutiladi.
 */
export function saveHighScore(key: string, points: number): boolean {
  if (!Number.isFinite(points) || points <= 0) return false;
  const best = readRecord(key);
  if (best !== null && points <= best) return false;
  try {
    localStorage.setItem(key, String(Math.round(points)));
  } catch {
    // maxfiy rejim yoki joy yo'q — rekord shu seansdagina ko'rinadi
  }
  return true;
}
