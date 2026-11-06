/**
 * Flesh-kartalar — foydalanuvchining O'Z kartalari.
 *
 * QAYERDA SAQLANADI. Bazada, `own_cards` jadvalida (V104). Ilgari ular faqat
 * brauzerning localStorage'ida yotardi va shu sababli yo'qolardi: brauzer
 * xotirasi tozalansa — hammasi ketardi, uyda yozilgan karta maktabda
 * ko'rinmasdi, telefondan kirsa ro'yxat bo'sh edi. Bola o'zi yozgan matn —
 * uning mehnati, uni yo'qotib qo'yish mumkin emas.
 *
 * PRINSIP №1 BUZILMAYDI. Kartalar `fact_cards` dan butunlay ajratilgan alohida
 * jadvalda va faqat egasiga ko'rinadi — tekshirilmagan shaxsiy eslatma umumiy
 * Xazinaga hech qachon tushmaydi.
 *
 * ESKI KARTALAR. Brauzerda qolganlari birinchi ochilishda serverga ko'chiriladi
 * ({@link migrateLegacyCards}), so'ng localStorage kaliti o'chiriladi. Ko'chirish
 * bir marta bo'ladi va xato bo'lsa eski nusxa joyida qoladi.
 */

import { api, FactCard, getClientId, QuizQuestion } from "./api";
import { factCard, quizExplanation, quizQuestion } from "./content.ru";
import type { Lang } from "./lang";

export type OwnCard = {
  id: number;
  frontUz: string;
  backUz: string;
  createdAt: number;
};

/** Eski (brauzerdagi) kartaning shakli — faqat ko'chirish uchun kerak. */
type LegacyCard = { frontUz?: unknown; backUz?: unknown };

const LEGACY_KEY = "tirik-tarix-flashcards";

/* ---------------------------------------------------------------------------
   Tashqi do'kon (external store) — React'ning `useSyncExternalStore` uchun.
   Ro'yxat serverdan keladi, lekin komponent uni sinxron o'qiydi: shuning uchun
   javob shu yerda saqlanadi va o'zgarganda obunachilarga xabar beriladi.
   --------------------------------------------------------------------------- */

/** Bo'sh ro'yxat — HAR SAFAR bir xil havola, aks holda cheksiz render. */
const EMPTY: OwnCard[] = [];

let cache: OwnCard[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const l of listeners) l();
}

function setCards(cards: OwnCard[]): void {
  cache = cards.length === 0 ? EMPTY : cards;
  emit();
}

export function subscribeOwnCards(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Snapshot havolasi o'zgarmasa, React qayta render qilmaydi. */
export function getOwnCardsSnapshot(): OwnCard[] {
  return cache;
}

export function getOwnCardsServerSnapshot(): OwnCard[] {
  return EMPTY;
}

/**
 * Serverdan ro'yxatni olish. Har qanday xato — bo'sh ro'yxat: aloqa yo'qligi
 * butun kutubxona sahifasini yiqitmasligi kerak.
 */
export async function loadOwnCards(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await migrateLegacyCards();
    const cards = await api<OwnCard[]>(`/api/own-cards/${getClientId()}`);
    setCards(cards);
  } catch {
    setCards([]);
  } finally {
    loaded = true;
  }
}

export function ownCardsLoaded(): boolean {
  return loaded;
}

export async function addOwnCard(frontUz: string, backUz: string): Promise<void> {
  const created = await api<OwnCard>(`/api/own-cards/${getClientId()}`, {
    method: "POST",
    body: JSON.stringify({ frontUz: frontUz.trim(), backUz: backUz.trim() }),
  });
  setCards([created, ...cache]);
}

export async function removeOwnCard(id: number): Promise<void> {
  // Server qolgan ro'yxatni qaytaradi — ikkinchi so'rov kerak emas.
  const rest = await api<OwnCard[]>(`/api/own-cards/${getClientId()}/${id}`, { method: "DELETE" });
  setCards(rest);
}

/**
 * Brauzerda qolgan eski kartalarni serverga ko'chirish — bir marta.
 *
 * Kalit faqat HAMMASI muvaffaqiyatli yozilgandan keyin o'chiriladi: yarim
 * ko'chirilgan holatda eski nusxa joyida qolgani ma'qul, chunki uni qayta
 * urinib ko'rish mumkin, yo'qolgan matnni esa tiklab bo'lmaydi.
 */
async function migrateLegacyCards(): Promise<void> {
  const clientId = getClientId();
  const key = `${LEGACY_KEY}:${clientId}`;

  let legacy: LegacyCard[];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(key);
      return;
    }
    legacy = parsed;
  } catch {
    return;
  }

  const valid = legacy.filter(
    (c): c is { frontUz: string; backUz: string } =>
      typeof c === "object" &&
      c !== null &&
      typeof c.frontUz === "string" &&
      typeof c.backUz === "string" &&
      c.frontUz.trim() !== "" &&
      c.backUz.trim() !== "",
  );

  for (const c of valid) {
    await api<OwnCard>(`/api/own-cards/${clientId}`, {
      method: "POST",
      body: JSON.stringify({ frontUz: c.frontUz.trim(), backUz: c.backUz.trim() }),
    });
  }

  localStorage.removeItem(key);
}

/* ===========================================================================
   Koloda (to'plam) — mashq vaqtidagi birlik va sessiya xotirasi.
   Hammasi sof funksiyalar yoki try/catch ichidagi sessionStorage: shaxsiy
   rejimda u xato tashlashi mumkin, flesh-kartalar bunda yiqilmasligi kerak.
   =========================================================================== */

/** Koloda birligi — manbasi qayerdan kelganidan qat'i nazar bir xil shakl. */
export type DeckCard = {
  key: string;
  /**
   * Savol KIM yoki NIMA haqidaligi. Katalogda o'nga yaqin qahramon bor va
   * mavzuning o'zi («Tug'ilishi») kimniki ekanini aytmaydi — subyektsiz
   * karta savol emas, taxmin bo'lib qoladi.
   */
  subjectUz: string | null;
  frontUz: string;
  backUz: string;
  /** Faqat Xazina kartochkalarida bo'ladi — M1 bo'yicha ko'rsatilishi shart. */
  source: string | null;
  /** «Batafsil» manzili. O'z kartalarida va test kolodasida yo'q. */
  link: { href: string; label: string; ariaSubject: string } | null;
};

/** «Hammasini olish» bir yo'la ko'pi bilan shuncha karta oladi. */
export const DECK_LIMIT = 20;

/** Tugallanmagan kolodaning sessiya kaliti. */
/** Server (AssignmentService.MIN_CARDS) bilan bir xil: shundan kam kartali koloda «to'plam tugatildi» emas. */
export const MIN_REPORT_CARDS = 3;

/**
 * O'qituvchi topshirig'i (CARDS) uchun fakt yuboriladimi: kutubxona kartalaridan
 * kamida {@link MIN_REPORT_CARDS} tasi bo'lgan koloda. O'z kartalari («O'zim yarataman»)
 * mavzuga aloqasiz — ular bilan bonus olib bo'lmaydi.
 */
export function shouldReportDeck(deck: readonly { key: string }[]): boolean {
  return deck.length >= MIN_REPORT_CARDS && deck.every((c) => !c.key.startsWith("own:"));
}

export const DECK_SESSION_KEY = "tirik-flesh-deck";

/**
 * Karta oldidagi savol.
 *
 * Asosiy manba — bazadagi tayyor `questionUz` (V32): u kim haqidaligini
 * o'zi aytadi. Zaxira — mavzudan yasalgan matn: kartochka yangi bo'lib, unga
 * hali savol yozilmagan bo'lsa ham karta ishlaydi.
 */
export function deckQuestion(card: FactCard, lang: Lang): string {
  const text = factCard(card, lang);
  const own = text.question?.trim();
  if (own) return own;
  return lang === "ru" ? `Что ты знаешь про «${text.topic}»?` : `${text.topic} haqida nima bilasan?`;
}

/** Xazina kartochkasi → koloda birligi. */
export function factToDeck(
  card: FactCard,
  lang: Lang,
  subjectOf: (card: FactCard) => string | null,
  linkOf: (card: FactCard) => DeckCard["link"],
): DeckCard {
  return {
    key: `fact:${card.id}`,
    subjectUz: subjectOf(card),
    frontUz: deckQuestion(card, lang),
    backUz: factCard(card, lang).fact,
    source: card.source,
    link: linkOf(card),
  };
}

/** Fisher–Yates — nusxa ustida, kirish massivi o'zgarmaydi. */
export function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Aralashtirib, ko'pi bilan `limit` ta olish. Kirish massivi o'zgarmaydi. */
export function pickDeck<T>(items: readonly T[], limit: number = DECK_LIMIT): T[] {
  return shuffled(items).slice(0, Math.max(0, limit));
}

/**
 * Test natijasidan koloda: savol → to'g'ri javob (+ izoh). Server to'g'ri
 * javobni faqat topshirgandan KEYIN qaytaradi, shuning uchun koloda faqat
 * natija ekranida quriladi va yangi so'rov kerak emas.
 */
export function quizToDeck(
  questions: readonly QuizQuestion[],
  reviews: readonly {
    questionId: number;
    correctIndex: number;
    explanationUz: string | null;
    explanationRu?: string | null;
  }[],
  lang: Lang,
): DeckCard[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const out: DeckCard[] = [];
  for (const r of reviews) {
    const q = byId.get(r.questionId);
    if (!q) continue;
    const shown = quizQuestion(q, lang);
    const answer = shown.options[r.correctIndex];
    if (answer === undefined) continue;
    const explanation = quizExplanation(r, lang);
    out.push({
      key: `q:${q.id}`,
      subjectUz: null,
      frontUz: shown.question,
      backUz: explanation ? `${answer}\n\n${explanation}` : answer,
      source: null,
      link: null,
    });
  }
  return out;
}

/* ----------------------- Tugallanmagan kolodani eslab qolish ----------------------- */

export type DeckSession = {
  cards: DeckCard[];
  index: number;
  /** «Bilaman» deb belgilangan kartalar kalitlari. */
  known: string[];
  /** «Bilmadim» deb belgilangan kartalar kalitlari. */
  unknown: string[];
};

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

function isDeckCard(v: unknown): v is DeckCard {
  if (typeof v !== "object" || v === null) return false;
  const c = v as Record<string, unknown>;
  return (
    typeof c.key === "string" &&
    typeof c.frontUz === "string" &&
    typeof c.backUz === "string" &&
    (c.subjectUz === null || typeof c.subjectUz === "string") &&
    (c.source === null || typeof c.source === "string") &&
    (c.link === null || typeof c.link === "object")
  );
}

export function saveDeckSession(session: DeckSession): void {
  try {
    sessionStorage.setItem(DECK_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Shaxsiy rejim yoki joy yo'q — davom ettirish xususiyati shunchaki ishlamaydi
  }
}

/** Saqlangan kolodani o'qish; buzuq yoki bo'sh yozuv — null. */
export function loadDeckSession(): DeckSession | null {
  try {
    const raw = sessionStorage.getItem(DECK_SESSION_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const s = v as Record<string, unknown>;
    if (
      !Array.isArray(s.cards) ||
      s.cards.length === 0 ||
      !s.cards.every(isDeckCard) ||
      typeof s.index !== "number" ||
      !Number.isInteger(s.index) ||
      s.index < 0 ||
      s.index >= s.cards.length ||
      !isStringArray(s.known) ||
      !isStringArray(s.unknown)
    ) {
      return null;
    }
    return { cards: s.cards, index: s.index, known: s.known, unknown: s.unknown };
  } catch {
    return null;
  }
}

export function clearDeckSession(): void {
  try {
    sessionStorage.removeItem(DECK_SESSION_KEY);
  } catch {
    // e'tiborsiz
  }
}

/* ------------------- Oxirgi sinovdan koloda (davr bo'yicha) ------------------- */

const QUIZ_DECK_PREFIX = "tirik-sinov-koloda:";

const quizDeckListeners = new Set<() => void>();

function emitQuizDecks(): void {
  for (const l of quizDeckListeners) l();
}

/** Oxirgi sinov kolodasi saqlanganda/o'chirilganda xabar oladi (useSyncExternalStore uchun). */
export function subscribeQuizDecks(onChange: () => void): () => void {
  quizDeckListeners.add(onChange);
  return () => {
    quizDeckListeners.delete(onChange);
  };
}

/** Kolodasi saqlangan mavzular (scope) — barqaror matn, snapshot sifatida mos. */
export function quizDeckScopesSnapshot(): string {
  try {
    const found: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(QUIZ_DECK_PREFIX)) found.push(k.slice(QUIZ_DECK_PREFIX.length));
    }
    return found.sort().join("|");
  } catch {
    return "";
  }
}

export function quizDeckScopesServerSnapshot(): string {
  return "";
}

export function saveQuizDeck(baseScope: string, cards: DeckCard[]): void {
  try {
    if (cards.length === 0) sessionStorage.removeItem(QUIZ_DECK_PREFIX + baseScope);
    else sessionStorage.setItem(QUIZ_DECK_PREFIX + baseScope, JSON.stringify(cards));
  } catch {
    return;
  }
  emitQuizDecks();
}

/**
 * Chiqishda: oxirgi sessiya kolodasi va barcha sinov kolodalari o'chadi — umumiy
 * kompyuterda keyingi bola oldingi bolaning savollari/xatolarini ko'rmasin.
 */
export function clearAllDecks(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && (k === DECK_SESSION_KEY || k.startsWith(QUIZ_DECK_PREFIX))) keys.push(k);
    }
    keys.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Storage yopiq — o'chiradigan narsa ham yo'q
    return;
  }
  emitQuizDecks();
}

export function loadQuizDeck(baseScope: string): DeckCard[] {
  try {
    const raw = sessionStorage.getItem(QUIZ_DECK_PREFIX + baseScope);
    if (!raw) return [];
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) && v.every(isDeckCard) ? v : [];
  } catch {
    return [];
  }
}
