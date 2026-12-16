import { describe, expect, it } from "vitest";
import { diffMedals, diffRank, loadBaseline, rankForLevel, saveBaseline } from "@/lib/rewards";
import type { Achievement, Rank } from "@/lib/api";

/** W4.2/W4.3: yangi unvon va medal — mijozdagi farq, birinchi ko'rish jim. */
const RANKS: Rank[] = [
  { minLevel: 5, nameUz: "Ilg'or", nameRu: "Продвинутый", emoji: "📜" },
  { minLevel: 1, nameUz: "Boshlovchi", nameRu: "Новичок", emoji: "🌱" },
  { minLevel: 10, nameUz: "Bilimdon", nameRu: "Знаток", emoji: "🏛️" },
];

const ach = (code: string, earned: boolean): Achievement => ({
  code,
  titleUz: code,
  descriptionUz: "",
  emoji: "🏅",
  earned,
  progress: 0,
  target: 1,
  titleRu: null,
  descriptionRu: null,
});

describe("unvon", () => {
  it("minLevel bo'yicha, ro'yxat tartibidan qat'i nazar", () => {
    expect(rankForLevel(RANKS, 7)?.nameUz).toBe("Ilg'or");
    expect(rankForLevel(RANKS, 10)?.nameUz).toBe("Bilimdon");
    expect(rankForLevel(RANKS, 0)).toBeNull();
  });

  it("birinchi ko'rish — jim, faqat asos yoziladi", () => {
    expect(diffRank(undefined, RANKS, 7)).toEqual({ promoted: null, rankMin: 5 });
  });

  it("daraja oshdi, unvon o'sha — marosim yo'q", () => {
    expect(diffRank(5, RANKS, 9).promoted).toBeNull();
  });

  it("unvon pog'onasi oshdi — marosim", () => {
    expect(diffRank(5, RANKS, 10)).toEqual({ promoted: RANKS[2], rankMin: 10 });
  });

  it("pasaydi (boshqa hisob) — jim yangilanadi", () => {
    expect(diffRank(10, RANKS, 2)).toEqual({ promoted: null, rankMin: 1 });
  });
});

describe("medallar", () => {
  it("birinchi ko'rish — jim", () => {
    const r = diffMedals(undefined, [ach("a", true), ach("b", false)]);
    expect(r).toEqual({ fresh: [], medals: ["a"] });
  });

  it("faqat yangi olinganlari", () => {
    const r = diffMedals(["a"], [ach("a", true), ach("b", true), ach("c", true), ach("d", false)]);
    expect(r.fresh.map((m) => m.code)).toEqual(["b", "c"]);
    expect(r.medals).toEqual(["a", "b", "c"]);
  });
});

describe("asos xotirasi", () => {
  it("profil kaliti bo'yicha saqlanadi, buzuq yozuv — bo'sh", () => {
    saveBaseline("bola-1", { rankMin: 5, medals: ["a"] });
    expect(loadBaseline("bola-1")).toEqual({ rankMin: 5, medals: ["a"] });
    expect(loadBaseline("bola-2")).toEqual({});
    localStorage.setItem("tirik-mukofot:bola-3", "{buzuq");
    expect(loadBaseline("bola-3")).toEqual({});
  });
});
