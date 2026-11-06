/**
 * Kutubxona, voqealar va bellashuv mavzulari uchun matnli qidiruv.
 * Toza funksiyalar: katalog allaqachon yuklangan, shuning uchun filtr
 * mijozda ishlaydi va yangi so'rov yubormaydi.
 */

/** O'zbek lotinidagi barcha apostrof variantlari (O‘zbek, O’zbek, Oʻzbek, O`zbek). */
const APOSTROPHES = /[‘’ʻʼʹˈ`´′]/g;

/**
 * Qidiruv uchun matnni bir xil ko'rinishga keltiradi: kichik harf, bitta xil
 * apostrof, bo'shliqlar bitta, chetlari kesilgan. null/undefined — bo'sh qator.
 */
export function normalizeText(s: string | null | undefined): string {
  if (!s) return "";
  return s.toLowerCase().replace(APOSTROPHES, "'").replace(/\s+/g, " ").trim();
}

/**
 * Maydonlardan birida (yoki ularning birlashmasida) so'rovning HAMMA so'zi
 * uchrasa — true. So'zlar tartibi muhim emas (AND). Bo'sh so'rov — hammasi mos.
 */
export function matchesQuery(
  fields: (string | null | undefined)[],
  query: string,
): boolean {
  const words = normalizeText(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fields.map(normalizeText).filter(Boolean).join(" ");
  return words.every((w) => haystack.includes(w));
}
