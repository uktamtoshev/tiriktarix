/**
 * Bazadan (metodist kiritgan manba, video, vazifa havolasi) kelgan manzilni `href` ga
 * qo'yishdan oldin tekshiradi: faqat http(s) yoki sayt ichidagi yo'l (`/…`, lekin `//…` emas).
 * `javascript:`, `data:` va boshqa sxemalar o'tmaydi — `undefined` qaytadi (havola bosilmaydi).
 */
export function safeHref(raw: string | null | undefined): string | undefined {
  const value = (raw ?? "").trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) return value;
  return undefined;
}
