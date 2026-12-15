// Qo'ng'iroqcha (B29): sof yordamchilar — so'rov vaqti, "5 daqiqa oldin" matni, emoji.
//
// Tarmoq bu yerda yo'q (api.ts dan faqat TURLAR olinadi): qoida testlarda soatni
// qo'lda berib tekshiriladi.

import type { NotificationItem } from "@/lib/api";
import type { Lang } from "@/lib/lang";

/** Son so'rovlar orasidagi vaqt: 2 daqiqa. */
export const POLL_INTERVAL_MS = 120_000;

/**
 * Hozir serverdan sonni so'rash kerakmi? Faqat ochiq (ko'rinadigan) varaqda va
 * oxirgi so'rovdan {@code interval} o'tgan bo'lsa. Fon varaqdagi telefon
 * batareyani va serverni bekorga yuklamaydi.
 */
export function shouldPoll(visible: boolean, lastAt: number, now: number, interval: number = POLL_INTERVAL_MS): boolean {
  return visible && now - lastAt >= interval;
}

/** Turga qarab emoji; noma'lum tur — umumiy qo'ng'iroq. */
export const KIND_EMOJI: Record<string, string> = {
  ASSIGNMENT_NEW: "📝",
  DUE_TOMORROW: "⏰",
  PRAISE: "👏",
  ACHIEVEMENT: "🏆",
  WEEK_SUMMARY: "📊",
  SHIELD: "🛡️",
  TEACHER_NEW_PUPIL: "🧒",
  TEACHER_OVERDUE: "⚠️",
  /** Halol nazorat (B91): javoblar ochildi. */
  ASSIGNMENT_REVEALED: "🔓",
  /** Juft seriya (B89): taklif, qabul, «Turtki». */
  PAIR_INVITE: "🤝",
  PAIR_ACCEPTED: "🔥",
  PAIR_NUDGE: "👋",
};

export function emojiFor(kind: string): string {
  return KIND_EMOJI[kind] ?? "🔔";
}

/** Belgidagi son: 99 dan ko'p — «99+». */
export function badgeLabel(n: number): string {
  return n > 99 ? "99+" : String(n);
}

/** Tanlangan tildagi sarlavha; ruscha yo'q bo'lsa — o'zbekchasi. */
export function itemTitle(item: NotificationItem, lang: Lang): string {
  return (lang === "ru" && item.titleRu) || item.titleUz;
}

export function itemBody(item: NotificationItem, lang: Lang): string | null {
  return (lang === "ru" && item.bodyRu) || item.bodyUz || null;
}

/** Ruscha son moslashuvi: 1 минуту / 2–4 минуты / 5+ минут. */
function ruUnit(n: number, one: string, few: string, many: string): string {
  const last = n % 10;
  const two = n % 100;
  if (last === 1 && two !== 11) return one;
  if (last >= 2 && last <= 4 && (two < 12 || two > 14)) return few;
  return many;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * «5 daqiqa oldin» / «5 минут назад», 24–48 soat — «kecha» / «вчера», 30 kundan
 * keyin — oddiy sana. Kelajakdagi yoki yaroqsiz vaqt — hozirgina yoki bo'sh.
 */
export function fmtAgo(iso: string | null | undefined, lang: Lang, now: number = Date.now()): string {
  if (!iso) return "";
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return "";
  const diff = Math.max(0, now - at);
  const ru = lang === "ru";
  const en = lang === "en";

  if (diff < MINUTE) return ru ? "только что" : en ? "just now" : "hozirgina";
  if (diff < HOUR) {
    const n = Math.floor(diff / MINUTE);
    return ru ? `${n} ${ruUnit(n, "минуту", "минуты", "минут")} назад` : en ? `${n} min ago` : `${n} daqiqa oldin`;
  }
  if (diff < DAY) {
    const n = Math.floor(diff / HOUR);
    return ru ? `${n} ${ruUnit(n, "час", "часа", "часов")} назад` : en ? `${n} h ago` : `${n} soat oldin`;
  }
  if (diff < 2 * DAY) return ru ? "вчера" : en ? "yesterday" : "kecha";
  if (diff < 30 * DAY) {
    const n = Math.floor(diff / DAY);
    return ru ? `${n} ${ruUnit(n, "день", "дня", "дней")} назад` : en ? `${n} d ago` : `${n} kun oldin`;
  }
  const d = new Date(at);
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
