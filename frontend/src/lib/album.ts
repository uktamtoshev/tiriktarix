/**
 * «Ajdodlar albomi» (B48): har bir ajdod — bitta karta.
 *
 * Bu yerda React yo'q: API chaqiruvi, bo'limlarga ajratish, maslahat va
 * «ko'rilgan kartalar» xotirasi (localStorage). Ochilish qoidasining o'zi
 * serverda (AlbumService.cardOf) — bu yerda faqat uning natijasi ko'rsatiladi.
 */
import { authApi, Era, getClientId, Hero } from "@/lib/api";
import { Country, countryQuery } from "@/lib/country";
import type { Texts } from "@/lib/lang";

export type FameTier = Hero["fameTier"];

export type AlbumCard = {
  slug: string;
  opened: boolean;
  /**
   * Qanday ochilgan; yopiq kartada — null. KIMBU — «Kim bu?» kun jumbog'ida topilgan (B47).
   * Noma'lum qiymat oddiy «ochilgan» deb ko'rsatiladi.
   */
  via: "TALK" | "QUIZ" | "KIMBU" | null;
  /** To'g'ri javob berilgan turli savollar soni (0..QUIZ_TO_OPEN). */
  correct: number;
  /** Ajdodning savollar bankida savoli bormi — yo'q bo'lsa «Mini-test» tugmasi chiqmaydi. */
  hasQuestions: boolean;
};

/** GET /api/profile/{clientId}/album — kalitlar: ajdod slug i (shon-shuhrat tartibida). */
export type Album = {
  country: string;
  opened: number;
  total: number;
  cards: Record<string, AlbumCard>;
};

export type AlbumEntry = { hero: Hero; card: AlbumCard };

export type AlbumSection = {
  /** null — davri yo'q yoki ro'yxatda bo'lmagan davr ajdodlari («Boshqa ajdodlar»). */
  era: Era | null;
  entries: AlbumEntry[];
  opened: number;
  total: number;
  /** Davr to'liq yig'ilgan — zar hoshiya va toj. «Boshqa» bo'limida hech qachon. */
  complete: boolean;
};

/** Serverdagi AlbumService.QUIZ_TO_OPEN ning oynasi. */
export const QUIZ_TO_OPEN = 2;

/** Hisobga bog'langan profilni faqat egasi o'qiydi — authApi token bo'lsa o'zi qo'shadi. */
export function fetchAlbum(country: Country): Promise<Album> {
  return authApi<Album>(`/api/profile/${getClientId()}/album${countryQuery(country)}`);
}

export const TIER_ORDER: FameTier[] = ["S", "A", "B", "C"];

/** Kamyoblik nomi — fame_tier dan (yangi kontent emas). */
export const RARITY_TXT: Texts<Record<FameTier, string>> = {
  uz: { S: "Afsonaviy", A: "Noyob", B: "Kamyob", C: "Oddiy" },
  ru: { S: "Легендарная", A: "Очень редкая", B: "Редкая", C: "Обычная" },
  en: { S: "Legendary", A: "Very rare", B: "Rare", C: "Common" },
  uk: { S: "Легендарна", A: "Дуже рідкісна", B: "Рідкісна", C: "Звичайна" },
};

/**
 * Kamyoblik hoshiyasi va muhri («Temir va zar» palitrasi). Zar ataylab yo'q —
 * u faqat to'liq yig'ilgan davr uchun, kamyoblik bilan adashmasin.
 */
export const RARITY_STYLE: Record<
  FameTier,
  { frame: string; badge: "qon" | "nil" | "feruza" | "dust"; glow: string }
> = {
  S: { frame: "border-qon", badge: "qon", glow: "shadow-[0_0_24px_-8px_rgba(155,46,34,0.8)]" },
  A: { frame: "border-nil", badge: "nil", glow: "shadow-[0_0_22px_-10px_rgba(90,130,200,0.8)]" },
  B: { frame: "border-feruza", badge: "feruza", glow: "shadow-[0_0_20px_-10px_rgba(79,199,194,0.7)]" },
  C: { frame: "border-steel-2", badge: "dust", glow: "" },
};

function closedCard(slug: string): AlbumCard {
  return { slug, opened: false, via: null, correct: 0, hasQuestions: false };
}

/** Ajdodning kartasi; serverda yo'q bo'lsa (kesh eskirgan) — yopiq. */
export function cardFor(album: Album | null, slug: string): AlbumCard {
  return album?.cards[slug] ?? closedCard(slug);
}

/**
 * Albomni davrlar bo'yicha bo'limlarga ajratish. Davrlar `ordinal` bo'yicha,
 * bo'lim ichida — server bergan ajdodlar tartibi (shon-shuhrat). Davri yo'q
 * yoki ro'yxatda yo'q davr ajdodlari — oxirgi «Boshqa» bo'limida.
 */
export function albumSections(eras: Era[], heroes: Hero[], album: Album | null): AlbumSection[] {
  const ordered = [...eras].sort((a, b) => a.ordinal - b.ordinal);
  const byEra = new Map<number, AlbumEntry[]>();
  for (const e of ordered) byEra.set(e.id, []);
  const other: AlbumEntry[] = [];

  for (const hero of heroes) {
    const entry = { hero, card: cardFor(album, hero.slug) };
    const bucket = hero.eraId === null ? undefined : byEra.get(hero.eraId);
    if (bucket) bucket.push(entry);
    else other.push(entry);
  }

  const section = (era: Era | null, entries: AlbumEntry[]): AlbumSection => {
    const opened = entries.filter((x) => x.card.opened).length;
    const total = entries.length;
    return { era, entries, opened, total, complete: era !== null && total > 0 && opened === total };
  };

  const out: AlbumSection[] = [];
  for (const e of ordered) {
    const entries = byEra.get(e.id) ?? [];
    if (entries.length > 0) out.push(section(e, entries));
  }
  if (other.length > 0) out.push(section(null, other));
  return out;
}

/** Yopiq karta maslahati: doim «gaplash»; savoli bo'lsa — yana nechta to'g'ri javob kerak. */
export function hintOf(card: AlbumCard): { talk: true; quizLeft: number | null } {
  return {
    talk: true,
    quizLeft: card.hasQuestions ? Math.max(0, QUIZ_TO_OPEN - card.correct) : null,
  };
}

export function tierCounts(entries: AlbumEntry[]): Record<FameTier, { opened: number; total: number }> {
  const out = {
    S: { opened: 0, total: 0 },
    A: { opened: 0, total: 0 },
    B: { opened: 0, total: 0 },
    C: { opened: 0, total: 0 },
  } satisfies Record<FameTier, { opened: number; total: number }>;
  for (const { hero, card } of entries) {
    const bucket = out[hero.fameTier] ?? out.C;
    bucket.total += 1;
    if (card.opened) bucket.opened += 1;
  }
  return out;
}

// ===================== Ko'rilgan kartalar (shu qurilmada) =====================

const SEEN_PREFIX = "tirik-albom-seen:";

/** Bola allaqachon ochiq holda ko'rgan kartalar. null — kalit yo'q, buzilgan yoki localStorage ishlamaydi. */
export function readSeen(clientId: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(SEEN_PREFIX + clientId);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((x): x is string => typeof x === "string");
  } catch {
    return null;
  }
}

/** Ko'rilganlarga qo'shish (birlashma). Xotira ishlamasa — jim. */
export function markSeen(clientId: string, slugs: string[]): void {
  try {
    const merged = new Set(readSeen(clientId) ?? []);
    for (const s of slugs) merged.add(s);
    window.localStorage.setItem(SEEN_PREFIX + clientId, JSON.stringify([...merged]));
  } catch {
    // Maxfiy rejim yoki to'lgan xotira — bayram keyingi safar qaytariladi, zarari yo'q
  }
}

/**
 * Qaysi yangi kartalar aylanib ochilsin. Birinchi tashrifda (seen === null) bola
 * o'nlab suhbatni to'plagan bo'lishi mumkin — faqat birinchi `max` tasi
 * nishonlanadi. Oddiy tashrifda ham `max` dan ko'p aylanish yo'q.
 */
export function pickCelebrations(openedSlugs: string[], seen: string[] | null, max = 3): string[] {
  if (seen === null) return openedSlugs.slice(0, max);
  const known = new Set(seen);
  return openedSlugs.filter((s) => !known.has(s)).slice(0, max);
}

/** Profil plitkasidagi «+n yangi» — birinchi tashrifgacha 0 (bolani «+57» bilan qo'rqitmaymiz). */
export function unseenCount(album: Album, seen: string[] | null): number {
  if (seen === null) return 0;
  const known = new Set(seen);
  let n = 0;
  for (const card of Object.values(album.cards)) {
    if (card.opened && !known.has(card.slug)) n += 1;
  }
  return n;
}
