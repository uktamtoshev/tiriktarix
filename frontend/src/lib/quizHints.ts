/**
 * «Ikkinchi imkoniyat» yordamchilari (V339): oltin uchun maslahat va
 * bellashuvdagi ketma-ket to'g'ri javoblar hisobi. Sof funksiyalar —
 * tarmoq va React'siz, shuning uchun sinovdan o'tkaziladi.
 */

/** Oltin medal chegarasi: savollarning shu ulushi (80%) to'g'ri bo'lishi kerak. */
export const GOLD_RATIO = 0.8;

export type GoldHint =
  | { kind: "gold" }
  | { kind: "need"; need: number };

/**
 * Eng yaxshi natija `best/total` bo'yicha: oltin allaqachon olinganmi yoki yana
 * nechta to'g'ri javob kerak (need = ceil(0.8·total) − best).
 */
export function goldHint(best: number, total: number): GoldHint {
  const target = Math.ceil(total * GOLD_RATIO - 1e-9);
  const need = target - best;
  return need <= 0 ? { kind: "gold" } : { kind: "need", need };
}

/**
 * Bellashuvda ketma-ket to'g'ri javoblar: ball oshdi — seriya davom etadi,
 * aks holda uziladi. Faqat ko'rinish uchun (serverda XP berilmaydi).
 */
export function nextAnswerStreak(prevScore: number, newScore: number, streak: number): number {
  return newScore > prevScore ? streak + 1 : 0;
}
