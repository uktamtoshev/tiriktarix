"use client";

import { ReactNode, useEffect, useSyncExternalStore } from "react";

/**
 * Engil rejim — sust telefonlar uchun.
 *
 * Sayt «Temir va zar» uslubida ko'p bezak ishlatadi: xiralashtirish
 * (backdrop-blur), doimiy animatsiyalar (yaltirash, aylanish, chang),
 * kinematik kirish filmi, davr fonining «nafas olishi». Kuchli telefonda bu
 * chiroyli, 1–2 GB xotirali arzon Androidda esa sahifa qotadi va batareya
 * ketadi. Engil rejimda shu bezaklar o'chadi, mazmun esa o'zgarmaydi.
 *
 * Uch holat:
 *   auto — qurilma sust bo'lsa o'zi yonadi (standart);
 *   on   — foydalanuvchi majburan yoqdi;
 *   off  — foydalanuvchi majburan o'chirdi (kuchli telefon, lekin brauzer
 *          xato aniqlagan bo'lsa).
 *
 * Yoqilganda `<html data-lite>` atributi qo'yiladi — CSS shu atribut orqali
 * animatsiya va xiralashtirishni o'chiradi (globals.css, «Engil rejim»).
 * Komponentlar esa `useLite()` orqali og'ir ishni (film, zarrachalar,
 * parallaks) boshlamaydi.
 *
 * Saqlash — lib/lang.tsx dagi kabi tashqi ombor (useSyncExternalStore):
 * serverda localStorage yo'q, shuning uchun gidratatsiyada «auto/false»,
 * undan keyin haqiqiy qiymat.
 */

export type LiteSetting = "auto" | "on" | "off";

const STORAGE_KEY = "tirik-engil";
const DEFAULT_SETTING: LiteSetting = "auto";

function isSetting(v: unknown): v is LiteSetting {
  return v === "auto" || v === "on" || v === "off";
}

/** Qurilma haqida brauzer beradigan belgilar. Noma'lum maydon — undefined. */
export type DeviceHints = {
  /** navigator.deviceMemory — GB, faqat Chrome/Android beradi. */
  memory?: number;
  /** navigator.hardwareConcurrency — yadro soni. */
  cores?: number;
  /** navigator.connection.saveData — «trafikni tejash» yoqilgan. */
  saveData?: boolean;
  /** navigator.connection.effectiveType — "slow-2g" | "2g" | "3g" | "4g". */
  effectiveType?: string;
  /** prefers-reduced-motion: reduce. */
  reducedMotion?: boolean;
  /** navigator.userAgent da «Android» bormi — o'rtacha qurilmani aniqlash uchun (B44). */
  android?: boolean;
};

/**
 * Qurilma sustmi? Qoida sof funksiya — sinovda tekshiriladi.
 *
 * - Foydalanuvchi harakatni qisqartirishni so'ragan bo'lsa — ha.
 * - Trafik tejash yoki 2G/3G tarmoq — ha (rasm va film ham og'ir).
 * - Xotira 3 GB va undan kam — ha (arzon Android).
 * - Yadro 2 ta va undan kam — ha.
 * - Yadro 4 ta va undan kam, xotira esa 4 GB dan oshmaydi yoki noma'lum —
 *   ha (eski iPhone: Safari xotirani bermaydi; kirish darajasidagi Android).
 *   4 yadroli, lekin 8 GB li noutbuk sust emas — yadro soni yolg'iz o'zi
 *   hal qilmaydi.
 * Ma'lumot bo'lmasa — o'sha belgi hisobga olinmaydi; hech biri bo'lmasa
 * qurilma kuchli deb qabul qilinadi.
 */
export function isWeakDevice(h: DeviceHints): boolean {
  if (h.reducedMotion) return true;
  if (h.saveData) return true;
  if (h.effectiveType && /^(slow-2g|2g|3g)$/.test(h.effectiveType)) return true;
  if (h.memory !== undefined && h.memory <= 3) return true;
  if (h.cores !== undefined && h.cores <= 2) return true;
  if (
    h.cores !== undefined &&
    h.cores <= 4 &&
    (h.memory === undefined || h.memory <= 4)
  )
    return true;
  return false;
}

/**
 * O'rtacha Android: sust emas (engil rejim yoqilmaydi), lekin og'ir o'tish
 * animatsiyalarini ko'tarishi qiyin — 6 va undan kam yadro YOKI 6 GB va undan kam
 * xotira. Ma'lumot yo'q belgi «kuchli» hisoblanadi. Faqat Android: iPhone va
 * noutbuklarda yadro soni bu ma'noda hech narsa demaydi.
 */
export function isMediumDevice(h: DeviceHints): boolean {
  if (isWeakDevice(h)) return false;
  if (!h.android) return false;
  return (h.cores ?? 8) <= 6 || (h.memory ?? 8) <= 6;
}

/** Harakat darajasi: to'liq, qisqartirilgan (o'rtacha Android) yoki umuman yo'q (engil rejim). */
export type MotionLevel = "full" | "short" | "none";

/**
 * Sahifa o'tishi va gerb animatsiyasi darajasi. Engil rejim — hech narsa; foydalanuvchi
 * rejimni «off» qilgan bo'lsa (Footer) — o'rtacha Androidda ham to'liq; aks holda o'rtacha
 * qurilmada qisqa variant.
 */
export function resolveMotion(setting: LiteSetting, weak: boolean, medium: boolean): MotionLevel {
  if (resolveLite(setting, weak)) return "none";
  if (setting === "off") return "full";
  return medium ? "short" : "full";
}

/** Brauzerdan belgilarni yig'ish. Serverda chaqirilmaydi. */
function readHints(): DeviceHints {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return {
    memory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches,
    android: /Android/.test(navigator.userAgent),
  };
}

/** Yoqilgan/o'chirilgan holatni sozlama va qurilmadan hisoblash. */
export function resolveLite(setting: LiteSetting, weak: boolean): boolean {
  if (setting === "on") return true;
  if (setting === "off") return false;
  return weak;
}

/* ---------- Tashqi ombor ---------- */

let settingCache: LiteSetting | null = null;
let weakCache: boolean | null = null;
let mediumCache: boolean | null = null;
const listeners = new Set<() => void>();

function readSetting(): LiteSetting {
  if (typeof window === "undefined") return DEFAULT_SETTING;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isSetting(saved) ? saved : DEFAULT_SETTING;
  } catch {
    return DEFAULT_SETTING;
  }
}

function getSetting(): LiteSetting {
  if (settingCache === null) settingCache = readSetting();
  return settingCache;
}

function getWeak(): boolean {
  if (weakCache === null)
    weakCache =
      typeof window === "undefined" ? false : isWeakDevice(readHints());
  return weakCache;
}

function getMedium(): boolean {
  if (mediumCache === null)
    mediumCache =
      typeof window === "undefined" ? false : isMediumDevice(readHints());
  return mediumCache;
}

/** Hook'siz o'qish: hozirgi harakat darajasi. Serverda — "full". */
export function currentMotionLevel(): MotionLevel {
  if (typeof window === "undefined") return "full";
  return resolveMotion(getSetting(), getWeak(), getMedium());
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** Hook'siz o'qish — hodisa ishlovchilari va taymerlar uchun. */
export function isLiteMode(): boolean {
  if (typeof window === "undefined") return false;
  return resolveLite(getSetting(), getWeak());
}

export function setLiteSetting(next: LiteSetting): void {
  settingCache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Saqlanmasa ham sahifa qayta yuklangunicha ishlaydi
  }
  for (const l of listeners) l();
}

/** Joriy sozlama (auto/on/off) va uni o'zgartirish. */
export function useLiteSetting(): {
  setting: LiteSetting;
  setSetting: (s: LiteSetting) => void;
} {
  const setting = useSyncExternalStore(
    subscribe,
    getSetting,
    () => DEFAULT_SETTING,
  );
  return { setting, setSetting: setLiteSetting };
}

/** Harakat darajasi (B44). Serverda va gidratatsiyada — "full", keyin haqiqiy qiymat. */
export function useMotionLevel(): MotionLevel {
  return useSyncExternalStore(
    subscribe,
    currentMotionLevel,
    () => "full" as MotionLevel,
  );
}

/** Engil rejim hozir amaldami. Serverda va gidratatsiyada — false. */
export function useLite(): boolean {
  return useSyncExternalStore(subscribe, isLiteMode, () => false);
}

/**
 * `<html data-lite>` atributini boshqaradi — CSS shunga qaraydi.
 *
 * Atribut sahifa chizilishidan OLDIN <head> dagi inline-skript bilan qo'yiladi
 * (lib/liteBoot.ts); bu yerda u shu qiymat bilan idempotent qayta qo'yiladi va
 * keyin sozlama o'zgarganda yangilanadi. `lite` (gidratatsiyada doim false) emas,
 * `isLiteMode()` o'qiladi — aks holda birinchi effekt atributni olib tashlab,
 * keyin qayta qo'yardi (bir kadrlik «yonib-o'chish»).
 */
export function LiteProvider({ children }: { children: ReactNode }) {
  const lite = useLite();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-lite", isLiteMode());
  }, [lite]);
  return <>{children}</>;
}
