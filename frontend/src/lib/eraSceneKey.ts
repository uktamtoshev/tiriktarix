/**
 * Davr manzarasining KALITI — yengil modul (B44).
 *
 * `components/eraScenes.tsx` 1600+ qatorli SVG-sahnalar; uni sinxron import qilish har
 * sahifaning birinchi JS bo'lagini shishirardi. Qaysi sahna tanlanishini bilish uchun esa
 * sahnalarning o'zi kerak emas — faqat kalit. Shu sabab ro'yxat va qoida shu yerda,
 * sahnalar esa EraSceneLazy orqali alohida bo'lakdan yuklanadi.
 *
 * Ro'yxat eraScenes.tsx dagi `ERA_SCENES` bilan TURI orqali bog'langan (Record<SceneKey, …>):
 * yangi sahna qo'shilsa va bu yerga yozilmasa, kompilyator xato beradi.
 */

/** Maxsus sahnasi bor davr kodlari. Boshqa kod — umumiy «xazina» zali. */
export const SCENE_KEYS = [
  "qadimgi",
  "antik",
  "arab",
  "xorazmshohlar",
  "temuriylar",
  "xonliklar",
  "jadidlar",
  "xx-asr",
  "mustaqillik",
  "rus-drevnyaya",
  "rus-tsarstvo",
  "rus-imperiya-18",
  "rus-imperiya-19",
  "rus-potryaseniya",
  "rus-sssr-20-30",
  "rus-vov",
  "rus-sssr-sovremennaya",
  "rus-federatsiya",
] as const;

export type SceneKey = (typeof SCENE_KEYS)[number];

/** Davr kodi yo'q yoki sahnasi yo'q bo'lganda ko'rsatiladigan umumiy zal. */
export const DEFAULT_SCENE = "xazina";

/** Davr kodi → sahna kaliti. Noma'lum yoki bo'sh kod uchun `DEFAULT_SCENE`. */
export function sceneKeyFor(code: string | null): string {
  return code !== null && (SCENE_KEYS as readonly string[]).includes(code) ? code : DEFAULT_SCENE;
}
