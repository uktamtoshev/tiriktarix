"use client";

import { useSyncExternalStore } from "react";
import { getClientId } from "@/lib/api";

/**
 * «Davom etish» — bola oxirgi marta qayerda to'xtagani.
 *
 * Bosh sahifadagi karta shu yozuvdan chiziladi: oxirgi ajdod suhbati, davr
 * sinovi, kutubxona filtri yoki film. Yozuvni manbalarning o'zi qoldiradi
 * (`rememberLast`), karta esa faqat o'qiydi (`useLastActivity`).
 *
 * Birinchi versiya — localStorage `tirik-last`: serverga so'rov yo'q, engil
 * rejimda va oflaynda ham ishlaydi. Keyinroq manba
 * GET /api/profile/last-activity ga almashadi — o'zgarish faqat
 * `useLastActivity` ichida bo'ladi, karta komponenti tegilmaydi.
 *
 * Saqlash — lib/lang.tsx dagi kabi tashqi ombor (useSyncExternalStore):
 * serverda va gidratatsiyada null, undan keyin haqiqiy yozuv. localStorage
 * yopiq bo'lsa (maxfiy rejim) — hamma murojaat try/catch ichida, karta
 * shunchaki chizilmaydi.
 */

const LAST_KEY = "tirik-last";

/** Yozuv muddati: 30 kundan eski joy «oxirgi» emas — karta o'chadi. */
export const LAST_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type LastKind = "hero" | "quiz" | "library" | "film" | "era";

export type LastActivity = {
  kind: LastKind;
  /** Qaytib boriladigan manzil. */
  href: string;
  labelUz: string;
  labelRu: string | null;
  /** Kim qoldirgan — chiqib, boshqa akkaunt bilan kirganda karta o'chadi. */
  clientId: string;
  /** Qachon — Date.now(). */
  ts: number;
};

const KINDS: LastKind[] = ["hero", "quiz", "library", "film", "era"];

function isKind(v: unknown): v is LastKind {
  return typeof v === "string" && (KINDS as string[]).includes(v);
}

/** JSON dan kelgan noma'lum qiymatni tekshirib, to'g'ri yozuvga aylantirish. */
function parse(raw: string | null): LastActivity | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<LastActivity> | null;
    if (
      !v ||
      typeof v !== "object" ||
      !isKind(v.kind) ||
      typeof v.href !== "string" ||
      !v.href.startsWith("/") ||
      v.href.startsWith("//") ||
      v.href.includes("\\") ||
      typeof v.labelUz !== "string" ||
      (v.labelRu !== null && typeof v.labelRu !== "string") ||
      typeof v.clientId !== "string" ||
      typeof v.ts !== "number" ||
      !Number.isFinite(v.ts)
    ) {
      return null;
    }
    return {
      kind: v.kind,
      href: v.href,
      labelUz: v.labelUz,
      labelRu: v.labelRu ?? null,
      clientId: v.clientId,
      ts: v.ts,
    };
  } catch {
    // Buzuq JSON — yozuv yo'q deb hisoblanadi
    return null;
  }
}

/* ---------- Tashqi ombor ---------- */

/** Oxirgi o'qilgan xom satr — o'zgarmagan bo'lsa o'sha obyekt qaytadi
    (useSyncExternalStore har renderda yangi obyekt ko'rsa cheksiz aylanadi). */
let cacheRaw: string | null | undefined;
let cacheValue: LastActivity | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

/**
 * Sof o'qish: yozuv bo'lmasa, buzuq bo'lsa, 30 kundan eski bo'lsa yoki
 * boshqa clientId ga tegishli bo'lsa — null. `now` sinov uchun beriladi.
 */
export function readLast(now = Date.now()): LastActivity | null {
  if (typeof window === "undefined") return null;
  const entry = parse(readRaw());
  if (!entry) return null;
  if (now - entry.ts > LAST_TTL_MS) return null;
  if (entry.clientId !== getClientId()) return null;
  return entry;
}

function getSnapshot(): LastActivity | null {
  const raw = readRaw();
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cacheValue = readLast();
  }
  return cacheValue;
}

function getServerSnapshot(): LastActivity | null {
  return null;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function notify(): void {
  for (const l of listeners) l();
}

/** Yozuvni qoldirish: ts va clientId o'zi qo'shiladi. */
export function rememberLast(entry: Omit<LastActivity, "ts" | "clientId">): void {
  if (typeof window === "undefined") return;
  const full: LastActivity = { ...entry, clientId: getClientId(), ts: Date.now() };
  try {
    window.localStorage.setItem(LAST_KEY, JSON.stringify(full));
  } catch {
    // Saqlanmasa — karta shunchaki chiqmaydi, sahifa buzilmaydi
    return;
  }
  notify();
}

/** Yozuvni o'chirish. */
export function clearLast(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LAST_KEY);
  } catch {
    return;
  }
  notify();
}

/** Oxirgi joy — serverda va gidratatsiyada null. */
export function useLastActivity(): LastActivity | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
