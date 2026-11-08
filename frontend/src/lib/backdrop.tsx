"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Era } from "@/lib/api";
import { read } from "@/lib/cache";
import { CATALOG_TTL_MS, erasKey, loadEras } from "@/lib/catalog";
import { Country, useCountry } from "@/lib/country";

/**
 * Sayt foni uchun «hozirgi davr».
 *
 * Davr manzarasi (components/eraScenes.tsx) ichki sahifalar qobig'ida
 * chiziladi — app/(shell)/layout.tsx, ShellBackdrop. Qaysi davr ko'rinishini
 * esa sahifaning o'zi aytadi: kutubxonada filtr, ajdod sahifasida ajdodning
 * davri, testlarda tanlangan davr, xaritada joriy davr. Sahifa hech narsa
 * aytmasa (profil, reyting, kirish) — umumiy «xazina» zali.
 *
 * Bu lib/lang.tsx dagi kabi tashqi ombor: kontekst va provayder shart
 * emas, sahifa `useBackdropEra(code)` deydi, qobiq `useBackdropEraValue()`
 * bilan o'qiydi. Sahifadan chiqilganda qiymat tozalanadi — keyingi sahifa
 * o'zinikini qo'yadi.
 */

let current: string | null = null;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function setBackdropEra(code: string | null): void {
  if (current === code) return;
  current = code;
  for (const l of listeners) l();
}

/** Qobiq uchun: hozir qaysi davr ko'rsatilsin (null — umumiy zal). */
export function useBackdropEraValue(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

/** Sahifa uchun: «mening davrim — shu». Chiqishda tozalanadi. */
export function useBackdropEra(code: string | null): void {
  useEffect(() => {
    setBackdropEra(code);
    return () => setBackdropEra(null);
  }, [code]);
}

/* Davr id → kod. Ajdod sahifalari davrlar ro'yxatini yuklamaydi — ularda
   faqat `hero.eraId` bor. Ro'yxat umumiy keshdan olinadi (lib/cache.ts, kalit
   «eras:{country}» — `useEras` bilan bir xil): o'nta ajdodni ketma-ket ochsa
   ham, boshqa sahifalar ochilgan bo'lsa ham bitta so'rov. Xato bo'lsa — bo'sh
   ro'yxat (fon umumiy «xazina» zalida qoladi). */
function loadErasForBackdrop(country: Country): Promise<Era[]> {
  return read(erasKey(country), () => loadEras(country), CATALOG_TTL_MS).catch(() => [] as Era[]);
}

/** Sahifa uchun, davr id bilan (ajdod, film): kodga aylantirib fonga beradi. */
export function useBackdropEraId(eraId: number | null): void {
  const { country } = useCountry();
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    if (eraId === null) return;
    let live = true;
    loadErasForBackdrop(country).then((list) => {
      if (live) setCode(list.find((e) => e.id === eraId)?.code ?? null);
    });
    return () => {
      live = false;
    };
  }, [eraId, country]);

  useBackdropEra(eraId === null ? null : code);
}
