import type { CSSProperties } from "react";

/**
 * W3.2: ajdodlar zalidan suhbatga o'tishda portret «uchib» o'tadi (view transition).
 *
 * Nom faqat o'tish paytida beriladi — zalda 120 ta portretga doimiy nom
 * qo'yilmaydi, suhbatda esa bir xil nomli ikki element bo'lib qolmaydi
 * (bunday holda brauzer o'tishni butunlay bekor qiladi).
 *
 *   zal:     markHeroMorph(slug) → bosilgan medalyonga heroMorphName(slug)
 *   suhbat:  takeHeroMorph(slug) true bo'lsa — ko'rinib turgan portretga o'sha nom
 */

/** CSS `view-transition-name` — slug faqat [a-z0-9-] dan iborat, lekin baribir tozalanadi. */
export function heroMorphName(slug: string): string {
  return `tt-hero-${slug.toLowerCase().replace(/[^a-z0-9-]/g, "-")}`;
}

/** Barcha portret o'tishlari uchun umumiy sinf — CSS da davomiyligi beriladi. */
export const HERO_MORPH_CLASS = "tt-hero";

/** Portret elementiga o'tish nomi va sinfi (React style uchun). */
export function heroMorphStyle(name: string | undefined): CSSProperties | undefined {
  if (!name) return undefined;
  return { viewTransitionName: name, viewTransitionClass: HERO_MORPH_CLASS } as CSSProperties;
}

/** Nom shu vaqtdan keyin kerak emas: o'tish allaqachon tugagan. */
export const HERO_MORPH_TTL_MS = 2000;

let pending: { slug: string; at: number } | null = null;

/** Zal: shu ajdodga o'tish view transition bilan boshlandi. */
export function markHeroMorph(slug: string): void {
  pending = { slug, at: Date.now() };
}

/**
 * Suhbat: shu ajdod uchun o'tish hozir kutilyaptimi. O'qish toza (holat
 * o'zgarmaydi) — React StrictMode useState boshlovchisini ikki marta chaqiradi.
 * Keyingi kirishlar (orqaga, yangilash) TTL o'tgani uchun nom olmaydi.
 */
export function takeHeroMorph(slug: string): boolean {
  const p = pending;
  return !!p && p.slug === slug && Date.now() - p.at <= HERO_MORPH_TTL_MS;
}
