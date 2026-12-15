"use client";

import Link from "next/link";
import type { AnswerReview } from "@/lib/api";
import { Lang, useT } from "@/lib/lang";
import { quizExplanation } from "@/lib/content.ru";
import { byLang } from "@/lib/pickText";

const TXT = {
  ru: {
    correct: "Верно! ✔",
    wrong: "Неверно…",
    correctAnswer: "Правильный ответ:",
    readCard: "Читать карточку",
    askHero: "Спросить предка",
    hintBadge: "с подсказкой",
  },
  en: {
    correct: "Correct! ✔",
    wrong: "Wrong…",
    correctAnswer: "Correct answer:",
    readCard: "Read the card",
    askHero: "Ask the ancestor",
    hintBadge: "with a hint",
  },
  uz: {
    correct: "To'g'ri! ✔",
    wrong: "Noto'g'ri…",
    correctAnswer: "To'g'ri javob:",
    readCard: "Kartani o'qish",
    askHero: "Ajdoddan so'rash",
    hintBadge: "maslahat bilan",
  },
  uk: {
    correct: "Правильно! ✔",
    wrong: "Неправильно…",
    correctAnswer: "Правильна відповідь:",
    readCard: "Читати картку",
    askHero: "Запитати предка",
    hintBadge: "з підказкою",
  },
};

/** Havola uslubi — `FactLinkSteel` bilan bir xil (qorong'i sirt ustida). */
const LINK_CLASS =
  "group/link inline-flex min-h-[44px] items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90 transition-colors hover:text-zar-bright focus-visible:text-zar-bright focus-visible:outline-none";

function Arrow() {
  return (
    <span
      aria-hidden
      className="text-base leading-none transition-transform duration-300 ease-tt group-hover/link:translate-x-1"
    >
      →
    </span>
  );
}

/**
 * Savolga javobdan so'ng darhol chiqadigan tahlil (B22): yashil/qizil ramka,
 * to'g'ri javob, izoh va ikkita havola. `FilmQuiz` va `QuizRunner` umumiy
 * foydalanadi — avval bu belgilash FilmQuiz ichida edi.
 *
 * <p>Izoh bo'sh bo'lsa fakt kartochkasi matni zaxira bo'lib ko'rsatiladi.
 * «Kartani o'qish» faqat `factCardId` bo'lsa, «Ajdoddan so'rash» faqat
 * `heroSlug` bo'lsa chiqadi. Ajdod sahifasining o'zida (`onAskHero` berilgan)
 * havola o'rniga tugma: sahifa qayta yuklanmasin, savol suhbat maydoniga tushsin.
 */
export default function QuestionFeedback({
  review,
  shownOptions,
  lang,
  question,
  onAskHero,
}: {
  review: AnswerReview;
  /** Savolning tanlangan tildagi variantlari, ASL indeks tartibida. */
  shownOptions: string[];
  lang: Lang;
  /** Savol matni (tanlangan tilda): «Ajdoddan so'rash» uni suhbat maydoniga qo'yadi. */
  question?: string;
  onAskHero?: (question: string) => void;
}) {
  const t = useT(TXT);
  const explanation =
    quizExplanation(review, lang) ||
    byLang(lang, review.factUz ?? "", review.factRu, review.factEn) ||
    null;
  const askText = question ?? "";

  return (
    <div
      role="status"
      className={`tt-reveal rounded-md border p-4 text-sm ${
        review.correct ? "border-feruza/45 bg-feruza/10" : "border-qon/50 bg-qon/10"
      }`}
    >
      <p className="flex flex-wrap items-center gap-2 font-semibold text-marble">
        {review.correct ? t.correct : t.wrong}
        {review.hintUsed && (
          <span className="rounded-sm border border-steel-2 bg-steel/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-dust">
            {t.hintBadge}
          </span>
        )}
      </p>
      {!review.correct && shownOptions[review.correctIndex] !== undefined && (
        <p className="mt-1.5 text-dust">
          {t.correctAnswer} <b className="text-parchment">{shownOptions[review.correctIndex]}</b>
        </p>
      )}
      {explanation && (
        <p className="mt-1.5 italic leading-relaxed text-dust/85">{explanation}</p>
      )}
      {(review.factCardId || review.heroSlug) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-6">
          {review.factCardId ? (
            <Link href={`/kutubxona?karta=${review.factCardId}`} className={LINK_CLASS}>
              {t.readCard}
              <Arrow />
            </Link>
          ) : null}
          {review.heroSlug ? (
            onAskHero ? (
              <button type="button" onClick={() => onAskHero(askText)} className={LINK_CLASS}>
                {t.askHero}
                <Arrow />
              </button>
            ) : (
              <Link
                href={`/qahramonlar/${review.heroSlug}${
                  askText ? `?savol=${encodeURIComponent(askText)}` : ""
                }`}
                className={LINK_CLASS}
              >
                {t.askHero}
                <Arrow />
              </Link>
            )
          ) : null}
        </div>
      )}
    </div>
  );
}
