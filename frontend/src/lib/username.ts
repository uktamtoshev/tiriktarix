/**
 * Taxallus qoidasi — serverdagi bilan BIR XIL (`AuthService.USERNAME`):
 * 3–20 ta lotin harfi, raqam yoki pastki chiziq.
 *
 * Nega mijozda ham bor: ro'yxatdan o'tish to'rt qadam, so'rov esa faqat
 * oxirgisida ketadi. Ilgari kirill harfi yoki apostrof («G'ozal») bilan
 * yozilgan taxallus birinchi qadamdan o'tib, bola to'rt qadamni to'ldirib
 * bo'lgach «Taxallus 3–20 ta harf…» xatosiga urilardi — va nima noto'g'ri
 * ekanini tushunmasdi, chunki uning nazarida harflar harf edi.
 */
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

export type UsernameProblem = "short" | "chars" | null;

/** Nima noto'g'ri: qisqa, ruxsat etilmagan belgi, yoki hammasi joyida. */
export function usernameProblem(raw: string): UsernameProblem {
  const name = raw.trim();
  if (name.length < 3) return "short";
  return USERNAME_PATTERN.test(name) ? null : "chars";
}

export function isValidUsername(raw: string): boolean {
  return usernameProblem(raw) === null;
}

/**
 * Bola yozganidan taxallus taklifi: kirill → lotin, apostrof va bo'shliq
 * tashlanadi. Ko'rsatma uchun («masalan: gozal_2015»), majburlanmaydi.
 */
export function suggestUsername(raw: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k",
    л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts",
    ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ў: "o", қ: "q", ғ: "g", ҳ: "h",
  };
  const out = Array.from(raw.trim().toLowerCase())
    .map((ch) => (ch in map ? map[ch] : ch))
    .join("")
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
  return out.slice(0, 20);
}

/**
 * Ism va familiya qoidasi — serverdagi `AuthService.NAME` bilan BIR XIL:
 * birinchi belgi harf, keyin harflar (kirill ham bo'ladi), o'zbek apostrofi,
 * chiziqcha va bo'sh joy; jami 2–60 belgi. Raqam, nuqta, qavs — yo'q.
 * Server buni faqat oxirgi qadamda tekshiradi, bola esa ismni ikkinchi
 * qadamda yozadi — xatoni o'sha yerda aytamiz.
 */
export const PERSON_NAME_PATTERN = /^\p{L}[\p{L}'’`\- ]{1,59}$/u;

export function isPersonName(raw: string): boolean {
  return PERSON_NAME_PATTERN.test(raw.trim().replace(/\s+/g, " "));
}
