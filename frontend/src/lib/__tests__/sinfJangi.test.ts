import { describe, expect, it } from "vitest";
import type { QuizQuestion } from "../api";
import {
  answer, boardColumns, boardSize, createGame, restart, restore, serialize, standings, winners,
  XAZINA_BONUS, type Game, type Tumar,
} from "../sinfJangi";

/**
 * «Sinf jangi» mantiqi: doska o'lchami, tumarlar taqsimoti, ball hisobi va
 * saqlash. Tasodif qat'iy `rnd` bilan beriladi.
 */
const questions = (n: number): QuizQuestion[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1, questionUz: `Savol ${i + 1}`, options: ["a", "b", "c", "d"], questionRu: null, optionsRu: null,
  }));

/** Oddiy deterministik generator (LCG). */
function seeded(seed = 7): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const NAMES = ["A", "B", "C"];

/** Tumarni qo'lda o'rnatilgan o'yin (0-plitka). */
function withTumar(tumar: Tumar | null, scores: number[] = [0, 0, 0], tumarsOn = true): Game {
  const g = createGame(questions(4), NAMES, false, seeded());
  return {
    ...g,
    tumarsOn,
    teams: g.teams.map((t, i) => ({ ...t, score: scores[i] ?? 0 })),
    tiles: g.tiles.map((t, i) => (i === 0 ? { ...t, tumar } : t)),
  };
}

describe("boardSize", () => {
  it("savollar soniga mos doska", () => {
    expect(boardSize(20)).toBe(16);
    expect(boardSize(16)).toBe(16);
    expect(boardSize(15)).toBe(12);
    expect(boardSize(10)).toBe(9);
    expect(boardSize(8)).toBe(8);
    expect(boardSize(7)).toBe(6);
    expect(boardSize(5)).toBe(4);
    expect(boardSize(4)).toBe(4);
    expect(boardSize(3)).toBe(0);
    expect(boardSize(0)).toBe(0);
  });

  it("ustunlar soni", () => {
    expect([16, 12, 9, 8, 6, 4].map(boardColumns)).toEqual([4, 4, 3, 4, 3, 2]);
  });
});

describe("createGame", () => {
  it("16 ta plitka, floor(n/4) tumar, hamma tur bor", () => {
    const g = createGame(questions(20), NAMES, true, seeded());
    expect(g.tiles).toHaveLength(16);
    const tumars = g.tiles.map((t) => t.tumar).filter(Boolean);
    expect(tumars).toHaveLength(4);
    expect(new Set(tumars).size).toBe(4);
    expect(g.turn).toBe(0);
    expect(g.teams.map((t) => t.score)).toEqual([0, 0, 0]);
    expect(g.finished).toBe(false);
  });

  it("9 ta savol — 9 plitka, 2 tumar", () => {
    const g = createGame(questions(10), NAMES, true, seeded(3));
    expect(g.tiles).toHaveLength(9);
    expect(g.tiles.filter((t) => t.tumar).length).toBe(2);
  });

  it("tumarlar o'chiq — tumar yo'q", () => {
    const g = createGame(questions(16), NAMES, false, seeded());
    expect(g.tiles.every((t) => t.tumar === null)).toBe(true);
  });

  it("savollar takrorlanmaydi", () => {
    const g = createGame(questions(30), NAMES, true, seeded(11));
    expect(new Set(g.tiles.map((t) => t.question.id)).size).toBe(16);
  });

  it("jamoalar 4 tadan oshmaydi", () => {
    expect(createGame(questions(4), ["a", "b", "c", "d", "e"], false).teams).toHaveLength(4);
  });
});

describe("answer", () => {
  it("to'g'ri javob +10, navbat o'tadi, plitka o'chadi", () => {
    const g = answer(withTumar(null), 0, true);
    expect(g.teams.map((t) => t.score)).toEqual([10, 0, 0]);
    expect(g.turn).toBe(1);
    expect(g.tiles[0].used).toBe(true);
    expect(g.tiles[0].correct).toBe(true);
    expect(g.log.length).toBeGreaterThan(0);
  });

  it("noto'g'ri javob 0, navbat baribir o'tadi", () => {
    const g = answer(withTumar(null), 0, false);
    expect(g.teams.map((t) => t.score)).toEqual([0, 0, 0]);
    expect(g.turn).toBe(1);
    expect(g.tiles[0].correct).toBe(false);
  });

  it("navbat aylanadi", () => {
    let g = withTumar(null);
    g = answer(g, 0, true);
    g = answer(g, 1, true);
    g = answer(g, 2, true);
    expect(g.turn).toBe(0);
  });

  it("ochilgan plitka qayta hisoblanmaydi", () => {
    const g = answer(withTumar(null), 0, true);
    expect(answer(g, 0, true)).toBe(g);
  });

  it("tugagan o'yinda o'zgarmaydi", () => {
    let g = withTumar(null);
    for (let i = 0; i < 4; i++) g = answer(g, i, true);
    expect(g.finished).toBe(true);
    expect(answer(g, 0, true)).toBe(g);
  });

  it("XAZINA +50 (noto'g'ri javobda ham)", () => {
    expect(answer(withTumar("XAZINA"), 0, true).teams[0].score).toBe(10 + XAZINA_BONUS);
    expect(answer(withTumar("XAZINA"), 0, false).teams[0].score).toBe(XAZINA_BONUS);
  });

  it("tumarlar o'chiq bo'lsa ta'sir yo'q", () => {
    expect(answer(withTumar("XAZINA", [0, 0, 0], false), 0, true).teams[0].score).toBe(10);
  });

  it("AYYOR_VAZIR boshqa jamoalar yetakchisidan 20 oladi", () => {
    const g = answer(withTumar("AYYOR_VAZIR", [0, 30, 50]), 0, true);
    expect(g.teams.map((t) => t.score)).toEqual([10 + 20, 30, 30]);
    expect(g.last?.victim).toBe(2);
    expect(g.last?.stolen).toBe(20);
  });

  it("AYYOR_VAZIR manfiyga tushirmaydi, o'zidan o'g'irlamaydi", () => {
    const poor = answer(withTumar("AYYOR_VAZIR", [0, 5, 3]), 0, false);
    expect(poor.teams.map((t) => t.score)).toEqual([5, 0, 3]);
    // O'zi yetakchi bo'lsa ham — faqat boshqalardan
    const leader = answer(withTumar("AYYOR_VAZIR", [100, 40, 10]), 0, false);
    expect(leader.teams.map((t) => t.score)).toEqual([120, 20, 10]);
  });

  it("TULPOR jamoani birinchi o'ringa chiqaradi", () => {
    const g = answer(withTumar("TULPOR", [0, 40, 25]), 0, false);
    expect(standings(g)[0].id).toBe(0);
    expect(g.teams[0].score).toBe(50);
  });

  it("TULPOR allaqachon yetakchi jamoani kamaytirmaydi", () => {
    const g = answer(withTumar("TULPOR", [90, 40, 25]), 0, true);
    expect(g.teams[0].score).toBe(100);
  });

  it("TAROZI tanlangan jamoa bilan ballarni almashtiradi", () => {
    const g = answer(withTumar("TAROZI", [0, 40, 25]), 0, true, { withTeam: 2 });
    expect(g.teams.map((t) => t.score)).toEqual([25, 40, 10]);
    expect(g.last?.partner).toBe(2);
  });

  it("TAROZI jamoa ko'rsatilmasa — yetakchi bilan", () => {
    const g = answer(withTumar("TAROZI", [0, 40, 25]), 0, false);
    expect(g.teams.map((t) => t.score)).toEqual([40, 0, 25]);
  });

  it("TAROZI o'zi bilan almashtirmaydi", () => {
    const g = answer(withTumar("TAROZI", [0, 40, 25]), 0, false, { withTeam: 0 });
    expect(g.teams.map((t) => t.score)).toEqual([40, 0, 25]);
  });

  it("oxirgi plitkadan keyin o'yin tugaydi", () => {
    let g = withTumar(null);
    for (let i = 0; i < 3; i++) {
      g = answer(g, i, true);
      expect(g.finished).toBe(false);
    }
    g = answer(g, 3, false);
    expect(g.finished).toBe(true);
  });

  it("eski o'yin obyektiga tegmaydi", () => {
    const g = withTumar("XAZINA");
    answer(g, 0, true);
    expect(g.teams[0].score).toBe(0);
    expect(g.tiles[0].used).toBe(false);
  });
});

describe("standings va winners", () => {
  it("ball bo'yicha, tengda id tartibi", () => {
    const g = withTumar(null, [10, 30, 30]);
    expect(standings(g).map((t) => t.id)).toEqual([1, 2, 0]);
    expect(winners(g).map((t) => t.id)).toEqual([1, 2]);
  });
});

describe("serialize / restore", () => {
  it("aylanma", () => {
    const g = answer(createGame(questions(16), NAMES, true, seeded(5), { scope: "era:x", label: "X" }), 3, true);
    const back = restore(serialize(g));
    expect(back).not.toBeNull();
    expect(back!.teams).toEqual(g.teams);
    expect(back!.turn).toBe(g.turn);
    expect(back!.tiles.map((t) => [t.used, t.tumar, t.correct])).toEqual(g.tiles.map((t) => [t.used, t.tumar, t.correct]));
    expect(back!.topic).toEqual(g.topic);
    expect(back!.tumarsOn).toBe(true);
  });

  it("buzuq yoki bo'sh matn — null", () => {
    expect(restore(null)).toBeNull();
    expect(restore("")).toBeNull();
    expect(restore("{buzuq")).toBeNull();
    expect(restore("[]")).toBeNull();
    expect(restore(JSON.stringify({ tiles: [], teams: [], turn: 0 }))).toBeNull();
  });

  it("navbat chegaradan chiqsa — null", () => {
    const g = createGame(questions(4), NAMES, false, seeded());
    expect(restore(JSON.stringify({ ...g, turn: 9 }))).toBeNull();
  });
});

describe("restart", () => {
  it("o'sha savollar, ball 0, navbat birinchida", () => {
    let g = createGame(questions(16), NAMES, true, seeded());
    g = answer(g, 0, true);
    const r = restart(g, seeded(99));
    expect(r.teams.map((t) => t.score)).toEqual([0, 0, 0]);
    expect(r.turn).toBe(0);
    expect(r.tiles.every((t) => !t.used)).toBe(true);
    expect(r.tiles.map((t) => t.question.id).sort((a, b) => a - b)).toEqual(
      g.tiles.map((t) => t.question.id).sort((a, b) => a - b),
    );
    expect(r.tiles.filter((t) => t.tumar)).toHaveLength(4);
  });
});
