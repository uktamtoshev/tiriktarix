import type { Era, Hero } from "@/lib/api";

/**
 * Server komponentlari uchun backend so'rovlari.
 *
 * NEGA ALOHIDA FAYL. `lib/api.ts` klient modullarini (kesh, til, test xotirasi)
 * tortib keladi — server komponentiga uni import qilish xavfli. Bu yerda faqat
 * oddiy `fetch` va manzil.
 *
 * QOIDA: server so'rovi sahifani HECH QACHON sekinlashtirmasin va yiqitmasin.
 * Backend javob bermasa yoki xato qaytarsa — `null`, sahifa esa avvalgidek
 * ma'lumotni klientda yuklaydi.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://api.tiriktarix.uz";

/** Server kutadigan eng ko'p vaqt: undan oshsa sahifa ma'lumotsiz beriladi. */
const SERVER_FETCH_TIMEOUT_MS = 2500;

/** Katalog keshining umri (lib/catalog.tsx dagi CATALOG_TTL_MS bilan bir xil — 10 daqiqa). */
const CATALOG_REVALIDATE_S = 600;

async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      next: { revalidate: CATALOG_REVALIDATE_S },
      signal: AbortSignal.timeout(SERVER_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** O'zbek katalogidagi davr (standart tarix). Topilmasa yoki xato bo'lsa — `null`. */
export async function serverEra(code: string): Promise<Era | null> {
  const eras = await serverGet<Era[]>("/api/eras");
  if (!Array.isArray(eras)) return null;
  return eras.find((e) => e.code === code) ?? null;
}

/** Ajdod (to'liq portret manzili uchun). Topilmasa yoki xato bo'lsa — `null`. */
export async function serverHero(slug: string): Promise<Hero | null> {
  const hero = await serverGet<Hero>(`/api/heroes/${encodeURIComponent(slug)}`);
  return hero && typeof hero === "object" && hero.slug === slug ? hero : null;
}
