// «Juft seriya» (B89): sinfdosh bilan umumiy olov — turlar, tarmoq va sof yordamchilar.
//
// Olovni va «bugun/kecha» ni SERVER hisoblaydi (Toshkent vaqti): mijoz sanalarni
// hisoblamaydi, faqat holatdan bosqich va matnni tanlaydi.

import { authApi, getClientId, getRole, getToken } from "@/lib/api";
import { useResource } from "@/lib/cache";
import type { Lang } from "@/lib/lang";

export type PairPartner = { profileId: number; displayName: string | null; rankEmoji: string };

export type PairInvite = {
  id: number;
  profileId: number;
  displayName: string | null;
  rankEmoji: string;
  createdAt: string;
};

export type PairCandidate = { profileId: number; displayName: string | null; rankEmoji: string };

/** GET /api/classroom/pair javobi (PairStreakService.PairState ko'zgusi). */
export type PairState = {
  status: "NO_CLASS" | "NONE" | "ACTIVE";
  pairId: number | null;
  partner: PairPartner | null;
  streakDays: number;
  bestDays: number;
  atRisk: boolean;
  meToday: boolean;
  partnerToday: boolean;
  canNudge: boolean;
  nudgedToday: boolean;
  since: string | null;
  week: boolean[];
  outgoing: PairInvite | null;
  incoming: PairInvite[];
  candidates: PairCandidate[];
};

/** Kesh kaliti prefiksi: api.ts afterWrite shu prefiks bilan qayta yuklaydi. */
export const PAIR_KEY_PREFIX = "juft:";

/** Sahifada bitta kalit: «Bugun» qatori va karta bitta so'rov qiladi. */
export function pairKey(): string {
  return `${PAIR_KEY_PREFIX}${getClientId()}`;
}

const BASE = "/api/classroom/pair";

export function fetchPair(): Promise<PairState> {
  return authApi<PairState>(BASE);
}

export function invitePair(profileId: number): Promise<PairState> {
  return authApi<PairState>(`${BASE}/invite`, { method: "POST", body: JSON.stringify({ profileId }) });
}

export function acceptPair(id: number): Promise<PairState> {
  return authApi<PairState>(`${BASE}/invites/${id}/accept`, { method: "POST" });
}

export function declinePair(id: number): Promise<PairState> {
  return authApi<PairState>(`${BASE}/invites/${id}/decline`, { method: "POST" });
}

export function cancelPair(id: number): Promise<PairState> {
  return authApi<PairState>(`${BASE}/invites/${id}/cancel`, { method: "POST" });
}

export function nudgePair(): Promise<PairState> {
  return authApi<PairState>(`${BASE}/nudge`, { method: "POST" });
}

export function endPair(): Promise<PairState> {
  return authApi<PairState>(BASE, { method: "DELETE" });
}

/**
 * Juft seriya holati (1 daqiqa kesh). Faqat kirgan o'quvchi uchun so'raladi:
 * mehmon, o'qituvchi va admin uchun so'rov ketmaydi.
 */
export function usePairStreak(enabled = true) {
  return useResource<PairState>(pairKey(), fetchPair, {
    ttl: 60_000,
    enabled: enabled && Boolean(getToken()) && getRole() === "USER",
  });
}

export type PairPhase =
  | "noClass"
  | "pick"
  | "outgoing"
  | "incoming"
  | "bothDone"
  | "waitPartner"
  | "waitMe"
  | "atRisk"
  | "cold";

/** Kartaning bosqichi: qaysi matn va tugmalar ko'rinadi. */
export function pairPhase(s: PairState): PairPhase {
  if (s.status === "NO_CLASS") return "noClass";
  if (s.status === "ACTIVE") {
    if (s.meToday && s.partnerToday) return "bothDone";
    if (s.meToday) return "waitPartner";
    if (s.partnerToday) return "waitMe";
    return s.atRisk ? "atRisk" : "cold";
  }
  if (s.incoming.length > 0) return "incoming";
  if (s.outgoing) return "outgoing";
  return "pick";
}

/** Olov kattaligi: 0 kun — 0, 1–6 — 1, 7–29 — 2, 30+ — 3. */
export function flameTier(days: number): 0 | 1 | 2 | 3 {
  if (days >= 30) return 3;
  if (days >= 7) return 2;
  if (days >= 1) return 1;
  return 0;
}

/** Bosqichga mos olov o'lchami (Tailwind). */
export const FLAME_SIZE: Record<0 | 1 | 2 | 3, string> = {
  0: "text-2xl",
  1: "text-3xl",
  2: "text-4xl",
  3: "text-5xl",
};

/** «1 день, 2–4 дня, 5+ дней». */
export function ruDays(n: number): string {
  const last = n % 10;
  const two = n % 100;
  if (last === 1 && two !== 11) return "день";
  if (last >= 2 && last <= 4 && (two < 12 || two > 14)) return "дня";
  return "дней";
}

/** Sherikning taxallusi; bo'sh bo'lsa — «Sinfdosh» / «Одноклассник». */
export function partnerName(name: string | null | undefined, lang: Lang | "uk"): string {
  const n = name?.trim();
  if (n) return n;
  if (lang === "ru") return "Одноклассник";
  if (lang === "en") return "Classmate";
  if (lang === "uk") return "Однокласник";
  return "Sinfdosh";
}

// ============================== Xato matnlari ==============================

/** Juft seriya amali — xato matnini HTTP kodi bo'yicha tanlash uchun. */
export type PairAction = "invite" | "respond" | "nudge" | "end";

/** Mijozdagi xato kaliti: server matni faqat o'zbekcha, ruscha rejimda shu kalit ishlatiladi. */
export type PairErrKey = "taken" | "later" | "notFound" | "stale" | "nudgeTomorrow" | "partnerDone" | "noPair";

/**
 * Server kodlari (PairStreakService): taklifda 409 — juft yoki ochiq taklif bor, 429 — yaqinda
 * rad etilgan, 404 — sinfdosh topilmadi; qabul/rad/bekorda 404/409 — taklif eskirgan;
 * «Turtki»da 429 — bugun yuborilgan, 409 — sherik bugun shug'ullangan, 404 — juft yo'q.
 */
export function pairErrorKey(status: number | null, action: PairAction): PairErrKey | null {
  if (status === null) return null;
  switch (action) {
    case "invite":
      return status === 409 ? "taken" : status === 429 ? "later" : status === 404 ? "notFound" : null;
    case "respond":
      return status === 404 || status === 409 ? "stale" : null;
    case "nudge":
      return status === 429 ? "nudgeTomorrow" : status === 409 ? "partnerDone" : status === 404 ? "noPair" : null;
    case "end":
      return status === 404 ? "noPair" : null;
  }
}
