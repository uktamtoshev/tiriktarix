"use client";

import { useMemo, useState } from "react";
import { GameAnswer, itemLabel, RoundDto } from "@/lib/games";
import { eraEmoji } from "@/lib/eras";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import GameResultPanel, { GameSubmitStatus, useGameFinish } from "@/components/games/GameResult";

const TXT = {
  ru: {
    hero: "Предок",
    event: "Событие",
    question: "К какой эпохе относится?",
    progress: (i: number, n: number) => `${i} из ${n}`,
    yourPick: "Твой ответ",
    right: "Верно",
  },
  en: {
    hero: "Ancestor",
    event: "Event",
    question: "Which era does it belong to?",
    progress: (i: number, n: number) => `${i} of ${n}`,
    yourPick: "Your answer",
    right: "Correct",
  },
  uz: {
    hero: "Ajdod",
    event: "Voqea",
    question: "Qaysi davrga tegishli?",
    progress: (i: number, n: number) => `${i} / ${n}`,
    yourPick: "Sening javobing",
    right: "To'g'ri",
  },
};

/**
 * Qaysi davr?: 8 ta ajdod/voqea kartasi bittadan chiqadi, pastda 3–4 ta davr tugmasi (≥56px).
 * Oxirgisiga javobdan so'ng natija serverga yuboriladi; shundan keyingina to'g'ri javoblar ko'rinadi.
 */
export default function QaysiDavr({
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
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const { result, submitting, error, finish, retry } = useGameFinish("qaysi-davr", round, onExpired);
  const [answers, setAnswers] = useState<GameAnswer[]>([]);
  const index = answers.length;
  const total = round.items.length;
  const current = index < total ? round.items[index] : null;
  const eraName = useMemo(() => {
    const map = new Map(round.targets.map((e) => [e.id, itemLabel(e, lang)]));
    return (code: string | null) => (code ? (map.get(code) ?? code) : "—");
  }, [round.targets, lang]);

  function pick(code: string) {
    if (!current || submitting) return;
    const next = [...answers, { itemId: current.id, value: code }];
    setAnswers(next);
    if (next.length === total) void finish(next);
  }

  return (
    <div className="space-y-5">
      {!result && current && (
        <>
          <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-dust">
            {t.progress(index + 1, total)}
          </p>
          <div
            key={current.id}
            className={`tt-game-tile flex min-h-[7rem] flex-col items-center justify-center gap-2 rounded-lg border border-zar/40 bg-steel/70 p-5 text-center ${
              lite ? "" : "transition-opacity duration-200"
            }`}
          >
            <span className="rounded-sm border border-zar/30 px-2 py-0.5 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar">
              {current.kind === "hero" ? t.hero : t.event}
            </span>
            <p className="text-lg font-bold leading-snug text-marble">{itemLabel(current, lang)}</p>
          </div>
          <p className="text-center text-sm text-dust">{t.question}</p>
          <div className="grid grid-cols-2 gap-3">
            {round.targets.map((era) => (
              <button
                key={era.id}
                type="button"
                disabled={submitting}
                onClick={() => pick(era.id)}
                className="tt-game-tile flex min-h-[56px] items-center justify-center gap-2 rounded-md border border-zar/35 bg-basalt/70 px-3 py-2 text-center font-semibold leading-snug text-parchment hover:border-zar disabled:opacity-50"
              >
                <span aria-hidden>{eraEmoji(era.id)}</span>
                {itemLabel(era, lang)}
              </button>
            ))}
          </div>
        </>
      )}

      <GameSubmitStatus submitting={submitting} error={error} onRetry={retry} />

      {result && (
        <GameResultPanel result={result} onAgain={onAgain} onOther={onOther}>
          <ul className="mt-5 space-y-2 text-start" data-testid="qaysi-verdicts">
            {result.verdicts.map((v) => {
              const item = round.items.find((i) => i.id === v.itemId);
              return (
                <li
                  key={v.itemId}
                  className={`rounded-md border px-3 py-2 text-sm ${
                    v.ok ? "border-feruza/60 bg-feruza/15" : "border-qon/60 bg-qon/20"
                  }`}
                >
                  <span className="font-semibold text-marble">{item ? itemLabel(item, lang) : v.itemId}</span>
                  <span className="block text-xs text-dust">
                    {v.ok
                      ? `${t.right}: ${eraName(v.expected)}`
                      : `${t.yourPick}: ${eraName(v.got)} → ${eraName(v.expected)}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </GameResultPanel>
      )}
    </div>
  );
}
