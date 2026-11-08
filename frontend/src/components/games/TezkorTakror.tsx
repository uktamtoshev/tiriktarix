"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameAnswer, gameApi, GAME_UI, isRoundExpired, RoundDto } from "@/lib/games";
import { quizQuestion } from "@/lib/content.ru";
import { optionOrders } from "@/lib/quiz";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import GameResultPanel, { GameSubmitStatus, useGameFinish } from "@/components/games/GameResult";

/** O'yin davomiyligi, soniya. */
export const RAPID_SECONDS = 60;
/** Boshlang'ich jonlar. */
export const RAPID_LIVES = 3;
/** Javobdan keyin to'g'ri variantni ko'rsatib turish (ms). */
const FEEDBACK_MS = 700;
const FEEDBACK_LITE_MS = 450;

type Feedback = { chosen: number; correct: number | null };
type EndReason = "time" | "lives" | "pool";

/**
 * Tezkor takror: 60 soniya, 4 variant, 3 jon. Variantlar ekranda aralashtiriladi, serverga
 * ASL indeks yuboriladi. Har javob /api/quiz/check bilan darhol tekshiriladi (XP yo'q);
 * vaqt, jonlar yoki savollar tugasa — javob berilganlar bilan natija yuboriladi
 * (total = javob berilgan savollar soni).
 */
export default function TezkorTakror({
  round,
  onAgain,
  onOther,
  onExpired,
}: {
  round: RoundDto;
  onAgain: () => void;
  onOther: () => void;
  onExpired: () => void;
}) {
  const ui = useT(GAME_UI);
  const { lang } = useLang();
  const lite = useLite();
  const { result, submitting, error, finish, retry, setResult } = useGameFinish("tezkor", round, onExpired);

  const questions = round.questions;
  const orders = useMemo(() => optionOrders(questions.map((q) => q.options.length)), [questions]);
  const [index, setIndex] = useState(0);
  const [lives, setLives] = useState(RAPID_LIVES);
  const [secondsLeft, setSecondsLeft] = useState(RAPID_SECONDS);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [ended, setEnded] = useState<EndReason | null>(null);
  const endedRef = useRef(false);
  const answersRef = useRef<GameAnswer[]>([]);
  const timers = useRef<number[]>([]);

  function end(reason: EndReason) {
    if (endedRef.current) return;
    endedRef.current = true;
    setEnded(reason);
    const answers = answersRef.current;
    if (answers.length === 0) {
      // Birorta ham javob yo'q: serverga yuborib o'tirmaymiz, bo'sh natija
      setResult({
        score: 0,
        total: 0,
        xpEarned: 0,
        totalXp: 0,
        streakDays: 0,
        firstAttempt: true,
        verdicts: [],
        newlyUnlocked: [],
      });
      return;
    }
    void finish(answers);
  }

  // Taymer: har soniya; 0 da o'yin tugaydi
  useEffect(() => {
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) end("time");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- end() har renderda yangilanadi, faqat vaqt kuzatiladi
  }, [secondsLeft]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  function advance(nextLives: number) {
    const delay = lite ? FEEDBACK_LITE_MS : FEEDBACK_MS;
    timers.current.push(
      window.setTimeout(() => {
        if (endedRef.current) return;
        setFeedback(null);
        if (nextLives <= 0) {
          end("lives");
        } else if (index + 1 >= questions.length) {
          end("pool");
        } else {
          setIndex((i) => i + 1);
        }
      }, delay),
    );
  }

  async function choose(displayIndex: number) {
    if (feedback || endedRef.current) return;
    const question = questions[index];
    const original = orders[index][displayIndex];
    answersRef.current = [...answersRef.current, { itemId: String(question.id), value: String(original) }];
    setFeedback({ chosen: original, correct: null });
    let nextLives = lives;
    try {
      const review = await gameApi.checkQuestion(question.id, original);
      if (endedRef.current) return;
      setFeedback({ chosen: original, correct: review.correctIndex });
      if (!review.correct) {
        nextLives = lives - 1;
        setLives(nextLives);
      }
    } catch (err) {
      // Aloqa uzildi: javob baribir yakunda yuboriladi, tahlilsiz davom etamiz
      if (isRoundExpired(err)) onExpired();
    }
    if (!endedRef.current) advance(nextLives);
  }

  const question = !ended && index < questions.length ? questions[index] : null;
  const shown = question ? quizQuestion(question, lang) : null;
  const ratio = secondsLeft / RAPID_SECONDS;
  const urgent = secondsLeft <= 10;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg tracking-widest" aria-label={`${ui.lives}: ${lives}`}>
          <span className="sr-only">{ui.lives}: </span>
          {Array.from({ length: RAPID_LIVES }, (_, i) => (
            <span key={i} aria-hidden>
              {i < lives ? "❤️" : "🖤"}
            </span>
          ))}
        </p>
        <div className="relative h-12 w-12 shrink-0" role="timer" aria-label={`${secondsLeft}`}>
          <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
            <circle cx="24" cy="24" r="20" fill="none" stroke="#262f42" strokeWidth="3" />
            <circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke={urgent ? "#9b2e22" : "#c8a247"}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 20}
              strokeDashoffset={2 * Math.PI * 20 * (1 - ratio)}
              style={lite ? undefined : { transition: "stroke-dashoffset 1s linear" }}
            />
          </svg>
          <span
            className={`absolute inset-0 flex items-center justify-center font-display text-xs font-bold ${
              urgent && !lite ? "animate-pulse text-[#e8a99f]" : urgent ? "text-[#e8a99f]" : "text-zar"
            }`}
          >
            {secondsLeft}
          </span>
        </div>
      </div>

      {question && shown && (
        <div className="space-y-4">
          <p className="tt-game-tile text-base font-semibold leading-relaxed text-marble sm:text-lg">
            {shown.question}
          </p>
          <div className="grid gap-2.5">
            {orders[index].map((originalIndex, displayIndex) => {
              const picked = feedback?.chosen === originalIndex;
              const isRight = feedback?.correct === originalIndex;
              const isWrong = picked && feedback.correct !== null && feedback.correct !== originalIndex;
              return (
                <button
                  key={originalIndex}
                  type="button"
                  disabled={feedback !== null}
                  onClick={() => void choose(displayIndex)}
                  className={`tt-game-tile flex min-h-[56px] items-center rounded-md border px-4 py-2 text-start font-semibold leading-snug ${
                    lite ? "" : "transition-colors duration-200"
                  } ${
                    isRight
                      ? "border-feruza bg-feruza/25 text-marble"
                      : isWrong
                        ? "border-qon bg-qon/30 text-marble"
                        : picked
                          ? "border-zar bg-zar/20 text-zar-bright"
                          : "border-steel-2 bg-steel/60 text-parchment hover:border-zar/50"
                  }`}
                >
                  {shown.options[originalIndex]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {ended === "time" && (
        <p role="status" className="text-center font-display text-lg font-bold uppercase tracking-[0.14em] text-zar-bright">
          {ui.timeUp}
        </p>
      )}

      <GameSubmitStatus submitting={submitting} error={error} onRetry={retry} />

      {result && <GameResultPanel result={result} onAgain={onAgain} onOther={onOther} />}
    </div>
  );
}
