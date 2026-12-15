"use client";

import { useSyncExternalStore } from "react";
import Panel from "@/components/ui/Panel";
import { ButtonLink } from "@/components/ui/Button";
import { Star } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { getToken } from "@/lib/api";
import { LastKind, useLastActivity } from "@/lib/lastActivity";

/**
 * «Davom etish» kartasi — bosh sahifada, darvozalar ustida.
 *
 * Kirgan bola oxirgi marta qayerda to'xtaganini ko'radi (ajdod, sinov,
 * kutubxona, film) va bitta tugma bilan o'sha joyga qaytadi. Manba —
 * lib/lastActivity.ts (localStorage), serverga so'rov yo'q: oflaynda va
 * engil rejimda ham ishlaydi.
 *
 * Ko'rinish sharti: token bor VA yozuv bor. Token tashqi ombor sifatida
 * o'qiladi (serverda false) — server va brauzer razmetkasi bir xil (bo'sh)
 * bo'lib, gidratatsiya buzilmaydi. Chiqishda sahifa to'liq qayta yuklanadi
 * (Header.signOut), shuning uchun obunaga hojat yo'q.
 */
const NO_SUBSCRIBE = () => () => {};
const hasToken = () => getToken() !== null;
const noToken = () => false;
const TXT = {
  uz: {
    overline: "Davom etish",
    title: "Sen shu yerda to'xtagan eding:",
    cta: "Davom etish →",
    ctaAria: "Davom etish:",
    kinds: {
      hero: "Ajdod bilan suhbat",
      quiz: "Sinov",
      library: "Kutubxona",
      film: "Film",
      era: "Davr",
    } as Record<LastKind, string>,
  },
  ru: {
    overline: "Продолжить",
    title: "Здесь можно продолжить:",
    cta: "Продолжить →",
    ctaAria: "Продолжить:",
    kinds: {
      hero: "Беседа с предком",
      quiz: "Испытание",
      library: "Библиотека",
      film: "Фильм",
      era: "Эпоха",
    } as Record<LastKind, string>,
  },
  en: {
    overline: "Continue",
    title: "You can continue here:",
    cta: "Continue →",
    ctaAria: "Continue:",
    kinds: {
      hero: "Chat with an ancestor",
      quiz: "Challenge",
      library: "Library",
      film: "Film",
      era: "Era",
    } as Record<LastKind, string>,
  },
};

/** Tur belgisi — emoji, matn emas: ekran o'quvchisi uchun yashirin. */
const ICON: Record<LastKind, string> = {
  hero: "🗣",
  quiz: "⚔",
  library: "📜",
  film: "🎬",
  era: "🕰",
};

export default function ContinueCard() {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const last = useLastActivity();
  /* Token faqat brauzerda bor: serverda va gidratatsiyada false, keyin
     haqiqiy qiymat — xuddi lib/lang.tsx dagi til kabi. */
  const signedIn = useSyncExternalStore(NO_SUBSCRIBE, hasToken, noToken);

  if (!signedIn || !last) return null;

  const label = lang === "ru" && last.labelRu ? last.labelRu : last.labelUz;

  /* Bo'shliq (py-10) kartaning O'ZIDA: karta chizilmaganda (mehmon, yozuv yo'q)
     bosh sahifada bo'sh 80 piksel qolmasin. */
  return (
    <div className="py-10">
    <Panel corners girih className={`p-6 sm:p-8 ${lite ? "" : "tt-reveal"}`}>
      <div
        data-testid="continue-card"
        className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-4">
          <span
            aria-hidden
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-md border border-zar/50 bg-zar/10 text-2xl ${
              lite ? "" : "tt-ember"
            }`}
          >
            {ICON[last.kind]}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
              <Star className="h-3 w-3" />
              {t.overline}
            </p>
            <h2 className="mt-2 font-display text-base font-bold uppercase tracking-[0.05em] text-marble sm:text-lg">
              {t.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-parchment sm:text-base">
              <span className="text-dust">{t.kinds[last.kind]}</span>
              <span className="text-dust"> · </span>
              <span className="font-semibold">{label}</span>
            </p>
          </div>
        </div>
        <ButtonLink
          href={last.href}
          variant="zar"
          size="md"
          className="min-h-[44px] shrink-0"
          aria-label={`${t.ctaAria} ${label}`}
        >
          {t.cta}
        </ButtonLink>
      </div>
    </Panel>
    </div>
  );
}
