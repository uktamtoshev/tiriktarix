/**
 * Yil barabani (W5.2): davr sahifasida yillar hisoblagich barabanidek
 * aylanib, davr yiliga to'xtaydi — «vaqt mashinasi» kelib to'xtadi.
 *
 * - Faqat raqamlar aylanadi. «m.a.», «до н. э.», «hozirgacha» va tire —
 *   oddiy matn (kirill yozuvida ham).
 * - To'liq yil matni darhol `sr-only` da bor; baraban esa aria-hidden.
 * - Har raqam qat'iy kenglikdagi katakda: Cinzel'da jadval raqamlari
 *   bo'lmasligi mumkin — aylanayotganda kenglik sakramasin.
 * - Animatsiyasiz (engil rejim, «harakatni kamaytirish») yakuniy holat
 *   inline transform bilan beriladi: raqam darhol o'z joyida.
 */
import type { CSSProperties } from "react";

/** Ustunda ikki aylana: 0–9, 0–9 — baraban kamida bir marta to'liq aylanadi. */
const COLUMN = [..."01234567890123456789"];

export default function YearDrum({ text, className = "" }: { text: string; className?: string }) {
  let digitIndex = 0;
  return (
    <span className={`relative inline-flex items-baseline ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden data-year-drum className="inline-flex items-baseline">
        {[...text].map((ch, i) => {
          if (ch < "0" || ch > "9") {
            return (
              <span key={i} className="whitespace-pre">
                {ch}
              </span>
            );
          }
          const n = digitIndex++;
          const target = Number(ch) + 10;
          return (
            <span
              key={i}
              data-digit={ch}
              className="relative inline-block h-[1.2em] w-[0.68em] overflow-hidden text-center leading-[1.2em]"
            >
              <span
                className="tt-drum-col absolute inset-x-0 top-0 flex flex-col"
                style={
                  {
                    transform: `translateY(${-target * 1.2}em)`,
                    animationDelay: `${n * 70}ms`,
                  } as CSSProperties
                }
              >
                {COLUMN.map((d, j) => (
                  <span key={j} className="block h-[1.2em]">
                    {d}
                  </span>
                ))}
              </span>
              {/* Kenglikni ushlab turuvchi ko'rinmas raqam */}
              <span className="invisible">0</span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
