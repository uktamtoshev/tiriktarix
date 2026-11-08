"use client";

import { useEffect } from "react";
import { api, authApi, AvatarState, Era, getClientId, getToken, Hero, Profile } from "@/lib/api";
import { reload, peek, useResource } from "@/lib/cache";
import { Country, countryQuery } from "@/lib/country";

/**
 * Umumiy ma'lumot hook'lari: davrlar, ajdodlar, profil, avatar.
 *
 * Hammasi lib/cache.ts ustida turadi — sarlavha, maskot va to'qqizta sahifa
 * bir xil ma'lumotni qayta-qayta so'ramaydi (B44). Kalitlar:
 *   eras:{country}, heroes:{country}   — 10 daqiqa (katalog kamdan-kam o'zgaradi);
 *   profile:{clientId}                  — 30 soniya + «tirik-xp» voqeasi;
 *   avatar                              — token bo'lsagina.
 * Kirish va chiqishda `profile:` / `avatar` kalitlari api.ts dagi
 * saveSession()/logout() ichida o'chiriladi.
 */

/** Katalog (davrlar, ajdodlar) TTL — 10 daqiqa. */
export const CATALOG_TTL_MS = 600_000;
const PROFILE_TTL_MS = 30_000;
const AVATAR_TTL_MS = 60_000;

/** Yuklanmagan ro'yxat o'rniga — BIR XIL havola (effekt bog'liqliklarida har renderda yangi [] bo'lmasin). */
export const NO_ERAS: Era[] = [];
export const NO_HEROES: Hero[] = [];

export const erasKey = (country: Country) => `eras:${country}`;
export const heroesKey = (country: Country) => `heroes:${country}`;
export const loadEras = (country: Country) => api<Era[]>(`/api/eras${countryQuery(country)}`);
export const loadHeroes = (country: Country) => api<Hero[]>(`/api/heroes${countryQuery(country)}`);

/** Davrlar ro'yxati. `data` — yuklanguncha undefined. */
export function useEras(country: Country) {
  return useResource<Era[]>(erasKey(country), () => loadEras(country), { ttl: CATALOG_TTL_MS });
}

/** Ajdodlar ro'yxati (yengil — tarjimai holsiz). */
export function useHeroes(country: Country) {
  return useResource<Hero[]>(heroesKey(country), () => loadHeroes(country), { ttl: CATALOG_TTL_MS });
}

const profileKey = () => `profile:${getClientId()}`;
const loadProfile = () => api<Profile>(`/api/profile/${getClientId()}`);

let xpListening = false;

/**
 * «tirik-xp» voqeasi (sinov, film, suhbat…) — joriy profilni qiymatini
 * O'CHIRMAY qayta yuklaydi: shapkadagi XP yo'qolib qolmaydi, yangi qiymat
 * kelgach almashadi. Tinglovchi butun umr bitta (modul darajasida).
 */
function ensureXpListener(): void {
  if (xpListening || typeof window === "undefined") return;
  xpListening = true;
  window.addEventListener("tirik-xp", () => {
    const key = profileKey();
    if (peek(key) !== undefined) reload(key, loadProfile).catch(() => undefined);
  });
}

/**
 * Joriy qurilmaning profili (XP, seriya, qalqon…). `enabled=false` — hech
 * narsa so'ralmaydi (masalan, ariza bergan o'qituvchi uchun maskot).
 */
export function useProfile(enabled = true) {
  useEffect(() => {
    if (enabled) ensureXpListener();
  }, [enabled]);
  return useResource<Profile>(profileKey(), loadProfile, { ttl: PROFILE_TTL_MS, enabled });
}

/** Qahramon (avatar) holati — faqat hisobga kirgan bo'lsa so'raladi. */
export function useAvatar() {
  return useResource<AvatarState>("avatar", () => authApi<AvatarState>("/api/avatar"), {
    ttl: AVATAR_TTL_MS,
    enabled: Boolean(getToken()),
  });
}
