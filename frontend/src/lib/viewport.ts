"use client";

/**
 * Mobil versiya (M3.8): ekran o'lchami va ekran klaviaturasi bilan ishlash.
 *
 * - `useMediaQuery` — CSS media so'rovi JS da (masalan, faqat telefonda pastki
 *   panel). Server render va birinchi chizishda `false` qaytaradi — gidratsiya
 *   farqi bo'lmasin; brauzerda darhol haqiqiy qiymatga o'tadi.
 * - `keyboardInset` / `useKeyboardInset` — ekran klaviaturasi pastdan qancha joy
 *   egallagani (px). iOS Safari `interactive-widget=resizes-content` ni to'liq
 *   qo'llamaydi: sahifa kichraymaydi, faqat `visualViewport` kichrayadi. Shu farq
 *   `--kb` CSS o'zgaruvchisiga yoziladi — yozuv maydoni klaviatura ustiga
 *   ko'tariladi (`bottom: var(--kb)`).
 */
import { useEffect, useState } from "react";

export const PHONE_QUERY = "(max-width: 639px)";
/** Pastki panel va telefon menyusi chizig'i — Header'dagi `lg` bilan bir xil. */
export const BELOW_LG_QUERY = "(max-width: 1023px)";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener?.("change", update);
    return () => mql.removeEventListener?.("change", update);
  }, [query]);
  return matches;
}

/** Klaviatura balandligi: layout viewport balandligidan ko'rinadigan qism ayirmasi. */
export function keyboardInset(innerHeight: number, vv: { height: number; offsetTop: number } | null | undefined): number {
  if (!vv) return 0;
  const inset = Math.round(innerHeight - vv.height - vv.offsetTop);
  // Manzil satri yashirinishi kabi mayda farqlar klaviatura emas
  return inset > 80 ? inset : 0;
}

/**
 * Klaviatura balandligini kuzatadi va `<html>` ga `--kb` (px) yozadi.
 * Qaytaradi: hozirgi balandlik (0 — klaviatura yopiq).
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return;
    const root = document.documentElement;
    const update = () => {
      const next = keyboardInset(window.innerHeight, vv);
      root.style.setProperty("--kb", `${next}px`);
      setInset(next);
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      root.style.removeProperty("--kb");
    };
  }, []);
  return inset;
}
