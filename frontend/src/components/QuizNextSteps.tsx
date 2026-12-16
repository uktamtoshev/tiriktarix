"use client";

import { ReactNode } from "react";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import { useLang, useT } from "@/lib/lang";
import { eraName } from "@/lib/content.ru";
import { heroName } from "@/lib/heroes.ru";

const TXT = {
  ru: {
    overline: "Что дальше",
    lowHint: "Сначала повтори карточки, потом попробуй снова",
    eraCards: "Карточки этой эпохи",
    allCards: "Карточки фактов",
    heroCards: (name: string) => `Карточки: ${name}`,
    retry: "Ещё раз (тренировка)",
    talk: "Поговорить с предком",
    otherLevel: "Другой уровень",
    otherEra: "Другая эпоха",
    groupAria: "Что делать после теста",
  },
  en: {
    overline: "What next",
    lowHint: "First review the cards, then try again",
    eraCards: "Cards of this era",
    allCards: "Fact cards",
    heroCards: (name: string) => `Cards: ${name}`,
    retry: "Again (practice)",
    talk: "Talk to the ancestor",
    otherLevel: "Another level",
    otherEra: "Another era",
    groupAria: "What to do after the quiz",
  },
  uz: {
    overline: "Keyingi qadam",
    lowHint: "Avval kartochkalar bilan takrorla, keyin yana urin",
    eraCards: "Shu davr kartochkalari",
    allCards: "Fakt kartochkalari",
    heroCards: (name: string) => `${name} kartochkalari`,
    retry: "Qayta urinish (mashq)",
    talk: "Ajdod bilan gaplash",
    otherLevel: "Boshqa daraja",
    otherEra: "Boshqa davr",
    groupAria: "Testdan keyin nima qilish mumkin",
  },
};

/** Natija shu ulushdan past bo'lsa — avval kartochkalarni takrorlash tavsiya etiladi. */
export const LOW_SCORE_RATIO = 0.6;

/** Natija past-yo'qligi. Savol yo'q bo'lsa (total = 0) — past emas. */
export function isLowScore(score: number, total: number): boolean {
  return total > 0 && score / total < LOW_SCORE_RATIO;
}

/** «Shu davr / shu ajdod kartochkalari» havolasi: ajdod bo'lsa — ajdod, aks holda davr. */
export function cardsHref(eraCode?: string | null, heroSlug?: string | null): string {
  if (heroSlug) return `/kutubxona?ajdod=${encodeURIComponent(heroSlug)}`;
  if (eraCode) return `/kutubxona?davr=${encodeURIComponent(eraCode)}`;
  return "/kutubxona";
}

/** «Ajdod bilan gaplash» havolasi: ajdod bo'lsa — uning sahifasi, aks holda davr bo'yicha zal. */
export function heroHref(eraCode?: string | null, heroSlug?: string | null): string {
  if (heroSlug) return `/qahramonlar/${encodeURIComponent(heroSlug)}`;
  if (eraCode) return `/qahramonlar?davr=${encodeURIComponent(eraCode)}`;
  return "/qahramonlar";
}

type Props = {
  score: number;
  total: number;
  eraCode?: string | null;
  eraNameUz?: string | null;
  eraNameRu?: string | null;
  heroSlug?: string | null;
  heroNameUz?: string | null;
  heroNameRu?: string | null;
  /** Berilmasa, «Qayta urinish» tugmasi chiqmaydi. */
  onRetry?: () => void;
  /** Berilsa, «Boshqa daraja» tugmasi chiqadi (faqat davr sinovida). */
  onChangeLevel?: () => void;
  /** «Boshqa davr» havolasi qayerga olib boradi. */
  otherHref?: string;
  /**
   * Berilsa, «Boshqa davr» havola emas, tugma bo'ladi. Kerak bo'lgan joy:
   * sahifa o'zi `otherHref` da turibdi (/testlar) — Next xuddi shu manzilga
   * o'tishda holatni tozalamaydi, tanlovni ota-komponent o'zi tiklashi kerak.
   */
  onOtherEra?: () => void;
  /**
   * Berilsa, «Ajdod bilan gaplash» havola emas, tugma bo'ladi. Kerak bo'lgan
   * joy: bola allaqachon shu ajdodning sahifasida — havola uni o'sha manzilga
   * «olib borar» edi va hech narsa o'zgarmasdi; ota-komponent chatga o'tkazadi.
   */
  onTalk?: () => void;
  /** Pastga qo'shiladigan blok — keyinroq tavsiya kartochkalari (B07). */
  children?: ReactNode;
};

/**
 * Test natijasi ostidagi «keyingi qadam» bloki (QuizRunner va FilmQuiz uchun).
 * Natija past (< 60%) bo'lsa — avval kartochkalarni takrorlash, aks holda
 * qayta urinish asosiy tugma bo'ladi. Serverga tegmaydi: faqat havolalar va
 * ota-komponent bergan `onRetry` / `onChangeLevel`.
 */
export default function QuizNextSteps({
  score,
  total,
  eraCode,
  eraNameUz,
  eraNameRu,
  heroSlug,
  heroNameUz,
  heroNameRu,
  onRetry,
  onChangeLevel,
  otherHref = "/testlar",
  onOtherEra,
  onTalk,
  children,
}: Props) {
  const t = useT(TXT);
  const { lang } = useLang();
  const low = isLowScore(score, total);

  // Ajdod nomi bo'lsa — «<Ism> kartochkalari», aks holda umumiy yozuv
  const subject = heroSlug
    ? heroNameUz
      ? heroName({ nameUz: heroNameUz, nameRu: heroNameRu }, lang)
      : null
    : null;
  const eraLabel = eraNameUz ? eraName({ nameUz: eraNameUz, nameRu: eraNameRu }, lang) : null;
  const cardsLabel = subject
    ? t.heroCards(subject)
    : heroSlug
      ? t.allCards
      : eraCode
        ? t.eraCards
        : t.allCards;

  /* Birinchi tugma — oltin (zar). Past natijada bu kartochkalar; yaxshida —
     qayta urinish, u bo'lmasa kartochkalar. */
  const cardsAccent = low || !onRetry ? "zar" : "steel";

  return (
    <Panel tone="hollow" className="p-5 sm:p-6">
      <section aria-label={t.groupAria} className="space-y-4">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
          {t.overline}
          {eraLabel && !heroSlug ? <span className="text-dust"> · {eraLabel}</span> : null}
        </p>

        {low && <p className="font-quote italic text-parchment">{t.lowHint}</p>}

        <div className="flex flex-wrap gap-3">
          {!low && onRetry && (
            <Button variant="zar" size="sm" className="min-h-[44px]" onClick={onRetry}>
              {t.retry}
            </Button>
          )}
          <ButtonLink
            href={cardsHref(eraCode, heroSlug)}
            variant={cardsAccent}
            size="sm"
            className="min-h-[44px]"
          >
            {cardsLabel}
          </ButtonLink>
          {low && onRetry && (
            <Button variant="steel" size="sm" className="min-h-[44px]" onClick={onRetry}>
              {t.retry}
            </Button>
          )}
          {onTalk ? (
            <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={onTalk}>
              {t.talk}
            </Button>
          ) : (
            <ButtonLink
              href={heroHref(eraCode, heroSlug)}
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
            >
              {t.talk}
            </ButtonLink>
          )}
          {onChangeLevel && (
            <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={onChangeLevel}>
              {t.otherLevel}
            </Button>
          )}
          {onOtherEra ? (
            <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={onOtherEra}>
              {t.otherEra}
            </Button>
          ) : (
            <ButtonLink href={otherHref} variant="ghost" size="sm" className="min-h-[44px]">
              {t.otherEra}
            </ButtonLink>
          )}
        </div>

        {children}
      </section>
    </Panel>
  );
}
