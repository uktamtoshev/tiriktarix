"use client";

import { KeyboardEvent, MouseEvent, useRef, useState } from "react";
import CentralAsiaBase from "@/components/art/CentralAsiaBase";
import Button from "@/components/ui/Button";
import {
  GameAnswer,
  gameApi,
  GAME_UI,
  isRoundExpired,
  itemLabel,
  parsePoint,
  RoundDto,
  toViewBox,
} from "@/lib/games";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { usePinchZoom } from "@/lib/usePinchZoom";
import GameResultPanel, { GameSubmitStatus, useGameFinish } from "@/components/games/GameResult";

/** Har shahar uchun urinishlar. */
/** Oddiy rejimda bir shaharga urinishlar (server har raundda `attempts` yuboradi: qiyinda 1). */
const DEFAULT_ATTEMPTS = 2;

/** Klaviatura: belgi qadami (viewBox birligida; server 45 gacha masofani qabul qiladi) va Shift bilan tez qadam. */
const KEY_STEP = 20;
const KEY_STEP_FAST = 60;
const MAP_W = 1000;
const MAP_H = 700;
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

const TXT = {
  ru: {
    find: "Найди на карте:",
    attemptsLeft: (n: number) => (n === 1 ? "Осталась 1 попытка" : `Осталось попыток: ${n}`),
    hit: "Верно!",
    miss: "Мимо — попробуй ещё раз.",
    shown: "Вот где этот город.",
    mapAria: "Карта Средней Азии. Нажми на место, где находится город.",
    zoomIn: "Приблизить",
    zoomOut: "Отдалить",
    zoomReset: "Вся карта",
    keyboardHint:
      "С клавиатуры: Tab — перейти к карте, стрелки — двигать метку (Shift — быстрее), Enter или пробел — выбрать место.",
    progress: (i: number, n: number) => `${i} из ${n}`,
  },
  en: {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    zoomReset: "Whole map",
    find: "Find on the map:",
    attemptsLeft: (n: number) => (n === 1 ? "1 attempt left" : `Attempts left: ${n}`),
    hit: "Correct!",
    miss: "Missed — try again.",
    shown: "This is where the city is.",
    mapAria: "Map of Central Asia. Tap the place where the city is.",
    keyboardHint:
      "With the keyboard: Tab — go to the map, arrows — move the marker (Shift — faster), Enter or Space — choose the place.",
    progress: (i: number, n: number) => `${i} of ${n}`,
  },
  uz: {
    find: "Xaritada top:",
    attemptsLeft: (n: number) => (n === 1 ? "1 ta urinish qoldi" : `Urinishlar: ${n}`),
    hit: "To'g'ri!",
    miss: "O'tkazib yubording — yana urinib ko'r.",
    shown: "Shahar mana shu yerda.",
    mapAria: "O'rta Osiyo xaritasi. Shahar turgan joyga bos.",
    zoomIn: "Yaqinlashtirish",
    zoomOut: "Uzoqlashtirish",
    zoomReset: "Butun xarita",
    keyboardHint:
      "Klaviatura: Tab — xaritaga o'tish, strelkalar — belgini siljitish (Shift — tezroq), Enter yoki Probel — joyni tanlash.",
    progress: (i: number, n: number) => `${i} / ${n}`,
  },
};

type Phase = "aim" | "checking" | "miss" | "hit" | "shown";

/**
 * Xaritada top: SVG xarita (viewBox 1000×700, CentralAsiaBase). Tap koordinatasi
 * getScreenCTM().inverse() orqali viewBox birligiga o'tkaziladi, server masofani tekshiradi
 * (≤ 45 birlik). Har shaharga 2 urinish; javobdan so'ng haqiqiy nuqta chiziladi.
 */
export default function XaritadaTop({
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
  const ATTEMPTS = round.attempts && round.attempts > 0 ? round.attempts : DEFAULT_ATTEMPTS;
  const { lang } = useLang();
  const lite = useLite();
  const { result, submitting, error, finish, retry } = useGameFinish("xaritada", round, onExpired);
  const svgRef = useRef<SVGSVGElement>(null);
  // Telefonda (M9.2) ikki barmoq bilan kattalashtirish; masshtab viewBox orqali —
  // getScreenCTM() o'zgarmay to'g'ri nuqtani beradi
  const zoom = usePinchZoom({ w: MAP_W, h: MAP_H });

  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(1);
  const [phase, setPhase] = useState<Phase>("aim");
  const [tap, setTap] = useState<{ x: number; y: number } | null>(null);
  /** Klaviatura belgisi (viewBox birligida): xarita markazidan boshlanadi, sichqoncha bosilsa yashirinadi. */
  const [cursor, setCursor] = useState({ x: MAP_W / 2, y: MAP_H / 2 });
  const [keyboardOn, setKeyboardOn] = useState(false);
  const [truth, setTruth] = useState<[number, number] | null>(null);
  const [answers, setAnswers] = useState<GameAnswer[]>([]);
  const [shownPoints, setShownPoints] = useState<{ id: string; at: [number, number]; ok: boolean }[]>([]);

  const city = index < round.items.length ? round.items[index] : null;
  const total = round.items.length;
  const settled = phase === "hit" || phase === "shown";

  function onPointerTap(event: MouseEvent<SVGSVGElement>) {
    // Surish yoki chimchilashdan keyingi click — javob emas
    if (zoom.wasGesture()) return;
    const svg = svgRef.current;
    const point = svg ? toViewBox(event.clientX, event.clientY, svg.getScreenCTM()) : null;
    if (!point) return;
    setKeyboardOn(false);
    void submitPoint(Math.round(point.x), Math.round(point.y));
  }

  /** Strelkalar belgini siljitadi, Enter/Probel — belgi turgan joyni javob sifatida yuboradi. */
  function onKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    const step = event.shiftKey ? KEY_STEP_FAST : KEY_STEP;
    const move: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (move[event.key]) {
      event.preventDefault();
      setKeyboardOn(true);
      setCursor((c) => ({ x: clamp(c.x + move[event.key][0], MAP_W), y: clamp(c.y + move[event.key][1], MAP_H) }));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setKeyboardOn(true);
      void submitPoint(cursor.x, cursor.y);
    }
  }

  async function submitPoint(x: number, y: number) {
    if (!city || phase === "checking" || settled || submitting || result) return;
    setTap({ x, y });
    setPhase("checking");
    const lastTry = attempt >= ATTEMPTS;
    try {
      const res = await gameApi.check("xaritada", round.roundId, city.id, `${x},${y}`, lastTry);
      const real = parsePoint(res.expected);
      setAnswers((prev) => [...prev.filter((a) => a.itemId !== city.id), { itemId: city.id, value: `${x},${y}` }]);
      if (res.ok) {
        setTruth(real ?? [x, y]);
        setShownPoints((prev) => [...prev, { id: city.id, at: real ?? [x, y], ok: true }]);
        setPhase("hit");
      } else if (lastTry) {
        setTruth(real);
        if (real) setShownPoints((prev) => [...prev, { id: city.id, at: real, ok: false }]);
        setPhase("shown");
      } else {
        setAttempt((a) => a + 1);
        setPhase("miss");
      }
    } catch (err) {
      setPhase("aim");
      setTap(null);
      if (isRoundExpired(err)) onExpired();
    }
  }

  function next() {
    if (!city) return;
    if (index + 1 >= total) {
      setIndex(total);
      void finish(answers);
      return;
    }
    setIndex((i) => i + 1);
    setAttempt(1);
    setPhase("aim");
    setTap(null);
    setTruth(null);
    // Klaviatura bilan o'ynayotgan bola «Keyingi» dan keyin xaritaga qayta Tab bosmasin
    if (keyboardOn) svgRef.current?.focus();
  }

  const doneAll = index >= total;

  return (
    <div className="space-y-4">
      {!doneAll && city && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="tt-game-tile font-semibold text-marble">
            <span className="text-dust">{t.find} </span>
            <span className="text-zar-bright">{itemLabel(city, lang)}</span>
          </p>
          <p className="text-xs text-dust">
            {t.progress(index + 1, total)}
            {!settled && <span className="ms-3">{t.attemptsLeft(ATTEMPTS - attempt + 1)}</span>}
          </p>
        </div>
      )}

      <div className="relative overflow-hidden rounded-lg border border-zar/25 bg-basalt/60 p-1 sm:p-2">
        <svg
          ref={svgRef}
          viewBox={zoom.viewBox}
          preserveAspectRatio="xMidYMid meet"
          style={{ touchAction: zoom.touchAction }}
          {...zoom.handlers}
          className="h-[min(64dvh,700px)] w-full rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-zar-bright max-sm:h-[60dvh]"
          role="application"
          aria-label={t.mapAria}
          aria-describedby="xaritada-keyboard-hint"
          tabIndex={0}
          onClick={onPointerTap}
          onKeyDown={onKeyDown}
        >
          <CentralAsiaBase />
          {/* Topilgan va ko'rsatilgan shaharlar */}
          {shownPoints.map((p) => {
            const item = round.items.find((i) => i.id === p.id);
            return (
              <g key={p.id} pointerEvents="none">
                <circle
                  cx={p.at[0]}
                  cy={p.at[1]}
                  r="6"
                  fill={p.ok ? "#f3d98b" : "#9b2e22"}
                  stroke="#0a0d13"
                  strokeWidth="1.5"
                />
                {item && (
                  <text
                    x={p.at[0] + 11}
                    y={p.at[1] + 5}
                    fill="#ede2c8"
                    fontSize="15"
                    fontWeight="600"
                    style={{ paintOrder: "stroke", stroke: "#0a0d13", strokeWidth: 3.5 }}
                  >
                    {itemLabel(item, lang)}
                  </text>
                )}
              </g>
            );
          })}
          {/* Klaviatura belgisi: faqat strelkalar bilan boshqarilganda va javob kutilayotganda */}
          {keyboardOn && !settled && !doneAll && (
            <g pointerEvents="none" data-testid="map-cursor" stroke="#f3d98b" strokeWidth="3" fill="none">
              <circle cx={cursor.x} cy={cursor.y} r="14" />
              <path d={`M${cursor.x - 22} ${cursor.y}H${cursor.x - 6}M${cursor.x + 6} ${cursor.y}H${cursor.x + 22}M${cursor.x} ${cursor.y - 22}V${cursor.y - 6}M${cursor.x} ${cursor.y + 6}V${cursor.y + 22}`} />
            </g>
          )}
          {/* Oxirgi tap: noto'g'ri bo'lsa haqiqiy nuqtagacha chiziq */}
          {tap && !doneAll && (
            <g pointerEvents="none">
              {phase === "shown" && truth && (
                <line
                  x1={tap.x}
                  y1={tap.y}
                  x2={truth[0]}
                  y2={truth[1]}
                  stroke="#9b2e22"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                />
              )}
              <circle
                cx={tap.x}
                cy={tap.y}
                r="9"
                fill="none"
                stroke={phase === "hit" ? "#2e8a87" : phase === "miss" || phase === "shown" ? "#9b2e22" : "#f3d98b"}
                strokeWidth="3"
                className={lite ? undefined : "transition-colors duration-200"}
              />
            </g>
          )}
        </svg>
        {/* Masshtab tugmalari: chimchilay olmaydiganlar va sichqoncha uchun */}
        <div className="absolute end-2 top-2 flex flex-col gap-1.5">
          {[
            { label: t.zoomIn, sign: "+", act: zoom.zoomIn },
            { label: t.zoomOut, sign: "−", act: zoom.zoomOut },
            { label: t.zoomReset, sign: "⟲", act: zoom.reset },
          ].map(({ label, sign, act }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={act}
              className="grid h-11 w-11 place-items-center rounded-md border border-zar/40 bg-obsidian/85 text-lg font-bold text-zar backdrop-blur-sm"
            >
              {sign}
            </button>
          ))}
        </div>
      </div>

      <p id="xaritada-keyboard-hint" className="text-[11px] leading-relaxed text-dust">
        {t.keyboardHint}
      </p>

      {!doneAll && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-parchment">
            {phase === "hit" && t.hit}
            {phase === "miss" && t.miss}
            {phase === "shown" && t.shown}
          </p>
          {settled && (
            <Button variant="zar" size="sm" className="min-h-[44px]" onClick={next}>
              {ui.next}
            </Button>
          )}
        </div>
      )}

      <GameSubmitStatus submitting={submitting} error={error} onRetry={retry} />

      {result && <GameResultPanel result={result} onAgain={onAgain} onOther={onOther} />}
    </div>
  );
}
