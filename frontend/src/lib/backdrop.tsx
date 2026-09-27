"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { api, Era } from "@/lib/api";
import { Country, countryQuery, useCountry } from "@/lib/country";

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
   faqat `hero.eraId` bor. Ro'yxat mamlakat bo'yicha bir marta olinadi va
   modulda saqlanadi: o'nta ajdodni ketma-ket ochsa ham bitta so'rov. */
const erasCache = new Map<Country, Promise<Era[]>>();

function loadEras(country: Country): Promise<Era[]> {
  let p = erasCache.get(country);
  if (!p) {
    p = api<Era[]>(`/api/eras${countryQuery(country)}`).catch(() => {
      erasCache.delete(country);
      return [] as Era[];
    });
    erasCache.set(country, p);
  }
  return p;
}

/** Sahifa uchun, davr id bilan (ajdod, film): kodga aylantirib fonga beradi. */
export function useBackdropEraId(eraId: number | null): void {
  const { country } = useCountry();
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    if (eraId === null) return;
    let live = true;
    loadEras(country).then((list) => {
      if (live) setCode(list.find((e) => e.id === eraId)?.code ?? null);
    });
    return () => {
      live = false;
    };
  }, [eraId, country]);

  useBackdropEra(eraId === null ? null : code);
}
