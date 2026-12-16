"use client";

import { ReactNode } from "react";
import { useT, type Texts } from "@/lib/lang";
import Panel from "./Panel";

const TXT: Texts<{ title: string }> = {
  uz: { title: "Bu xonada hali hech kim yo'q" },
  ru: { title: "В этом зале пока никого нет" },
  en: { title: "No one in this hall yet" },
};

/*
  Bo'sh holat — muzey zalidagi bo'sh tokcha (W6.3). Bo'sh sahifa «buzilibdi»
  degan taassurot qoldirmasin: nima uchun bo'shligi ochiq yoziladi.
  - kind="room"   — katalog hali to'lmagan (sarlavha standart: «Bu xonada hali hech kim yo'q»);
  - kind="search" — qidiruv/filtr hech narsa topmadi: o'z matni bilan, «bo'sh zal» deyilmaydi.
  Matnlarni chaqiruvchi beradi (bazadan bo'lsa — o'zi transliteratsiya qiladi).
*/
export default function EmptyState({
  kind = "room",
  title,
  hint,
  children,
  className = "",
}: {
  kind?: "room" | "search";
  title?: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const t = useT(TXT);
  return (
    <Panel tone="hollow" corners className={`px-6 py-10 text-center ${className}`}>
      <div data-empty-state={kind} className="flex flex-col items-center">
        <span aria-hidden className="tt-reveal text-zar/70">
          {kind === "room" ? <NicheIcon /> : <LensIcon />}
        </span>
        <p className="mt-5 font-display text-sm font-semibold uppercase tracking-[0.2em] text-marble">
          {title ?? t.title}
        </p>
        {hint && <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-dust">{hint}</p>}
        {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
      </div>
    </Panel>
  );
}

/** Bo'sh tokcha — ravoq, ichida so'ngan chiroq. */
function NicheIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M14 58 V28 a18 18 0 0 1 36 0 V58" />
      <path d="M20 58 V30 a12 12 0 0 1 24 0 V58" strokeOpacity="0.45" />
      <path d="M8 58 H56" />
      <path d="M27 50 h10 l-2 -6 h-6 z" strokeOpacity="0.8" />
      <path d="M32 44 v-4" strokeOpacity="0.35" strokeDasharray="1 2" />
    </svg>
  );
}

/** Qidiruv — lupa ichida bo'sh doira. */
function LensIcon() {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" stroke="currentColor" strokeWidth="1.3">
      <circle cx="28" cy="28" r="16" />
      <circle cx="28" cy="28" r="10" strokeOpacity="0.35" strokeDasharray="2 3" />
      <path d="M40 40 L54 54" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
