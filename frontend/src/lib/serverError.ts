// Server xatosini bolaga ko'rsatish: server xabarlari faqat o'zbekcha (lotin) yoziladi,
// shuning uchun ruscha rejimda ular to'g'ridan-to'g'ri chiqmasin.
//
// Tartib: (1) mijozda HTTP kodi va amal bo'yicha tanlangan matn (har ikki tilda);
// (2) tarmoq xatosi (offline/taymaut) — uning matni allaqachon joriy tilda;
// (3) o'zbekcha rejimda — serverning o'z matni (ЎЗ yozuvi uchun `uz` orqali);
// (4) aks holda — umumiy «Bo'lmadi».
//
// ApiError shakli bo'yicha (kind/status) tekshiriladi, `instanceof` emas: testlarda
// `@/lib/api` ko'pincha to'liq soxtalashtiriladi va klass mavjud bo'lmaydi.

import type { ApiErrorKind } from "@/lib/api";
import type { Lang } from "@/lib/lang";

function apiKind(e: unknown): ApiErrorKind | null {
  if (!(e instanceof Error)) return null;
  const kind = (e as Error & { kind?: unknown }).kind;
  return kind === "http" || kind === "offline" || kind === "timeout" ? kind : null;
}

/** Xatoning HTTP kodi (ApiError emas yoki tarmoq xatosi — null). */
export function httpStatus(e: unknown): number | null {
  if (apiKind(e) !== "http") return null;
  const status = (e as Error & { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

export function friendlyError(
  e: unknown,
  mapped: string | null,
  lang: Lang | "uk",
  uz: (text: string) => string,
  failed: string,
): string {
  if (mapped) return mapped;
  const kind = apiKind(e);
  if ((kind === "offline" || kind === "timeout") && e instanceof Error && e.message) {
    return lang === "uz" ? uz(e.message) : e.message;
  }
  if (lang === "uz" && e instanceof Error && e.message) return uz(e.message);
  return failed;
}
