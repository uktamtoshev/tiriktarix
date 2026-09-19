/**
 * Ajdodning tarjimai holi va portret ostidagi qisqacha ma'lumot.
 *
 * <p>Ilgari bu faylda 121 ajdodning RUSCHA tarjimai holi jadval ko'rinishida
 * yotardi (23 KB matn). Rus tili interfeysdan olib tashlangach (V315) u
 * matnlar hech qachon ko'rsatilmaydigan bo'lib qoldi va o'chirildi.
 *
 * <p>Funksiyalar saqlanib qoldi, chunki ularni o'nlab sahifa chaqiradi va
 * matn baribir shu yerdan olinadi: endi to'g'ridan-to'g'ri bazadagi
 * o'zbekcha ustundan.
 */

/** Tarjimai hol matni. */
export function heroBiography(hero: { biographyUz?: string | null }): string | null {
  return hero.biographyUz ?? null;
}

/** Portret ostidagi qisqacha ma'lumot (JSON matni). */
export function heroSummary(hero: { summaryUz?: string | null }): string | null {
  return hero.summaryUz ?? null;
}
