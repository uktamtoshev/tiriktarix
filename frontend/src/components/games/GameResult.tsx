"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { tellMascot } from "@/lib/api";
import { GAME_UI, GameKind, GameResult, gameApi, GameAnswer, isRoundExpired, RoundDto } from "@/lib/games";
import { useLite } from "@/lib/lite";
import { useLang, useT } from "@/lib/lang";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import { Star } from "@/components/ui/Ornament";
import { byLang } from "@/lib/pickText";

/**
 * O'yin natijasini yuborish (hamma o'yinlar uchun umumiy): bir marta yuboradi, xatoda
 * «Qaytadan urinish» uchun javoblarni eslab qoladi. Raund eskirgan (404) bo'lsa — `onExpired`.
 */
export function useGameFinish(kind: GameKind, round: RoundDto, onExpired: () => void) {
  const [result, setResult] = useState<GameResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef<GameAnswer[] | null>(null);
  const busy = useRef(false);

  const send = useCallback(
    async (answers: GameAnswer[]) => {
      if (busy.current) return;
      busy.current = true;
      pending.current = answers;
      setSubmitting(true);
      setError(false);
      try {
        const res = await gameApi.submit(kind, round.roundId, answers);
        pending.current = null;
        setResult(res);
        // Sarlavhadagi XP/seriya yangilansin
        window.dispatchEvent(new Event("tirik-xp"));
      } catch (err) {
        if (isRoundExpired(err)) onExpired();
        else setError(true);
      } finally {
        busy.current = false;
        setSubmitting(false);
      }
    },
    [kind, round.roundId, onExpired],
  );

  const retry = useCallback(() => {
    if (pending.current) void send(pending.current);
  }, [send]);

  return { result, submitting, error, finish: send, retry, setResult };
}

/** Yuborilmoqda / xato holati (natija kelguncha) — o'yinlar shuni ko'rsatadi. */
export function GameSubmitStatus({
  submitting,
  error,
  onRetry,
}: {
  submitting: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const ui = useT(GAME_UI);
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-parchment">
        <span>{ui.sendFailed}</span>
        <Button variant="steel" size="sm" className="min-h-[44px]" onClick={onRetry}>
          {ui.retry}
        </Button>
      </div>
    );
  }
  if (submitting) {
    return (
      <p role="status" className="text-sm text-dust">
        {ui.loading}
      </p>
    );
  }
  return null;
}

/** Salyut — zar va po'lat ranglarida (QuizRunner dagi bilan bir xil). */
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
}

/**
 * Umumiy natija lavhasi: hisob, «+N XP», mashq eslatmasi, tugmalar. Salyut va maskot
 * xabari faqat yengil rejim O'CHIQ bo'lganda. `headline` (B86 «Qachon?») — katta son o'rniga
 * boshqa o'lchov («412 / 500 ball»); benuqson/yaxshi baholash baribir `score/total` bo'yicha.
 */
export default function GameResultPanel({
  result,
  onAgain,
  onOther,
  headline,
  children,
}: {
  result: GameResult;
  onAgain: () => void;
  onOther: () => void;
  headline?: { value: number; max: number; unit: string };
  children?: ReactNode;
}) {
  const ui = useT(GAME_UI);
  const lite = useLite();
  const { lang } = useLang();
  const announced = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Natija pastda paydo bo'ladi (xarita/qatorlar ostida): telefonda ko'rinadigan joyga olib kelamiz
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    el.scrollIntoView?.({ block: "nearest", behavior: lite ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  }, [lite]);

  const perfect = result.total > 0 && result.score === result.total;
  const good = result.total > 0 && result.score >= result.total / 2;

  useEffect(() => {
    if (announced.current || lite) return;
    announced.current = true;
    if (result.newlyUnlocked.length > 0) {
      fireConfetti();
      const first = result.newlyUnlocked[0];
      tellMascot("celebrate", ui.unlocked(byLang(lang, first.nameUz, first.nameRu, first.nameEn)));
    } else if (perfect) {
      fireConfetti();
      tellMascot("celebrate", ui.perfect);
    } else if (good) {
      tellMascot("happy", ui.good);
    } else {
      tellMascot("sad", ui.tryMore);
    }
  }, [lite, result, perfect, good, ui, lang]);

  return (
    <div ref={panelRef} tabIndex={-1} data-testid="game-result" className="outline-none">
    <Panel corners girih className="p-6 text-center sm:p-8">
      <p className="font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
        {ui.result}
      </p>
      <p className="tt-gold-text mt-4 font-display text-6xl font-bold">
        {headline ? headline.value : result.score}
        <span className="text-3xl text-zar/75">
          {headline ? ` / ${headline.max} ${headline.unit}` : ` / ${result.total}`}
        </span>
      </p>
      <p className="mt-3 font-quote text-lg italic text-parchment">
        {perfect ? ui.perfect : good ? ui.good : ui.tryMore}
      </p>
      {result.xpEarned > 0 && (
        <p
          className={`${lite ? "" : "tt-ember "}mt-5 inline-flex items-center gap-2 rounded-sm border border-zar/50 bg-zar/12 px-5 py-2 font-display text-sm font-bold uppercase tracking-[0.16em] text-zar-bright`}
        >
          <Star className="h-3.5 w-3.5" />+{result.xpEarned} XP
        </p>
      )}
      {!result.firstAttempt && <p className="mt-3 text-xs text-dust">{ui.practice}</p>}
      {children}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button variant="zar" size="sm" className="min-h-[44px]" onClick={onAgain}>
          {ui.playAgain}
        </Button>
        <Button variant="steel" size="sm" className="min-h-[44px]" onClick={onOther}>
          {ui.otherGame}
        </Button>
      </div>
    </Panel>
    </div>
  );
}
