"use client";

/**
 * Ro'yxatdan o'tish qadamlari yo'lkasi. Avval to'rtta chiziqcha edi — bola
 * nechanchi qadamda turganini va oldinda yana nima borligini bilmasdi. Endi har
 * qadamning raqami va nomi bor, o'tilganlari zar belgi bilan yopiladi.
 *
 * Qadamlar ro'yxati tashqaridan beriladi: o'qituvchi arizasida (B52) faqat ikkita
 * qadam chiziladi, raqamlar esa 1, 2 bo'lib qoladi.
 */
export default function RegisterSteps({
  steps,
  step,
  labels,
  ariaLabel,
}: {
  steps: number[];
  step: number;
  labels: Record<number, string>;
  ariaLabel: string;
}) {
  return (
    <ol className="mx-auto flex max-w-2xl items-start justify-center" aria-label={ariaLabel}>
      {steps.map((n, i) => {
        const done = n < step;
        const current = n === step;
        return (
          <li
            key={n}
            aria-current={current ? "step" : undefined}
            className="flex flex-1 flex-col items-center gap-2"
          >
            <span className="flex w-full items-center">
              <span className={`h-px flex-1 ${i === 0 ? "bg-transparent" : done || current ? "bg-zar/55" : "bg-steel-2"}`} />
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border font-display text-xs font-bold transition-colors duration-500 ${
                  done
                    ? "border-zar/60 bg-zar/15 text-zar-bright"
                    : current
                      ? "border-zar bg-[linear-gradient(160deg,#c8a247,#7a5f1c)] text-obsidian"
                      : "border-steel-2 bg-steel/60 text-dust/70"
                }`}
              >
                {/* Belgi — SVG: Cinzel da «✓» ingichka chiqadi va ko'rinmay ketadi */}
                {done ? (
                  <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M4.5 10.5 L8.5 14.5 L15.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  n
                )}
              </span>
              <span
                className={`h-px flex-1 ${i === steps.length - 1 ? "bg-transparent" : done ? "bg-zar/55" : "bg-steel-2"}`}
              />
            </span>
            {/* Telefonda (M5.3) faqat joriy qadamning yozuvi: uzun so'zlar yonma-yon yopishib qolardi */}
            <span
              className={`text-center text-[10px] font-semibold uppercase tracking-[0.14em] ${
                current ? "text-zar-bright" : done ? "text-dust max-sm:sr-only" : "text-dust/55 max-sm:sr-only"
              }`}
            >
              {labels[n]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
