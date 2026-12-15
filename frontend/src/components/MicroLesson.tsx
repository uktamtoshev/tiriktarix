"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AnswerReview,
  Lesson,
  SubmitResult,
  api,
  fetchNextLesson,
  getClientId,
  tellMascot,
} from "@/lib/api";
import { optionOrders } from "@/lib/quiz";
import { factCard, quizExplanation, quizQuestion } from "@/lib/content.ru";
import { Lang, useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import { Star } from "@/components/ui/Ornament";
import { useHtmlFlag } from "@/lib/useHtmlFlag";
import { byLang } from "@/lib/pickText";

const TXT = {
  uz: {
    lessonOf: (i: number, n: number) => `Mikro-dars ${i} / ${n}`,
    minutes: "~3 daqiqa",
    done: "Hamma darslar o'tildi — takrorlash",
    cardOf: (i: number, n: number) => `Karta ${i} / ${n}`,
    questionOf: (i: number, n: number) => `Savol ${i} / ${n}`,
    source: "Manba:",
    nextCard: "Keyingi karta →",
    toQuestions: "Savollarga o'tish →",
    next: "Keyingi →",
    finish: "Yakunlash",
    submitting: "Yuborilmoqda…",
    correct: "To'g'ri! ✔",
    wrong: "Noto'g'ri…",
    correctAnswer: "To'g'ri javob:",
    checkFailed: "Javobni tekshirib bo'lmadi. Aloqani tekshirib, yana bos.",
    submitFailed: "Natijani yuborib bo'lmadi. Aloqani tekshirib, yana bos.",
    loadFailed: "Keyingi darsni yuklab bo'lmadi. Yana urinib ko'r.",
    resultTitle: "Dars yakuni",
    great: "Ajoyib! Dars puxta o'zlashtirildi.",
    good: "Yaxshi! Yana bir dars — yana bir qadam.",
    tryAgain: "Hechqisi yo'q — kartalarni qayta o'qib, yana urinib ko'r.",
    practiceMode: "Mashq rejimi — XP birinchi urinishda beriladi",
    unlockedTitle: "Yangi jihoz ochildi",
    equipInArmoury: "Qurolxonada kiyish →",
    nextLesson: "Keyingi dars →",
    loading: "Yuklanmoqda…",
    backEra: "Davrga qaytish",
    backHero: "Ajdodga qaytish",
    progress: "Dars bosqichlari",
    celebrate: (xp: number) => `Dars tugadi! +${xp} XP`,
    happyMsg: "Yaxshi dars bo'ldi!",
  },
  ru: {
    lessonOf: (i: number, n: number) => `Микро-урок ${i} / ${n}`,
    minutes: "~3 минуты",
    done: "Все уроки пройдены — повторение",
    cardOf: (i: number, n: number) => `Карточка ${i} / ${n}`,
    questionOf: (i: number, n: number) => `Вопрос ${i} / ${n}`,
    source: "Источник:",
    nextCard: "Следующая карточка →",
    toQuestions: "К вопросам →",
    next: "Далее →",
    finish: "Завершить",
    submitting: "Отправляется…",
    correct: "Верно! ✔",
    wrong: "Неверно…",
    correctAnswer: "Правильный ответ:",
    checkFailed: "Не удалось проверить ответ. Проверь связь и нажми ещё раз.",
    submitFailed: "Не удалось отправить результат. Проверь связь и нажми ещё раз.",
    loadFailed: "Не удалось загрузить следующий урок. Попробуй ещё раз.",
    resultTitle: "Итог урока",
    great: "Отлично! Урок усвоен на совесть.",
    good: "Хорошо! Ещё один урок — ещё один шаг.",
    tryAgain: "Ничего страшного — перечитай карточки и попробуй ещё раз.",
    practiceMode: "Режим тренировки — XP даётся с первой попытки",
    unlockedTitle: "Открыто новое снаряжение",
    equipInArmoury: "Надеть в Оружейной →",
    nextLesson: "Следующий урок →",
    loading: "Загрузка…",
    backEra: "К эпохе",
    backHero: "К предку",
    progress: "Этапы урока",
    celebrate: (xp: number) => `Урок пройден! +${xp} XP`,
    happyMsg: "Хороший урок!",
  },
  en: {
    lessonOf: (i: number, n: number) => `Micro-lesson ${i} / ${n}`,
    minutes: "~3 minutes",
    done: "All lessons completed — review",
    cardOf: (i: number, n: number) => `Card ${i} / ${n}`,
    questionOf: (i: number, n: number) => `Question ${i} / ${n}`,
    source: "Source:",
    nextCard: "Next card →",
    toQuestions: "To the questions →",
    next: "Next →",
    finish: "Finish",
    submitting: "Sending…",
    correct: "Correct! ✔",
    wrong: "Wrong…",
    correctAnswer: "Correct answer:",
    checkFailed: "Could not check the answer. Check your connection and tap again.",
    submitFailed: "Could not send the result. Check your connection and tap again.",
    loadFailed: "Could not load the next lesson. Try again.",
    resultTitle: "Lesson result",
    great: "Excellent! You learned the lesson well.",
    good: "Good! One more lesson — one more step.",
    tryAgain: "No worries — reread the cards and try again.",
    practiceMode: "Practice mode — XP is awarded on the first attempt",
    unlockedTitle: "New gear unlocked",
    equipInArmoury: "Equip in the Armoury →",
    nextLesson: "Next lesson →",
    loading: "Loading…",
    backEra: "Back to the era",
    backHero: "Back to the ancestor",
    progress: "Lesson steps",
    celebrate: (xp: number) => `Lesson complete! +${xp} XP`,
    happyMsg: "A good lesson!",
  },
};

/** Konfetti bezak: engil rejimda va «harakatni kamaytir» da yo'q. */
function reducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** «era:temuriylar» → ["era", "temuriylar"]; boshqa shakl — null. */
function splitTopic(topic: string): ["era" | "hero", string] | null {
  const i = topic.indexOf(":");
  if (i <= 0) return null;
  const kind = topic.slice(0, i);
  const key = topic.slice(i + 1);
  return (kind === "era" || kind === "hero") && key ? [kind, key] : null;
}

type Answer = { questionId: number; chosenIndex: number; hintUsed: false };

/**
 * Mikro-dars — «5 karta -> 3 savol -> +XP», bir o'tirishda ~3 daqiqa.
 *
 * Zanjir: kartalar (bittadan o'qiladi) -> savollar (har biri /api/quiz/check bilan
 * darhol tekshiriladi, XP siz) -> yakun: hamma javob BIR marta /api/quiz/submit ga
 * ketadi (scope = lesson.scope). XP va hisob faqat serverda; takroriy darsda
 * server XP bermaydi (firstAttempt=false). Variantlar ekranda aralash, serverga
 * asl indeks yuboriladi (lib/quiz).
 */
export default function MicroLesson({ lesson, backHref }: { lesson: Lesson; backHref: string }) {
  const t = useT(TXT);
  useHtmlFlag("data-focus");
  const [current, setCurrent] = useState(lesson);
  const [round, setRound] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const loadNext = async () => {
    const parts = splitTopic(current.topic);
    if (!parts || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const next = await fetchNextLesson(parts[0], parts[1]);
      setCurrent(next);
      setRound((r) => r + 1);
      window.scrollTo?.({ top: 0 });
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LessonRun
      key={round}
      lesson={current}
      backHref={backHref}
      onNext={loadNext}
      nextLoading={loading}
      nextFailed={failed}
      failedText={t.loadFailed}
    />
  );
}

function LessonRun({
  lesson,
  backHref,
  onNext,
  nextLoading,
  nextFailed,
  failedText,
}: {
  lesson: Lesson;
  backHref: string;
  onNext: () => void;
  nextLoading: boolean;
  nextFailed: boolean;
  failedText: string;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const { cards, questions } = lesson;
  const steps = cards.length + questions.length;

  const [step, setStep] = useState(0);
  const [order] = useState<number[][]>(() => optionOrders(questions.map((q) => q.options.length)));
  const [chosen, setChosen] = useState<(number | null)[]>(() => questions.map(() => null));
  const [reviews, setReviews] = useState<(AnswerReview | null)[]>(() => questions.map(() => null));
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<"check" | "submit" | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  /** Ikki marta bosish ikkita submit yubormasin. */
  const submitted = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  // Bosqich almashganda ekran o'qish dasturi va klaviatura yangi mazmunga o'tadi
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const el = stage.current;
    el?.focus({ preventScroll: true });
    // «Yakunlash»/«Keyingi» sahifa pastida bosiladi: yangi bosqich tepasi yopishqoq sarlavha
    // ostida yoki ekrandan yuqorida qolib ketmasin (telefonda natija ballsiz ko'rinardi)
    if (el && el.getBoundingClientRect().top < 72) {
      el.scrollIntoView?.({ block: "start" });
    }
  }, [step, result]);

  const isCard = step < cards.length;
  const qIndex = step - cards.length;
  const onLastCard = step === cards.length - 1;
  const onLastQuestion = qIndex === questions.length - 1;
  const topicKind = lesson.topic.startsWith("hero:") ? "hero" : "era";

  const title = lesson.cycleDone
    ? t.done
    : `${t.lessonOf(lesson.index + 1, lesson.total)} · ${t.minutes}`;

  const pick = async (originalIndex: number) => {
    if (checking || reviews[qIndex]) return;
    setChecking(true);
    setError(null);
    try {
      const review = await api<AnswerReview>("/api/quiz/check", {
        method: "POST",
        body: JSON.stringify({ questionId: questions[qIndex].id, chosenIndex: originalIndex }),
      });
      setChosen((prev) => prev.map((c, i) => (i === qIndex ? originalIndex : c)));
      setReviews((prev) => prev.map((r, i) => (i === qIndex ? review : r)));
    } catch {
      setError("check");
    } finally {
      setChecking(false);
    }
  };

  const celebrate = async (res: SubmitResult) => {
    const high = res.total > 0 && res.score * 5 >= res.total * 4;
    if (res.xpEarned > 0) tellMascot("celebrate", t.celebrate(res.xpEarned));
    else tellMascot(res.score * 2 >= res.total ? "happy" : "sad", res.score * 2 >= res.total ? t.happyMsg : t.tryAgain);
    if ((res.xpEarned > 0 || high) && !lite && !reducedMotion()) {
      try {
        const { default: confetti } = await import("canvas-confetti");
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { x: 0.5, y: 0.65 },
          colors: ["#f3d98b", "#c8a247", "#7a5f1c", "#ede2c8"],
        });
      } catch {
        // konfetti bezak — yuklanmasa ham dars tugagan
      }
    }
  };

  const finish = async () => {
    if (submitted.current || submitting) return;
    submitted.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const answers: Answer[] = questions.map((q, i) => ({
        questionId: q.id,
        chosenIndex: chosen[i] ?? -1,
        hintUsed: false,
      }));
      const res = await api<SubmitResult>("/api/quiz/submit", {
        method: "POST",
        body: JSON.stringify({
          clientId: getClientId(),
          scope: lesson.scope,
          difficulty: "EASY",
          answers,
        }),
      });
      setResult(res);
      // Sarlavhadagi XP sahifani yangilamasdan o'zgaradi (Header shu voqeani tinglaydi)
      window.dispatchEvent(new Event("tirik-xp"));
      void celebrate(res);
    } catch {
      // Yuborilmadi — qayta urinish mumkin bo'lsin
      submitted.current = false;
      setError("submit");
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- Yakun ---------- */
  if (result) {
    const message =
      result.total > 0 && result.score * 5 >= result.total * 4
        ? t.great
        : result.score * 2 >= result.total
          ? t.good
          : t.tryAgain;
    return (
      <div className="space-y-4" data-testid="lesson-result">
        <div ref={stage} tabIndex={-1} className="scroll-mt-24 outline-none" aria-live="polite">
          {result.newlyUnlocked?.length > 0 && (
            <Panel corners className={`${lite ? "" : "tt-ember"} mb-4 border-zar/60 p-5 text-center`}>
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">
                {t.unlockedTitle}
              </p>
              <p className="tt-gold-text mt-2 font-display text-xl font-bold uppercase">
                {result.newlyUnlocked
                  .map((u) => byLang(lang, u.nameUz, u.nameRu, u.nameEn))
                  .join(" · ")}
              </p>
              <Link
                href="/qurolxona"
                className="mt-3 inline-flex min-h-[44px] items-center font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar transition-colors hover:text-zar-bright"
              >
                {t.equipInArmoury}
              </Link>
            </Panel>
          )}

          <Panel corners girih className={`${lite ? "" : "tt-rise"} p-7 text-center`}>
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
              {t.resultTitle}
            </p>
            <p className="tt-gold-text mt-3 font-display text-5xl font-bold">
              {result.score}
              <span className="text-2xl text-zar/75"> / {result.total}</span>
            </p>
            <p className="mt-3 font-quote text-lg italic text-parchment">{message}</p>
            {result.xpEarned > 0 && (
              <p
                data-testid="lesson-xp"
                className={`${lite ? "" : "tt-ember"} mt-5 inline-flex items-center gap-2 rounded-sm border border-zar/50 bg-zar/12 px-5 py-2 font-display text-sm font-bold uppercase tracking-[0.16em] text-zar-bright`}
              >
                <Star className="h-3.5 w-3.5" />+{result.xpEarned} XP
              </p>
            )}
            {result.xpEarned === 0 && !result.firstAttempt && (
              <p className="mt-5 inline-block rounded-sm border border-steel-2 bg-steel/60 px-4 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-dust">
                {t.practiceMode}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button variant="zar" size="md" className="min-h-[44px]" disabled={nextLoading} onClick={onNext}>
                {nextLoading ? t.loading : t.nextLesson}
              </Button>
              <ButtonLink href={backHref} variant="steel" size="md" className="min-h-[44px]">
                {topicKind === "hero" ? t.backHero : t.backEra}
              </ButtonLink>
            </div>
            {nextFailed && (
              <p role="alert" className="mt-4 text-sm text-[#e8a99f]">
                {failedText}
              </p>
            )}
          </Panel>
        </div>
      </div>
    );
  }

  /* ---------- Karta / savol ---------- */
  const dotClass = (i: number) => {
    if (i === step) return "w-7 bg-zar";
    if (i < cards.length) return i < step ? "w-2.5 bg-zar/60" : "w-2.5 bg-steel-2";
    const r = reviews[i - cards.length];
    return r ? (r.correct ? "w-2.5 bg-feruza/70" : "w-2.5 bg-qon/70") : "w-2.5 bg-steel-2";
  };

  return (
    <div className="space-y-4">
      <p className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">
        {title}
      </p>

      <div
        role="img"
        aria-label={`${t.progress}: ${step + 1} / ${steps}`}
        className="flex items-center gap-1.5"
      >
        {Array.from({ length: steps }, (_, i) => (
          <span
            key={i}
            className={`h-1 rounded-full ${lite ? "" : "transition-all duration-300"} ${dotClass(i)}`}
          />
        ))}
      </div>

      <div
        ref={stage}
        tabIndex={-1}
        aria-live="polite"
        key={step}
        className={`scroll-mt-24 space-y-4 outline-none ${lite ? "" : "tt-reveal"}`}
      >
        {isCard ? (
          <CardStep
            card={cards[step]}
            label={t.cardOf(step + 1, cards.length)}
            sourceLabel={t.source}
            lang={lang}
          />
        ) : (
          <QuestionStep
            question={questions[qIndex]}
            order={order[qIndex]}
            chosen={chosen[qIndex]}
            review={reviews[qIndex]}
            disabled={checking}
            label={t.questionOf(qIndex + 1, questions.length)}
            onPick={pick}
            lang={lang}
            lite={lite}
            texts={t}
          />
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-[#e8a99f]">
          {error === "check" ? t.checkFailed : t.submitFailed}
        </p>
      )}

      {/* M8.7: telefonda «keyingi» tugmasi pastda yopishadi (QuizRunner kabi);
          tugma yo'q paytda bo'sh ramka ko'rinmasin */}
      <div
        className={`flex items-center justify-end ${
          isCard || reviews[qIndex]
            ? "max-md:sticky max-md:bottom-[calc(var(--bottom-nav,0px)+0.5rem)] max-md:z-20 max-md:rounded-md max-md:border max-md:border-zar/25 max-md:bg-obsidian/95 max-md:p-2 max-md:shadow-[0_-10px_30px_-12px_rgba(0,0,0,0.9)] max-md:backdrop-blur-sm"
            : ""
        }`}
      >
        {isCard ? (
          <Button
            variant="zar"
            size="md"
            className="min-h-[44px]"
            onClick={() => setStep((s) => s + 1)}
          >
            {onLastCard ? t.toQuestions : t.nextCard}
          </Button>
        ) : (
          reviews[qIndex] &&
          (onLastQuestion ? (
            <Button variant="zar" size="md" className="min-h-[44px]" disabled={submitting} onClick={finish}>
              {submitting ? t.submitting : t.finish}
            </Button>
          ) : (
            <Button variant="steel" size="md" className="min-h-[44px]" onClick={() => setStep((s) => s + 1)}>
              {t.next}
            </Button>
          ))
        )}
      </div>
    </div>
  );
}

function CardStep({
  card,
  label,
  sourceLabel,
  lang,
}: {
  card: Lesson["cards"][number];
  label: string;
  sourceLabel: string;
  lang: Lang;
}) {
  const shown = factCard(card, lang);
  return (
    <Panel tone="parchment" corners className="p-6 sm:p-8">
      <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-[#7a5f1c]">
        {label}
      </p>
      <h2 className="mt-3 font-display text-xl font-bold leading-snug text-[#3a2f14] sm:text-2xl">{shown.topic}</h2>
      <p className="mt-4 text-base leading-relaxed sm:text-lg">{shown.fact}</p>
      {card.source && (
        <p className="mt-4 text-xs italic opacity-70">
          {sourceLabel} {card.source}
        </p>
      )}
    </Panel>
  );
}

function QuestionStep({
  question,
  order: optionOrder,
  chosen: chosenIndex,
  review,
  disabled,
  label,
  onPick,
  lang,
  lite,
  texts,
}: {
  question: Lesson["questions"][number];
  order: number[];
  chosen: number | null;
  review: AnswerReview | null;
  disabled: boolean;
  label: string;
  onPick: (originalIndex: number) => void;
  lang: Lang;
  lite: boolean;
  texts: (typeof TXT)["uz"];
}) {
  const t = texts;
  const shown = quizQuestion(question, lang);
  const explanation = review ? quizExplanation(review, lang) : null;
  return (
    <>
      <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-dust">
        {label}
      </p>
      <p className="text-base font-semibold leading-relaxed text-marble sm:text-lg">{shown.question}</p>
      <div className="grid gap-2.5" role="group" aria-label={shown.question}>
        {optionOrder.map((originalIndex, displayIndex) => {
          const picked = chosenIndex === originalIndex;
          const showCorrect = !!review && review.correctIndex === originalIndex;
          const showWrong = !!review && picked && !review.correct;
          return (
            <button
              key={originalIndex}
              type="button"
              disabled={!!review || disabled}
              onClick={() => onPick(originalIndex)}
              className={`relative flex min-h-[44px] items-start gap-3 rounded-md border px-4 py-3.5 text-left text-sm ${
                lite ? "" : "transition-colors duration-200 active:scale-[0.985]"
              } ${
                showCorrect
                  ? "border-feruza/60 bg-feruza/12 text-marble"
                  : showWrong
                    ? "border-qon/60 bg-qon/12 text-marble"
                    : picked
                      ? "border-zar/70 bg-zar/12 text-marble"
                      : "border-steel-2 bg-steel/55 text-parchment enabled:hover:border-zar/40 disabled:opacity-70"
              }`}
            >
              <span
                aria-hidden
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-sm border font-display text-[11px] font-bold ${
                  showCorrect
                    ? "border-feruza/60 bg-feruza/15 text-feruza-bright"
                    : showWrong
                      ? "border-qon/60 bg-qon/15 text-[#e8a99f]"
                      : "border-steel-2 bg-obsidian/60 text-dust"
                }`}
              >
                {showCorrect ? "✔" : showWrong ? "✕" : String.fromCharCode(65 + displayIndex)}
              </span>
              <span className="leading-relaxed">{shown.options[originalIndex]}</span>
            </button>
          );
        })}
      </div>

      {review && (
        <div
          data-testid="lesson-feedback"
          className={`${lite ? "" : "tt-reveal"} rounded-md border p-4 text-sm ${
            review.correct ? "border-feruza/45 bg-feruza/10" : "border-qon/50 bg-qon/10"
          }`}
        >
          <p className="font-semibold text-marble">{review.correct ? t.correct : t.wrong}</p>
          {!review.correct && (
            <p className="mt-1.5 text-dust">
              {t.correctAnswer} <b className="text-parchment">{shown.options[review.correctIndex]}</b>
            </p>
          )}
          {explanation && <p className="mt-1.5 italic leading-relaxed text-dust/85">{explanation}</p>}
        </div>
      )}
    </>
  );
}
