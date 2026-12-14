/**
 * Flesh-karta surish qarori (M8.5): o'ngga — «Bilaman», chapga — «Bilmadim».
 * Asosan gorizontal va kamida 80 px bo'lsagina hisoblanadi — sahifani
 * yuqoriga-pastga aylantirish tasodifan javob bo'lib qolmasin.
 */
export const SWIPE_MIN = 80;

export function swipeVerdict(dx: number, dy: number): "known" | "unknown" | null {
  if (Math.abs(dx) < SWIPE_MIN) return null;
  if (Math.abs(dx) < Math.abs(dy) * 1.5) return null;
  return dx > 0 ? "known" : "unknown";
}
