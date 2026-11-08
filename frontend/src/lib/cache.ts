"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Oddiy SWR-kesh (stale-while-revalidate) — davrlar, ajdodlar, profil va
 * avatar kabi KO'P sahifada kerak bo'ladigan ma'lumot uchun.
 *
 * NEGA KERAK. Ilgari sarlavha, maskot va to'qqizta sahifa har o'tishda
 * `/api/eras`, `/api/heroes`, `/api/profile/…` va `/api/avatar` ni qaytadan
 * so'rardi. Sust 3G da bu har sahifa ochilishini sekinlashtiradi, arzon
 * telefonda esa ortiqcha JSON tahlili. Endi bir xil kalitli so'rov
 * TTL ichida bitta marta ketadi.
 *
 * QOIDALAR:
 *   • yangi (TTL ichida) qiymat — to'g'ridan-to'g'ri qaytadi, tarmoqqa chiqilmaydi;
 *   • eskirgan qiymat — DARHOL qaytadi, fonda bitta yangilovchi so'rov ketadi
 *     (ekran bo'sh qolmaydi, yangi javob kelgach almashadi);
 *   • qiymat yo'q — bitta umumiy so'rov (bir vaqtdagi ikki `read` bitta
 *     promise'ni baham ko'radi);
 *   • `invalidate(prefix)` — kalitlarni O'CHIRADI (kirish/chiqishda: boshqa
 *     odamning ma'lumoti ko'rinmasin);
 *   • `revalidate(prefix)` — qiymatni O'CHIRMAY qayta yuklaydi (XP voqeasi:
 *     shapkadagi XP bir lahzaga yo'qolib qolmasin).
 *
 * Saqlash — lib/lang.tsx va lib/backdrop.tsx dagi kabi tashqi ombor
 * (useSyncExternalStore): kontekst va provayder shart emas.
 */

export type Entry = {
  value?: unknown;
  /** Qiymat olingan vaqt (ms). */
  at: number;
  /** Hozir yo'lda turgan so'rov. */
  inflight?: Promise<unknown>;
  /** Oxirgi urinish xatosi (qiymat bo'lmaganda ko'rsatiladi). */
  error?: Error;
};

const store = new Map<string, Entry>();
/** Kalit bo'yicha OXIRGI boshlangan yuklash raqami: eski javob yangisini bosib ketmasin. */
const loads = new Map<string, number>();
/** Kalit bo'yicha oxirgi yuklovchi — `revalidate` shuni qayta ishlatadi. */
const loaders = new Map<string, () => Promise<unknown>>();
const listeners = new Set<() => void>();
let nextLoadId = 1;

function emit(): void {
  for (const l of [...listeners]) l();
}

export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** Qiymat TTL ichida yangimi. Sof funksiya — sinovda tekshiriladi. */
export function isFresh(entry: Entry | undefined, now: number, ttlMs: number): boolean {
  return entry !== undefined && entry.value !== undefined && now - entry.at < ttlMs;
}

/** Hook'siz o'qish: keshdagi qiymat (yo'q bo'lsa undefined). */
export function peek<T>(key: string): T | undefined {
  return store.get(key)?.value as T | undefined;
}

function startLoad<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const id = nextLoadId++;
  loads.set(key, id);
  loaders.set(key, loader);
  const p: Promise<T> = loader().then(
    (value) => {
      if (loads.get(key) === id) {
        loads.delete(key);
        store.set(key, { value, at: Date.now() });
        emit();
      }
      return value;
    },
    (err: unknown) => {
      if (loads.get(key) === id) {
        loads.delete(key);
        const cur = store.get(key);
        if (cur && cur.value === undefined) {
          // Qiymat yo'q edi — xatoni ko'rsatish uchun yozamiz
          store.set(key, { at: Date.now(), error: err instanceof Error ? err : new Error(String(err)) });
          emit();
        } else if (cur && cur.inflight === p) {
          // Eski qiymat qoladi, keyingi `read` qayta urinadi
          cur.inflight = undefined;
        }
      }
      throw err;
    },
  );
  const cur = store.get(key);
  if (cur) {
    cur.inflight = p;
    // Yangi urinish boshlandi — oldingi xato ekranda qolmasin («Qayta urinish» holati)
    if (cur.error) {
      cur.error = undefined;
      emit();
    }
  } else {
    store.set(key, { at: 0, inflight: p });
  }
  return p;
}

/**
 * Qiymatni o'qish. Yangi bo'lsa — shu zahoti; eskirgan bo'lsa — eskisi
 * qaytadi va fonda bitta `loader()` ishga tushadi; yo'q bo'lsa — yuklanadi.
 */
export function read<T>(key: string, loader: () => Promise<T>, ttlMs: number): Promise<T> {
  const entry = store.get(key);
  if (entry && entry.value !== undefined) {
    if (!isFresh(entry, Date.now(), ttlMs) && !entry.inflight) {
      // Fondagi yangilanish xatosi ekranga chiqmaydi — eski qiymat turaveradi
      startLoad(key, loader).catch(() => undefined);
    }
    return Promise.resolve(entry.value as T);
  }
  if (entry?.inflight) return entry.inflight as Promise<T>;
  return startLoad(key, loader);
}

/** Majburiy qayta yuklash: eski qiymat ekranda qoladi, javob kelgach almashadi. */
export function reload<T>(key: string, loader: () => Promise<T>): Promise<T> {
  return startLoad(key, loader);
}

/** Kalitlari `prefix` bilan boshlanganlarini O'CHIRADI va obunachilarga xabar beradi. */
export function invalidate(prefix: string): void {
  let removed = false;
  for (const key of [...store.keys()]) {
    if (!key.startsWith(prefix)) continue;
    store.delete(key);
    loads.delete(key);
    loaders.delete(key);
    removed = true;
  }
  if (removed) emit();
}

/**
 * `prefix` bilan boshlanuvchi kalitlarni O'CHIRMAY qayta yuklaydi (oxirgi
 * yuklovchi bilan). Qiymati yo'q kalitlarga tegmaydi — ularni hech kim
 * o'qimayapti.
 */
export function revalidate(prefix: string): void {
  for (const [key, entry] of [...store.entries()]) {
    if (!key.startsWith(prefix) || entry.value === undefined) continue;
    const loader = loaders.get(key);
    if (loader) startLoad(key, loader).catch(() => undefined);
  }
}

export type ResourceOptions = { ttl?: number; enabled?: boolean };

/**
 * Komponent uchun: `{ data, error, refresh }`. Serverda va gidratatsiyada
 * `data` — undefined (server keshni bilmaydi), yuklash esa effektda boshlanadi.
 */
export function useResource<T>(
  key: string,
  loader: () => Promise<T>,
  { ttl = 60_000, enabled = true }: ResourceOptions = {},
): { data: T | undefined; error: Error | undefined; refresh: () => Promise<T | undefined> } {
  // Yuklovchi har renderda yangi funksiya bo'ladi — effektni qayta ishga tushirmaslik uchun ref
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const data = useSyncExternalStore(
    subscribe,
    () => store.get(key)?.value as T | undefined,
    () => undefined,
  );
  const error = useSyncExternalStore(
    subscribe,
    () => store.get(key)?.error,
    () => undefined,
  );

  // Kalit `invalidate` bilan o'chirilsa (kirish/ro'yxatdan o'tishda) kalit o'zgarmaydi, lekin
  // yozuv yo'qoladi: `present` o'zgarib, effekt qayta yuklashni boshlaydi (sarlavhadagi XP
  // va maskot bo'sh qolib ketmasin).
  const present = useSyncExternalStore(
    subscribe,
    () => store.has(key),
    () => true,
  );

  useEffect(() => {
    if (!enabled) return;
    read<T>(key, () => loaderRef.current(), ttl).catch(() => undefined);
  }, [key, enabled, ttl, present]);

  const refresh = useCallback(
    () => reload<T>(key, () => loaderRef.current()).catch(() => undefined),
    [key],
  );

  return { data: enabled ? data : undefined, error: enabled ? error : undefined, refresh };
}
