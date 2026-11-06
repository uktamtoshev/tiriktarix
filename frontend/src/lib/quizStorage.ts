import type { QuizDifficulty, QuizQuestion } from "@/lib/api";

/**
 * Sinov holatini brauzerda saqlash (B21).
 *
 * Bola sahifani yangilasa (F5) yoki tasodifan yopib qo'ysa, javoblari
 * yo'qolmasin: `QuizRunner` har o'zgarishda holatni shu yerga yozadi,
 * `/testlar` esa «Tugallanmagan sinov» bannerida uni qaytaradi.
 *
 * Saqlash — localStorage, kalit `tirik-quiz:<clientId>:<scope>:<qiyinlik>`.
 * clientId kalitda bor: umumiy maktab kompyuterida bir o'quvchining
 * tugallanmagan sinovini boshqasi ko'rmasin va davom ettirmasin. Yozuv 2 soatdan
 * keyin eskiradi. localStorage yopiq bo'lsa (maxfiy rejim, to'lgan xotira) —
 * har bir murojaat try/catch ichida: sinov oddiy ishlayveradi, faqat tiklanmaydi.
 * Funksiyalar sof: komponent va React holatiga bog'liq emas, shuning uchun
 * alohida sinaladi.
 */

/** Kalit old qo'shimchasi — ro'yxatni terishda faqat shu kalitlar olinadi. */
export const QUIZ_KEY_PREFIX = "tirik-quiz:";

/** Yozuv muddati: 2 soatdan eski sinov «tugallanmagan» emas — o'chiriladi. */
export const QUIZ_TTL_MS = 2 * 60 * 60 * 1000;

export type SavedQuiz = {
  /** Yozuv egasi — boshqa clientId ning yozuvi o'qilmaydi. */
  clientId: string;
  /** Masalan `era:temuriylar` yoki `hero:amir-temur`. */
  scope: string;
  difficulty: QuizDifficulty;
  /** Savollarning o'zi: sahifa yangilanganda serverdan qayta so'ramaslik uchun. */
  questions: QuizQuestion[];
  /** Tanlangan ASL indekslar (javobsiz — null). */
  chosen: (number | null)[];
  /** Variantlarning ekran tartibi: order[savol][ekran o'rni] = asl indeks. */
  order: number[][];
  current: number;
  /** Taymersiz sinovda — null. */
  secondsLeft: number | null;
  /** Date.now() — muddatni hisoblash uchun. */
  savedAt: number;
};

/** localStorage kaliti: `tirik-quiz:<clientId>:<scope>:<qiyinlik>`. */
export function quizKey(scope: string, difficulty: QuizDifficulty, clientId: string): string {
  return `${QUIZ_KEY_PREFIX}${clientId}:${scope}:${difficulty}`;
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Saqlangan yozuv tuzilishi to'g'rimi — buzuq/eski JSON ilovani yiqitmasin. */
function isSavedQuiz(v: unknown): v is SavedQuiz {
  if (!v || typeof v !== "object") return false;
  const s = v as Partial<SavedQuiz>;
  return (
    typeof s.clientId === "string" &&
    typeof s.scope === "string" &&
    (s.difficulty === "EASY" || s.difficulty === "MEDIUM" || s.difficulty === "HARD") &&
    Array.isArray(s.questions) &&
    Array.isArray(s.chosen) &&
    Array.isArray(s.order) &&
    typeof s.current === "number" &&
    (s.secondsLeft === null || typeof s.secondsLeft === "number") &&
    typeof s.savedAt === "number"
  );
}

/** Yozuvni saqlaydi; xotira yopiq yoki to'la bo'lsa jim o'tadi. */
export function saveQuiz(saved: SavedQuiz): void {
  try {
    storage()?.setItem(quizKey(saved.scope, saved.difficulty, saved.clientId), JSON.stringify(saved));
  } catch {
    /* saqlanmadi — sinov baribir ishlaydi */
  }
}

/**
 * Kalit bo'yicha yozuv; yo'q, buzuq, eskirgan yoki boshqa clientId niki bo'lsa —
 * null (eskirgani o'chiriladi, begonaniki joyida qoladi).
 */
export function loadQuiz(key: string, clientId: string, now: number = Date.now()): SavedQuiz | null {
  try {
    const raw = storage()?.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isSavedQuiz(parsed) || parsed.clientId !== clientId) return null;
    if (now - parsed.savedAt > QUIZ_TTL_MS) {
      clearQuiz(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearQuiz(key: string): void {
  try {
    storage()?.removeItem(key);
  } catch {
    /* o'chmadi — muddati o'tgach o'zi eskiradi */
  }
}

/** Shu clientId ning tirik yozuvlari (yangisi birinchi) — `/testlar` dagi «davom ettirish» banneri uchun. */
export function listSavedQuizzes(clientId: string, now: number = Date.now()): SavedQuiz[] {
  const ls = storage();
  if (!ls) return [];
  const out: SavedQuiz[] = [];
  const prefix = `${QUIZ_KEY_PREFIX}${clientId}:`;
  try {
    const keys: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.startsWith(prefix)) keys.push(k);
    }
    for (const k of keys) {
      const q = loadQuiz(k, clientId, now);
      if (q) out.push(q);
    }
  } catch {
    return out;
  }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}

/** Hamma saqlangan sinovlar (kim bo'lishidan qat'i nazar) — chiqishda (logout) o'chiriladi. */
export function clearAllQuizzes(): void {
  const ls = storage();
  if (!ls) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.startsWith(QUIZ_KEY_PREFIX)) keys.push(k);
    }
    for (const k of keys) ls.removeItem(k);
  } catch {
    /* o'chmadi — muddati o'tgach o'zi eskiradi */
  }
}

/** Saqlangan savollar hozirgilari bilan bir xilmi: id lar to'plami va tartibi bir xil. */
export function matchesQuestions(saved: SavedQuiz, questions: QuizQuestion[]): boolean {
  return (
    saved.questions.length === questions.length &&
    saved.questions.every((q, i) => q.id === questions[i].id)
  );
}
