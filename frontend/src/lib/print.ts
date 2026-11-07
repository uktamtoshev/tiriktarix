import type { Lang } from "@/lib/lang";
import type { PrintPack, PrintQuestion } from "@/lib/teacher";

/**
 * Chop etish materiallari (B63): toza funksiyalar — aralashtirish, ikki variant,
 * kalit, varaqlarga bo'lish, matn tozalash. Tarmoq va DOM yo'q.
 */

/** Variant harflari: A, B, C, D (savolda ko'proq javob bo'lsa — E...). */
export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
export type Letter = (typeof LETTERS)[number];

export type PrintType = "test" | "cards" | "packet";
export const PRINT_TYPES: PrintType[] = ["test", "cards", "packet"];
/** «Soni» tanlovi: serverdagi 5..20 chegarasiga mos. */
export const PRINT_SIZES = [5, 10, 15, 20] as const;
/** Bir varaqdagi kartochkalar soni: 2 ustun × 4 qator. */
export const CARDS_PER_SHEET = 8;
/** Kartochka orqa tomonidagi fakt uzunligi (belgi). */
export const FACT_MAX = 260;

export type VariantItem = {
  q: PrintQuestion;
  /** order[ekranIndeksi] = asl indeks (lib/quiz.ts optionOrders bilan bir xil ma'noda). */
  order: number[];
  correctLetter: Letter;
};
export type Variant = { no: 1 | 2; items: VariantItem[] };

/** Kichik tez PRNG (mulberry32): bir xil seed — bir xil ketma-ketlik. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates, aniq (deterministik) — kirish massivi o'zgarmaydi. */
export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = items.slice();
  const rnd = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function letterAt(i: number): Letter {
  return LETTERS[Math.min(Math.max(i, 0), LETTERS.length - 1)];
}

function makeVariant(no: 1 | 2, questions: PrintQuestion[], seed: number, avoid?: PrintQuestion[]): Variant {
  let ordered = seededShuffle(questions, seed);
  // Ikkinchi variantda savollar tartibi birinchisiga tasodifan tushmasin (>= 2 savol)
  if (avoid && ordered.length > 1 && ordered.every((q, i) => q === avoid[i])) {
    ordered = [...ordered.slice(1), ordered[0]];
  }
  const items = ordered.map((q, idx) => {
    const indices = q.options.map((_, i) => i);
    const order = seededShuffle(indices, seed * 31 + idx * 7919 + (q.id ?? 0));
    return { q, order, correctLetter: letterAt(order.indexOf(q.correctIndex)) };
  });
  return { no, items };
}

/** Ikki variant: 1 — `seed`, 2 — `seed + 1` (savollar va javoblar tartibi har birida alohida). */
export function buildVariants(questions: PrintQuestion[], seed: number): [Variant, Variant] {
  const v1 = makeVariant(1, questions, seed);
  const v2 = makeVariant(2, questions, seed + 1, v1.items.map((i) => i.q));
  return [v1, v2];
}

/** Kalit jadvali qatorlari: № → to'g'ri harf. */
export function keyRows(variant: Variant): { n: number; letter: Letter }[] {
  return variant.items.map((it, i) => ({ n: i + 1, letter: it.correctLetter }));
}

/** Massivni `size` talik bo'laklarga bo'ladi (kartochkalarni varaqlarga yoyish uchun). */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  const step = Math.max(1, Math.floor(size));
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += step) out.push(items.slice(i, i + step));
  return out;
}

/** Markdown belgilarini olib tashlaydi: sarlavha (#), qalin/kursiv (*, _), iqtibos (>), ro'yxat belgilari. */
export function stripMarkdown(text: string | null | undefined): string {
  if (!text) return "";
  const paragraphs: string[] = [];
  let cur: string[] = [];
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw
      .trim()
      .replace(/^(#{1,6}\s+|>\s*|[-*+]\s+)/, "")
      .replace(/\*\*|__|\*/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!line) {
      if (cur.length) paragraphs.push(cur.join(" "));
      cur = [];
    } else {
      cur.push(line);
    }
  }
  if (cur.length) paragraphs.push(cur.join(" "));
  return paragraphs.join("\n\n");
}

/** `max` belgidan oshsa — oxirgi to'liq gapgacha, juda qisqa bo'lib qolsa — so'z chegarasida «…». */
export function cutAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  let end = -1;
  for (let i = head.length - 1; i >= 0; i--) {
    if (/[.!?]/.test(head[i]) && (i === head.length - 1 || /\s/.test(head[i + 1]))) {
      end = i;
      break;
    }
  }
  if (end >= max / 4) return head.slice(0, end + 1);
  const space = head.lastIndexOf(" ");
  return `${(space > 0 ? head.slice(0, space) : head).trim()}…`;
}

/** Til bo'yicha tanlash: ruscha bo'sh bo'lsa — o'zbekcha. */
export function pickText(ru: string | null | undefined, uz: string | null | undefined, lang: Lang): string {
  return (lang === "ru" && ru ? ru : uz) ?? "";
}

/** Savol variantlari tilga qarab; ruscha ro'yxat uzunligi mos kelmasa — o'zbekcha (indekslar umumiy, kalit buzilmaydi). */
export function printOptions(q: PrintQuestion, lang: Lang): string[] {
  return lang === "ru" && q.optionsRu && q.optionsRu.length === q.options.length ? q.optionsRu : q.options;
}

/** Mavzu nomi tilga qarab. */
export function scopeTitle(pack: Pick<PrintPack, "titleUz" | "titleRu">, lang: Lang): string {
  return pickText(pack.titleRu, pack.titleUz, lang);
}

/** Muhokama savollari: ruscha ro'yxat bo'sh bo'lmasa (ba'zi savollarda ruscha matn yo'q — ular tashlangan) — ruscha, aks holda o'zbekcha. */
export function discussionFor(pack: Pick<PrintPack, "discussionUz" | "discussionRu">, lang: Lang): string[] {
  return lang === "ru" && pack.discussionRu.length > 0 ? pack.discussionRu : pack.discussionUz;
}

/** URL parametrlari: noto'g'ri qiymat — standart. */
export function parseType(raw: string | null): PrintType {
  return PRINT_TYPES.includes(raw as PrintType) ? (raw as PrintType) : "test";
}
export function parseSize(raw: string | null): number {
  const n = Number(raw);
  return (PRINT_SIZES as readonly number[]).includes(n) ? n : 10;
}
export function parseSeed(raw: string | null): number | null {
  if (raw === null || !/^\d{1,9}$/.test(raw)) return null;
  return Number(raw);
}
/** Birinchi ochilishda tasodifiy seed (URL ga yoziladi — sahifani yangilash o'sha variantni beradi). */
export function randomSeed(): number {
  return 1 + Math.floor(Math.random() * 999_999);
}

/** Sinf sahifasidan havola: scope «era:x» ichidagi ikki nuqta kodlanadi. */
export function printHref(scope: string, type: PrintType, n?: number): string {
  return `/oqituvchi/chop/${encodeURIComponent(scope)}?type=${type}${n ? `&n=${n}` : ""}`;
}

/** Chop etish faqat era:/hero: mavzularini qo'llaydi (film: — yo'q). */
export function isPrintableScope(scope: string | null | undefined): boolean {
  return !!scope && /^(era|hero):.+/.test(scope);
}
