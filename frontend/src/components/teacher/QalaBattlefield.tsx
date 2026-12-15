"use client";

import { ruPlural, useT, type Texts } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { armyPercent, type Siege, type SiegeEvent } from "@/lib/sinfJangi";

const TXT: Texts<{
  region: string;
  army: string;
  track: string;
  distance: (n: number) => string;
  shield: string;
  shieldAria: (n: number) => string;
  hit: (d: number) => string;
  step: string;
  shieldStop: string;
  tarozi: string;
  pushed: string;
  wall: string;
}> = {
  uz: {
    region: "Qal'a himoyasi",
    army: "Qo'shin kuchi",
    track: "Qo'shindan qal'agacha yo'l",
    distance: (n) => `Devorgacha: ${n} qadam`,
    shield: "Qalqon",
    shieldAria: (n) => `Qalqon: ${n}`,
    hit: (d) => `Zarba! Qo'shin kuchi −${d}`,
    step: "Qo'shin bir qadam yaqinlashdi",
    shieldStop: "Qalqon qo'shinni to'xtatdi",
    tarozi: "Tarozi: xato hisobga olinmadi",
    pushed: "Qo'shin bir qadam ortga chekindi",
    wall: "Qal'a",
  },
  ru: {
    region: "Защита крепости",
    army: "Сила войска",
    track: "Путь войска к крепости",
    distance: (n) => `До стены: ${n} ${ruPlural(n, "шаг", "шага", "шагов")}`,
    shield: "Щит",
    shieldAria: (n) => `Щит: ${n}`,
    hit: (d) => `Удар! Сила войска −${d}`,
    step: "Войско приблизилось на шаг",
    shieldStop: "Щит остановил войско",
    tarozi: "Весы: ошибка не засчитана",
    pushed: "Войско отступило на шаг",
    wall: "Крепость",
  },
  en: {
    region: "Fortress defence",
    army: "Army strength",
    track: "The army's path to the fortress",
    distance: (n) => `To the wall: ${n} ${n === 1 ? "step" : "steps"}`,
    shield: "Shield",
    shieldAria: (n) => `Shield: ${n}`,
    hit: (d) => `Hit! Army strength −${d}`,
    step: "The army came one step closer",
    shieldStop: "The shield stopped the army",
    tarozi: "Scales: the mistake does not count",
    pushed: "The army fell back a step",
    wall: "Fortress",
  },
};

/** Oxirgi voqea matni: bir nechta ta'sir bo'lsa — « · » bilan. */
function eventText(e: SiegeEvent | null, t: (typeof TXT)["uz"]): string {
  if (!e) return "";
  const parts: string[] = [];
  if (e.damage > 0) parts.push(t.hit(e.damage));
  if (e.advanced) parts.push(t.step);
  if (e.shieldUsed) parts.push(t.shieldStop);
  if (e.taroziSaved) parts.push(t.tarozi);
  if (e.pushedBack) parts.push(t.pushed);
  return parts.join(" · ");
}

/**
 * Qal'a qamali tablosi (B88): qo'shin kuchi shkalasi, «qo'shin → devor» yo'lagi,
 * qalqonlar va oxirgi voqea qatori. Holatsiz — hammasi `siege` dan.
 *
 * Proyektor uchun yirik raqamlar va qizil shkala; 360px da yo'lak kataklari
 * `flex-1` bilan siqiladi (gorizontal aylantirish yo'q). Engil rejimda
 * shkala va qo'shin o'tishsiz o'zgaradi, «silkinish» (`tt-qala-hit`) yo'q.
 */
export default function QalaBattlefield({ siege }: { siege: Siege }) {
  const t = useT(TXT);
  const lite = useLite();
  const cells = siege.wallSteps + 1;
  const pos = Math.max(0, Math.min(siege.wallSteps, siege.wallSteps - siege.distance));
  const pct = armyPercent(siege);
  const hit = !lite && siege.last != null && siege.last.damage > 0;

  return (
    <section aria-label={t.region} className="min-w-0 space-y-3 rounded-md border border-steel-2 bg-steel/40 p-3 sm:p-4">
      {/* Qo'shin kuchi */}
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90 sm:text-sm">{t.army}</p>
        <p className="font-display text-2xl font-bold leading-none text-marble sm:text-4xl" data-testid="qala-army-value">
          {siege.armyHp} / {siege.armyMax}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={t.army}
        aria-valuemin={0}
        aria-valuemax={siege.armyMax}
        aria-valuenow={siege.armyHp}
        className="h-6 w-full overflow-hidden rounded-full bg-steel-2 sm:h-8"
      >
        <div
          data-testid="qala-army-fill"
          className={`h-full rounded-full bg-qon ${lite ? "" : "motion-safe:transition-[width] motion-safe:duration-200"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Yo'lak: chapda qo'shin, o'ngda qal'a */}
      <div role="img" aria-label={`${t.track}. ${t.distance(siege.distance)}`} className="relative flex w-full gap-1">
        {Array.from({ length: cells }, (_, i) => (
          <div
            key={i}
            className={`flex min-h-[56px] min-w-0 flex-1 items-center justify-center rounded-sm border sm:min-h-[72px] ${
              i === cells - 1 ? "border-zar/60 bg-zar/10" : "border-steel-2 bg-obsidian/40"
            }`}
          >
            {i === cells - 1 && (
              <span aria-hidden className="text-2xl leading-none sm:text-4xl" title={t.wall}>🏰</span>
            )}
          </div>
        ))}
        {/* Qo'shin — bitta katak kengligida; translateX(pos × 100%) aynan pos katak suradi */}
        <div
          aria-hidden
          data-testid="qala-army"
          className={`pointer-events-none absolute inset-y-0 left-0 flex items-center justify-center ${
            lite ? "" : "motion-safe:transition-transform motion-safe:duration-200"
          }`}
          style={{ width: `${100 / cells}%`, transform: `translateX(${pos * 100}%)` }}
        >
          <span
            key={siege.last ? `hit-${siege.last.tile}` : "start"}
            className={`flex flex-col items-center text-2xl leading-none sm:flex-row sm:text-3xl ${hit ? "tt-qala-hit" : ""}`}
          >
            <span>⚔️</span>
            <span>🐎</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="font-display text-lg font-semibold text-marble sm:text-2xl" data-testid="qala-distance">
          {t.distance(siege.distance)}
        </p>
        {(siege.tumarsOn || siege.shields > 0) && (
          <p role="img" className="flex items-center gap-2 text-sm text-dust sm:text-base" aria-label={t.shieldAria(siege.shields)}>
            <span aria-hidden className="text-2xl leading-none sm:text-3xl">
              {siege.shields > 0 ? "🛡️".repeat(siege.shields) : <span className="opacity-30">🛡️</span>}
            </span>
            <span aria-hidden>{t.shield}: {siege.shields}</span>
          </p>
        )}
      </div>

      <p aria-live="polite" className="min-h-[1.75rem] text-base font-semibold text-parchment sm:text-xl" data-testid="qala-event">
        {eventText(siege.last, t)}
      </p>
    </section>
  );
}
