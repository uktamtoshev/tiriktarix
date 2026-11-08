"use client";

import { useEffect, useState } from "react";
import EraSceneLazy from "@/components/EraSceneLazy";
import { sceneKeyFor } from "@/lib/eraSceneKey";

/**
 * Xazina foni — tanlangan davrning manzarasi butun ekran orqasida.
 *
 * Qatlam `position: fixed` va manfiy z-index bilan turadi: sahifa foni
 * (obsidian) ostida qoladi, kartochkalar va sarlavha esa ustida. Davr
 * almashganda eski sahna darrov o'chmaydi — yangisi ustidan sekin yonadi,
 * eskisi bir soniyadan keyin olib tashlanadi. Shunda «Qadimgi davr»dan
 * «Temuriylar»ga o'tish sakrash emas, parda ochilgandek bo'ladi.
 *
 * Kartochkalar ustida tumanli parda (`tt-era-veil`) bor: sahna ko'rinsin,
 * lekin marmar sarlavha va chiplar o'qilishi og'irlashmasin.
 */
export default function EraBackdrop({ code }: { code: string | null }) {
  const key = sceneKeyFor(code);

  /* Oldingi sahna `prev` da qoladi, yangisi `cur`. Kod render vaqtida
     almashtiriladi (React'ning «oldingi renderdan ma'lumot saqlash» usuli),
     effekt esa faqat eski qatlamni bir soniyadan keyin olib tashlaydi. */
  const [shown, setShown] = useState<{ prev: string | null; cur: string }>({
    prev: null,
    cur: key,
  });
  if (shown.cur !== key) setShown({ prev: shown.cur, cur: key });

  useEffect(() => {
    if (shown.prev === null) return;
    const t = setTimeout(
      () => setShown((s) => ({ prev: null, cur: s.cur })),
      1200,
    );
    return () => clearTimeout(t);
  }, [shown.prev, shown.cur]);

  const layers = shown.prev === null ? [shown.cur] : [shown.prev, shown.cur];

  return (
    <div
      aria-hidden
      data-era-backdrop={key}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {layers.map((k, i) => {
        const entering = i === layers.length - 1 && layers.length > 1;
        return (
          <div
            key={k}
            className={`tt-era-drift absolute inset-0 ${entering ? "tt-era-in" : ""}`}
          >
            <EraSceneLazy code={k} id={`era-${k}`} />
          </div>
        );
      })}
      <div className="tt-era-veil absolute inset-0" />
    </div>
  );
}
