/**
 * Xarita masshtabi (M9.1) — sof hisob. Masshtab viewBox ni o'zgartirish orqali
 * beriladi: shunda getScreenCTM() o'zi to'g'ri koordinatani qaytaradi va
 * javobni tekshirish (XaritadaTop.toViewBox) masshtabdan bexabar ishlayveradi.
 */
export const MIN_SCALE = 1;
export const MAX_SCALE = 6;
/** Barmoq shuncha pikseldan ko'p siljisa — bu tap emas, surish. */
export const TAP_SLOP = 8;

export type View = { scale: number; cx: number; cy: number };
export type Box = { w: number; h: number };

export function initialView(base: Box): View {
  return { scale: 1, cx: base.w / 2, cy: base.h / 2 };
}

const clampNum = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Markazni shunday cheklaydiki, ko'rinadigan oyna xaritadan chiqib ketmasin. */
export function clampView(v: View, base: Box): View {
  const scale = clampNum(v.scale, MIN_SCALE, MAX_SCALE);
  const halfW = base.w / scale / 2;
  const halfH = base.h / scale / 2;
  return {
    scale,
    cx: clampNum(v.cx, halfW, base.w - halfW),
    cy: clampNum(v.cy, halfH, base.h - halfH),
  };
}

export function viewBoxOf(v: View, base: Box): string {
  const w = base.w / v.scale;
  const h = base.h / v.scale;
  return `${round(v.cx - w / 2)} ${round(v.cy - h / 2)} ${round(w)} ${round(h)}`;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Nuqta (viewBox birligida) atrofida masshtablash: o'sha nuqta barmoq ostida qoladi. */
export function zoomAt(v: View, factor: number, focus: { x: number; y: number }, base: Box): View {
  const scale = clampNum(v.scale * factor, MIN_SCALE, MAX_SCALE);
  const k = v.scale / scale;
  return clampView({ scale, cx: focus.x + (v.cx - focus.x) * k, cy: focus.y + (v.cy - focus.y) * k }, base);
}

/** Ekran pikselidagi siljish → xarita siljishi (barmoq bilan «sudrash»). */
export function panBy(v: View, dxPx: number, dyPx: number, unitsPerPx: number, base: Box): View {
  return clampView({ ...v, cx: v.cx - dxPx * unitsPerPx, cy: v.cy - dyPx * unitsPerPx }, base);
}

/** Tap — kam siljigan va hech qachon ikki barmoq bo'lmagan bosish. */
export function isTap(maxMovePx: number, hadMultiTouch: boolean): boolean {
  return !hadMultiTouch && maxMovePx < TAP_SLOP;
}
