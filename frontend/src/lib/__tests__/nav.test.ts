import { describe, expect, it } from "vitest";
import { isMenuTransition, sectionOf } from "../nav";

/**
 * «Quyosh pardasi» qoidasi. Uni brauzerda qo'lda tekshirish qiyin — chaqnash
 * bor-yo'g'i 1,7 soniya turadi, shuning uchun qaror shu yerda qotiriladi.
 */
describe("sectionOf", () => {
  it("bosh menyuda bo'lim bo'sh satr bo'ladi", () => {
    expect(sectionOf("/")).toBe("");
  });

  it("faqat birinchi bo'lak olinadi", () => {
    expect(sectionOf("/qahramonlar")).toBe("qahramonlar");
    expect(sectionOf("/qahramonlar/amir-temur")).toBe("qahramonlar");
    expect(sectionOf("/qahramonlar/amir-temur/tarjimai-hol")).toBe("qahramonlar");
  });
});

describe("isMenuTransition", () => {
  it("bo'limdan bosh menyuga qaytishda chaqnaydi", () => {
    expect(isMenuTransition("testlar", "")).toBe(true);
    expect(isMenuTransition("qahramonlar", "")).toBe(true);
  });

  /** Menyudan bo'limga kirish — jim: bola bo'limga kirmoqchi, uni ushlab turmaymiz. */
  it("bosh menyudan bo'limga chiqishda chaqnamaydi", () => {
    expect(isMenuTransition("", "qahramonlar")).toBe(false);
    expect(isMenuTransition("", "filmlar")).toBe(false);
  });

  /** Asosiy talab: bo'limlar orasida yurish jim kechadi. */
  it("bo'limdan bo'limga o'tishda chaqnamaydi", () => {
    expect(isMenuTransition("qahramonlar", "filmlar")).toBe(false);
    expect(isMenuTransition("filmlar", "testlar")).toBe(false);
    expect(isMenuTransition("bellashuv", "qurolxona")).toBe(false);
  });

  /** Bitta bo'lim ichida yurish (ro'yxat → ajdod sahifasi) o'tish emas. */
  it("bir bo'lim ichida chaqnamaydi", () => {
    expect(isMenuTransition("qahramonlar", "qahramonlar")).toBe(false);
    expect(isMenuTransition("", "")).toBe(false);
  });

  /** Birinchi yuklanish — sahifa ochilishi, o'tish emas. */
  it("birinchi yuklanishda chaqnamaydi", () => {
    expect(isMenuTransition(null, "")).toBe(false);
    expect(isMenuTransition(null, "qahramonlar")).toBe(false);
  });
});
