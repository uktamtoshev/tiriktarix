"use client";

import { CSSProperties, useEffect, useRef, useState } from "react";
import { authApi, AvatarItem, AvatarState, getToken, markMilestoneSeen } from "@/lib/api";
import { ruPlural, useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Ceremony from "@/components/ui/Ceremony";
import { Star } from "@/components/ui/Ornament";
import { byLang } from "@/lib/pickText";

/**
 * Seriya bosqichi bayrami (B05): 3/7/14/30/100 kunda pergamentdagi «muhr» ekrani.
 * Bola «Davom etamiz!» bosganda server shu bosqichni «ko'rildi» deb belgilaydi
 * va ekran qayta chiqmaydi. W4 dan beri — umumiy mukofot marosimi (Ceremony):
 * alanga kunlar bilan o'sadi, engil rejimda statik.
 */

const TXT = {
  uz: {
    title: (n: number) => `${n} kunlik seriya!`,
    text: "Muhr bosildi — tarix seni eslab qoldi",
    item: (name: string) => `Jihoz ochildi: ${name}`,
    go: "Davom etamiz!",
    days: "kun",
    seal: "Seriya muhri",
    overline: "Seriya mash'ali",
  },
  ru: {
    title: (n: number) => `Серия ${n} ${ruPlural(n, "день", "дня", "дней")}!`,
    text: "Печать поставлена — история тебя запомнила",
    item: (name: string) => `Открыто снаряжение: ${name}`,
    go: "Продолжаем!",
    days: "дн.",
    seal: "Печать серии",
    overline: "Факел серии",
  },
  en: {
    title: (n: number) => `${n}-day streak!`,
    text: "The seal is set — history remembers you",
    item: (name: string) => `Gear unlocked: ${name}`,
    go: "Let's go on!",
    days: "d.",
    seal: "Streak seal",
    overline: "Streak torch",
  },
};

/**
 * Mash'al alangasi seriya o'sgani sari kattalashadi (W4.4): 3 kun — uchqun,
 * 100 kun — gulxan. Bosqichlar: 3/7/14/30/100.
 */
export function flameScale(days: number): number {
  if (days >= 100) return 1.25;
  if (days >= 30) return 1.1;
  if (days >= 14) return 0.97;
  if (days >= 7) return 0.86;
  return 0.74;
}

function Torch({ days, lite, label }: { days: number; lite: boolean; label: string }) {
  const scale = flameScale(days);
  return (
    <span role="img" aria-label={label} data-testid="milestone-seal" className="relative inline-grid justify-items-center">
      {/* Alanga — pastki o'rtadan o'sadi */}
      <svg
        aria-hidden
        viewBox="0 0 80 110"
        className={`h-40 w-28 origin-bottom ${lite ? "" : "tt-flame"}`}
        /* Animatsiya transform'ni bosib ketmasin: o'lcham o'zgaruvchida ham beriladi */
        style={{ transform: `scale(${scale})`, "--tt-flame-base": `scale(${scale})` } as CSSProperties}
      >
        <defs>
          <radialGradient id="tt-flame-outer" cx="50%" cy="75%" r="70%">
            <stop offset="0%" stopColor="#fff4c9" />
            <stop offset="35%" stopColor="#f3c04f" />
            <stop offset="75%" stopColor="#d9731f" />
            <stop offset="100%" stopColor="#9b2e22" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="40" cy="92" rx="34" ry="16" fill="#f3c04f" opacity="0.18" />
        <path d="M40 4 C52 26 70 40 64 68 C60 88 50 100 40 104 C30 100 20 88 16 68 C11 44 30 34 34 18 C36 30 42 34 40 4 Z" fill="url(#tt-flame-outer)" />
        <path d="M40 44 C47 56 55 64 51 80 C49 92 44 98 40 100 C36 98 31 92 29 80 C27 66 36 60 40 44 Z" fill="#fff4c9" opacity="0.9" />
      </svg>
      {/* Mash'al dastasi va kunlar muhri */}
      <span
        className={`relative -mt-3 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-[#7a5f1c] bg-[radial-gradient(circle_at_35%_30%,#f3d98b,#c8a247_60%,#8d6d20)] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.6),inset_0_0_0_5px_rgba(122,95,28,0.35)] ${
          lite ? "" : "tt-seal-stamp"
        }`}
      >
        <span className="font-display text-4xl font-bold leading-none text-[#3a2f14]">{days}</span>
      </span>
    </span>
  );
}

/**
 * Bosqichga tegishli STREAK jihozi: avval allaqachon ochilgani (bola uni shu bosqichda olgan),
 * bo'lmasa katalogdagi birinchisi. Bir xil qiymatli bir nechta jihoz bo'lishi mumkin (mintaqaviy).
 */
export function pickMilestoneItem(items: AvatarItem[], milestone: number): AvatarItem | null {
  const matches = items.filter((i) => i.unlockType === "STREAK" && i.unlockValue === milestone);
  return matches.find((i) => i.unlocked) ?? matches[0] ?? null;
}

export default function StreakMilestone({
  milestone,
  unlockedName,
  onClose,
}: {
  milestone: number;
  /** Sinov natijasidan kelgan jihoz nomi (bo'lsa, /api/avatar so'ralmaydi). */
  unlockedName?: string;
  onClose: () => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const [itemName, setItemName] = useState<string | null>(unlockedName ?? null);
  const closing = useRef(false);

  // Jihoz nomi: mehmonda avatar yo'q — shunchaki matn, jihozsiz
  useEffect(() => {
    if (unlockedName || !getToken()) return;
    let cancelled = false;
    authApi<AvatarState>("/api/avatar")
      .then((state) => {
        const item = pickMilestoneItem(state.items ?? [], milestone);
        if (!cancelled && item) {
          setItemName(byLang(lang, item.nameUz, item.nameRu, item.nameEn));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [milestone, unlockedName, lang]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    // Ekran serverga bog'liq emas: xato bo'lsa ham yopiladi (sessiya ichida qayta chiqmaydi)
    markMilestoneSeen(milestone).catch(() => {});
    onClose();
  };

  // W4.4: saroy marosimi — mash'al alangasi kunlar soniga qarab o'sadi
  return (
    <Ceremony
      testId="streak-ceremony"
      overline={t.overline}
      title={t.title(milestone)}
      text={t.text}
      emblem={<Torch days={milestone} lite={lite} label={t.seal} />}
      extra={
        itemName ? (
          <p className="inline-flex items-center gap-1.5 rounded-sm border border-zar/40 bg-zar/10 px-3 py-1.5 text-sm font-semibold text-zar-bright">
            <Star className="h-3.5 w-3.5 shrink-0 text-zar" />
            {t.item(itemName)}
          </p>
        ) : undefined
      }
      actionLabel={t.go}
      onClose={close}
    />
  );
}
