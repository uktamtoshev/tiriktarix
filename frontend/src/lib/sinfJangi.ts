import type { QuizQuestion } from "@/lib/api";
import type { Texts } from "@/lib/lang";

/**
 * «Sinf jangi» (B62): qurilmalarsiz, bitta ekranda jamoaviy o'yin — sof mantiq.
 *
 * React yo'q, tarmoq yo'q: butun o'yin shu fayldagi toza funksiyalar bilan
 * boshqariladi, shuning uchun savollar yuklangach internet uzilsa ham o'yin
 * davom etadi. Har funksiya yangi `Game` qaytaradi (eskisiga tegmaydi) —
 * React holati va sessionStorage bilan ishlash oson.
 *
 * Tasodif `rnd` parametri orqali kiritiladi: sinovda qat'iy qiymat beramiz.
 */

/** Plitka ostidagi sirli «tumor»lar. */
export type Tumar = "XAZINA" | "AYYOR_VAZIR" | "TULPOR" | "TAROZI";

export const TUMARS: Tumar[] = ["XAZINA", "AYYOR_VAZIR", "TULPOR", "TAROZI"];

export type Tile = {
  index: number;
  question: QuizQuestion;
  tumar: Tumar | null;
  used: boolean;
  /** Javob natijasi: true — ✓, false — ✗, null — plitka hali ochilmagan. */
  correct: boolean | null;
};

export type Team = { id: number; name: string; score: number };

/** Oxirgi javob nimaga olib kelgani — tumar sahnasi shundan chiziladi. */
export type LastEvent = {
  tile: number;
  team: number;
  correct: boolean;
  tumar: Tumar | null;
  /** AYYOR_VAZIR: ball olingan jamoa va necha ball olingani. */
  victim?: number;
  stolen?: number;
  /** TAROZI: o'rin almashgan jamoa. */
  partner?: number;
};

export type Game = {
  topic: { scope: string; label: string };
  tiles: Tile[];
  teams: Team[];
  turn: number;
  tumarsOn: boolean;
  finished: boolean;
  log: string[];
  last: LastEvent | null;
};

/** Jamoa nomlari — sulolalar (sodda, bolalarga tanish nomlar). */
export const DYNASTIES: Texts<string[]> = {
  uz: ["Temuriylar", "Somoniylar", "Xorazmshohlar", "Shayboniylar"],
  ru: ["Темуриды", "Саманиды", "Хорезмшахи", "Шейбаниды"],
};

export const POINTS_CORRECT = 10;
export const XAZINA_BONUS = 50;
export const VAZIR_STEAL = 20;

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;

/** sessionStorage kaliti: F5 darsning o'rtasida o'yinni o'chirmasin. */
export const STORAGE_KEY = "tirik-jang-holat";

/** Doska o'lchamlari — katta-kichik tartibida. */
const SIZES = [16, 12, 9, 8, 6, 4];

/**
 * Savollar soniga mos doska o'lchami: 16 ta yoki undan ko'p — 16; kamroq
 * bo'lsa 12, 9, 8, 6, 4 dan sig'adigan eng kattasi; 4 tadan kam — 0 (o'yin yo'q).
 */
export function boardSize(questions: number): number {
  for (const s of SIZES) {
    if (questions >= s) return s;
  }
  return 0;
}

/** Doska ustunlari: 16 → 4x4, 12 → 4x3, 9 → 3x3, 8 → 4x2, 6 → 3x2, 4 → 2x2. */
export function boardColumns(tiles: number): 2 | 3 | 4 {
  if (tiles === 9 || tiles === 6) return 3;
  if (tiles === 4) return 2;
  return 4;
}

/** Fisher–Yates; `rnd` kiritiladi (lib/quiz.ts dagi shuffled Math.random ga bog'liq). */
function shuffleWith<T>(items: T[], rnd: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeTiles(questions: QuizQuestion[], tumarsOn: boolean, rnd: () => number): Tile[] {
  const n = boardSize(questions.length);
  const picked = shuffleWith(questions, rnd).slice(0, n);
  const tumarAt = new Map<number, Tumar>();
  if (tumarsOn) {
    // Plitkalarning ~25 % i (aynan floor(n/4)): har tur navbat bilan
    const positions = shuffleWith(
      Array.from({ length: n }, (_, i) => i),
      rnd,
    ).slice(0, Math.floor(n / 4));
    positions.forEach((pos, k) => tumarAt.set(pos, TUMARS[k % TUMARS.length]));
  }
  return picked.map((question, index) => ({
    index,
    question,
    tumar: tumarAt.get(index) ?? null,
    used: false,
    correct: null,
  }));
}

/**
 * Yangi o'yin. Jamoalar 2..4 ta (ortig'i kesiladi); savollar 4 tadan kam
 * bo'lsa doska bo'sh chiqadi — chaqiruvchi `boardSize` bilan oldindan tekshiradi.
 */
export function createGame(
  questions: QuizQuestion[],
  teams: string[],
  tumarsOn: boolean,
  rnd: () => number = Math.random,
  topic: { scope: string; label: string } = { scope: "", label: "" },
): Game {
  const names = teams.slice(0, MAX_TEAMS);
  return {
    topic,
    tiles: makeTiles(questions, tumarsOn, rnd),
    teams: names.map((name, id) => ({ id, name, score: 0 })),
    turn: 0,
    tumarsOn,
    finished: false,
    log: [],
    last: null,
  };
}

/** O'sha mavzu, o'sha jamoalar, ball 0 dan — savollar qayta aralashtiriladi (tarmoqsiz «Yana o'ynash»). */
export function restart(game: Game, rnd: () => number = Math.random): Game {
  return createGame(
    game.tiles.map((t) => t.question),
    game.teams.map((t) => t.name),
    game.tumarsOn,
    rnd,
    game.topic,
  );
}

/** Ball bo'yicha tartib: ko'pi birinchi, tengda id kichigi oldin. Asl massivga tegmaydi. */
export function standings(game: Game): Team[] {
  return [...game.teams].sort((a, b) => b.score - a.score || a.id - b.id);
}

/** Eng ko'p ball to'plagan jamoa/jamoalar (durang bo'lsa bir nechta). */
export function winners(game: Game): Team[] {
  const [top] = standings(game);
  if (!top) return [];
  return game.teams.filter((t) => t.score === top.score);
}

/** `except` dan boshqa jamoalar orasida eng yuqori ballisi (tengda id kichigi). */
function leaderExcept(teams: Team[], except: number): Team | null {
  const others = teams.filter((t) => t.id !== except);
  if (others.length === 0) return null;
  return [...others].sort((a, b) => b.score - a.score || a.id - b.id)[0];
}

/**
 * Plitka javobi. Joriy jamoa to'g'ri javobga +10 oladi, plitka o'chadi, so'ng
 * (tumarlar yoqilgan bo'lsa) tumar ta'siri qo'llanadi va navbat keyingisiga
 * o'tadi. Allaqachon ochilgan plitka yoki tugagan o'yinda o'yin o'zgarmaydi.
 *
 * `tarozi.withTeam` — TAROZI da ball almashiladigan jamoa; berilmasa, boshqalar
 * orasidagi yetakchi bilan.
 */
export function answer(
  game: Game,
  tileIndex: number,
  correct: boolean,
  tarozi?: { withTeam: number },
): Game {
  const tile = game.tiles[tileIndex];
  if (game.finished || !tile || tile.used) return game;

  const me = game.turn;
  const teams = game.teams.map((t) => ({ ...t }));
  const log = [...game.log];
  const mine = teams[me];
  const label = `#${tileIndex + 1} · ${mine.name}`;
  const last: LastEvent = { tile: tileIndex, team: me, correct, tumar: null };

  if (correct) mine.score += POINTS_CORRECT;
  log.push(`${label} · ${correct ? "+" + POINTS_CORRECT : "0"}`);

  if (game.tumarsOn && tile.tumar) {
    last.tumar = tile.tumar;
    switch (tile.tumar) {
      case "XAZINA":
        mine.score += XAZINA_BONUS;
        log.push(`${label} · XAZINA +${XAZINA_BONUS}`);
        break;
      case "AYYOR_VAZIR": {
        const victim = leaderExcept(teams, me);
        if (victim) {
          const stolen = Math.min(VAZIR_STEAL, victim.score);
          victim.score -= stolen;
          mine.score += stolen;
          last.victim = victim.id;
          last.stolen = stolen;
          log.push(`${label} · AYYOR_VAZIR ${victim.name} −${stolen}`);
        }
        break;
      }
      case "TULPOR": {
        const rival = leaderExcept(teams, me);
        // Allaqachon qat'iy birinchi bo'lsa — o'zgarishsiz
        if (rival && mine.score <= rival.score) {
          mine.score = rival.score + POINTS_CORRECT;
        }
        log.push(`${label} · TULPOR`);
        break;
      }
      case "TAROZI": {
        const wanted = tarozi && tarozi.withTeam !== me ? teams.find((t) => t.id === tarozi.withTeam) : undefined;
        const partner = wanted ?? leaderExcept(teams, me);
        if (partner) {
          [mine.score, partner.score] = [partner.score, mine.score];
          last.partner = partner.id;
          log.push(`${label} · TAROZI ${partner.name}`);
        }
        break;
      }
    }
  }

  const tiles = game.tiles.map((t) => (t.index === tileIndex ? { ...t, used: true, correct } : t));
  return {
    ...game,
    tiles,
    teams,
    turn: (me + 1) % teams.length,
    finished: tiles.every((t) => t.used),
    log,
    last,
  };
}

/** Ochilgan plitkalar soni (progress uchun). */
export function usedCount(game: Game): number {
  return game.tiles.filter((t) => t.used).length;
}

// ---------------- sessionStorage uchun ----------------

export function serialize(game: Game): string {
  return JSON.stringify(game);
}

function isQuestion(v: unknown): v is QuizQuestion {
  if (typeof v !== "object" || v === null) return false;
  const q = v as Record<string, unknown>;
  return typeof q.id === "number" && typeof q.questionUz === "string" && Array.isArray(q.options);
}

/** Saqlangan matndan o'yinni tiklash. Buzuq yoki begona JSON — null. */
export function restore(raw: string | null): Game | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const g = v as Partial<Game>;
    if (!Array.isArray(g.tiles) || !Array.isArray(g.teams) || typeof g.turn !== "number") return null;
    if (g.teams.length < MIN_TEAMS || g.teams.length > MAX_TEAMS) return null;
    if (g.turn < 0 || g.turn >= g.teams.length) return null;
    if (g.tiles.length === 0 || g.tiles.some((t) => !t || !isQuestion(t.question) || typeof t.used !== "boolean")) return null;
    if (g.teams.some((t) => !t || typeof t.name !== "string" || typeof t.score !== "number")) return null;
    return {
      topic: g.topic && typeof g.topic.label === "string" ? { scope: String(g.topic.scope ?? ""), label: g.topic.label } : { scope: "", label: "" },
      tiles: g.tiles.map((t, i) => ({
        index: i,
        question: t.question,
        tumar: t.tumar && (TUMARS as string[]).includes(t.tumar) ? t.tumar : null,
        used: t.used,
        correct: typeof t.correct === "boolean" ? t.correct : null,
      })),
      teams: g.teams.map((t, id) => ({ id, name: t.name, score: t.score })),
      turn: g.turn,
      tumarsOn: g.tumarsOn === true,
      finished: g.tiles.every((t) => t.used),
      log: Array.isArray(g.log) ? g.log.filter((l): l is string => typeof l === "string") : [],
      last: null,
    };
  } catch {
    return null;
  }
}

/** sessionStorage dan o'qish (xato bo'lsa — null). */
export function loadSaved(): Game | null {
  try {
    return restore(window.sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveGame(game: Game): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, serialize(game));
  } catch {
    // shaxsiy rejim — o'yin xotirada davom etadi
  }
}

export function clearSaved(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // e'tiborsiz
  }
}
