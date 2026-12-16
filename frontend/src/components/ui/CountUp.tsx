"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionTier } from "@/lib/motionTier";

const DURATION_MS = 1200;

/** Sekinlashib to'xtash — --tt-ease ga yaqin (expo out). */
function easeOut(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/**
 * Raqam ko'ringanda 0 dan sanaladi (W2.5, docs/wow_dizayn_rejasi.md).
 *
 * - Faqat `full` darajada; engil rejim va reduced-motion da darhol yakuniy raqam.
 * - Kenglik o'zgarmaydi: yakuniy raqam ko'rinmas holda xuddi shu katakda turadi
 *   (inline-grid), sanalayotgan raqam uning ustida — joylashuv siljimaydi (CLS 0).
 * - Ekran o'quvchi faqat yakuniy raqamni o'qiydi, birinchi lahzadan.
 */
export default function CountUp({ value, locale = "uz-UZ" }: { value: number; locale?: string }) {
  const tier = useMotionTier();
  const ref = useRef<HTMLSpanElement>(null);
  // n — sanalayotgan raqam; done — sanash tugadi (yoki kerak emas). setState faqat
  // IntersectionObserver va rAF qayta chaqiruvlarida — effekt tanasida emas.
  const [run, setRun] = useState<{ n: number; done: boolean }>({ n: 0, done: false });
  const animate = tier === "full";

  useEffect(() => {
    const el = ref.current;
    if (!animate || !el || typeof IntersectionObserver === "undefined") return;
    let frame = 0;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((e) => e.isIntersecting)) return;
        started = true;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - t0) / DURATION_MS);
          setRun({ n: Math.round(value * easeOut(p)), done: p >= 1 });
          if (p < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [animate, value]);

  const final = value.toLocaleString(locale);
  // IntersectionObserver yo'q (eski brauzer) — sanash bo'lmaydi, darhol yakuniy raqam
  const canCount = animate && typeof IntersectionObserver !== "undefined";
  const current = !canCount || run.done ? final : run.n.toLocaleString(locale);

  return (
    <span ref={ref} className="inline-grid">
      <span className="sr-only">{final}</span>
      <span aria-hidden className="invisible col-start-1 row-start-1">
        {final}
      </span>
      <span aria-hidden data-testid="countup-value" className="col-start-1 row-start-1">
        {current}
      </span>
    </span>
  );
}
