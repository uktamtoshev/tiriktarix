import { describe, expect, it } from "vitest";
import { heroBiography, heroSummary } from "../heroes.ru";

/**
 * Ruscha tarjimai hol va qisqacha ma'lumot bazadan keladi (V348). Bo'sh bo'lsa —
 * o'zbekcha asl (Prinsip №1: tekshirilmagan matn haqiqat sifatida chiqmaydi).
 */
describe("heroBiography", () => {
  const hero = { biographyUz: "## Tug'ilishi\nUz matn [1]", biographyRu: "## Рождение\nРус текст [1]" };

  it("RU: ruscha matn bo'lsa shu", () => {
    expect(heroBiography(hero, "ru")).toBe("## Рождение\nРус текст [1]");
  });

  it("RU: ruscha bo'sh, null yoki yo'q bo'lsa — o'zbekcha", () => {
    expect(heroBiography({ ...hero, biographyRu: "" }, "ru")).toBe(hero.biographyUz);
    expect(heroBiography({ ...hero, biographyRu: "   " }, "ru")).toBe(hero.biographyUz);
    expect(heroBiography({ ...hero, biographyRu: null }, "ru")).toBe(hero.biographyUz);
    expect(heroBiography({ biographyUz: hero.biographyUz }, "ru")).toBe(hero.biographyUz);
  });

  it("UZ: ruscha bo'lsa ham doim o'zbekcha", () => {
    expect(heroBiography(hero, "uz")).toBe(hero.biographyUz);
  });

  it("ikkalasi ham yo'q — null", () => {
    expect(heroBiography({}, "ru")).toBeNull();
    expect(heroBiography({ biographyUz: null, biographyRu: null }, "uz")).toBeNull();
    expect(heroBiography({ biographyUz: "", biographyRu: "" }, "ru")).toBeNull();
  });
});

describe("heroSummary", () => {
  const uz = '{"rows":[{"label":"Kim","value":"Alloma"}],"source":"manba"}';
  const ru = '{"rows":[{"label":"Кто","value":"Учёный"}],"source":"источник"}';

  it("RU: ruscha JSON bo'lsa shu, bo'lmasa o'zbekcha", () => {
    expect(heroSummary({ summaryUz: uz, summaryRu: ru }, "ru")).toBe(ru);
    expect(heroSummary({ summaryUz: uz, summaryRu: null }, "ru")).toBe(uz);
    expect(heroSummary({ summaryUz: uz, summaryRu: "" }, "ru")).toBe(uz);
  });

  it("UZ: doim o'zbekcha; hech narsa yo'q — null", () => {
    expect(heroSummary({ summaryUz: uz, summaryRu: ru }, "uz")).toBe(uz);
    expect(heroSummary({}, "ru")).toBeNull();
  });
});
