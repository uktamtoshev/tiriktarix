/**
 * «Quyosh pardasi» qachon ochilishini hal qiladi.
 *
 * Qoida: parda FAQAT bosh menyuga QAYTILGANDA ochiladi. Bo'limdan bo'limga
 * yurishda va menyudan bo'limga kirishda chaqnamaydi — o'tish 1,7 soniya
 * davom etadi va tez-tez takrorlanganda bezak bo'lishdan to'siqqa aylanadi.
 * Menyudan chiqishdagi chaqnash ham olib tashlandi: bola bo'limga «kirmoqchi»,
 * uni bir yarim soniya ushlab turish — to'siq; menyuga qaytish esa «uy»ga
 * qaytish, u yerda tantana o'rinli.
 *
 * Bo'lim deb manzilning birinchi bo'lagi olinadi (`/qahramonlar/amir-temur`
 * → `qahramonlar`), shuning uchun ro'yxatdan bitta ajdod sahifasiga kirish
 * o'tish hisoblanmaydi. Bosh menyuda bu bo'lak — bo'sh satr.
 */
export const MENU_SECTION = "";

/** Manzildan bo'lim nomini ajratadi: "/" → "", "/filmlar/2" → "filmlar". */
export function sectionOf(pathname: string): string {
  return pathname.split("/")[1] ?? MENU_SECTION;
}

/**
 * `from` — oldingi bo'lim, birinchi yuklanishda `null` (u o'tish emas).
 */
export function isMenuTransition(from: string | null, to: string): boolean {
  if (from === null || from === to) {
    return false;
  }
  return to === MENU_SECTION;
}
