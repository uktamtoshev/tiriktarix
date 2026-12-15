"use client";

import { useMemo, useState } from "react";
import { GAME_UI, itemLabel, RoundDto, tartiblaAnswers, tartiblaMove, Verdict } from "@/lib/games";
import { formatYear } from "@/lib/eras";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Button from "@/components/ui/Button";
import GameResultPanel, { GameSubmitStatus, useGameFinish } from "@/components/games/GameResult";

const TXT = {
  ru: {
    hint: "Поставь события в порядке времени: сверху — самое раннее.",
    up: (name: string) => `Выше: ${name}`,
    down: (name: string) => `Ниже: ${name}`,
    right: (n: number) => `Верное место: ${n}`,
  },
  en: {
    hint: "Put the events in time order: the earliest on top.",
    up: (name: string) => `Higher: ${name}`,
    down: (name: string) => `Lower: ${name}`,
    right: (n: number) => `Correct place: ${n}`,
  },
  uz: {
    hint: "Voqealarni vaqt tartibida qo'y: tepada — eng avvalgisi.",
    up: (name: string) => `Yuqoriga: ${name}`,
    down: (name: string) => `Pastga: ${name}`,
    right: (n: number) => `To'g'ri o'rin: ${n}`,
  },
};

/**
 * Tartibla: 5 voqeani xronologiya bo'yicha joylashtirish. ▲▼ tugmalari (≥44px), drag-n-drop yo'q.
 * «Tekshirish» serverga har voqeaning joriy o'rnini yuboradi; keyin qatorlar hukm bo'yicha
 * bo'yaladi va voqea yili ko'rsatiladi.
 */
export default function Tartibla({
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
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const { result, submitting, error, finish, retry } = useGameFinish("tartibla", round, onExpired);
  const [order, setOrder] = useState<string[]>(() => round.items.map((i) => i.id));
  const byId = useMemo(() => new Map(round.items.map((i) => [i.id, i])), [round.items]);
  const verdicts = useMemo(() => {
    const map = new Map<string, Verdict>();
    result?.verdicts.forEach((v) => map.set(v.itemId, v));
    return map;
  }, [result]);
  const locked = submitting || result !== null;

  function move(from: number, to: number) {
    if (locked) return;
    setOrder((prev) => tartiblaMove(prev, from, to));
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-dust">{t.hint}</p>
      <ol className="space-y-2.5" data-testid="tartibla-rows">
        {order.map((id, index) => {
          const item = byId.get(id);
          if (!item) return null;
          const verdict = verdicts.get(id);
          const tone = verdict
            ? verdict.ok
              ? "border-feruza bg-feruza/20"
              : "border-qon bg-qon/25"
            : "border-steel-2 bg-steel/60";
          return (
            <li
              key={id}
              data-testid="tartibla-row"
              className={`tt-game-tile flex items-center gap-2 rounded-md border px-3 py-2 ${tone} ${
                lite ? "" : "transition-colors duration-200"
              }`}
            >
              <span aria-hidden className="w-6 shrink-0 text-center font-display text-sm font-bold text-zar">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 font-semibold leading-snug text-parchment">
                {itemLabel(item, lang)}
                {verdict && (
                  <span className="mt-0.5 block text-xs font-normal text-dust">
                    {verdict.note !== null && formatYear(Number(verdict.note), lang)}
                    {!verdict.ok && <span className="ms-2">{t.right(Number(verdict.expected) + 1)}</span>}
                  </span>
                )}
              </span>
              {!result && (
                <span className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    aria-label={t.up(itemLabel(item, lang))}
                    disabled={locked || index === 0}
                    onClick={() => move(index, index - 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-md border border-zar/30 bg-basalt/70 text-lg text-zar disabled:opacity-35"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    aria-label={t.down(itemLabel(item, lang))}
                    disabled={locked || index === order.length - 1}
                    onClick={() => move(index, index + 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-md border border-zar/30 bg-basalt/70 text-lg text-zar disabled:opacity-35"
                  >
                    ▼
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {!result && (
        <div className="flex justify-center">
          <Button
            variant="zar"
            className="min-h-[48px]"
            disabled={locked}
            onClick={() => void finish(tartiblaAnswers(order))}
          >
            {ui.check}
          </Button>
        </div>
      )}

      <GameSubmitStatus submitting={submitting} error={error} onRetry={retry} />

      {result && <GameResultPanel result={result} onAgain={onAgain} onOther={onOther} />}
    </div>
  );
}
