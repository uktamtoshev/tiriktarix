"use client";

import { useEffect, useRef, useState } from "react";
import {
  GAME_UI,
  gameApi,
  isRoundExpired,
  itemLabel,
  qachonBigStep,
  qachonStart,
  qachonTotal,
  readRecord,
  recordKey,
  RoundDto,
  saveHighScore,
  yearPct,
} from "@/lib/games";
import { formatYear } from "@/lib/eras";
import { Lang, ruPlural, Texts, useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Button from "@/components/ui/Button";
import GameResultPanel, { GameSubmitStatus, useGameFinish } from "@/components/games/GameResult";

type QachonTxt = {
  askEvent: string;
  askBirth: string;
  progress: (i: number, n: number) => string;
  sliderAria: string;
  minus: (n: number) => string;
  plus: (n: number) => string;
  answer: string;
  you: string;
  summary: (guess: string, expected: string, diff: number, points: number) => string;
  grade: (points: number) => string;
  finish: string;
  points: string;
  best: (n: number) => string;
  noAnswer: string;
  row: (expected: string, guess: string, points: number) => string;
  checkFailed: string;
  hint: (tol: number) => string;
  scaleAria: (guess: string, expected: string) => string;
};

const TXT: Texts<QachonTxt> = {
  uz: {
    askEvent: "Bu qachon bo'lgan?",
    askBirth: "Tug'ilgan yili",
    progress: (i, n) => `${i} / ${n}`,
    sliderAria: "Yilni tanla",
    minus: (n) => `${n} yil oldinroq`,
    plus: (n) => `${n} yil keyinroq`,
    answer: "Javob berish",
    you: "Sen",
    summary: (g, e, diff, p) =>
      `Sening javobing: ${g} · To'g'ri: ${e} · ${diff === 0 ? "Aniq yil!" : `${diff} yil farq`} · +${p} ochko`,
    grade: (p) =>
      p >= 100 ? "Aniq!" : p >= 50 ? "Juda yaqin!" : p > 0 ? "Yaqin" : "Uzoqroq — keyingisida chiqadi",
    finish: "Natija",
    // O'yin ichidagi o'lchov — «ochko»: «ball» topshiriq birligi (har 100 ochko = 1 ball)
    points: "ochko",
    best: (n) => `Rekord: ${n} ochko`,
    noAnswer: "javob yo'q",
    row: (e, g, p) => `${e} · sen: ${g} · +${p}`,
    checkFailed: "Javobni tekshirib bo'lmadi",
    hint: (tol) =>
      `Surgichni sur yoki tugmalarni bos. Qanchalik yaqin — shuncha ko'p ochko: ±${tol} yil — 100 ochko.`,
    scaleAria: (g, e) => `Sening javobing: ${g}, to'g'ri yil: ${e}`,
  },
  ru: {
    askEvent: "Когда это было?",
    askBirth: "Год рождения",
    progress: (i, n) => `${i} из ${n}`,
    sliderAria: "Выбери год",
    minus: (n) => `На ${n} ${ruPlural(n, "год", "года", "лет")} раньше`,
    plus: (n) => `На ${n} ${ruPlural(n, "год", "года", "лет")} позже`,
    answer: "Ответить",
    you: "Ты",
    summary: (g, e, diff, p) =>
      `Твой ответ: ${g} · Верно: ${e} · ${
        diff === 0 ? "Точный год!" : `разница ${diff} ${ruPlural(diff, "год", "года", "лет")}`
      } · +${p} ${ruPlural(p, "очко", "очка", "очков")}`,
    grade: (p) =>
      p >= 100
        ? "Точно!"
        : p >= 50
          ? "Очень близко!"
          : p > 0
            ? "Близко"
            : "Далековато — в следующий раз получится",
    finish: "Итог",
    points: "игровых очков",
    best: (n) => `Рекорд: ${n} ${ruPlural(n, "очко", "очка", "очков")}`,
    noAnswer: "нет ответа",
    row: (e, g, p) => `${e} · ты: ${g} · +${p}`,
    checkFailed: "Не удалось проверить ответ",
    hint: (tol) =>
      `Двигай ползунок или жми кнопки. Чем ближе — тем больше очков: ±${tol} ${ruPlural(
        tol,
        "год",
        "года",
        "лет",
      )} — 100 очков.`,
    scaleAria: (g, e) => `Твой ответ: ${g}, верный год: ${e}`,
  },
  en: {
    askEvent: "When was it?",
    askBirth: "Year of birth",
    progress: (i, n) => `${i} of ${n}`,
    sliderAria: "Pick a year",
    minus: (n) => `${n} ${n === 1 ? "year" : "years"} earlier`,
    plus: (n) => `${n} ${n === 1 ? "year" : "years"} later`,
    answer: "Answer",
    you: "You",
    summary: (g, e, diff, p) =>
      `Your answer: ${g} · Correct: ${e} · ${
        diff === 0 ? "The exact year!" : `off by ${diff} ${diff === 1 ? "year" : "years"}`
      } · +${p} ${p === 1 ? "point" : "points"}`,
    grade: (p) =>
      p >= 100
        ? "Exactly!"
        : p >= 50
          ? "Very close!"
          : p > 0
            ? "Close"
            : "Quite far — you'll get it next time",
    finish: "Result",
    points: "game points",
    best: (n) => `Record: ${n} ${n === 1 ? "point" : "points"}`,
    noAnswer: "no answer",
    row: (e, g, p) => `${e} · you: ${g} · +${p}`,
    checkFailed: "Could not check the answer",
    hint: (tol) =>
      `Move the slider or press the buttons. The closer, the more points: ±${tol} ${tol === 1 ? "year" : "years"} — 100 points.`,
    scaleAria: (g, e) => `Your answer: ${g}, the correct year: ${e}`,
  },
};

/** «ok» chegarasi (server `QACHON_CLOSE` bilan bir xil): rangni matn ham takrorlaydi. */
const CLOSE = 50;

type Phase = "aim" | "checking" | "shown" | "error";
type Shot = { guess: number; expected: number; points: number };

const clampYear = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Shkala: taxmin («Sen») va to'g'ri yil belgilari, ular orasida to'g'ri yil tomonga
 * qaragan strelka (GeoGuessr). `animate` — strelka 0 dan o'sadi (yengil rejimda va
 * natijadagi kichik shkalalarda — darhol to'liq). Taxmin to'g'ri bo'lsa strelka yo'q.
 */
export function QachonScale({
  guess,
  expected,
  min,
  max,
  lang,
  youLabel,
  ariaLabel,
  animate = true,
  compact = false,
}: {
  guess: number;
  expected: number;
  min: number;
  max: number;
  lang: Lang;
  youLabel: string;
  ariaLabel: string;
  animate?: boolean;
  compact?: boolean;
}) {
  const lite = useLite();
  const [drawn, setDrawn] = useState(false);
  const moving = animate && !lite;

  useEffect(() => {
    if (!moving) return;
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, [moving]);

  const gp = yearPct(guess, min, max);
  const ep = yearPct(expected, min, max);
  const width = Math.abs(ep - gp);
  const full = !moving || drawn;
  const toRight = ep >= gp;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`relative w-full ${compact ? "h-6" : "pb-7 pt-7"}`}
      data-testid={compact ? "qachon-mini-scale" : "qachon-scale"}
    >
      <div className={`relative h-2 rounded-full bg-steel-2 ${compact ? "top-2" : ""}`}>
        {guess !== expected && (
          <div
            data-testid="qachon-arrow"
            className={`tt-qachon-arrow absolute top-1/2 h-0.5 -translate-y-1/2 bg-zar ${
              moving ? "transition-[width] duration-700 ease-out motion-reduce:transition-none" : ""
            }`}
            // Strelka taxmindan o'sadi: o'ngga — chap cheti taxminda, chapga — o'ng cheti taxminda
            style={{
              ...(toRight ? { left: `${gp}%` } : { right: `${100 - gp}%` }),
              width: full ? `${width}%` : "0%",
            }}
          >
            {/* Uchi — to'g'ri yil tomonda */}
            <span
              aria-hidden
              className={`absolute top-1/2 h-0 w-0 -translate-y-1/2 border-y-[5px] border-y-transparent ${
                toRight ? "-right-1 border-l-[8px] border-l-zar" : "-left-1 border-r-[8px] border-r-zar"
              }`}
            />
          </div>
        )}
        {/* Taxmin */}
        <span
          aria-hidden
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-steel bg-marble ${
            compact ? "h-2.5 w-2.5" : "h-3.5 w-3.5"
          }`}
          style={{ left: `${gp}%` }}
        />
        {/* To'g'ri yil */}
        <span
          aria-hidden
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zar-bright bg-zar ${
            compact ? "h-3 w-3" : "h-4 w-4"
          }`}
          style={{ left: `${ep}%` }}
        />
        {!compact && (
          <>
            <span
              aria-hidden
              className="absolute -top-6 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-marble"
              style={{ left: `${Math.min(92, Math.max(8, gp))}%` }}
            >
              {youLabel}
            </span>
            <span
              aria-hidden
              className="absolute top-4 -translate-x-1/2 whitespace-nowrap text-xs font-bold text-zar-bright"
              style={{ left: `${Math.min(88, Math.max(12, ep))}%` }}
            >
              {formatYear(expected, lang)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * «Qachon?» (B86): davrning 5 ta sanali fakti — har biriga yilni surgich (barmoq, ±1/±qadam
 * tugmalari, klaviatura) bilan tanlash. Server birinchi taxminni qotiradi, 0..100 ball beradi
 * va to'g'ri yilni ochadi; shkalada taxmindan to'g'ri yilga strelka chiziladi. Natija —
 * «412 / 500 ochko», davr rekordi localStorage da va beshta kichik shkala.
 */
export default function Qachon({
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
  const { result, submitting, error, finish, retry } = useGameFinish("qachon", round, onExpired);

  const min = round.yearMin ?? 0;
  const max = Math.max(min + 1, round.yearMax ?? 0);
  const big = qachonBigStep(min, max);
  const total = round.items.length;

  const [index, setIndex] = useState(0);
  const [year, setYear] = useState(() => qachonStart(min, max));
  const [phase, setPhase] = useState<Phase>("aim");
  const [checks, setChecks] = useState<Record<string, Shot>>({});
  const [record, setRecord] = useState<{ isNew: boolean; best: number } | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const focusHead = useRef(false);
  const recorded = useRef(false);

  const item = index < total ? round.items[index] : null;
  const shot = item ? checks[item.id] : undefined;
  const doneAll = index >= total;
  const last = index + 1 >= total;

  // «Keyingi» dan keyin fokus yangi fakt sarlavhasiga (ekran o'quvchi ham yangi savolni o'qiydi)
  useEffect(() => {
    if (!focusHead.current) return;
    focusHead.current = false;
    headRef.current?.focus();
  }, [index]);

  // Natija kelganda: davr rekordi (ko'p — yaxshi) bir marta yoziladi
  useEffect(() => {
    if (!result || recorded.current) return;
    recorded.current = true;
    const key = recordKey("qachon", round.era);
    const sum = qachonTotal(result.verdicts);
    const isNew = saveHighScore(key, sum);
    setRecord({ isNew, best: readRecord(key) ?? sum });
  }, [result, round.era]);

  function nudge(delta: number) {
    if (phase !== "aim") return;
    setYear((y) => clampYear(y + delta, min, max));
  }

  async function answer() {
    if (!item || (phase !== "aim" && phase !== "error")) return;
    const guess = year;
    setPhase("checking");
    try {
      const res = await gameApi.check("qachon", round.roundId, item.id, String(guess));
      const expected = Number(res.expected);
      setChecks((prev) => ({
        ...prev,
        [item.id]: {
          guess,
          expected: Number.isFinite(expected) ? expected : guess,
          points: res.points ?? 0,
        },
      }));
      setPhase("shown");
    } catch (err) {
      if (isRoundExpired(err)) onExpired();
      else setPhase("error");
    }
  }

  function next() {
    if (!item || phase !== "shown") return;
    if (last) {
      setIndex(total);
      void finish(
        round.items.map((i) => ({ itemId: i.id, value: checks[i.id] ? String(checks[i.id].guess) : "" })),
      );
      return;
    }
    focusHead.current = true;
    setIndex((i) => i + 1);
    setYear(qachonStart(min, max));
    setPhase("aim");
  }

  const fmt = (y: number) => formatYear(y, lang);

  return (
    <div className="space-y-4">
      {!doneAll && item && (
        <div data-testid="qachon-card" className="space-y-4 rounded-lg border border-zar/25 bg-basalt/60 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 ref={headRef} tabIndex={-1} className="min-w-0 outline-none">
              <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-dust">
                {item.kind === "birth" ? t.askBirth : t.askEvent}
              </span>
              <span className="tt-game-tile mt-1 block break-words font-display text-lg font-bold text-marble sm:text-xl">
                {itemLabel(item, lang)}
              </span>
            </h2>
            <p className="shrink-0 text-xs text-dust">{t.progress(index + 1, total)}</p>
          </div>

          <p aria-hidden className="text-center font-display text-4xl font-bold text-zar-bright tabular-nums">
            {fmt(year)}
          </p>

          <div>
            <input
              type="range"
              className="tt-year-range"
              min={min}
              max={max}
              step={1}
              value={year}
              onChange={(e) => setYear(clampYear(Number(e.target.value), min, max))}
              aria-label={t.sliderAria}
              aria-valuetext={fmt(year)}
              aria-describedby="qachon-hint"
              disabled={phase !== "aim"}
            />
            <div aria-hidden className="mt-1 flex justify-between text-[11px] text-dust">
              <span>{fmt(min)}</span>
              <span>{fmt(max)}</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[
              { delta: -big, label: `−${big}`, aria: t.minus(big) },
              { delta: -1, label: "−1", aria: t.minus(1) },
              { delta: 1, label: "+1", aria: t.plus(1) },
              { delta: big, label: `+${big}`, aria: t.plus(big) },
            ].map((b) => (
              <Button
                key={b.label}
                type="button"
                variant="steel"
                size="sm"
                className="h-11 min-w-11 w-full px-1 text-sm normal-case tracking-normal"
                aria-label={b.aria}
                disabled={phase !== "aim"}
                onClick={() => nudge(b.delta)}
              >
                {b.label}
              </Button>
            ))}
          </div>

          <p id="qachon-hint" className="text-[11px] leading-relaxed text-dust">
            {t.hint(round.tolerance)}
          </p>

          {(phase === "aim" || phase === "checking") && (
            <Button
              type="button"
              variant="zar"
              className="min-h-[48px] w-full sm:w-auto"
              disabled={phase === "checking"}
              onClick={() => void answer()}
            >
              {t.answer}
            </Button>
          )}

          {phase === "error" && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-parchment">
              <span>{t.checkFailed}</span>
              <Button type="button" variant="steel" size="sm" className="min-h-[44px]" onClick={() => void answer()}>
                {ui.retry}
              </Button>
            </div>
          )}

          {phase === "shown" && shot && (
            <div className="space-y-3">
              <QachonScale
                guess={shot.guess}
                expected={shot.expected}
                min={min}
                max={max}
                lang={lang}
                youLabel={t.you}
                ariaLabel={t.scaleAria(fmt(shot.guess), fmt(shot.expected))}
              />
              <p
                role="status"
                className={`text-sm font-semibold ${shot.points >= CLOSE ? "text-feruza" : "text-parchment"}`}
              >
                <span className="block font-display text-base">{t.grade(shot.points)}</span>
                <span className="block">
                  {t.summary(fmt(shot.guess), fmt(shot.expected), Math.abs(shot.guess - shot.expected), shot.points)}
                </span>
              </p>
              <Button type="button" variant="zar" className="min-h-[48px] w-full sm:w-auto" onClick={next}>
                {last ? t.finish : ui.next}
              </Button>
            </div>
          )}
        </div>
      )}

      <GameSubmitStatus submitting={submitting} error={error} onRetry={retry} />

      {result && (
        <GameResultPanel
          result={result}
          onAgain={onAgain}
          onOther={onOther}
          headline={{ value: qachonTotal(result.verdicts), max: result.total * 100, unit: t.points }}
        >
          {record && (
            <p className="mt-3 text-sm">
              {record.isNew ? (
                <span className="font-bold text-zar-bright">{ui.newRecord}</span>
              ) : (
                <span className="text-dust">{t.best(record.best)}</span>
              )}
            </p>
          )}
          <ol data-testid="qachon-summary" className="mt-5 space-y-3 text-start">
            {round.items.map((i) => {
              const v = result.verdicts.find((x) => x.itemId === i.id);
              if (!v) return null;
              const expected = Number(v.expected);
              const got = v.got === null || v.got.trim() === "" ? null : Number(v.got);
              const points = Number(v.note) || 0;
              return (
                <li key={i.id} className="rounded-md border border-zar/15 bg-obsidian/40 px-3 py-2">
                  <p className="text-sm font-semibold text-marble">{itemLabel(i, lang)}</p>
                  {got !== null && Number.isFinite(got) && Number.isFinite(expected) && (
                    <QachonScale
                      guess={got}
                      expected={expected}
                      min={min}
                      max={max}
                      lang={lang}
                      youLabel={t.you}
                      ariaLabel={t.scaleAria(fmt(got), fmt(expected))}
                      animate={false}
                      compact
                    />
                  )}
                  <p className={`text-xs ${v.ok ? "text-feruza" : "text-dust"}`}>
                    {got !== null && Number.isFinite(got)
                      ? t.row(fmt(expected), fmt(got), points)
                      : `${fmt(expected)} · ${t.noAnswer}`}
                  </p>
                </li>
              );
            })}
          </ol>
        </GameResultPanel>
      )}
    </div>
  );
}
