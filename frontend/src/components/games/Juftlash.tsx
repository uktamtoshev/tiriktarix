"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  formatClock,
  gameApi,
  GAME_UI,
  GameMode,
  isRoundExpired,
  itemLabel,
  readRecord,
  recordKey,
  RoundDto,
  RoundItem,
  saveRecord,
} from "@/lib/games";
import { formatYear } from "@/lib/eras";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import GameResultPanel, { GameSubmitStatus, useGameFinish } from "@/components/games/GameResult";

/** Ustun nomlari (ekran o'qigichlar uchun): element turi bo'yicha. */
const KINDS = {
  uz: { hero: "Ajdodlar", title: "Unvonlar", event: "Voqealar", year: "Yillar" } as Record<string, string>,
  ru: { hero: "Предки", title: "Титулы", event: "События", year: "Годы" } as Record<string, string>,
  en: { hero: "Ancestors", title: "Titles", event: "Events", year: "Years" } as Record<string, string>,
};

/** To'g'ri juftni yashirishdan oldingi yashil lahza (engil rejimda — darhol). */
const OK_FLASH_MS = 450;
/** Noto'g'ri juft qizilda turadigan vaqt. */
const WRONG_FLASH_MS = 650;

type Flash = { left: string; right: string; ok: boolean };

/**
 * Juftlash: chapda ajdod/voqea, o'ngda unvon/yil. Tap-tap: avval bir ustundan, keyin
 * ikkinchisidan — server juftni tekshiradi. To'g'ri juft yashil bo'lib yo'qoladi, noto'g'ri
 * qizil bo'lib tozalanadi. Hammasi topilsa — vaqt rekord bilan solishtiriladi va natija yuboriladi.
 */
export default function Juftlash({
  round,
  mode,
  onAgain,
  onOther,
  onExpired,
}: {
  round: RoundDto;
  mode: GameMode;
  onAgain: () => void;
  onOther: () => void;
  onExpired: () => void;
}) {
  const ui = useT(GAME_UI);
  const kinds = useT(KINDS);
  const { lang } = useLang();
  const lite = useLite();
  const { result, submitting, error, finish, retry } = useGameFinish("juftlash", round, onExpired);

  const [selLeft, setSelLeft] = useState<string | null>(null);
  const [selRight, setSelRight] = useState<string | null>(null);
  const [solved, setSolved] = useState<Record<string, string>>({}); // left -> right
  const [flash, setFlash] = useState<Flash | null>(null);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finalMs, setFinalMs] = useState<number | null>(null);
  const [newRecord, setNewRecord] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const startedAt = useRef(0);
  const timers = useRef<number[]>([]);

  const key = recordKey("juftlash", round.era, mode);
  const total = round.items.length;
  const solvedCount = Object.keys(solved).length;
  const done = solvedCount === total;

  // Taymer: raund ko'ringan lahzadan boshlanadi, tugagach to'xtaydi
  const stopped = finalMs !== null;
  useEffect(() => {
    if (startedAt.current === 0) startedAt.current = Date.now();
    if (stopped) return;
    const id = window.setInterval(() => setElapsed(Date.now() - startedAt.current), 250);
    return () => window.clearInterval(id);
  }, [stopped]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  // Rekord ekranda ko'rinadi: avvalgisi (yoki hozircha yo'q)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage faqat brauzerda o'qiladi
    setBest(readRecord(key));
  }, [key]);

  // Hammasi topilganda: vaqt qotadi, rekord yoziladi, natija yuboriladi
  useEffect(() => {
    if (!done || finalMs !== null) return;
    const ms = Date.now() - startedAt.current;
    setFinalMs(ms);
    const isNew = saveRecord(key, ms);
    setNewRecord(isNew);
    if (isNew) setBest(ms);
    void finish(Object.entries(solved).map(([itemId, value]) => ({ itemId, value })));
  }, [done, finalMs, key, solved, finish]);

  function later(fn: () => void, ms: number) {
    if (ms <= 0) {
      fn();
      return;
    }
    timers.current.push(window.setTimeout(fn, ms));
  }

  async function tryPair(left: string, right: string) {
    setBusy(true);
    try {
      const res = await gameApi.check("juftlash", round.roundId, left, right);
      if (res.ok) {
        setFlash({ left, right, ok: true });
        later(() => {
          setSolved((prev) => ({ ...prev, [left]: right }));
          setFlash(null);
          setBusy(false);
        }, lite ? 0 : OK_FLASH_MS);
      } else {
        setFlash({ left, right, ok: false });
        later(() => {
          setFlash(null);
          setBusy(false);
        }, WRONG_FLASH_MS);
      }
    } catch (err) {
      setBusy(false);
      if (isRoundExpired(err)) onExpired();
    } finally {
      setSelLeft(null);
      setSelRight(null);
    }
  }

  function pickLeft(id: string) {
    if (busy || done) return;
    if (selRight) void tryPair(id, selRight);
    else setSelLeft(selLeft === id ? null : id);
  }

  function pickRight(id: string) {
    if (busy || done) return;
    if (selLeft) void tryPair(selLeft, id);
    else setSelRight(selRight === id ? null : id);
  }

  const solvedRights = useMemo(() => new Set(Object.values(solved)), [solved]);
  const lefts = round.items.filter((i) => !(i.id in solved));
  const rights = round.targets.filter((i) => !solvedRights.has(i.id));

  function label(item: RoundItem): string {
    return item.kind === "year" ? formatYear(Number(item.labelUz), lang) : itemLabel(item, lang);
  }

  function tileClass(id: string, side: "left" | "right"): string {
    const selected = side === "left" ? selLeft === id : selRight === id;
    const inFlash = flash && (side === "left" ? flash.left === id : flash.right === id);
    const base =
      "tt-game-tile flex min-h-[56px] w-full items-center justify-center rounded-md border px-3 py-2 text-center font-semibold leading-snug " +
      (lite ? "" : "transition-colors duration-200 ");
    if (inFlash) {
      return (
        base +
        (flash.ok
          ? "border-feruza bg-feruza/25 text-marble"
          : "border-qon bg-qon/30 text-marble")
      );
    }
    return (
      base +
      (selected
        ? "border-zar bg-zar/20 text-zar-bright"
        : "border-steel-2 bg-steel/60 text-parchment hover:border-zar/50")
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-sm font-bold tracking-[0.12em] text-zar" aria-live="off">
          ⏱ {formatClock(finalMs ?? elapsed)}
        </p>
        <p className="text-xs text-dust">
          {solvedCount} / {total}
          {best !== null && <span className="ms-3">{ui.record(formatClock(best))}</span>}
        </p>
      </div>

      {!done && (
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <div className="space-y-2.5" role="group" aria-label={kinds[round.items[0]?.kind ?? ""] ?? ""}>
            {lefts.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={selLeft === item.id}
                disabled={busy && flash?.left !== item.id}
                onClick={() => pickLeft(item.id)}
                className={tileClass(item.id, "left")}
              >
                {label(item)}
              </button>
            ))}
          </div>
          <div className="space-y-2.5" role="group" aria-label={kinds[round.targets[0]?.kind ?? ""] ?? ""}>
            {rights.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={selRight === item.id}
                disabled={busy && flash?.right !== item.id}
                onClick={() => pickRight(item.id)}
                className={tileClass(item.id, "right")}
              >
                {label(item)}
              </button>
            ))}
          </div>
        </div>
      )}

      {done && newRecord && !result && (
        <p role="status" className="text-center font-display text-sm font-bold uppercase tracking-[0.16em] text-zar-bright">
          {ui.newRecord}
        </p>
      )}

      <GameSubmitStatus submitting={submitting} error={error} onRetry={retry} />

      {result && (
        <GameResultPanel result={result} onAgain={onAgain} onOther={onOther}>
          <p className="mt-3 text-sm text-parchment">
            ⏱ {formatClock(finalMs ?? 0)}
            {best !== null && <span className="ms-3 text-dust">{ui.record(formatClock(best))}</span>}
            {newRecord && <span className="ms-3 font-bold text-zar-bright">{ui.newRecord}</span>}
          </p>
        </GameResultPanel>
      )}
    </div>
  );
}
