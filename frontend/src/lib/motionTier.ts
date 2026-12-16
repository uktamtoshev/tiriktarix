"use client";

import { useSyncExternalStore } from "react";
import { useLite } from "./lite";

/**
 * Effekt darajasi (W1.3, docs/wow_dizayn_rejasi.md) — «vau» effektlarining
 * yagona manbai. Har yangi effekt shu uch holatdan birini o'qiydi:
 *
 *   full    — to'liq effekt (kompyuter, zamonaviy telefon);
 *   lite    — engil rejim (`html[data-lite]`, lib/lite.tsx): statik kadr,
 *             blur, backdrop-filter va cheksiz animatsiyalarsiz;
 *   reduced — foydalanuvchi «harakatni qisqartirish»ni so'ragan: holat
 *             darhol yoki ≤ 200 ms oddiy so'nish bilan almashadi, siljish yo'q.
 *
 * `reduced` `lite` dan ustun: isWeakDevice reduced-motion da engil rejimni
 * ham yoqadi, lekin bu foydalanuvchiga harakat emas, aynan «siljimaslik»
 * kerak — so'nish bilan ko'rsatish mumkin.
 *
 * Serverda va gidratatsiyada — "full" (lib/lite.tsx dagi kabi), keyin
 * haqiqiy qiymat. Shuning uchun effekt mazmunni yashirmasligi kerak:
 * matn va tugmalar birinchi kadrdan ko'rinadi (reja, 5-qoida).
 */

export type MotionTier = "full" | "lite" | "reduced";

/** Sof qoida — sinovda tekshiriladi. */
export function resolveMotionTier(reducedMotion: boolean, lite: boolean): MotionTier {
  if (reducedMotion) return "reduced";
  if (lite) return "lite";
  return "full";
}

const QUERY = "(prefers-reduced-motion: reduce)";

function getReduced(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(QUERY).matches;
}

function subscribeReduced(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(QUERY);
  // Eski Safari (< 14) faqat addListener ni biladi
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }
  // Ba'zi o'rnatilgan brauzerlar (va sinov soxtalari) hech birini bermaydi — kuzatmaymiz
  if (typeof mq.addListener !== "function") return () => {};
  mq.addListener(onChange);
  return () => mq.removeListener(onChange);
}

/** Hook'siz o'qish — hodisa ishlovchilari uchun (masalan, navigateWithTransition). */
export function prefersReducedMotion(): boolean {
  return getReduced();
}

/** Joriy effekt darajasi. Tizim sozlamasi o'zgarsa, darhol yangilanadi. */
export function useMotionTier(): MotionTier {
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const lite = useLite();
  return resolveMotionTier(reduced, lite);
}
