/**
 * Til bo'yicha matn tanlash: bo'sh tarjima o'rniga o'zbekcha asl ko'rsatiladi
 * (tekshirilmagan yoki yo'q matn haqiqat sifatida ko'rsatilmaydi).
 */

import { uzText, type Lang } from "@/lib/lang";

const has = (v: string | null | undefined): v is string => v != null && v.trim() !== "";

/** uz — asl; ru/en — tarjima (bo'sh bo'lsa uz). */
export function byLang(
  lang: Lang,
  uz: string,
  ru?: string | null,
  en?: string | null,
): string {
  // O'zbekcha asl (yoki zaxira) tanlangan yozuvda ko'rsatiladi: kirill va
  // yangi lotinda lotincha matn qolib ketmasin. Lotin yozuvida o'zgarmaydi.
  if (lang === "ru") return has(ru) ? ru : uzText(uz);
  if (lang === "en") return has(en) ? en : uzText(uz);
  return uzText(uz);
}

/**
 * Unvon nomi. Ruscha — serverdan (`rankRu`); inglizcha — 7 ta standart unvon
 * (V107) bo'yicha jadval: unvon matni metodist tomonidan o'zgartirilgan bo'lsa,
 * o'zbekcha asl ko'rsatiladi.
 */
const RANK_EN: Record<string, string> = {
  Boshlovchi: "Beginner",
  "Ilg'or": "Advanced",
  Bilimdon: "Expert",
  Tarixchi: "Historian",
  Alloma: "Great Scholar",
  Donishmand: "Sage",
  Sohibqiron: "Sahibqiran",
};

export function rankText(lang: Lang, rankUz: string, rankRu?: string | null): string {
  if (lang === "en") return RANK_EN[rankUz] ?? uzText(rankUz);
  return byLang(lang, rankUz, rankRu);
}
