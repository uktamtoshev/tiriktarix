"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnswerReview, SubmitResult, api, getClientId } from "@/lib/api";
import { useBackdropEra } from "@/lib/backdrop";
import { useLite } from "@/lib/lite";
import { useLang, useT, type Lang } from "@/lib/lang";
import { optionOrders } from "@/lib/quiz";
import HeroMedallion from "@/components/ui/HeroMedallion";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import { byLang } from "@/lib/pickText";
import { quizQuestion } from "@/lib/content.ru";

/**
 * «Birinchi sandiq» uchun 3 savollik kirish sinovi (B34).
 *
 * Taymer yo'q; har savolda ajdod portreti va 4 ta katta tugma. Javob tanlanishi bilan
 * `POST /api/quiz/check` darhol to'g'ri/noto'g'rini aytadi (XP yozmaydi); XP va yozuv —
 * uchinchi savoldan keyin bitta `POST /api/quiz/submit` (scope "starter") bilan.
 * Serverga DOIM asl indeks ketadi, tartibni aralashtirish faqat ekranda (lib/quiz.ts).
 */

/** GET /api/quiz/starter elementi: savol + ajdod (rasm uchun). To'g'ri javob yo'q. */
export type StarterQuestion = {
  id: number;
  questionUz: string;
  options: string[];
  questionRu: string | null;
  optionsRu: string[] | null;
  questionEn?: string | null;
  optionsEn?: string[] | null;
  heroNameEn?: string | null;
  heroSlug: string | null;
  heroNameUz: string | null;
  heroNameRu: string | null;
  portraitUrl: string | null;
  portraitEmoji: string | null;
  /** Fon uchun davr kodi. */
  eraCode: string | null;
};

const TXT = {
  ru: {
    loading: "Готовим вопросы…",
    loadFailed: "Не удалось загрузить вопросы. Проверь связь.",
    retry: "Ещё раз",
    progress: (n: number, total: number) => `Вопрос ${n} из ${total}`,
    next: "Дальше →",
    last: "Открыть сундук →",
    right: "Верно!",
    wrong: "Не совсем.",
    answerWas: (text: string) => `Ответ: ${text}`,
    sending: "Отправляется…",
    sendFailed: "Не удалось отправить ответы — похоже, пропала связь. Они сохранены.",
    sendRetry: "Отправить ещё раз",
    optionsAria: "Варианты ответа",
  },
  en: {
    loading: "Preparing the questions…",
    loadFailed: "Could not load the questions. Check your connection.",
    retry: "Again",
    progress: (n: number, total: number) => `Question ${n} of ${total}`,
    next: "Next →",
    last: "Open the chest →",
    right: "Correct!",
    wrong: "Not quite.",
    answerWas: (text: string) => `Answer: ${text}`,
    sending: "Sending…",
    sendFailed: "Could not send the answers — the connection seems lost. They are saved.",
    sendRetry: "Send again",
    optionsAria: "Answer options",
  },
  uz: {
    loading: "Savollar tayyorlanmoqda…",
    loadFailed: "Savollarni yuklab bo'lmadi. Aloqani tekshir.",
    retry: "Qayta urinish",
    progress: (n: number, total: number) => `${n}-savol, jami ${total} ta`,
    next: "Keyingi →",
    last: "Sandiqni och →",
    right: "To'g'ri!",
    wrong: "Unchalik emas.",
    answerWas: (text: string) => `Javob: ${text}`,
    sending: "Yuborilmoqda…",
    sendFailed: "Javoblarni yuborib bo'lmadi — aloqa uzilgan ko'rinadi. Ular saqlangan.",
    sendRetry: "Qayta yuborish",
    optionsAria: "Javob variantlari",
  },
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function StarterQuiz({
  grade,
  onFinished,
}: {
  /** Sinf (7–9 bo'lsa shu sinfning birinchi davri); noma'lum bo'lsa — eng birinchi davr. */
  grade: number | null;
  onFinished: (result: SubmitResult) => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const [questions, setQuestions] = useState<StarterQuestion[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  /** Har savol uchun tanlangan ASL indeks (null — hali javob yo'q). */
  const [picked, setPicked] = useState<(number | null)[]>([]);
  const [reviews, setReviews] = useState<(AnswerReview | null)[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const sentRef = useRef(false);
  const lite = useLite();
  const topRef = useRef<HTMLDivElement>(null);
  const firstIndex = useRef(true);

  // Keyingi savolga o'tganda uning boshi ko'rinsin: tugma pastda turadi, telefonda sahifa pastda qolardi
  useEffect(() => {
    if (firstIndex.current) {
      firstIndex.current = false;
      return;
    }
    topRef.current?.scrollIntoView?.({ block: "start", behavior: lite ? "auto" : "smooth" });
  }, [index, lite]);

  useEffect(() => {
    let live = true;
    api<StarterQuestion[]>(`/api/quiz/starter${grade ? `?grade=${grade}` : ""}`)
      .then((list) => {
        if (!live) return;
        setQuestions(list);
        setPicked(list.map(() => null));
        setReviews(list.map(() => null));
        setLoadError(false);
      })
      .catch(() => {
        if (live) setLoadError(true);
      });
    return () => {
      live = false;
    };
  }, [grade, attempt]);

  const orders = useMemo(
    () => (questions ? optionOrders(questions.map((q) => q.options.length)) : []),
    [questions],
  );

  // Fon — savollar davri
  useBackdropEra(questions?.[0]?.eraCode ?? null);

  async function choose(displayIdx: number) {
    if (!questions || picked[index] !== null) return;
    const idx = index;
    const q = questions[idx];
    const original = orders[idx][displayIdx];
    setPicked((p) => p.map((v, i) => (i === idx ? original : v)));
    try {
      const review = await api<AnswerReview>("/api/quiz/check", {
        method: "POST",
        body: JSON.stringify({ questionId: q.id, chosenIndex: original }),
      });
      if (review) setReviews((r) => r.map((v, i) => (i === idx ? review : v)));
    } catch {
      // aloqa uzildi: tahlilsiz davom etiladi, javob baribir yakunda yuboriladi
    }
  }

  async function send() {
    if (!questions || sentRef.current) return;
    sentRef.current = true;
    setSending(true);
    setSendError(false);
    try {
      const result = await api<SubmitResult>("/api/quiz/submit", {
        method: "POST",
        body: JSON.stringify({
          clientId: getClientId(),
          scope: "starter",
          difficulty: "EASY",
          answers: questions.map((q, i) => ({
            questionId: q.id,
            chosenIndex: picked[i] ?? -1,
            hintUsed: false,
          })),
        }),
      });
      window.dispatchEvent(new Event("tirik-xp"));
      onFinished(result);
    } catch {
      sentRef.current = false;
      setSendError(true);
    } finally {
      setSending(false);
    }
  }

  function next() {
    if (!questions) return;
    if (index + 1 < questions.length) setIndex(index + 1);
    else void send();
  }

  if (loadError) {
    return (
      <Panel tone="hollow" className="space-y-4 p-6 text-center">
        <p className="text-sm text-[#e8a99f]">{t.loadFailed}</p>
        <Button variant="steel" size="xl" onClick={() => setAttempt((n) => n + 1)}>
          {t.retry}
        </Button>
      </Panel>
    );
  }
  if (!questions) {
    return (
      <p role="status" className="py-10 text-center text-sm text-dust">
        {t.loading}
      </p>
    );
  }

  const q = questions[index];
  const order = orders[index] ?? [];
  const shownQ = quizQuestion(q, lang);
  const questionText = shownQ.question;
  const optionTexts = shownQ.options;
  const heroName = byLang(lang, q.heroNameUz ?? "", q.heroNameRu, q.heroNameEn);
  const chosenOriginal = picked[index];
  const review = reviews[index];
  const answered = chosenOriginal !== null;
  const isLast = index + 1 === questions.length;

  return (
    <div className="space-y-5">
      {/* Progress — nuqtalar (matn minimal) */}
      <div
        ref={topRef}
        role="img"
        aria-label={t.progress(index + 1, questions.length)}
        className="flex scroll-mt-20 items-center justify-center gap-2"
      >
        {questions.map((item, i) => (
          <span
            key={item.id}
            aria-hidden
            className={`h-2.5 rounded-full transition-all ${
              i === index ? "w-8 bg-zar" : i < index ? "w-2.5 bg-zar/70" : "w-2.5 bg-steel-2"
            }`}
          />
        ))}
      </div>

      <Panel corners girih className="space-y-5 p-5 sm:p-7">
        {(q.portraitUrl || q.portraitEmoji || heroName) && (
          <div className="flex flex-col items-center gap-2">
            <HeroMedallion
              emoji={q.portraitEmoji ?? "📜"}
              portraitUrl={q.portraitUrl}
              alt={heroName}
              size="md"
            />
            {heroName && (
              <p className="font-display text-[11px] font-semibold uppercase tracking-[0.22em] text-zar/90">
                {heroName}
              </p>
            )}
          </div>
        )}

        <h2 className="text-center font-quote text-xl leading-snug text-parchment sm:text-2xl">{questionText}</h2>

        <ul aria-label={t.optionsAria} className="grid gap-3">
          {order.map((original, displayIdx) => {
            const isChosen = chosenOriginal === original;
            const isCorrect = review ? original === review.correctIndex : false;
            // Tahlil kelgunicha tanlangani neytral; kelgach — yashil/qizil
            let tone = "border-zar/25 bg-steel/60 hover:border-zar/60";
            if (answered && review) {
              if (isCorrect) tone = "border-feruza/80 bg-feruza/15 text-feruza-bright";
              else if (isChosen) tone = "border-qon/80 bg-qon/20 text-[#f1b9b0]";
              else tone = "border-steel-2 bg-steel/40 opacity-70";
            } else if (isChosen) {
              tone = "border-zar/80 bg-zar/15";
            }
            return (
              <li key={original}>
                <button
                  type="button"
                  disabled={answered}
                  aria-pressed={isChosen}
                  onClick={() => void choose(displayIdx)}
                  data-state={answered && review ? (isCorrect ? "correct" : isChosen ? "wrong" : "idle") : "idle"}
                  className={`flex min-h-[56px] w-full items-center gap-3 rounded-md border px-4 py-3 text-left text-base text-parchment transition-colors disabled:cursor-default ${tone}`}
                >
                  <span
                    aria-hidden
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-zar/40 font-display text-xs font-bold text-zar"
                  >
                    {LETTERS[displayIdx]}
                  </span>
                  <span className="min-w-0 flex-1">{optionTexts[original]}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Bir qatorli izoh: to'g'ri/noto'g'ri va (kerak bo'lsa) to'g'ri javob */}
        {answered && review && (
          <p role="status" className={`text-center text-sm ${review.correct ? "text-feruza-bright" : "text-[#f1b9b0]"}`}>
            <strong>{review.correct ? t.right : t.wrong}</strong>
            {!review.correct && <> {t.answerWas(optionTexts[review.correctIndex] ?? "")}</>}
            {review.correct && explanationOf(review, lang) ? <> {explanationOf(review, lang)}</> : null}
          </p>
        )}

        {sendError && (
          <p role="alert" className="text-center text-sm text-[#e8a99f]">
            {t.sendFailed}
          </p>
        )}

        <div className="flex justify-center">
          <Button variant="zar" size="xl" disabled={!answered || sending} onClick={next} className="w-full sm:w-auto">
            {sending ? t.sending : sendError ? t.sendRetry : isLast ? t.last : t.next}
          </Button>
        </div>
      </Panel>
    </div>
  );
}

/** Izoh bir qatorda: ruscha bo'lsa ruscha, bo'sh bo'lsa fakt kartochkasi matni. */
function explanationOf(review: AnswerReview, lang: Lang): string {
  const text =
    (lang === "ru" ? review.explanationRu || review.factRu : lang === "en" ? review.explanationEn || review.factEn : null) || review.explanationUz || review.factUz || "";
  return text.length > 140 ? `${text.slice(0, 137)}…` : text;
}
