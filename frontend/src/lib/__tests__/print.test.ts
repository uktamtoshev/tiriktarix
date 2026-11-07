import { describe, expect, it } from "vitest";
import {
  buildVariants, chunk, cutAtSentence, discussionFor, isPrintableScope, keyRows, parseSeed, parseSize, parseType,
  printHref, printOptions, scopeTitle, seededShuffle, stripMarkdown,
} from "../print";
import type { PrintQuestion } from "../teacher";

/** B63: chop etish — aralashtirish, ikki variant, kalit, bo'laklash, matn tozalash. */
function q(id: number, correctIndex = id % 4, count = 4): PrintQuestion {
  return {
    id,
    questionUz: `Savol ${id}`,
    questionRu: `Вопрос ${id}`,
    options: Array.from({ length: count }, (_, i) => `o${id}-${i}`),
    optionsRu: null,
    correctIndex,
    explanationUz: `Izoh ${id}`,
    explanationRu: null,
  };
}
const QS = Array.from({ length: 10 }, (_, i) => q(i + 1));

describe("seededShuffle", () => {
  it("bir xil seed — bir xil tartib, boshqa seed — boshqa, kirishni o'zgartirmaydi", () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const copy = [...input];
    expect(seededShuffle(input, 7)).toEqual(seededShuffle(input, 7));
    expect(seededShuffle(input, 7)).not.toEqual(seededShuffle(input, 8));
    expect(input).toEqual(copy);
    expect([...seededShuffle(input, 7)].sort()).toEqual(copy);
  });
});

describe("buildVariants", () => {
  it("ikki variant, savollar tartibi turlicha (>= 3 savol)", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const [v1, v2] = buildVariants(QS.slice(0, 3), seed);
      expect(v1.no).toBe(1);
      expect(v2.no).toBe(2);
      expect(v1.items.map((i) => i.q.id)).not.toEqual(v2.items.map((i) => i.q.id));
    }
  });

  it("correctLetter order orqali options[correctIndex] ga ishora qiladi", () => {
    for (const v of buildVariants(QS, 11)) {
      expect(v.items).toHaveLength(QS.length);
      for (const it of v.items) {
        expect([...it.order].sort()).toEqual([0, 1, 2, 3]);
        const letterIdx = "ABCD".indexOf(it.correctLetter);
        expect(it.order[letterIdx]).toBe(it.q.correctIndex);
        expect(it.q.options[it.order[letterIdx]]).toBe(it.q.options[it.q.correctIndex]);
      }
    }
  });

  it("bir xil seed — bir xil variantlar", () => {
    expect(buildVariants(QS, 5)).toEqual(buildVariants(QS, 5));
  });

  it("keyRows variant elementlariga mos", () => {
    const [v1] = buildVariants(QS, 3);
    const rows = keyRows(v1);
    expect(rows.map((r) => r.n)).toEqual(QS.map((_, i) => i + 1));
    expect(rows.map((r) => r.letter)).toEqual(v1.items.map((i) => i.correctLetter));
  });

  it("2 ta savolda ham tartib farq qiladi; 1 ta savolda xato bermaydi", () => {
    const [a, b] = buildVariants(QS.slice(0, 2), 4);
    expect(a.items.map((i) => i.q.id)).not.toEqual(b.items.map((i) => i.q.id));
    expect(buildVariants(QS.slice(0, 1), 4)[0].items).toHaveLength(1);
  });
});

describe("chunk", () => {
  it("10 kartochka — 8 + 2", () => {
    const parts = chunk(Array.from({ length: 10 }, (_, i) => i), 8);
    expect(parts.map((p) => p.length)).toEqual([8, 2]);
    expect(chunk([], 8)).toEqual([]);
  });
});

describe("matn", () => {
  it("stripMarkdown sarlavha va qalin belgilarini olib tashlaydi", () => {
    expect(stripMarkdown("## Sarlavha\nBu **muhim** va *kursiv* matn.\n\n- band")).toBe("Sarlavha Bu muhim va kursiv matn.\n\nband");
    expect(stripMarkdown(null)).toBe("");
  });

  it("cutAtSentence gap chegarasida kesadi", () => {
    const text = "Birinchi gap shu yerda. ".repeat(20);
    const cut = cutAtSentence(text, 100);
    expect(cut.length).toBeLessThanOrEqual(100);
    expect(cut.endsWith(".")).toBe(true);
    expect(cutAtSentence("qisqa", 100)).toBe("qisqa");
    expect(cutAtSentence("so'z ".repeat(100), 50).endsWith("…")).toBe(true);
  });

  it("til tanlovi: ruscha yo'q bo'lsa o'zbekcha", () => {
    expect(scopeTitle({ titleUz: "Uz", titleRu: "Ru" }, "ru")).toBe("Ru");
    expect(scopeTitle({ titleUz: "Uz", titleRu: null }, "ru")).toBe("Uz");
    expect(scopeTitle({ titleUz: "Uz", titleRu: "Ru" }, "uz")).toBe("Uz");
    const base = q(1);
    expect(printOptions(base, "ru")).toEqual(base.options);
    expect(printOptions({ ...base, optionsRu: ["a", "b", "c", "d"] }, "ru")).toEqual(["a", "b", "c", "d"]);
    expect(printOptions({ ...base, optionsRu: ["a"] }, "ru")).toEqual(base.options);
    expect(discussionFor({ discussionUz: ["u"], discussionRu: [] }, "ru")).toEqual(["u"]);
    expect(discussionFor({ discussionUz: ["u"], discussionRu: ["r"] }, "ru")).toEqual(["r"]);
  });
});

describe("parametrlar va havolalar", () => {
  it("noto'g'ri qiymatlar standartga qaytadi", () => {
    expect(parseType("cards")).toBe("cards");
    expect(parseType("x")).toBe("test");
    expect(parseType(null)).toBe("test");
    expect(parseSize("15")).toBe(15);
    expect(parseSize("12")).toBe(10);
    expect(parseSeed("42")).toBe(42);
    expect(parseSeed("-1")).toBeNull();
    expect(parseSeed(null)).toBeNull();
  });

  it("havolada ikki nuqta kodlanadi; film: chop etilmaydi", () => {
    expect(printHref("era:temuriylar", "test", 10)).toBe("/oqituvchi/chop/era%3Atemuriylar?type=test&n=10");
    expect(printHref("hero:amir-temur", "packet")).toBe("/oqituvchi/chop/hero%3Aamir-temur?type=packet");
    expect(isPrintableScope("era:x")).toBe(true);
    expect(isPrintableScope("hero:x")).toBe(true);
    expect(isPrintableScope("film:x")).toBe(false);
    expect(isPrintableScope(null)).toBe(false);
  });
});
