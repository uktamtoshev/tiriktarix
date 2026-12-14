"use client";

import { useSyncExternalStore } from "react";

/**
 * PWA o'rnatish holati (B38).
 *
 * Chrome (Android) `beforeinstallprompt` voqeasini beradi — uni to'xtatib
 * saqlab qo'yamiz va «Telefonga o'rnat» bannerida o'zimiz chaqiramiz.
 * iOS Safari bu voqeani bermaydi: u yerda banner ko'rsatilmaydi.
 *
 * Saqlash — lib/lang.tsx dagi kabi tashqi ombor (useSyncExternalStore).
 */

/** Chrome'ning nostandart `beforeinstallprompt` voqeasi. */
export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform?: string }>;
};

const DISMISS_KEY = "tirik-pwa-dismissed";
/** «Keyin» bosilgach banner necha kunga yashiriladi. */
export const DISMISS_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

let prompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const l of [...listeners]) l();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** Saqlangan voqea (yo'q bo'lsa null). */
export function getInstallPrompt(): InstallPromptEvent | null {
  return prompt;
}

/** `beforeinstallprompt` voqeasini saqlaydi (null — tozalash). */
export function setInstallPrompt(e: InstallPromptEvent | null): void {
  prompt = e;
  emit();
}

/** O'rnatildi (`appinstalled` yoki «accepted»): endi taklif kerak emas. */
export function markInstalled(): void {
  setInstallPrompt(null);
}

/** O'rnatish taklifi bormi — banner shu orqali chiziladi. */
export function useInstallPrompt(): InstallPromptEvent | null {
  return useSyncExternalStore(subscribe, getInstallPrompt, () => null);
}

/**
 * Sayt allaqachon o'rnatilgan ilova rejimida ochilganmi.
 * `matchMediaStandalone` — `(display-mode: standalone)`; `navigatorStandalone` —
 * iOS Safari'ning `navigator.standalone` belgisi.
 */
export function isStandalone(matchMediaStandalone: boolean, navigatorStandalone?: boolean): boolean {
  return matchMediaStandalone || navigatorStandalone === true;
}

/** Brauzerdan hozirgi standalone holatini o'qiydi (SSR da false). */
export function readStandalone(): boolean {
  if (typeof window === "undefined") return false;
  let mm = false;
  try {
    mm = window.matchMedia?.("(display-mode: standalone)").matches ?? false;
  } catch {
    mm = false;
  }
  return isStandalone(mm, (navigator as Navigator & { standalone?: boolean }).standalone);
}

/**
 * Bannerni ko'rsatish qoidasi (sof funksiya — sinovda tekshiriladi):
 * taklif bor, ilova rejimida emas va «Keyin» dan `dismissDays` kundan ko'p o'tgan.
 */
export function shouldShowInstallBanner({
  hasPrompt,
  standalone,
  dismissedAt,
  now,
  dismissDays = DISMISS_DAYS,
}: {
  hasPrompt: boolean;
  standalone: boolean;
  dismissedAt: number | null;
  now: number;
  dismissDays?: number;
}): boolean {
  if (!hasPrompt || standalone) return false;
  if (dismissedAt !== null && now - dismissedAt < dismissDays * DAY_MS) return false;
  return true;
}

/** «Keyin» bosilgan vaqt (ms) yoki null. localStorage yo'q/buzuq bo'lsa ham yiqilmaydi. */
export function readDismissed(): number | null {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function saveDismissed(now: number): void {
  try {
    window.localStorage.setItem(DISMISS_KEY, String(now));
  } catch {
    // Maxfiy rejim — banner shu sessiyada yopiladi, xolos
  }
}

/* ---------------------------------------------------------------------------
   Ilova ichidagi brauzer (M4.8). Ota-ona va bolalar havolani ko'pincha
   Telegram'da ochadi: u o'z brauzerida ochadi, o'rnatish taklifi
   (`beforeinstallprompt`) u yerda yo'q va kirish ma'lumoti asosiy brauzer
   bilan umumiy emas. Shuni aniqlab, «brauzerda oching» deb maslahat beriladi.
   --------------------------------------------------------------------------- */

const IN_APP_PATTERNS = [/Telegram/i, /\bFBAN|FBAV|FB_IAB\b/, /Instagram/i, /\bLine\//i];

/** User-Agent yoki Telegram'ning WebView belgisi bo'yicha (sof funksiya). */
export function isInAppBrowser(ua: string, hasTelegramWebview = false): boolean {
  if (hasTelegramWebview) return true;
  return IN_APP_PATTERNS.some((re) => re.test(ua));
}

export function readInAppBrowser(): boolean {
  if (typeof window === "undefined") return false;
  return isInAppBrowser(navigator.userAgent ?? "", "TelegramWebview" in window);
}

const IN_APP_DISMISS_KEY = "tirik-inapp-dismissed";

export function readInAppDismissed(): number | null {
  try {
    const n = Number(window.localStorage.getItem(IN_APP_DISMISS_KEY));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function saveInAppDismissed(at: number): void {
  try {
    window.localStorage.setItem(IN_APP_DISMISS_KEY, String(at));
  } catch {
    // yopiq xotira — keyingi safar yana ko'rsatiladi
  }
}
