"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { useT } from "@/lib/lang";
import type { Profile } from "@/lib/api";

/**
 * «Seriya xavf ostida» plashkasi — sarlavha ostida (Header ichida).
 *
 * Ko'rinish sharti: kecha faol bo'lgan, bugun hali yo'q (server hisoblaydi:
 * Profile.streakAtRisk), sahifa /testlar emas va bola bugun uni yopmagan.
 * Push ham, e-mail ham yo'q — faqat sahifa ochiq paytda eslatma.
 * «Yopish» sessionStorage ga bugungi sanani yozadi: shu varaqda kun oxirigacha
 * qayta chiqmaydi, yangi varaqda yana eslatadi.
 */
const TXT = {
  uz: {
    text: (n: number) => `Seriya xavf ostida (${n} kun) — 1 ta sinov yech`,
    cta: "Sinovlarga →",
    close: "Yopish",
  },
  ru: {
    text: (n: number) => `Серия под угрозой (${n} дн.) — реши 1 тест`,
    cta: "К тестам →",
    close: "Закрыть",
  },
  en: {
    text: (n: number) => `Your streak is at risk (${n} d.) — solve 1 quiz`,
    cta: "To the quizzes →",
    close: "Close",
  },
};

export const STREAK_BANNER_KEY = "tirik-seriya-banner";

/** Bugungi sana kaliti (YYYY-MM-DD) — bola qurilmasining mahalliy vaqti bo'yicha. */
export function todayKey(now: Date = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

function dismissedToday(): boolean {
  try {
    return sessionStorage.getItem(STREAK_BANNER_KEY) === todayKey();
  } catch {
    return false;
  }
}

/** Plashka ko'rinishi kerakmi — sof qoida, alohida sinash uchun. */
export function shouldShowStreakBanner(
  profile: Pick<Profile, "streakAtRisk" | "activeToday"> | null,
  pathname: string,
  dismissed: boolean,
): boolean {
  if (!profile || !profile.streakAtRisk || profile.activeToday) return false;
  if (pathname.startsWith("/testlar")) return false;
  return !dismissed;
}

export default function StreakBanner({ profile }: { profile: Profile | null }) {
  const t = useT(TXT);
  const pathname = usePathname();
  // Yopilganda qayta chizish uchun; qiymatning o'zi sessionStorage dan o'qiladi
  const [, setTick] = useState(0);

  if (!profile || !shouldShowStreakBanner(profile, pathname, dismissedToday())) return null;

  function close() {
    try {
      sessionStorage.setItem(STREAK_BANNER_KEY, todayKey());
    } catch {
      /* sessionStorage yopiq — plashka shu sahifa ichida yopilib turadi */
    }
    setTick((n) => n + 1);
  }

  return (
    <div
      role="status"
      className="tt-reveal flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-b border-qon/40 bg-qon/15 px-4 py-2 text-center text-xs text-marble sm:text-sm"
    >
      <span>
        <span aria-hidden>🔥 </span>
        {t.text(profile.streakDays)}
      </span>
      <ButtonLink href="/testlar" size="sm" variant="zar" className="min-h-11">
        {t.cta}
      </ButtonLink>
      <button
        type="button"
        onClick={close}
        aria-label={t.close}
        title={t.close}
        className="grid h-11 w-11 place-items-center rounded-sm text-dust transition hover:text-marble focus-visible:outline focus-visible:outline-2 focus-visible:outline-zar"
      >
        <span aria-hidden>✕</span>
      </button>
    </div>
  );
}
