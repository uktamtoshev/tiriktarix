import { describe, expect, it } from "vitest";
import type { QuizQuestion } from "../api";
import {
  answer, armyPercent, boardColumns, boardSize, createGame, createSiege, QALA_MAX_SHIELDS, restart, restartSiege,
  restore, restoreSiege, serialize, serializeSiege, siegeAnswer, siegeFinished, siegeParams, siegeUsedCount,
  siegeVictory, standings, winners, XAZINA_BONUS, type Game, type Siege, type Tumar,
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

// ===================== «Qal'ani himoya qil» (B88) =====================

/** Tumarlar qo'lda qo'yilgan qamal: `at` — plitka → tumar. */
function siegeWith(at: Record<number, Tumar> = {}, n = 16, tumarsOn = true): Siege {
  const s = createSiege(questions(n), false, seeded(), { scope: "era:temuriylar", label: "Temuriylar" }, 5);
  return { ...s, tumarsOn, tiles: s.tiles.map((t) => ({ ...t, tumar: at[t.index] ?? null })) };
}

/** Ketma-ket javoblar: i-javob i-plitkaga. */
function play(s: Siege, answers: boolean[]): Siege {
  return answers.reduce((acc, correct, i) => siegeAnswer(acc, i, correct), s);
}

describe("qal'a", () => {
  it("siegeParams: kerakli zarbalar, qo'shin kuchi va masofa", () => {
    expect(siegeParams(16)).toEqual({ hitsNeeded: 10, armyMax: 100, wallSteps: 7 });
    expect(siegeParams(4)).toEqual({ hitsNeeded: 3, armyMax: 30, wallSteps: 2 });
    expect(siegeParams(9)).toEqual({ hitsNeeded: 6, armyMax: 60, wallSteps: 4 });
    expect(siegeParams(12)).toEqual({ hitsNeeded: 8, armyMax: 80, wallSteps: 5 });
  });

  it("createSiege: to'liq kuch, masofa = wallSteps, qalqon yo'q, mavzu va sinf saqlanadi", () => {
    const s = createSiege(questions(20), true, seeded(), { scope: "era:x", label: "X" }, 7);
    expect(s.mode).toBe("qala");
    expect(s.tiles).toHaveLength(16);
    expect(s.tiles.filter((t) => t.tumar)).toHaveLength(4);
    expect([s.armyHp, s.armyMax, s.distance, s.wallSteps, s.shields]).toEqual([100, 100, 7, 7, 0]);
    expect(s.outcome).toBeNull();
    expect(s.classId).toBe(7);
    expect(s.topic).toEqual({ scope: "era:x", label: "X" });
    expect(armyPercent(s)).toBe(100);
  });

  it("10 ta to'g'ri ketma-ket — won, qo'shin kuchi 0, qolgan plitkalar kerak emas", () => {
    const s = play(siegeWith(), Array(10).fill(true));
    expect(s.outcome).toBe("won");
    expect(s.armyHp).toBe(0);
    expect(s.hits).toBe(10);
    expect(siegeFinished(s)).toBe(true);
    expect(siegeVictory(s)).toBe(true);
    expect(siegeUsedCount(s)).toBe(10);
    expect(armyPercent(s)).toBe(0);
  });

  it("7 ta xato — lost, masofa 0", () => {
    let s = siegeWith();
    for (let i = 0; i < 6; i++) {
      s = siegeAnswer(s, i, false);
      expect(s.distance).toBe(6 - i);
      expect(s.last?.advanced).toBe(true);
      expect(s.outcome).toBeNull();
    }
    s = siegeAnswer(s, 6, false);
    expect(s.outcome).toBe("lost");
    expect(s.distance).toBe(0);
    expect(siegeVictory(s)).toBe(false);
  });

  it("to'g'ri javob kuchni 10 ga kamaytiradi va voqeada zarba yoziladi", () => {
    const s = siegeAnswer(siegeWith(), 0, true);
    expect(s.armyHp).toBe(90);
    expect(s.last).toMatchObject({ tile: 0, correct: true, damage: 10, advanced: false, tumar: null });
  });

  it("tumarsiz har qanday 16 javob ketma-ketligida natija aynan bitta va oxirgi plitkadan kechikmaydi", () => {
    const rnd = seeded(123);
    for (let run = 0; run < 300; run++) {
      let s = siegeWith({}, 16, false);
      let finishedAt = -1;
      for (let i = 0; i < 16; i++) {
        const before = s;
        s = siegeAnswer(s, i, rnd() < 0.6);
        if (before.outcome !== null) {
          expect(s).toBe(before);
        } else if (s.outcome !== null) {
          finishedAt = i;
        }
      }
      expect(finishedAt).toBeGreaterThanOrEqual(0);
      expect(["won", "lost"]).toContain(s.outcome);
      // ikkala shart birga bajarilmaydi
      expect(s.armyHp === 0 && s.distance === 0).toBe(false);
    }
  });

  it("XAZINA xatoda ham 10 zarba beradi, qo'shin esa bir qadam yuradi", () => {
    const s = siegeAnswer(siegeWith({ 0: "XAZINA" }), 0, false);
    expect(s.armyHp).toBe(90);
    expect(s.distance).toBe(6);
    expect(s.last).toMatchObject({ damage: 10, advanced: true, tumar: "XAZINA" });
  });

  it("XAZINA to'g'ri javobda — jami 20", () => {
    expect(siegeAnswer(siegeWith({ 0: "XAZINA" }), 0, true).armyHp).toBe(80);
  });

  it("AYYOR_VAZIR masofani wallSteps dan oshirmaydi; xatodan keyin qadamni qaytaradi", () => {
    const atStart = siegeAnswer(siegeWith({ 0: "AYYOR_VAZIR" }), 0, true);
    expect(atStart.distance).toBe(7);
    expect(atStart.last?.pushedBack).toBe(false);

    let s = siegeWith({ 2: "AYYOR_VAZIR" });
    s = siegeAnswer(s, 0, false);
    s = siegeAnswer(s, 1, false);
    expect(s.distance).toBe(5);
    s = siegeAnswer(s, 2, true);
    expect(s.distance).toBe(6);
    expect(s.last?.pushedBack).toBe(true);
  });

  it("AYYOR_VAZIR oxirgi qadamda qal'ani qutqaradi (tumar natijadan oldin)", () => {
    const at: Record<number, Tumar> = { 6: "AYYOR_VAZIR" };
    const s = play(siegeWith(at), Array(7).fill(false));
    expect(s.distance).toBe(1);
    expect(s.outcome).toBeNull();
  });

  it("TULPOR qalqon beradi: keyingi xato masofani o'zgartirmaydi; qalqon 2 tadan oshmaydi", () => {
    let s = siegeAnswer(siegeWith({ 0: "TULPOR", 1: "TULPOR", 2: "TULPOR" }), 0, true);
    expect(s.shields).toBe(1);
    s = siegeAnswer(s, 1, true);
    s = siegeAnswer(s, 2, true);
    expect(s.shields).toBe(QALA_MAX_SHIELDS);
    s = siegeAnswer(s, 3, false);
    expect(s.distance).toBe(7);
    expect(s.shields).toBe(1);
    expect(s.last).toMatchObject({ shieldUsed: true, advanced: false });
  });

  it("TAROZI: xato — masofa o'sha, taroziSaved; to'g'ri — 15 zarba", () => {
    const wrong = siegeAnswer(siegeWith({ 0: "TAROZI" }), 0, false);
    expect(wrong.distance).toBe(7);
    expect(wrong.misses).toBe(1);
    expect(wrong.last).toMatchObject({ taroziSaved: true, advanced: false, damage: 0 });

    const right = siegeAnswer(siegeWith({ 0: "TAROZI" }), 0, true);
    expect(right.armyHp).toBe(85);
    expect(right.last?.damage).toBe(15);
  });

  it("TAROZI qalqonni sarflamaydi", () => {
    let s = siegeAnswer(siegeWith({ 0: "TULPOR", 1: "TAROZI" }), 0, true);
    s = siegeAnswer(s, 1, false);
    expect(s.shields).toBe(1);
    expect(s.distance).toBe(7);
  });

  it("tumarlar o'chiq bo'lsa plitkadagi tumar ta'sir qilmaydi", () => {
    const s = siegeAnswer(siegeWith({ 0: "XAZINA" }, 16, false), 0, false);
    expect(s.armyHp).toBe(100);
    expect(s.last?.tumar).toBeNull();
  });

  it("hamma plitka ochildi, kuch va masofa > 0 — held, bu ham g'alaba", () => {
    // 4 plitka: 3 zarba kerak, 2 qadam. TAROZI xatoni kechiradi; TULPOR dagi xato
    // qo'shinni yurgizadi (qalqon xatodan KEYIN beriladi).
    const s = play(siegeWith({ 0: "TAROZI", 1: "TULPOR" }, 4), [false, false, true, true]);
    expect(s.armyHp).toBe(10);
    expect(s.distance).toBe(1);
    expect(s.shields).toBe(1);
    expect(s.outcome).toBe("held");
    expect(siegeVictory(s)).toBe(true);
  });

  it("ochilgan plitka va tugagan qamal holatni o'zgartirmaydi", () => {
    const once = siegeAnswer(siegeWith(), 0, true);
    expect(siegeAnswer(once, 0, false)).toBe(once);
    expect(siegeAnswer(once, 99, true)).toBe(once);
    const done = play(siegeWith(), Array(10).fill(true));
    expect(siegeAnswer(done, 12, true)).toBe(done);
  });

  it("asl obyekt o'zgarmaydi", () => {
    const s = siegeWith({ 0: "TULPOR" });
    const copy = JSON.parse(JSON.stringify(s));
    siegeAnswer(s, 0, false);
    expect(s).toEqual(copy);
  });

  it("restartSiege: mavzu, sinf, tumarlar saqlanadi, hisob boshidan", () => {
    let s = createSiege(questions(16), true, seeded(), { scope: "era:x", label: "X" }, 9);
    s = play(s, [true, false, false]);
    const r = restartSiege(s, seeded(42));
    expect(r.topic).toEqual(s.topic);
    expect(r.classId).toBe(9);
    expect(r.tumarsOn).toBe(true);
    expect([r.armyHp, r.distance, r.shields, r.hits, r.misses]).toEqual([100, 7, 0, 0, 0]);
    expect(r.outcome).toBeNull();
    expect(r.tiles.every((t) => !t.used)).toBe(true);
    expect(r.tiles.map((t) => t.question.id).sort((a, b) => a - b)).toEqual(
      s.tiles.map((t) => t.question.id).sort((a, b) => a - b),
    );
  });

  it("serializeSiege → restoreSiege — aylanma", () => {
    const s = play(siegeWith({ 1: "TULPOR" }), [true, true, false]);
    const back = restoreSiege(serializeSiege(s));
    expect(back).not.toBeNull();
    expect(back).toEqual({ ...s, last: null });
  });

  it("restoreSiege natijani holatdan qayta hisoblaydi", () => {
    const done = play(siegeWith(), Array(10).fill(true));
    expect(restoreSiege(serializeSiege({ ...done, outcome: null }))?.outcome).toBe("won");
  });

  it("restoreSiege: buzuq va begona ma'lumot — null", () => {
    const s = siegeWith();
    expect(restoreSiege(null)).toBeNull();
    expect(restoreSiege("{buzuq")).toBeNull();
    expect(restoreSiege("[]")).toBeNull();
    expect(restoreSiege(JSON.stringify({ ...s, mode: "jamoa" }))).toBeNull();
    expect(restoreSiege(JSON.stringify({ ...s, armyHp: s.armyMax + 1 }))).toBeNull();
    expect(restoreSiege(JSON.stringify({ ...s, distance: -1 }))).toBeNull();
    expect(restoreSiege(JSON.stringify({ ...s, shields: 3 }))).toBeNull();
    expect(restoreSiege(JSON.stringify({ ...s, classId: "5" }))).toBeNull();
    expect(restoreSiege(JSON.stringify({ ...s, tiles: [] }))).toBeNull();
    // jamoaviy saqlanma qamal sifatida tiklanmaydi
    expect(restoreSiege(serialize(createGame(questions(4), NAMES, false, seeded())))).toBeNull();
  });

  it("jamoaviy restore qamal saqlanmasini o'qimaydi (teams yo'q)", () => {
    expect(restore(serializeSiege(siegeWith()))).toBeNull();
  });
});
