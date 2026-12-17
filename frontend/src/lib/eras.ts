/** Davrlar bilan ishlash uchun umumiy yordamchilar (bir nechta sahifa ishlatadi). */

import { Lang, pick } from "@/lib/lang";
import type { UzScript } from "@/lib/translit";

/**
 * Davr belgilari. Kalit — `eras.code`, u butun jadval bo'yicha yagona.
 * Noma'lum kod uchun — umumiy o'ram belgisi.
 */
export const ERA_EMOJI: Record<string, string> = {
  // O'zbekiston tarixi
  qadimgi: "🏺",
  antik: "🏛️",
  arab: "📿",
  // 1000–1369: Qoraxoniylar, Xorazmshohlar, mo'g'ullar istilosi (V319).
  // Kamon — Manguberdi mudofaasi va ko'chmanchi lashkarlar zamoni.
  xorazmshohlar: "🏹",
  temuriylar: "🕌",
  xonliklar: "🏰",
  jadidlar: "✒️",
  "xx-asr": "🏭",
  mustaqillik: "🇺🇿",
};

export function eraEmoji(code: string): string {
  return ERA_EMOJI[code] ?? "📜";
}

/*
  Yil yozuvlari. Bular komponent emas, oddiy funksiya — shuning uchun til
  hook orqali emas, argument bo'lib keladi. Chaqiruvchi uni `useLang()` dan
  oladi.
*/
const TXT = {
  ru: { bc: (y: number) => `${y} до н. э.`, open: "по сей день" },
  en: { bc: (y: number) => `${y} BC`, open: "to this day" },
  uz: { bc: (y: number) => `${y} m.a.`, open: "hozirgacha" },
  uk: { bc: (y: number) => `${y} до н. е.`, open: "донині" },
};

/** Milodgacha bo'lgan yillar manfiy saqlanadi: -329 → «329 m.a.» / «329 до н. э.». */
export function formatYear(year: number | null, lang: Lang, openLabel?: string, script?: UzScript): string {
  const t = pick(TXT, lang, script);
  if (year === null) return openLabel ?? t.open;
  return year < 0 ? t.bc(Math.abs(year)) : String(year);
}

/** Voqea oralig'i: bir yil bo'lsa bitta son, aks holda «dan — gacha». */
export function formatRange(yearFrom: number, yearTo: number | null, lang: Lang, script?: UzScript): string {
  if (yearTo && yearTo !== yearFrom) {
    return `${formatYear(yearFrom, lang, undefined, script)} — ${formatYear(yearTo, lang, undefined, script)}`;
  }
  return formatYear(yearFrom, lang, undefined, script);
}

/**
 * Qahramon yillari nishoni. Afsonaviy qadimgi qahramonlarda yil noma'lum —
 * ikkalasi ham null bo'lsa, nishon umuman ko'rsatilmaydi (null qaytadi).
 * Miloddan avvalgi yillar manfiy saqlanadi va «m.a.» bilan chiqadi.
 */
export function heroYears(birth: number | null, death: number | null, lang: Lang): string | null {
  if (birth === null && death === null) return null;
  if (birth === null) return formatYear(death, lang);
  if (death === null) return formatYear(birth, lang);
  return `${formatYear(birth, lang)}—${formatYear(death, lang)}`;
}
