"use client";

import { CSSProperties, useMemo, useState } from "react";
import { useMotionTier } from "@/lib/motionTier";

/**
 * W3.3: ajdodning birinchi so'zi pergamentga siyoh bilan yoziladi — harflar
 * pero yurgandek ketma-ket paydo bo'ladi.
 *
 * - Butun yozuv ≤ 1,2 s (wow-reja, 5-qoida) — matn uzunligiga qarab har harf
 *   kechikishi qisqaradi.
 * - Harflar boshidanoq o'z joyida turadi (faqat shaffof) — joylashuv sakramaydi.
 * - Ekran o'quvchi butun matnni darrov oladi (sr-only), harflar aria-hidden.
 * - Bosilsa — animatsiya darrov tugaydi (klaviaturada u baribir 1 s da tugaydi).
 * - Engil rejim va «harakatni kamaytirish» — oddiy matn.
 */

const TOTAL_MS = 1000;
const CHAR_MS = 280;
const MAX_STEP_MS = 22;

export default function InkReveal({ text, onDone }: { text: string; onDone?: () => void }) {
  const tier = useMotionTier();
  const [skipped, setSkipped] = useState(false);
  const chars = useMemo(() => Array.from(text), [text]);

  if (tier !== "full" || skipped) return <>{text}</>;

  const step = Math.min(MAX_STEP_MS, (TOTAL_MS - CHAR_MS) / Math.max(1, chars.length));
  const finish = () => {
    setSkipped(true);
    onDone?.();
  };

  return (
    <span onClick={finish} data-testid="ink-reveal">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {chars.map((ch, i) => (
          <span
            key={i}
            className="tt-ink-char"
            style={{ animationDelay: `${Math.round(i * step)}ms` } as CSSProperties}
            onAnimationEnd={i === chars.length - 1 ? finish : undefined}
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
