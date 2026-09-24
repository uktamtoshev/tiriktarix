import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { isMascot, MASCOTS, mascotSrc, randomMascot } from "../mascots";

describe("Maskot katalogi", () => {
  it("50 ta kod, ikki xonali raqam bilan", () => {
    expect(MASCOTS).toHaveLength(50);
    expect(MASCOTS[0]).toBe("critter-01");
    expect(MASCOTS.at(-1)).toBe("bot-04");
    expect(new Set(MASCOTS).size).toBe(50);
  });

  /** Kod bor, fayl yo'q — bola bo'sh kvadrat ko'radi. Fayllar public/mascots da turishi shart. */
  it("har bir kod uchun fayl bor", () => {
    for (const code of MASCOTS) {
      expect(existsSync(join(process.cwd(), "public", "mascots", `${code}.svg`)), code).toBe(true);
    }
  });

  it("isMascot faqat katalogdagi kodni qabul qiladi", () => {
    expect(isMascot("clay-12")).toBe(true);
    expect(isMascot("clay-13")).toBe(false);
    expect(isMascot(null)).toBe(false);
    expect(isMascot("../x")).toBe(false);
  });

  it("randomMascot istisno qilinganini qaytarmaydi", () => {
    for (let i = 0; i < 50; i++) expect(randomMascot("critter-01")).not.toBe("critter-01");
    expect(isMascot(randomMascot())).toBe(true);
  });

  it("manzil public papkaga ishora qiladi", () => {
    expect(mascotSrc("mood-03")).toBe("/mascots/mood-03.svg");
  });
});
