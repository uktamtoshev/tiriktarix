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
  en: ["Timurids", "Samanids", "Khwarazmshahs", "Shaybanids"],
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

// =====================================================================
// «Qal'ani himoya qil» (B88): butun sinf bitta jamoa — qo'shinga qarshi
// =====================================================================
//
// Ikkinchi rejim: jamoalar yo'q, butun sinf qal'ani himoya qiladi. To'g'ri
// javob qo'shin kuchini kamaytiradi, xato qo'shinni devorga bir qadam
// yaqinlashtiradi. Tumarlar sinfga umumiy yordam: qo'shimcha zarba, qo'shin
// chekinishi, qalqon, xatoni kechirish. Jamoaviy `Game` formati o'zgarmaydi —
// eski saqlanmalar (`STORAGE_KEY`) avvalgidek tiklanadi.

/** O'yin turi: jamoalar jangi yoki qal'a himoyasi. */
export type JangMode = "jamoa" | "qala";

/** Qamal natijasi: qo'shin yengildi / qal'a oxirigacha chidadi / qo'shin devorga yetdi. */
export type SiegeOutcome = "won" | "held" | "lost";

/** Oxirgi javob nimaga olib kelgani — tablo va tumar sahnasi shundan chiziladi. */
export type SiegeEvent = {
  tile: number;
  correct: boolean;
  /** Qo'shinga berilgan jami zarba (tumar bilan). */
  damage: number;
  /** Qo'shin bir qadam yaqinlashdimi. */
  advanced: boolean;
  /** Qalqon qo'shinni to'xtatdimi. */
  shieldUsed: boolean;
  /** TAROZI xatoni kechirdimi. */
  taroziSaved: boolean;
  /** AYYOR_VAZIR qo'shinni ortga surdimi. */
  pushedBack: boolean;
  tumar: Tumar | null;
};

export type Siege = {
  mode: "qala";
  topic: { scope: string; label: string };
  tiles: Tile[];
  tumarsOn: boolean;
  armyMax: number;
  armyHp: number;
  /** Boshlang'ich masofa (qo'shindan devorgacha qadamlar). */
  wallSteps: number;
  /** Hozirgi masofa: 0 — qo'shin devorda. */
  distance: number;
  shields: number;
  hits: number;
  misses: number;
  outcome: SiegeOutcome | null;
  /** Maqtov uchun sinf (ixtiyoriy). */
  classId: number | null;
  last: SiegeEvent | null;
};

/** To'g'ri javob zarbasi. */
export const QALA_DAMAGE = 10;
/** G'alaba uchun kerakli to'g'ri javoblar ulushi. */
export const QALA_WIN_SHARE = 0.6;
export const QALA_XAZINA_DAMAGE = 10;
export const QALA_TAROZI_DAMAGE = 5;
export const QALA_MAX_SHIELDS = 2;
/** sessionStorage kaliti (jamoaviy o'yindan alohida). */
export const SIEGE_STORAGE_KEY = "tirik-qala-holat";

/**
 * Qamal o'lchamlari. Tumarsiz aynan bitta natija bo'ladi: `hitsNeeded` ta
 * to'g'ri javob — qo'shin yengiladi, `wallSteps` ta xato — devorga yetadi,
 * hitsNeeded + wallSteps = plitkalar + 1, shuning uchun ikkalasi birga bo'lmaydi.
 * 16 → 10 va 7; 12 → 8 va 5; 9 → 6 va 4; 4 → 3 va 2.
 */
export function siegeParams(tiles: number): { hitsNeeded: number; armyMax: number; wallSteps: number } {
  // 1e-9 — suzuvchi nuqta xatosi (masalan 5 × 0.6 = 3.0000000000000004) ceil ni buzmasin
  const hitsNeeded = Math.ceil(tiles * QALA_WIN_SHARE - 1e-9);
  return { hitsNeeded, armyMax: hitsNeeded * QALA_DAMAGE, wallSteps: tiles - hitsNeeded + 1 };
}

/** Yangi qamal: plitkalar jamoaviy o'yindagi kabi (`makeTiles`), qo'shin to'liq kuchda. */
export function createSiege(
  questions: QuizQuestion[],
  tumarsOn: boolean,
  rnd: () => number = Math.random,
  topic: { scope: string; label: string } = { scope: "", label: "" },
  classId: number | null = null,
): Siege {
  const tiles = makeTiles(questions, tumarsOn, rnd);
  const { armyMax, wallSteps } = siegeParams(tiles.length);
  return {
    mode: "qala",
    topic,
    tiles,
    tumarsOn,
    armyMax,
    armyHp: armyMax,
    wallSteps,
    distance: wallSteps,
    shields: 0,
    hits: 0,
    misses: 0,
    outcome: null,
    classId,
    last: null,
  };
}

/** Holatdan natija: qo'shin kuchi 0 → won; masofa 0 → lost; hamma plitka ochiq → held. */
function outcomeOf(armyHp: number, distance: number, tiles: Tile[]): SiegeOutcome | null {
  if (armyHp === 0) return "won";
  if (distance === 0) return "lost";
  if (tiles.length > 0 && tiles.every((t) => t.used)) return "held";
  return null;
}

/**
 * Plitka javobi (toza funksiya). Ochilgan plitka yoki tugagan qamalda holat
 * o'zgarmaydi. Tartib: javob → xato bo'lsa qo'shin yurishi (TAROZI/qalqon
 * to'xtatadi) → tumar (xatoda ham) → zarba → natija. Tumar natijadan OLDIN
 * qo'llanadi: ayyor vazir oxirgi daqiqada qal'ani qutqarishi mumkin.
 */
export function siegeAnswer(s: Siege, tileIndex: number, correct: boolean): Siege {
  const tile = s.tiles[tileIndex];
  if (s.outcome !== null || !tile || tile.used) return s;

  const tumar = s.tumarsOn ? tile.tumar : null;
  let damage = 0;
  let hits = s.hits;
  let misses = s.misses;
  let distance = s.distance;
  let shields = s.shields;
  let advanced = false;
  let shieldUsed = false;
  let taroziSaved = false;
  let pushedBack = false;

  if (correct) {
    damage = QALA_DAMAGE;
    hits += 1;
  } else {
    misses += 1;
    if (tumar === "TAROZI") {
      taroziSaved = true;
    } else if (shields > 0) {
      shields -= 1;
      shieldUsed = true;
    } else {
      distance -= 1;
      advanced = true;
    }
  }

  switch (tumar) {
    case "XAZINA":
      damage += QALA_XAZINA_DAMAGE;
      break;
    case "AYYOR_VAZIR": {
      const before = distance;
      distance = Math.min(s.wallSteps, distance + 1);
      pushedBack = distance !== before;
      break;
    }
    case "TULPOR":
      shields = Math.min(QALA_MAX_SHIELDS, shields + 1);
      break;
    case "TAROZI":
      if (correct) damage += QALA_TAROZI_DAMAGE;
      break;
    default:
      break;
  }

  const armyHp = Math.max(0, s.armyHp - damage);
  const tiles = s.tiles.map((t) => (t.index === tileIndex ? { ...t, used: true, correct } : t));
  return {
    ...s,
    tiles,
    armyHp,
    distance,
    shields,
    hits,
    misses,
    outcome: outcomeOf(armyHp, distance, tiles),
    last: { tile: tileIndex, correct, damage, advanced, shieldUsed, taroziSaved, pushedBack, tumar },
  };
}

export function siegeFinished(s: Siege): boolean {
  return s.outcome !== null;
}

/** «held» ham sinf g'alabasi: qal'a oxirigacha chidadi. */
export function siegeVictory(s: Siege): boolean {
  return s.outcome === "won" || s.outcome === "held";
}

/** Qo'shin kuchi foizda (0..100). */
export function armyPercent(s: Siege): number {
  return s.armyMax > 0 ? Math.round((s.armyHp / s.armyMax) * 100) : 0;
}

export function siegeUsedCount(s: Siege): number {
  return s.tiles.filter((t) => t.used).length;
}

/** O'sha savollar qayta aralashtiriladi, kuch/masofa/qalqon boshidan — tarmoqsiz «Revansh». */
export function restartSiege(s: Siege, rnd: () => number = Math.random): Siege {
  return createSiege(
    s.tiles.map((t) => t.question),
    s.tumarsOn,
    rnd,
    s.topic,
    s.classId,
  );
}

export function serializeSiege(s: Siege): string {
  return JSON.stringify(s);
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Saqlangan matndan qamalni tiklash. Buzuq, begona yoki jamoaviy JSON — null. */
export function restoreSiege(raw: string | null): Siege | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const g = v as Partial<Siege>;
    if (g.mode !== "qala") return null;
    if (!Array.isArray(g.tiles) || g.tiles.length === 0) return null;
    if (g.tiles.some((t) => !t || !isQuestion(t.question) || typeof t.used !== "boolean")) return null;
    const { armyMax, armyHp, wallSteps, distance, shields, hits, misses } = g;
    if (![armyMax, armyHp, wallSteps, distance, shields, hits, misses].every(isNum)) return null;
    if (armyMax! <= 0 || armyHp! < 0 || armyHp! > armyMax!) return null;
    if (wallSteps! <= 0 || distance! < 0 || distance! > wallSteps!) return null;
    if (shields! < 0 || shields! > QALA_MAX_SHIELDS) return null;
    if (hits! < 0 || misses! < 0) return null;
    if (g.classId !== null && g.classId !== undefined && !isNum(g.classId)) return null;
    const tiles: Tile[] = g.tiles.map((t, i) => ({
      index: i,
      question: t.question,
      tumar: t.tumar && (TUMARS as string[]).includes(t.tumar) ? t.tumar : null,
      used: t.used,
      correct: typeof t.correct === "boolean" ? t.correct : null,
    }));
    return {
      mode: "qala",
      topic: g.topic && typeof g.topic.label === "string" ? { scope: String(g.topic.scope ?? ""), label: g.topic.label } : { scope: "", label: "" },
      tiles,
      tumarsOn: g.tumarsOn === true,
      armyMax: armyMax!,
      armyHp: armyHp!,
      wallSteps: wallSteps!,
      distance: distance!,
      shields: shields!,
      hits: hits!,
      misses: misses!,
      outcome: outcomeOf(armyHp!, distance!, tiles),
      classId: g.classId ?? null,
      last: null,
    };
  } catch {
    return null;
  }
}

export function loadSavedSiege(): Siege | null {
  try {
    return restoreSiege(window.sessionStorage.getItem(SIEGE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveSiege(s: Siege): void {
  try {
    window.sessionStorage.setItem(SIEGE_STORAGE_KEY, serializeSiege(s));
  } catch {
    // shaxsiy rejim — qamal xotirada davom etadi
  }
}

export function clearSavedSiege(): void {
  try {
    window.sessionStorage.removeItem(SIEGE_STORAGE_KEY);
  } catch {
    // e'tiborsiz
  }
}
