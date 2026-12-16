"use client";

import type { Era } from "@/lib/api";
import Button from "@/components/ui/Button";
import { eraEmoji, formatYear } from "@/lib/eras";
import { eraName } from "@/lib/content.ru";
import { fillPct, tickLeft } from "@/lib/eraTimeline";
import { useLang, useT, type Texts } from "@/lib/lang";

type T = {
  sliderAria: string;
  valueText: (name: string, span: string) => string;
  prev: string;
  next: string;
  play: string;
  pause: string;
  restart: string;
  playAria: string;
  pauseAria: string;
  hint: string;
};

const TXT: Texts<T> = {
  uz: {
    sliderAria: "Davrlar shkalasi",
    valueText: (name, span) => `${name}, ${span}`,
    prev: "Oldingi davr",
    next: "Keyingi davr",
    play: "Avto",
    pause: "To'xtat",
    restart: "Boshidan",
    playAria: "Davrlarni avtomatik almashtirish",
    pauseAria: "Avto rejimni to'xtatish",
    hint: "Avto — har 3 soniyada keyingi davr",
  },
  ru: {
    sliderAria: "Шкала эпох",
    valueText: (name, span) => `${name}, ${span}`,
    prev: "Предыдущая эпоха",
    next: "Следующая эпоха",
    play: "Авто",
    pause: "Пауза",
    restart: "Сначала",
    playAria: "Автоматически листать эпохи",
    pauseAria: "Остановить автопрокрутку",
    hint: "Авто — каждые 3 секунды следующая эпоха",
  },
  en: {
    sliderAria: "Era scale",
    valueText: (name, span) => `${name}, ${span}`,
    prev: "Previous era",
    next: "Next era",
    play: "Auto",
    pause: "Pause",
    restart: "Restart",
    playAria: "Flip through the eras automatically",
    pauseAria: "Stop the auto-play",
    hint: "Auto — the next era every 3 seconds",
  },
  uk: {
    sliderAria: "Шкала епох",
    valueText: (name, span) => `${name}, ${span}`,
    prev: "Попередня епоха",
    next: "Наступна епоха",
    play: "Авто",
    pause: "Пауза",
    restart: "Спочатку",
    playAria: "Автоматично гортати епохи",
    pauseAria: "Зупинити автопрокрутку",
    hint: "Авто — кожні 3 секунди наступна епоха",
  },
};

type Props = {
  eras: Era[];
  index: number;
  onPick: (i: number) => void;
  auto: boolean;
  atEnd: boolean;
  onToggleAuto: () => void;
  lite: boolean;
};

/**
 * B87. Xarita ostidagi davrlar shkalasi: joriy davr yozuvi (aria-live), ◀ ▶
 * tugmalari orasida tabiiy `input[type=range]` (barmoq bilan surish, dorojkaga
 * bosish, ←/→/PageUp/PageDown/Home/End — brauzerning o'zida) va «Avto» tugmasi.
 * Belgilar (emoji, keng ekranda boshlanish yili) faqat bezak — bosishni
 * yugurdak qabul qiladi.
 */
export default function EraTimeline({ eras, index, onPick, auto, atEnd, onToggleAuto, lite }: Props) {
  const t = useT(TXT);
  const { lang } = useLang();
  const n = eras.length;
  const era = eras[index] ?? null;
  if (!era) return null;

  const name = eraName(era, lang);
  const span = `${formatYear(era.yearFrom, lang)} — ${formatYear(era.yearTo, lang)}`;
  // Engil rejimda tugmalarda silliq o'tish yo'q
  const arrowCls =
    "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-zar/30 bg-steel/60 " +
    "text-lg text-zar-bright disabled:cursor-not-allowed disabled:opacity-40 hover:border-zar/60 " +
    (lite ? "" : "transition-colors duration-200");

  return (
    <div data-testid="era-timeline" className="mt-3 px-1 sm:px-2">
      <p data-testid="era-caption" aria-live="polite" className="text-sm leading-snug sm:text-base">
        <span aria-hidden className="mr-1.5">
          {eraEmoji(era.code)}
        </span>
        <span className="font-display font-bold uppercase tracking-[0.08em] text-marble">{name}</span>
        <span className="text-dust"> · {span}</span>
      </p>

      {n >= 2 && (
        <>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              className={arrowCls}
              aria-label={t.prev}
              disabled={index === 0}
              onClick={() => onPick(index - 1)}
            >
              <span aria-hidden>◀</span>
            </button>
            <input
              type="range"
              min={0}
              max={n - 1}
              step={1}
              value={index}
              className="tt-era-range min-w-0 flex-1"
              style={{ ["--tt-era-pct" as string]: `${fillPct(index, n)}%` }}
              aria-label={t.sliderAria}
              aria-valuetext={t.valueText(name, span)}
              onChange={(e) => onPick(Number(e.target.value))}
            />
            <button
              type="button"
              className={arrowCls}
              aria-label={t.next}
              disabled={index === n - 1}
              onClick={() => onPick(index + 1)}
            >
              <span aria-hidden>▶</span>
            </button>
          </div>

          {/* Belgilar: 44 + 8 px chekinish yugurdak chetlariga to'g'ri keladi */}
          <div aria-hidden className="pointer-events-none relative mx-[52px] h-9">
            {eras.map((e, i) => (
              <span
                key={e.code}
                data-testid="era-tick"
                className={`absolute top-0 flex -translate-x-1/2 flex-col items-center whitespace-nowrap ${
                  i === index ? "text-zar-bright" : "text-dust/70"
                }`}
                style={{ left: tickLeft(i, n) }}
              >
                <span className="text-base leading-5">{eraEmoji(e.code)}</span>
                <span className="hidden text-[11px] uppercase tracking-[0.15em] sm:block">
                  {formatYear(e.yearFrom, lang)}
                </span>
              </span>
            ))}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant={auto ? "steel" : "zar"}
              size="sm"
              className="min-h-11 min-w-[7.5rem]"
              aria-pressed={auto}
              aria-label={auto ? t.pauseAria : t.playAria}
              onClick={onToggleAuto}
            >
              {auto ? (
                <>
                  <span aria-hidden>⏸</span> {t.pause}
                </>
              ) : atEnd ? (
                <>
                  <span aria-hidden>↺</span> {t.restart}
                </>
              ) : (
                <>
                  <span aria-hidden>▶</span> {t.play}
                </>
              )}
            </Button>
            <p className="text-xs text-dust">{t.hint}</p>
          </div>
        </>
      )}
    </div>
  );
}
