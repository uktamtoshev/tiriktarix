"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import ReviewQuiz from "@/components/ReviewQuiz";
import { AssignmentRevealView, fetchAssignmentReveal } from "@/lib/api";
import { quizExplanation, quizQuestion } from "@/lib/content.ru";
import { type Texts, useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { formatDue } from "@/lib/todo";

/**
 * Halol nazorat tahlili (B91): muddat tugagach bola o'z natijasini, to'g'ri javoblarni va
 * izohlarni ko'radi (Codecademy: tahlil oxirida). Muddatgacha server 409 qaytaradi — bu yerda
 * «Javoblar … da ochiladi». Xatolar daftarga RevealScheduler orqali tushadi, shuning uchun
 * «Xatolarni takrorlash» shu savollar bilan ReviewQuiz ni ochadi.
 */
const TXT: Texts<{
  loading: string;
  failed: string;
  retry: string;
  revealTitle: string;
  reviewWrong: string;
  notYet: (date: string) => string;
  noResult: string;
  correctAnswer: string;
  unanswered: string;
  perfect: string;
  region: string;
  srRight: string;
  srWrong: string;
}> = {
  uz: {
    loading: "Natija yuklanmoqda…",
    failed: "Natijani yuklab bo'lmadi. Internetni tekshirib, yana urinib ko'r.",
    retry: "Qayta urinish",
    revealTitle: "Nazorat natijasi",
    reviewWrong: "Xatolarni takrorlash",
    notYet: (date) => (date ? `Javoblar ${date} da ochiladi` : "Javoblar muddat tugagach ochiladi"),
    noResult: "Bu nazoratga javob yuborilmagan",
    correctAnswer: "To'g'ri javob:",
    unanswered: "Javobsiz",
    perfect: "Ajoyib! Barcha javoblar to'g'ri.",
    region: "Nazorat tahlili",
    srRight: "To'g'ri:",
    srWrong: "Noto'g'ri:",
  },
  ru: {
    loading: "Результат загружается…",
    failed: "Не удалось загрузить результат. Проверь интернет и попробуй снова.",
    retry: "Повторить",
    revealTitle: "Результат контрольной",
    reviewWrong: "Повторить ошибки",
    notYet: (date) => (date ? `Ответы откроются ${date}` : "Ответы откроются после срока"),
    noResult: "Ответы на эту контрольную не отправлялись",
    correctAnswer: "Правильный ответ:",
    unanswered: "Без ответа",
    perfect: "Отлично! Все ответы верны.",
    region: "Разбор контрольной",
    srRight: "Верно:",
    srWrong: "Неверно:",
  },
  en: {
    loading: "The result is loading…",
    failed: "Could not load the result. Check your internet and try again.",
    retry: "Retry",
    revealTitle: "Test result",
    reviewWrong: "Review the mistakes",
    notYet: (date) => (date ? `Answers will open on ${date}` : "Answers will open after the deadline"),
    noResult: "No answers were sent for this test",
    correctAnswer: "Correct answer:",
    unanswered: "Unanswered",
    perfect: "Excellent! All answers are correct.",
    region: "Test review",
    srRight: "Correct:",
    srWrong: "Wrong:",
  },
};

type State =
  | { kind: "loading" }
  | { kind: "ready"; data: AssignmentRevealView }
  | { kind: "notYet" }
  | { kind: "none" }
  | { kind: "error" };

export default function AssignmentReveal({ id, dueAt }: { id: number; dueAt?: string | null }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  /** «Xatolarni takrorlash» bosilgan — shu savollar daftardan beriladi. */
  const [practice, setPractice] = useState<number[] | null>(null);

  useEffect(() => {
    let live = true;
    fetchAssignmentReveal(id)
      .then((data) => {
        if (live) setState({ kind: "ready", data });
      })
      .catch((e: Error & { status?: number }) => {
        if (!live) return;
        setState(e.status === 409 ? { kind: "notYet" } : e.status === 404 ? { kind: "none" } : { kind: "error" });
      });
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (practice) {
    return <ReviewQuiz ids={practice} onExit={() => setPractice(null)} />;
  }

  if (state.kind === "loading") {
    return (
      <p className="py-10 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">{t.loading}</p>
    );
  }

  if (state.kind === "notYet" || state.kind === "none") {
    return (
      <Panel tone="hollow" className="p-6 text-center">
        <p role="status" className="text-sm text-parchment">
          {state.kind === "notYet" ? `🔒 ${t.notYet(formatDue(dueAt))}` : t.noResult}
        </p>
      </Panel>
    );
  }

  if (state.kind === "error") {
    return (
      <Panel tone="hollow" className="space-y-5 p-6 text-center">
        <p role="alert" className="text-sm text-[#e8a99f]">
          {t.failed}
        </p>
        <Button
          variant="zar"
          size="sm"
          className="min-h-[44px]"
          onClick={() => {
            setState({ kind: "loading" });
            setAttempt((n) => n + 1);
          }}
        >
          {t.retry}
        </Button>
      </Panel>
    );
  }

  const { data } = state;
  const byId = new Map(data.questions.map((q) => [q.id, q]));
  const wrongIds = data.reviews.filter((r) => !r.correct).map((r) => r.questionId);

  return (
    <section aria-label={t.region} data-testid="assignment-reveal" className="space-y-5">
      <Panel corners girih className="p-8 text-center">
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
          {t.revealTitle}
        </p>
        <p className="tt-gold-text mt-4 font-display text-6xl font-bold" data-testid="reveal-score">
          {data.score}
          <span className="text-3xl text-zar/75"> / {data.total}</span>
        </p>
        {wrongIds.length === 0 && data.total > 0 && (
          <p className="mt-4 font-quote text-lg italic text-parchment">{t.perfect}</p>
        )}
      </Panel>

      {wrongIds.length > 0 && (
        <div className="flex justify-center">
          <Button variant="zar" size="md" className="min-h-[44px]" onClick={() => setPractice(wrongIds)}>
            {t.reviewWrong}
          </Button>
        </div>
      )}

      <ul className="space-y-3">
        {data.reviews.map((r, i) => {
          const q = byId.get(r.questionId);
          if (!q) return null;
          const shown = quizQuestion(q, lang);
          return (
            <li
              key={`${r.questionId}-${i}`}
              data-testid="reveal-item"
              className={`${lite ? "" : "tt-reveal"} rounded-md border p-4 ${
                r.correct ? "border-feruza/45 bg-feruza/10" : "border-qon/50 bg-qon/10"
              }`}
              style={lite ? undefined : { animationDelay: `${i * 70}ms` }}
            >
              <p className="flex items-start gap-2.5 text-sm font-semibold text-marble">
                <span
                  aria-hidden
                  className={`mt-0.5 shrink-0 ${r.correct ? "text-feruza-bright" : "text-[#e8a99f]"}`}
                >
                  {r.correct ? "✔" : "✕"}
                </span>
                <span className="sr-only">{r.correct ? t.srRight : t.srWrong}</span>
                {shown.question}
              </p>
              {r.chosenIndex === -1 && (
                <p className="mt-2 inline-block rounded-sm border border-steel-2 bg-steel/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-dust">
                  {t.unanswered}
                </p>
              )}
              <p className="mt-2 text-sm text-dust">
                {t.correctAnswer} <b className="text-parchment">{shown.options[r.correctIndex]}</b>
              </p>
              {quizExplanation(r, lang) && (
                <p className="mt-1.5 text-sm italic leading-relaxed text-dust/85">{quizExplanation(r, lang)}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
