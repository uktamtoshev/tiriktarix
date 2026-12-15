/**
 * «Ota-onamga ko'rsat» (B50): ota-ona uchun haftalik karta havolasi.
 *
 * O'quvchi profilda doimiy havola yaratadi (`/ota-ona/{token}`), ota-ona uni kirishsiz
 * ochadi. Token — 256 tasodifiy bit (43 belgi base64url): clientId ham, profil id si ham emas.
 * Bu modulda React yo'q — tarmoq, turlar va sof yordamchilar.
 */

import { api, authApi } from "@/lib/api";
import type { Lang, Texts } from "@/lib/lang";

/** GET/POST/DELETE /api/me/parent-link javobi (server: `ParentLinkService.LinkState`). */
export type ParentLinkState = {
  token: string | null;
  createdAt: string | null;
  viewCount: number;
  lastViewedAt: string | null;
};

export type ParentDay = { date: string; active: boolean };

export type ParentBestEra = { code: string; nameUz: string; nameRu: string | null; correct: number };

export type ParentPraise = { emoji: string; titleUz: string; titleRu: string | null; at: string };

/** GET /api/parent/{token} javobi (server: `ParentLinkService.ParentCard`). Ism, maktab, sinf yo'q. */
export type ParentCard = {
  displayName: string | null;
  level: number;
  rankEmoji: string;
  rankUz: string;
  rankRu: string;
  totalXp: number;
  weekXp: number;
  streakDays: number;
  bestStreak: number;
  weekFrom: string;
  weekTo: string;
  days: ParentDay[];
  activeDays: number;
  quizzes: number;
  accuracyPct: number | null;
  bestEra: ParentBestEra | null;
  praises: ParentPraise[];
  album: { opened: number; total: number } | null;
  pair: { streakDays: number; bothToday: boolean } | null;
  lastActiveDate: string | null;
  generatedAt: string;
};

// ============================== Tarmoq ==============================

const ME_PATH = "/api/me/parent-link";

export function fetchParentLink(): Promise<ParentLinkState> {
  return authApi<ParentLinkState>(ME_PATH);
}

/** Havola yaratish; `rotate` — eskisini bekor qilib yangisini berish. */
export function createParentLink(rotate = false): Promise<ParentLinkState> {
  return authApi<ParentLinkState>(ME_PATH, { method: "POST", body: JSON.stringify({ rotate }) });
}

export function revokeParentLink(): Promise<ParentLinkState> {
  return authApi<ParentLinkState>(ME_PATH, { method: "DELETE" });
}

/**
 * Ota-ona kartasi. Ochiq yo'l: `api()` bu yo'lga token qo'shmaydi (OWNER_PATHS da yo'q) —
 * ota-ona brauzerida bolaning sessiyasi bo'lmaydi, bo'lsa ham yuborilmaydi.
 */
export function fetchParentCard(token: string, preview = false): Promise<ParentCard> {
  return api<ParentCard>(`/api/parent/${encodeURIComponent(token)}${preview ? "?preview=1" : ""}`);
}

// ============================== Havola ==============================

export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function isTokenShape(t: string | null | undefined): boolean {
  return typeof t === "string" && TOKEN_RE.test(t);
}

export function parentUrl(origin: string, token: string): string {
  return `${origin}/ota-ona/${token}`;
}

/** Telegram «ulashish» havolasi — bot va API siz, oddiy t.me havolasi. */
export function parentShareUrl(pageUrl: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(text)}`;
}

/** Ota-onaga yuboriladigan matn. Bolaning ismi YO'Q. */
export const SHARE_TEXT: Texts<string> = {
  uz: "Tirik tarix: mening haftalik kartam — ko'rib qo'ying! Har ochganingizda yangilanadi.",
  ru: "Tirik tarix: моя карточка за неделю — посмотрите! Обновляется при каждом открытии.",
  en: "Tirik tarix: my weekly card — take a look! It updates every time you open it.",
  uk: "Tirik tarix: моя картка за тиждень — подивіться! Оновлюється щоразу, коли ви її відкриваєте.",
};

// ============================== Hafta ==============================

export type WeekVerdict = "great" | "good" | "start";

/** Hafta yakuni: ≥5 faol kun — ajoyib, 2–4 — yaxshi, 0–1 — tinch. */
export function weekVerdict(activeDays: number): WeekVerdict {
  if (activeDays >= 5) return "great";
  if (activeDays >= 2) return "good";
  return "start";
}

/** Dushanbadan boshlab (StreakWeek dagi bilan bir xil). */
const WEEKDAYS: Record<Lang, string[]> = {
  uz: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

/** Kunning qisqa nomi — sananing o'zidan (brauzer mintaqasidan qat'i nazar). */
export function weekdayShort(isoDate: string, lang: Lang): string {
  const day = new Date(`${isoDate}T12:00:00Z`).getUTCDay(); // 0 — yakshanba
  return WEEKDAYS[lang][(day + 6) % 7];
}

const MONTHS: Record<Lang, string[]> = {
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
  // Qaratqich kelishigi: «4 декабря»
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

function dayMonth(iso: string): { day: number; month: number; year: number } {
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  return { day: d, month: m - 1, year: y };
}

/** «4–10 dekabr» / «28 ноября – 4 декабря». */
export function dayRangeLabel(fromIso: string, toIso: string, lang: Lang): string {
  const a = dayMonth(fromIso);
  const b = dayMonth(toIso);
  const months = MONTHS[lang];
  if (a.month === b.month && a.year === b.year) {
    return `${a.day}–${b.day} ${months[b.month]}`;
  }
  return `${a.day} ${months[a.month]} – ${b.day} ${months[b.month]}`;
}

/** Taxallus yoki «O'quvchi» / «Ученик». */
export function parentName(name: string | null | undefined, lang: Lang): string {
  const n = name?.trim();
  if (n) return n;
  return lang === "ru" ? "Ученик" : lang === "en" ? "Pupil" : "O'quvchi";
}
