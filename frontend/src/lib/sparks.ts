import { isLiteMode } from "./lite";
import { prefersReducedMotion } from "./motionTier";

/**
 * «Oltin uchqunlar» (W4.5) — `canvas-confetti` o'rniga o'zimizning kichik effekt.
 *
 * Konfetti — har qanday o'yindagi bayram. Bizda esa saroy: mash'aldan uchgan
 * zar uchqunlar yuqoriga otilib, sekin so'nadi.
 *
 * - ≤ 60 zarra, ≤ 1,5 s, keyin kanvas o'zini o'chiradi.
 * - Kanvas `pointer-events: none` va `aria-hidden` — hech narsani to'smaydi.
 * - Engil rejim va «harakatni kamaytirish» — umuman chizilmaydi (shu yerda
 *   tekshiriladi, chaqiruvchi joylar unutib qo'ysa ham).
 *
 * Chaqiruvchi uni `await import("@/lib/sparks")` bilan yuklaydi — sahifa
 * paketiga kirmaydi.
 */

export const MAX_SPARKS = 60;
export const SPARKS_MS = 1500;

const COLORS = ["#fff4c9", "#f3d98b", "#e7c065", "#c8a247", "#ffd98a"];

export type SparksOptions = {
  /** Otilish nuqtasi, ekran ulushida (0..1). Standart — pastroq markaz. */
  origin?: { x: number; y: number };
  /** Zarralar soni (MAX_SPARKS dan oshmaydi). */
  count?: number;
  /** Yoyilish burchagi, gradus. */
  spread?: number;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  twinkle: number;
};

/** Uchqunlar chiqishi mumkinmi — sinovda va chaqiruvchilarda ishlatiladi. */
export function canSpark(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (isLiteMode() || prefersReducedMotion()) return false;
  return true;
}

/**
 * Uchqunlarni otadi. Chizilmasa (engil rejim, kanvas yo'q) — false.
 * Bir vaqtda bir nechta chaqiruv mumkin: har biri o'z kanvasida.
 */
export function fireSparks(opts: SparksOptions = {}): boolean {
  if (!canSpark()) return false;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return false;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.ttSparks = "";
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: `${w}px`,
    height: `${h}px`,
    pointerEvents: "none",
    zIndex: "90",
  });
  document.body.appendChild(canvas);
  ctx.scale(dpr, dpr);

  const count = Math.max(1, Math.min(MAX_SPARKS, opts.count ?? 48));
  const spread = ((opts.spread ?? 80) * Math.PI) / 180;
  const ox = (opts.origin?.x ?? 0.5) * w;
  const oy = (opts.origin?.y ?? 0.62) * h;
  const speed = Math.min(w, h) * 1.25;

  const sparks: Spark[] = Array.from({ length: count }, (_, i) => {
    // Yuqoriga, yelpig'ich bo'lib: -90° atrofida
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
    const v = speed * (0.45 + Math.random() * 0.55);
    return {
      x: ox + (Math.random() - 0.5) * 24,
      y: oy + (Math.random() - 0.5) * 12,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      r: 1.2 + Math.random() * 2.2,
      color: COLORS[i % COLORS.length],
      life: 0.75 + Math.random() * 0.25,
      twinkle: Math.random() * Math.PI * 2,
    };
  });

  const start = performance.now();
  let last = start;
  const gravity = h * 0.9;

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / SPARKS_MS;
    ctx!.clearRect(0, 0, w, h);
    if (t >= 1) {
      canvas.remove();
      return;
    }
    ctx!.globalCompositeOperation = "lighter";
    for (const s of sparks) {
      s.vx *= 1 - 1.6 * dt;
      s.vy = s.vy * (1 - 1.6 * dt) + gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const fade = Math.max(0, 1 - t / s.life);
      if (fade <= 0) continue;
      const flicker = 0.7 + 0.3 * Math.sin(s.twinkle + now / 60);
      ctx!.globalAlpha = fade * flicker;
      ctx!.fillStyle = s.color;
      ctx!.shadowColor = s.color;
      ctx!.shadowBlur = 8;
      ctx!.beginPath();
      ctx!.arc(s.x, s.y, s.r * (0.6 + 0.4 * fade), 0, Math.PI * 2);
      ctx!.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Kafolat: kadrlar to'xtasa ham (yashirin varaq) kanvas qolib ketmasin
  window.setTimeout(() => canvas.remove(), SPARKS_MS + 500);
  return true;
}

/** Katta bayram: ikki yondan va markazdan (avvalgi uch zarbali konfetti o'rniga). */
export function fireSparksBurst(): boolean {
  if (!fireSparks({ origin: { x: 0.3, y: 0.7 }, count: 22, spread: 70 })) return false;
  fireSparks({ origin: { x: 0.7, y: 0.7 }, count: 22, spread: 70 });
  window.setTimeout(() => fireSparks({ origin: { x: 0.5, y: 0.6 }, count: 16, spread: 110 }), 250);
  return true;
}
