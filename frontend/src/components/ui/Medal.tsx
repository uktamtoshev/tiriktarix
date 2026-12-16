import { useId } from "react";

/**
 * Medal (W4.3) — o'yma zar disk: ichida belgi, gardishida nomi gravyura
 * qilingan. Profildagi nishonlar va mukofot marosimi bir xil medalni ko'rsatadi.
 *
 * - Nom yuqori yoy bo'ylab yoziladi. Juda uzun nom (kirill va o'zbekchada
 *   uchraydi) yoyga sig'maydi — unda gravyura chizilmaydi, nom esa medal
 *   ostida (chaqiruvchida) baribir bor.
 * - Olinmagan medal — xira, kulrang «qolip».
 * - Bezak: ekran o'quvchiga medal nomi `label` orqali aytiladi.
 */

const SIZES = {
  /** Profildagi nishon kartasi. */
  xs: "h-14 w-14",
  sm: "h-20 w-20",
  md: "h-28 w-28",
  lg: "h-44 w-44 sm:h-52 sm:w-52",
} as const;

const EMOJI_REM = { xs: "1.25rem", sm: "1.7rem", md: "2.4rem", lg: "3.6rem" } as const;

/** Yoyga sig'adigan eng uzun nom (harf). */
export const ENGRAVE_MAX = 22;

export default function Medal({
  emoji,
  label,
  engrave,
  earned = true,
  size = "md",
  className = "",
}: {
  emoji: string;
  /** Ekran o'quvchi uchun nom. */
  label: string;
  /** Gardishga o'yiladigan matn (odatda medal nomi). */
  engrave?: string;
  earned?: boolean;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const text = engrave?.trim().toUpperCase() ?? "";
  const showEngrave = text.length > 0 && text.length <= ENGRAVE_MAX && (size === "md" || size === "lg");
  return (
    <span
      role="img"
      aria-label={label}
      data-medal
      className={`relative inline-grid shrink-0 place-items-center ${SIZES[size]} ${earned ? "" : "opacity-45 grayscale"} ${className}`}
    >
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`g${id}`} cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#fbe7a6" />
            <stop offset="45%" stopColor="#d9b154" />
            <stop offset="80%" stopColor="#9c7a25" />
            <stop offset="100%" stopColor="#6e5417" />
          </radialGradient>
          <radialGradient id={`f${id}`} cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#2a2214" />
            <stop offset="100%" stopColor="#14100a" />
          </radialGradient>
          <path id={`a${id}`} d="M 20 62 A 40 40 0 0 1 100 62" />
        </defs>
        {/* Tashqi disk va gardish */}
        <circle cx="60" cy="60" r="57" fill={`url(#g${id})`} />
        <circle cx="60" cy="60" r="57" fill="none" stroke="#5c4512" strokeWidth="1.2" />
        <circle cx="60" cy="60" r="52.5" fill="none" stroke="#fff3c4" strokeOpacity="0.55" strokeWidth="0.8" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="#5c4512" strokeOpacity="0.6" strokeWidth="0.7" strokeDasharray="1.5 3.5" />
        {/* Ichki botiq maydon */}
        <circle cx="60" cy="60" r="33" fill={`url(#f${id})`} stroke="#5c4512" strokeWidth="1.4" />
        <circle cx="60" cy="60" r="35.5" fill="none" stroke="#fff3c4" strokeOpacity="0.4" strokeWidth="0.6" />
        {/* To'rt yulduzcha — HeroMedallion halqalari bilan bir oila */}
        {[0, 90, 180, 270].map((deg) => (
          <path
            key={deg}
            d="M60 4.5 L61.6 8.4 L65.5 10 L61.6 11.6 L60 15.5 L58.4 11.6 L54.5 10 L58.4 8.4 Z"
            fill="#5c4512"
            fillOpacity="0.75"
            transform={`rotate(${deg + 45} 60 60)`}
          />
        ))}
        {showEngrave && (
          <text
            className="font-display"
            fontSize={text.length > 16 ? 6.4 : 7.6}
            fontWeight={700}
            letterSpacing={text.length > 16 ? 0.6 : 1.4}
            fill="#4a370c"
            style={{ paintOrder: "stroke" }}
            stroke="#fff3c4"
            strokeOpacity="0.35"
            strokeWidth="0.5"
          >
            <textPath href={`#a${id}`} startOffset="50%" textAnchor="middle">
              {text}
            </textPath>
          </text>
        )}
      </svg>
      <span aria-hidden className="relative leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]" style={{ fontSize: EMOJI_REM[size] }}>
        {emoji}
      </span>
    </span>
  );
}
