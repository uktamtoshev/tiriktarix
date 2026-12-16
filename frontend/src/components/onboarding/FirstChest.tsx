"use client";

import { useEffect } from "react";
import { tellMascot } from "@/lib/api";
import type { StarterDone } from "@/lib/starter";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { Star } from "@/components/ui/Ornament";
import { byLang } from "@/lib/pickText";

/**
 * «Birinchi sandiq» (B34): 3 savoldan keyin bolaning birinchi mukofoti.
 *
 * Sandiq qopqog'i CSS bilan 600 ms da ochiladi (`tt-chest-open`, globals.css);
 * engil rejimda va harakat qisqartirilganda animatsiyasiz — qopqoq ochiq turadi.
 * XP serverdan keladi (SubmitResult): bu komponent hech narsa hisoblamaydi.
 */

const TXT = {
  ru: {
    title: "Первый сундук",
    mascot: "Первый сундук твой!",
    score: (s: number, n: number) => `Верно ${s} из ${n}`,
    empty: "В этот раз без XP — зато дальше будет больше!",
    repeat: "Первый сундук уже был открыт раньше.",
    unlocked: (name: string) => `Новый предмет: ${name}`,
    chestAria: "Открытый сундук",
  },
  en: {
    title: "First chest",
    mascot: "The first chest is yours!",
    score: (s: number, n: number) => `Correct ${s} of ${n}`,
    empty: "No XP this time — but there will be more later!",
    repeat: "The first chest has already been opened.",
    unlocked: (name: string) => `New item: ${name}`,
    chestAria: "Open chest",
  },
  uz: {
    title: "Birinchi sandiq",
    mascot: "Birinchi sandiq seniki!",
    score: (s: number, n: number) => `${n} tadan ${s} tasi to'g'ri`,
    empty: "Bu safar XP yo'q — keyingisida ko'proq bo'ladi!",
    repeat: "Birinchi sandiq avval ochilgan.",
    unlocked: (name: string) => `Yangi jihoz: ${name}`,
    chestAria: "Ochiq sandiq",
  },
};

function Chest({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 160 130" role="img" aria-label={label} className="h-32 w-40" fill="none">
      <defs>
        <radialGradient id="chest-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f3d98b" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#f3d98b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="chest-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6b4a22" />
          <stop offset="100%" stopColor="#3b2812" />
        </linearGradient>
      </defs>
      {/* Ichkaridan chiqayotgan yorug'lik */}
      <circle className="tt-chest-glow" cx="80" cy="58" r="46" fill="url(#chest-glow)" />
      {/* Tanasi */}
      <rect x="22" y="62" width="116" height="58" rx="6" fill="url(#chest-wood)" stroke="#c8a247" strokeWidth="2.5" />
      <rect x="22" y="80" width="116" height="7" fill="#c8a247" opacity="0.85" />
      <rect x="72" y="74" width="16" height="22" rx="3" fill="#f3d98b" stroke="#8d6d20" strokeWidth="1.5" />
      {/* Qopqoq: pastki-chap burchak — sharnir */}
      <g className="tt-chest-lid">
        <path
          d="M22 62 V44 a20 20 0 0 1 20 -20 H118 a20 20 0 0 1 20 20 V62 Z"
          fill="url(#chest-wood)"
          stroke="#c8a247"
          strokeWidth="2.5"
        />
        <rect x="22" y="52" width="116" height="7" fill="#c8a247" opacity="0.85" />
      </g>
    </svg>
  );
}

export default function FirstChest({ result }: { result: StarterDone }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const first = result.firstAttempt;
  const xp = result.xpEarned;

  // Maskot bir marta xursand bo'ladi (yengil rejimda jim)
  useEffect(() => {
    if (!lite) tellMascot("celebrate", t.mascot);
    // faqat birinchi chizilishda; til almashsa matn qayta aytilmaydi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unlocked = result.newlyUnlocked?.[0];
  const unlockedName = unlocked ? byLang(lang, unlocked.nameUz, unlocked.nameRu, unlocked.nameEn) : null;

  return (
    <div data-testid="first-chest">
    <Panel corners girih className="tt-reveal space-y-4 p-6 text-center sm:p-8">
      <p className="font-display text-[11px] font-semibold uppercase tracking-[0.34em] text-zar/90">{t.title}</p>
      <div className="flex justify-center">
        <Chest label={t.chestAria} />
      </div>
      {xp > 0 ? (
        <p className="tt-ember inline-flex items-center gap-2 rounded-sm border border-zar/50 bg-zar/12 px-5 py-2 font-display text-lg font-bold uppercase tracking-[0.16em] text-zar-bright">
          <Star className="h-4 w-4" />+{xp} XP
        </p>
      ) : (
        <p className="text-sm text-dust">{first ? t.empty : t.repeat}</p>
      )}
      <p className="text-sm text-parchment/85">{t.score(result.score, result.total)}</p>
      {unlockedName && (
        <p>
          <Badge tone="feruza">{t.unlocked(unlockedName)}</Badge>
        </p>
      )}
    </Panel>
    </div>
  );
}
