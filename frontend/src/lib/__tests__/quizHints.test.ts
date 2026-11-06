import { describe, expect, it } from "vitest";
import { goldHint, nextAnswerStreak } from "../quizHints";

describe("goldHint", () => {
  it("14/20 bo'lsa oltin uchun yana 2 ta to'g'ri javob kerak", () => {
    expect(goldHint(14, 20)).toEqual({ kind: "need", need: 2 });
  });

  it("need = ceil(0.8·total) − best", () => {
    expect(goldHint(0, 10)).toEqual({ kind: "need", need: 8 });
    expect(goldHint(7, 10)).toEqual({ kind: "need", need: 1 });
    // 0.8·7 = 5.6 → 6 ta kerak
    expect(goldHint(4, 7)).toEqual({ kind: "need", need: 2 });
    // suzuvchi nuqta xatosi: 0.8·15 = 12.000000000000002 emas, aynan 12 ta
    expect(goldHint(11, 15)).toEqual({ kind: "need", need: 1 });
  });

  it("80% va undan yuqori — oltin olingan", () => {
    expect(goldHint(16, 20)).toEqual({ kind: "gold" });
    expect(goldHint(8, 10)).toEqual({ kind: "gold" });
    expect(goldHint(20, 20)).toEqual({ kind: "gold" });
  });
});

describe("nextAnswerStreak", () => {
  it("ball oshsa seriya +1, aks holda 0", () => {
    expect(nextAnswerStreak(0, 1, 0)).toBe(1);
    expect(nextAnswerStreak(2, 3, 2)).toBe(3);
    expect(nextAnswerStreak(3, 3, 3)).toBe(0);
    expect(nextAnswerStreak(5, 5, 0)).toBe(0);
  });
});
