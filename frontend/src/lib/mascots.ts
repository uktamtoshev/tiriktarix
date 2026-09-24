/**
 * Maskot katalogi — bola ro'yxatdan o'tganda tanlaydigan rasm (ClassDojo
 * dagi «monstr» kabi). Fayllar `public/mascots/{code}.svg`.
 *
 * MANBA VA LITSENZIYA. DiceBear (dicebear.com) ning CC0 1.0 (jamoat mulki)
 * uslublari: «critters», «clay», «sprouts», «moods», «voxel-bot». Muallifni
 * ko'rsatish talab qilinmaydi; CC BY uslublar ataylab olinmadi.
 *
 * Oilalar va soni serverdagi `Mascots.java` bilan BIR XIL bo'lishi shart —
 * server katalogdan tashqari kodni rad etadi.
 */
export const MASCOT_FAMILIES: Record<string, number> = {
  critter: 20,
  clay: 12,
  sprout: 8,
  mood: 6,
  bot: 4,
};

/** Barcha kodlar, oilalar tartibida: critter-01 … bot-04. */
export const MASCOTS: string[] = Object.entries(MASCOT_FAMILIES).flatMap(([family, n]) =>
  Array.from({ length: n }, (_, i) => `${family}-${String(i + 1).padStart(2, "0")}`),
);

export function isMascot(code: string | null | undefined): code is string {
  return typeof code === "string" && MASCOTS.includes(code);
}

export function mascotSrc(code: string): string {
  return `/mascots/${code}.svg`;
}

/** Tasodifiy maskot — ro'yxatdan o'tishda boshlang'ich tanlov, bola almashtirishi mumkin. */
export function randomMascot(exclude?: string | null): string {
  const pool = exclude ? MASCOTS.filter((c) => c !== exclude) : MASCOTS;
  return pool[Math.floor(Math.random() * pool.length)];
}
