"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { authApi, AvatarItem, AvatarState, getToken, markMilestoneSeen } from "@/lib/api";
import { ruPlural, useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Button from "@/components/ui/Button";
import { CornerFrame, Star } from "@/components/ui/Ornament";
import { byLang } from "@/lib/pickText";

/**
 * Seriya bosqichi bayrami (B05): 3/7/14/30/100 kunda pergamentdagi «muhr» ekrani.
 * Bola «Davom etamiz!» bosganda server shu bosqichni «ko'rildi» deb belgilaydi
 * va ekran qayta chiqmaydi. Engil rejimda konfetti ham, animatsiya ham yo'q.
 */

const TXT = {
  uz: {
    title: (n: number) => `${n} kunlik seriya!`,
    text: "Muhr bosildi — tarix seni eslab qoldi",
    item: (name: string) => `Jihoz ochildi: ${name}`,
    go: "Davom etamiz!",
    days: "kun",
    seal: "Seriya muhri",
  },
  ru: {
    title: (n: number) => `Серия ${n} ${ruPlural(n, "день", "дня", "дней")}!`,
    text: "Печать поставлена — история тебя запомнила",
    item: (name: string) => `Открыто снаряжение: ${name}`,
    go: "Продолжаем!",
    days: "дн.",
    seal: "Печать серии",
  },
  en: {
    title: (n: number) => `${n}-day streak!`,
    text: "The seal is set — history remembers you",
    item: (name: string) => `Gear unlocked: ${name}`,
    go: "Let's go on!",
    days: "d.",
    seal: "Streak seal",
  },
};

/** Salyut — zar va po'lat ranglarida (QuizRunner dagi bilan bir xil ranglar). */
function fireConfetti() {
  const defaults = {
    spread: 70,
    ticks: 90,
    gravity: 0.9,
    scalar: 1.1,
    colors: ["#f3d98b", "#c8a247", "#7a5f1c", "#ede2c8"],
  };
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.3, y: 0.7 }, angle: 60 });
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.7, y: 0.7 }, angle: 120 });
  setTimeout(
    () => confetti({ ...defaults, particleCount: 60, origin: { x: 0.5, y: 0.6 }, spread: 100 }),
    250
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
  const buttonRef = useRef<HTMLButtonElement>(null);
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

  // Konfetti faqat oddiy rejimda (bir marta)
  useEffect(() => {
    if (!lite) fireConfetti();
  }, [lite]);

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    // Ekran serverga bog'liq emas: xato bo'lsa ham yopiladi (sessiya ichida qayta chiqmaydi)
    markMilestoneSeen(milestone).catch(() => {});
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-obsidian/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tt-milestone-title"
    >
      <div className="tt-parchment-surface relative w-full max-w-sm px-6 py-8 text-center">
        <CornerFrame />
        <div
          className={`relative mx-auto flex h-32 w-32 flex-col items-center justify-center rounded-full border-4 border-[#7a5f1c] bg-[radial-gradient(circle_at_35%_30%,#f3d98b,#c8a247_60%,#8d6d20)] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.6),inset_0_0_0_5px_rgba(122,95,28,0.35)] ${
            lite ? "" : "tt-seal-stamp"
          }`}
          role="img"
          aria-label={t.seal}
          data-testid="milestone-seal"
        >
          <span className="font-display text-5xl font-bold leading-none text-[#3a2f14]">{milestone}</span>
          <span className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#3a2f14]">{t.days}</span>
        </div>
        <h2 id="tt-milestone-title" className="mt-5 font-display text-2xl font-bold text-[#3a2f14]">
          {t.title(milestone)}
        </h2>
        <p className="mt-2 text-sm text-[#2b2415]">{t.text}</p>
        {itemName && (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-sm border border-[#7a5f1c]/40 bg-[#7a5f1c]/10 px-3 py-1.5 text-sm font-semibold text-[#3a2f14]">
            <Star className="h-3.5 w-3.5 shrink-0 text-[#7a5f1c]" />
            {t.item(itemName)}
          </p>
        )}
        <div className="mt-6">
          <Button ref={buttonRef} onClick={close} size="md" className="min-h-11 w-full">
            {t.go}
          </Button>
        </div>
      </div>
    </div>
  );
}
