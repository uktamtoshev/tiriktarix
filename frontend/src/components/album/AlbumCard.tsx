"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { tellMascot } from "@/lib/api";
import { AlbumEntry, hintOf, QUIZ_TO_OPEN, RARITY_STYLE, RARITY_TXT } from "@/lib/album";
import { heroCard } from "@/lib/heroes.ru";
import { ruPlural, useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Badge from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import HeroMedallion, { portraitAlt } from "@/components/ui/HeroMedallion";

const TXT = {
  uz: {
    locked: "Yopiq karta",
    hintTalk: (name: string) => `${name} bilan gaplash`,
    hintQuiz: (n: number) => `yoki uning yana ${n} ta savoliga to'g'ri javob ber`,
    viaTalk: "Suhbat orqali ochilgan",
    viaQuiz: "Savollar orqali ochilgan",
    viaKimbu: "«Kim bu?» orqali ochilgan",
    viaOther: "Ochilgan",
    talkBtn: "Gaplashish",
    quizBtn: "Mini-test",
    newRibbon: "Yangi!",
    openedAria: (name: string, rarity: string) => `${name} — ${rarity} karta, ochilgan`,
    mascot: (name: string) => `Yangi karta: ${name}!`,
  },
  ru: {
    locked: "Закрытая карточка",
    hintTalk: (name: string) => `Поговори с предком ${name}`,
    hintQuiz: (n: number) => `или верно ответь ещё на ${n} ${ruPlural(n, "его вопрос", "его вопроса", "его вопросов")}`,
    viaTalk: "Открыта беседой",
    viaQuiz: "Открыта ответами",
    viaKimbu: "Открыта в «Kim bu?»",
    viaOther: "Открыта",
    talkBtn: "Поговорить",
    quizBtn: "Мини-тест",
    newRibbon: "Новая!",
    openedAria: (name: string, rarity: string) => `${name} — ${rarity} карточка, открыта`,
    mascot: (name: string) => `Новая карточка: ${name}!`,
  },
  en: {
    locked: "Locked card",
    hintTalk: (name: string) => `Talk to the ancestor ${name}`,
    hintQuiz: (n: number) => `or answer ${n} more of ${n === 1 ? "their question" : "their questions"} correctly`,
    viaTalk: "Opened by a chat",
    viaQuiz: "Opened by answers",
    viaKimbu: "Opened in \"Kim bu?\"",
    viaOther: "Opened",
    talkBtn: "Talk",
    quizBtn: "Mini-quiz",
    newRibbon: "New!",
    openedAria: (name: string, rarity: string) => `${name} — ${rarity} card, opened`,
    mascot: (name: string) => `New card: ${name}!`,
  },
  uk: {
    locked: "Закрита картка",
    hintTalk: (name: string) => `Поговори з предком ${name}`,
    hintQuiz: (n: number) => `або правильно відповідай ще на ${n} ${ruPlural(n, "його питання", "його питання", "його питань")}`,
    viaTalk: "Відкрита бесідою",
    viaQuiz: "Відкрита відповідями",
    viaKimbu: "Відкрита в «Kim bu?»",
    viaOther: "Відкрита",
    talkBtn: "Поговорити",
    quizBtn: "Міні-тест",
    newRibbon: "Нова!",
    openedAria: (name: string, rarity: string) => `${name} — ${rarity} картка, відкрита`,
    mascot: (name: string) => `Нова картка: ${name}!`,
  },
};

/**
 * Karta balandligi qat'iy: aylanuvchi kartaning ikki yuzi (`.tt-flip-face`) absolute
 * joylashadi. 360 px ekranda yopiq kartaga maslahat va ikkita 44 px tugma sig'ishi
 * uchun telefonda balandroq.
 */
const CARD_H = "h-[340px] sm:h-[300px]";

/** Pauza: birinchi karta sahifa chizilgach aylanadi, keyingilari ketma-ket. */
const FLIP_DELAY_MS = 350;
const FLIP_STEP_MS = 250;

const NO_SUBSCRIBE = () => () => {};

function prefersReducedMotion(): boolean {
  try {
    return typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Albomdagi bitta karta (B48). Ochiq — portret, kamyoblik hoshiyasi va muhri;
 * yopiq — qora siluet, 🔒, ism va qanday ochish maslahati. Yangi ochilgan karta
 * (celebrate) bir marta aylanadi; engil rejimda va «harakatni kamaytirish»da —
 * aylanishsiz, faqat «Yangi!» lentasi.
 */
export default function AlbumCard({
  entry,
  isNew,
  celebrate,
  delayIndex = 0,
}: {
  entry: AlbumEntry;
  isNew: boolean;
  celebrate: boolean;
  /** Nechanchi bayram kartasi — aylanish shuncha kechikadi; 0 — maskot gapiradi. */
  delayIndex?: number;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const reduced = useSyncExternalStore(NO_SUBSCRIBE, prefersReducedMotion, () => false);
  const animate = celebrate && !lite && !reduced && entry.card.opened;
  const [flipped, setFlipped] = useState(false);
  const mascotLine = t.mascot(heroCard(entry.hero, lang).name);

  useEffect(() => {
    // Bayram bir marta: aylangach (yoki til almashsa) qayta aylanmaydi va maskot qayta gapirmaydi
    if (!animate || flipped) return;
    const timer = window.setTimeout(() => {
      setFlipped(true);
      if (delayIndex === 0) tellMascot("celebrate", mascotLine);
    }, FLIP_DELAY_MS + delayIndex * FLIP_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [animate, flipped, delayIndex, mascotLine]);

  const ribbon = isNew || celebrate;

  if (!entry.card.opened) return <ClosedFace entry={entry} />;

  if (!animate) return <OpenedFace entry={entry} ribbon={ribbon} />;

  return (
    <div className={`tt-flip ${CARD_H}`} data-flipped={flipped}>
      <div className="tt-flip-inner">
        <div className="tt-flip-face" aria-hidden={flipped} inert={flipped}>
          <ClosedFace entry={{ ...entry, card: { ...entry.card, opened: false } }} />
        </div>
        <div className="tt-flip-face tt-flip-back" aria-hidden={!flipped} inert={!flipped}>
          <OpenedFace entry={entry} ribbon />
        </div>
      </div>
    </div>
  );
}

function OpenedFace({ entry, ribbon }: { entry: AlbumEntry; ribbon: boolean }) {
  const t = useT(TXT);
  const rarity = useT(RARITY_TXT);
  const { lang } = useLang();
  const { hero, card } = entry;
  const tier = hero.fameTier;
  const style = RARITY_STYLE[tier] ?? RARITY_STYLE.C;
  const info = heroCard(hero, lang);
  const via =
    card.via === "TALK"
      ? t.viaTalk
      : card.via === "QUIZ"
        ? t.viaQuiz
        : card.via === "KIMBU"
          ? t.viaKimbu
          : t.viaOther;
  return (
    <Link
      href={`/qahramonlar/${hero.slug}`}
      aria-label={t.openedAria(info.name, rarity[tier])}
      className={`tt-steel-surface relative flex ${CARD_H} w-full flex-col items-center overflow-hidden rounded-lg border-2 ${style.frame} ${style.glow} px-2.5 pb-3 pt-5 text-center transition-colors hover:bg-steel/80`}
    >
      {ribbon && (
        <Badge tone="zar" className="absolute right-1.5 top-1.5 z-10 px-1.5 py-0.5 text-[10px]">
          {t.newRibbon}
        </Badge>
      )}
      <HeroMedallion
        emoji={hero.portraitEmoji}
        portraitUrl={hero.portraitUrl}
        alt={portraitAlt(info.name, hero.portraitKind, lang)}
        size="sm"
        accent={hero.accent ?? "zar"}
      />
      <p className="mt-3 line-clamp-2 break-words font-display text-[13px] font-bold uppercase leading-tight tracking-[0.06em] text-marble">
        {info.name}
      </p>
      <p className="mt-1 line-clamp-2 font-quote text-sm italic leading-snug text-dust">{info.title}</p>
      <Badge tone={style.badge} className="mt-auto">
        {rarity[tier]}
      </Badge>
      <p className="mt-2 text-[11px] leading-snug text-dust">{via}</p>
    </Link>
  );
}

function ClosedFace({ entry }: { entry: AlbumEntry }) {
  const t = useT(TXT);
  const rarity = useT(RARITY_TXT);
  const { lang } = useLang();
  const { hero, card } = entry;
  const tier = hero.fameTier;
  const style = RARITY_STYLE[tier] ?? RARITY_STYLE.C;
  const name = heroCard(hero, lang).name;
  const hint = hintOf(card);
  const hintText =
    hint.quizLeft === null
      ? t.hintTalk(name)
      : `${t.hintTalk(name)} ${t.hintQuiz(hint.quizLeft)} · ${card.correct}/${QUIZ_TO_OPEN}`;
  return (
    <div
      role="group"
      aria-label={`${t.locked}: ${name}, ${rarity[tier]}. ${hintText}`}
      className={`relative flex ${CARD_H} w-full flex-col items-center overflow-hidden rounded-lg border-2 border-dashed ${style.frame} bg-basalt/70 px-2.5 pb-2.5 pt-4 text-center`}
    >
      <span className="relative inline-grid place-items-center">
        {/* Siluet: statik CSS filtr — engil rejimda ham arzon */}
        <span className="opacity-60 [filter:brightness(0)]">
          <HeroMedallion emoji={hero.portraitEmoji} portraitUrl={hero.portraitUrl} alt="" size="sm" />
        </span>
        <span aria-hidden className="absolute text-xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          🔒
        </span>
      </span>
      <p className="mt-2 line-clamp-2 break-words font-display text-[13px] font-bold uppercase leading-tight tracking-[0.06em] text-parchment/80">
        {name}
      </p>
      <Badge tone={style.badge} className="mt-1.5 px-1.5 py-0.5 text-[10px]">
        {rarity[tier]}
      </Badge>
      <p className="mt-1.5 text-[11px] leading-snug text-dust">{hintText}</p>
      <div className="mt-auto flex w-full flex-col gap-1.5 pt-2">
        <ButtonLink
          href={`/qahramonlar/${hero.slug}`}
          variant="steel"
          size="sm"
          className="min-h-[44px] w-full px-2"
        >
          {t.talkBtn}
        </ButtonLink>
        {card.hasQuestions && (
          <ButtonLink
            href={`/qahramonlar/${hero.slug}?mini=1`}
            variant="ghost"
            size="sm"
            className="min-h-[44px] w-full px-2"
          >
            {t.quizBtn}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
