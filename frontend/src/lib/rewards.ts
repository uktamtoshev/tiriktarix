import type { Achievement, Rank } from "./api";

/**
 * Yangi unvon va yangi medalni aniqlash (W4.2, W4.3). Server «yangi» degan
 * belgi bermaydi, shuning uchun mijoz oxirgi ko'rganini eslab qoladi
 * (localStorage, profil kaliti bo'yicha) va farqni marosim bilan ko'rsatadi.
 *
 * Asosiy qoida — **birinchi ko'rish jim**: eslab qolingan holat yo'q bo'lsa
 * (yangi qurilma, tozalangan xotira, boshqa profil), hozirgi holat shunchaki
 * yoziladi. Aks holda tarixi bor har bir bola eski medallar ketma-ketligini
 * ko'rardi.
 */

export type RewardBaseline = {
  /** Oxirgi ko'rilgan unvonning minLevel qiymati. */
  rankMin?: number;
  /** Olingan medallar kodi. */
  medals?: string[];
};

const KEY = (clientId: string) => `tirik-mukofot:${clientId}`;

export function loadBaseline(clientId: string): RewardBaseline {
  try {
    const raw = window.localStorage.getItem(KEY(clientId));
    if (!raw) return {};
    const v = JSON.parse(raw) as RewardBaseline;
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function saveBaseline(clientId: string, next: RewardBaseline): void {
  try {
    window.localStorage.setItem(KEY(clientId), JSON.stringify(next));
  } catch {
    // xususiy rejim — bu sessiyada marosim baribir bir marta chiqadi (xotiradagi holat)
  }
}

/** Darajaga mos unvon: minLevel bo'yicha (nomi bo'yicha emas), eng yuqorisi. */
export function rankForLevel(ranks: Rank[], level: number): Rank | null {
  let found: Rank | null = null;
  for (const r of ranks) {
    if (r.minLevel <= level && (!found || r.minLevel > found.minLevel)) found = r;
  }
  return found;
}

/**
 * Unvon o'zgardimi. Har daraja ko'tarilishi yangi unvon emas — faqat unvon
 * pog'onasi oshganda. Pasaysa (hisob almashgan) — jim yangilanadi.
 */
export function diffRank(
  prevMin: number | undefined,
  ranks: Rank[],
  level: number,
): { promoted: Rank | null; rankMin: number | undefined } {
  const current = rankForLevel(ranks, level);
  if (!current) return { promoted: null, rankMin: prevMin };
  if (prevMin === undefined) return { promoted: null, rankMin: current.minLevel };
  return {
    promoted: current.minLevel > prevMin ? current : null,
    rankMin: current.minLevel,
  };
}

/**
 * Yangi olingan medallar. Bir vaqtda bir nechta bo'lsa — birinchisi marosimda,
 * qolgani «+N» bo'lib yoziladi (ketma-ket N ta marosim emas).
 */
export function diffMedals(
  prev: string[] | undefined,
  achievements: Achievement[],
): { fresh: Achievement[]; medals: string[] } {
  const earned = achievements.filter((a) => a.earned);
  const medals = earned.map((a) => a.code);
  if (prev === undefined) return { fresh: [], medals };
  const seen = new Set(prev);
  return { fresh: earned.filter((a) => !seen.has(a.code)), medals };
}
