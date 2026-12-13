"use client";

/**
 * B87. Xaritalardagi vaqt chizig'i (davrlar shkalasi) va «Avto» rejimi uchun
 * sof funksiyalar hamda umumiy SWR-kesh (lib/cache.ts) ustidagi o'ramlar.
 *
 * Kalitlar `maplayers:{kod}` va `era-events:{kod}` — boshqa keshlar
 * (`eras:`, `heroes:`, `profile:`, `avatar`, `sinf:`) bilan kesishmaydi.
 * Davr qatlamlari va voqealari 10 daqiqa (CATALOG_TTL_MS) saqlanadi: «Avto»
 * davrlarni qayta aylantirganda yangi so'rov ketmaydi.
 */

import { api, Era, HistoricalEvent, MapFeature } from "@/lib/api";
import { read, useResource } from "@/lib/cache";
import { CATALOG_TTL_MS } from "@/lib/catalog";

/** «Avto»: davrlar orasidagi pauza (ms). */
export const AUTO_STEP_MS = 3000;
/** «Shu davrda» plashkasida nechta voqea ko'rsatiladi. */
export const EVENTS_IN_STRIP = 3;

export const mapLayersKey = (code: string) => `maplayers:${code}`;
export const eraEventsKey = (code: string) => `era-events:${code}`;
export const loadMapLayers = (code: string) =>
  api<MapFeature[]>(`/api/maps?eraCode=${encodeURIComponent(code)}`);
export const loadEraEvents = (code: string) =>
  api<HistoricalEvent[]>(`/api/events?eraCode=${encodeURIComponent(code)}`);

/** Davr qatlamlari umumiy keshdan (10 daqiqa). code=null — hech narsa yuklanmaydi. */
export function useEraLayers(code: string | null) {
  return useResource<MapFeature[]>(mapLayersKey(code ?? ""), () => loadMapLayers(code ?? ""), {
    ttl: CATALOG_TTL_MS,
    enabled: code !== null,
  });
}

/** «Shu davrda» plashkasi uchun davr voqealari. */
export function useEraEvents(code: string | null) {
  return useResource<HistoricalEvent[]>(eraEventsKey(code ?? ""), () => loadEraEvents(code ?? ""), {
    ttl: CATALOG_TTL_MS,
    enabled: code !== null,
  });
}

const noop = () => undefined;

/** Davr qatlamlari va voqealarini oldindan jimgina yuklab qo'yish («Avto» uchun). Xatolar yutiladi. */
export function prefetchEra(code: string): void {
  read(mapLayersKey(code), () => loadMapLayers(code), CATALOG_TTL_MS).catch(noop);
  read(eraEventsKey(code), () => loadEraEvents(code), CATALOG_TTL_MS).catch(noop);
}

/** «Avto» uchun keyingi davr; null — oxiriga yetdik (yoki davrlar 2 tadan kam). */
export function nextAutoIndex(current: number, length: number): number | null {
  if (length < 2) return null;
  const next = current + 1;
  return next < length ? next : null;
}

/** «Avto» qaysi davrdan boshlanadi: joriydan, u oxirgisi bo'lsa — birinchisidan. */
export function autoStartIndex(current: number, length: number): number {
  if (length < 1) return 0;
  return current >= length - 1 ? 0 : Math.max(0, current);
}

/** ?davr= dagi davr indeksi; noma'lum yoki bo'sh kod — 0. */
export function initialEraIndex(eras: Era[], urlCode: string | null): number {
  if (!urlCode) return 0;
  const i = eras.findIndex((e) => e.code === urlCode);
  return i < 0 ? 0 : i;
}

/**
 * Davr bo'ylab bir tekis tanlangan n tagacha voqea: yearFrom bo'yicha
 * saralanadi va Math.round(i*(len-1)/(n-1)) indekslari takrorsiz olinadi.
 * Birinchi va oxirgi voqea doim kiradi; len ≤ n — hammasi tartib bilan.
 */
export function pickEraEvents(events: HistoricalEvent[], n: number = EVENTS_IN_STRIP): HistoricalEvent[] {
  const sorted = [...events].sort((a, b) => a.yearFrom - b.yearFrom);
  if (sorted.length <= n) return sorted;
  if (n <= 0) return [];
  if (n === 1) return [sorted[0]];
  const len = sorted.length;
  const picked: HistoricalEvent[] = [];
  let prev = -1;
  for (let i = 0; i < n; i++) {
    const idx = Math.round((i * (len - 1)) / (n - 1));
    if (idx === prev) continue;
    picked.push(sorted[idx]);
    prev = idx;
  }
  return picked;
}

/**
 * i-belgi uchun yugurdak markazining o'rni (CSS left). Yugurdak eni 28px:
 * dorojka chetlarida markaz 14px ichkarida turadi.
 */
export function tickLeft(i: number, n: number): string {
  if (n <= 1) return "50%";
  return `calc(14px + (100% - 28px) * ${i / (n - 1)})`;
}

/** Yugurdakdan chapdagi to'ldirilgan qism (%). */
export function fillPct(i: number, n: number): number {
  if (n <= 1) return 100;
  return (i / (n - 1)) * 100;
}
