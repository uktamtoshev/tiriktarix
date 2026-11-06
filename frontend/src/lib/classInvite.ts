/**
 * Sinfga taklif: havola, saqlangan kod va nusxalash.
 *
 * O'qituvchi kodni havola yoki QR orqali beradi (/sinfim?kod=K7M3PX). Mehmon
 * bola avval kirishi kerak — kodni sessionStorage da saqlab turamiz va
 * kirgandan keyin xuddi shu havolaga qaytaramiz.
 */

const STORAGE_KEY = "tirik-tarix-sinf-taklif";

/** Taklif havolasi: `${origin}/sinfim?kod=KOD`. */
export function inviteUrl(code: string, origin?: string): string {
  const base = origin ?? (typeof window === "undefined" ? "" : window.location.origin);
  return `${base}/sinfim?kod=${encodeURIComponent(code)}`;
}

/** Manzildagi ?kod= qiymati (bo'lmasa bo'sh qator). Faqat brauzerda chaqiriladi. */
export function readInviteCodeFromUrl(): string {
  return new URLSearchParams(window.location.search).get("kod") ?? "";
}

/** Mehmon kirgunicha kodni eslab turadi. Bo'sh kod yozilmaydi. */
export function rememberInviteCode(code: string): void {
  const clean = code.trim();
  if (!clean) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, clean);
  } catch {
    /* sessionStorage yopiq — taklif yo'qoladi, bola kodni qo'lda kiritadi */
  }
}

/** Saqlangan kodni o'qiydi, o'chirmaydi. */
export function peekInviteCode(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

/** Saqlangan kodni o'qiydi va o'chiradi (bir marta ishlatiladi). */
export function takeInviteCode(): string | null {
  const code = peekInviteCode();
  if (code === null) return null;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* e'tibor berilmaydi */
  }
  return code;
}

/** Saqlangan kodni o'chiradi (chiqishda: umumiy kompyuterda keyingi bola begona sinfga yo'naltirilmasin). */
export function clearInviteCode(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* e'tibor berilmaydi */
  }
}

/** Kirishdan keyin qayerga borish: taklif bo'lsa — sinf sahifasi, aks holda profil. */
export function afterSignInPath(): string {
  const code = takeInviteCode();
  return code ? `/sinfim?kod=${encodeURIComponent(code)}` : "/profil";
}

/** Eski brauzerlar va http uchun zaxira: yashirin textarea + execCommand. */
function legacyCopy(text: string): boolean {
  if (typeof document === "undefined" || typeof document.execCommand !== "function") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.opacity = "0";
  document.body.appendChild(area);
  try {
    area.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(area);
  }
}

/** Matnni buferga nusxalaydi; navigator.clipboard bo'lmasa yoki xato bersa — zaxira usul. */
export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* ruxsat berilmadi — zaxira usulga o'tamiz */
    }
  }
  return legacyCopy(text);
}
