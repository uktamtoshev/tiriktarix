"use client";

import { AnimationEvent, CSSProperties, useEffect, useState } from "react";
import EraSceneLazy from "@/components/EraSceneLazy";
import { DEFAULT_SCENE, SCENE_KEYS, sceneKeyFor } from "@/lib/eraSceneKey";
import { isLiteMode } from "@/lib/lite";
import { prefersReducedMotion } from "@/lib/motionTier";

/**
 * Xazina foni — tanlangan davrning manzarasi butun ekran orqasida.
 *
 * Qatlam `position: fixed` va manfiy z-index bilan turadi: sahifa foni
 * (obsidian) ostida qoladi, kartochkalar va sarlavha esa ustida.
 *
 * Davr almashishi (W5.1):
 * - **Vaqt g'ildiragi** — ikki haqiqiy davr orasida: eski manzara ekran
 *   ostidagi uzoq o'q atrofida burilib ketadi, yangisi qarshi tomondan kirib
 *   keladi, ustidan oltin nur o'tadi. ≤ 900 ms. Yo'nalish — xronologiya:
 *   keyingi davrga — o'ngga, avvalgisiga — chapga.
 * - **Parda (krossfeyd)** — qolgan hamma holatda: «xazina» ishtirokida
 *   (sahifalar orasida o'tish, qahramon davri kechikib aniqlanishi), o'tish
 *   hali tugamagan bo'lsa yoki oldingisidan beri vaqt kam o'tgan bo'lsa
 *   (xaritadagi «Avto» har 3 soniyada davr almashtiradi — fon har gal
 *   aylanmasin).
 * - Engil rejimda — darhol, eski qatlam ushlanib qolmaydi.
 *
 * Kartochkalar ustida tumanli parda (`tt-era-veil`) bor: sahna ko'rinsin,
 * lekin marmar sarlavha va chiplar o'qilishi og'irlashmasin.
 */

/** Burilish davomiyligi (globals.css dagi --tt-era-turn bilan bir xil). */
export const ERA_TURN_MS = 900;
/** Shu vaqt ichida yana almashish bo'lsa — parda, burilish emas. */
export const ERA_TURN_COOLDOWN_MS = 2500;

type Mode = "turn" | "fade";
type Shown = { prev: string | null; cur: string; mode: Mode; dir: 1 | -1; cool: boolean };

/** O'tish tugadi: eski qatlam ketadi, sovish boshlanadi. */
function finished(s: Shown): Shown {
  return s.prev === null ? s : { ...s, prev: null, cool: true };
}

function eraIndex(k: string): number {
  return (SCENE_KEYS as readonly string[]).indexOf(k);
}

export default function EraBackdrop({ code }: { code: string | null }) {
  const key = sceneKeyFor(code);

  /* Oldingi sahna `prev` da qoladi, yangisi `cur`. Kod render vaqtida
     almashtiriladi (React'ning «oldingi renderdan ma'lumot saqlash» usuli). */
  const [shown, setShown] = useState<Shown>({ prev: null, cur: key, mode: "fade", dir: 1, cool: false });
  if (shown.cur !== key) {
    const realPair = shown.cur !== DEFAULT_SCENE && key !== DEFAULT_SCENE;
    const turn = realPair && shown.prev === null && !shown.cool;
    setShown({
      prev: shown.cur,
      cur: key,
      mode: turn ? "turn" : "fade",
      dir: eraIndex(key) >= eraIndex(shown.cur) ? 1 : -1,
      cool: shown.cool,
    });
  }

  const finish = () => setShown(finished);

  // Zaxira: animationend kelmasa (engil rejim, fon yorlig'i) — eski qatlam baribir ketadi
  useEffect(() => {
    if (shown.prev === null) return;
    const instant = isLiteMode() || prefersReducedMotion();
    const t = setTimeout(() => setShown(finished), instant ? 0 : ERA_TURN_MS + 150);
    return () => clearTimeout(t);
  }, [shown.prev, shown.cur]);

  // Sovish: oxirgi o'tishdan keyin bir oz vaqt burilish yo'q
  useEffect(() => {
    if (!shown.cool || shown.prev !== null) return;
    const t = setTimeout(() => setShown((s) => ({ ...s, cool: false })), ERA_TURN_COOLDOWN_MS);
    return () => clearTimeout(t);
  }, [shown.cool, shown.prev, shown.cur]);

  const onEnd = (e: AnimationEvent<HTMLDivElement>) => {
    // Faqat o'z animatsiyamiz: sahna ichidagi (yulduz, alanga) animatsiyalar emas
    if (e.target !== e.currentTarget) return;
    if (e.animationName === "tt-era-turn-in-kf" || e.animationName === "tt-era-fade-kf") finish();
  };

  const turning = shown.prev !== null && shown.mode === "turn";
  const layers = shown.prev === null ? [shown.cur] : [shown.prev, shown.cur];

  return (
    <div
      aria-hidden
      data-era-backdrop={key}
      data-era-mode={shown.prev === null ? "idle" : shown.mode}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ "--tt-era-dir": shown.dir } as CSSProperties}
    >
      {layers.map((k, i) => {
        const entering = layers.length > 1 && i === layers.length - 1;
        const leaving = layers.length > 1 && i === 0;
        const anim = entering
          ? turning
            ? "tt-era-turn-in"
            : "tt-era-fade"
          : leaving && turning
            ? "tt-era-turn-out"
            : "";
        return (
          <div key={k} data-era-layer={k} className={`absolute inset-0 ${anim}`} onAnimationEnd={entering ? onEnd : undefined}>
            {/* Kattalashtirish markazdan — burilishda burchak va pastki chet ochilmasin */}
            <div className="tt-era-cover absolute inset-0">
              <div className="tt-era-drift absolute inset-0">
                <EraSceneLazy code={k} id={`era-${k}`} />
              </div>
            </div>
          </div>
        );
      })}
      {turning && <div key={`light-${shown.cur}`} className="tt-era-light absolute inset-0" />}
      <div className="tt-era-veil absolute inset-0" />
    </div>
  );
}
