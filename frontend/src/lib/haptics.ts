/**
 * Titrash (M8.4). Rang va silkinish har doim bor; titrash — faqat qurilma
 * qo'llasa (Android Chrome). iOS Safari'da `navigator.vibrate` yo'q — jim o'tadi.
 * Engil rejimda va «harakatni kamaytirish» yoqilganda titramaydi.
 */
export function buzz(pattern: number | number[] = 30): boolean {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
  if (typeof document !== "undefined" && document.documentElement.hasAttribute("data-lite")) return false;
  try {
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}
