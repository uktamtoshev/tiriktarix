import { describe, expect, it } from "vitest";
import { matchesQuery, normalizeText } from "../search";

describe("normalizeText", () => {
  it("harf registrini va apostrof variantlarini birlashtiradi", () => {
    const variants = ["O‘zbek", "O'zbek", "Oʻzbek", "O’zbek", "O`zbek", "O´zbek"];
    for (const v of variants) expect(normalizeText(v)).toBe("o'zbek");
  });

  it("bo'shliqlarni bittaga keltiradi va chetlarini kesadi", () => {
    expect(normalizeText("  Amir   \n Temur  ")).toBe("amir temur");
  });

  it("null va undefined uchun bo'sh qator qaytaradi", () => {
    expect(normalizeText(null)).toBe("");
    expect(normalizeText(undefined)).toBe("");
  });

  it("kirill harflarini ham kichraytiradi", () => {
    expect(normalizeText("РЕГИСТАН")).toBe("регистан");
  });
});

describe("matchesQuery", () => {
  const fields = ["Registon maydoni", "Samarqandda joylashgan", "Площадь Регистан", null];

  it("bo'sh so'rov hammasini o'tkazadi", () => {
    expect(matchesQuery(fields, "")).toBe(true);
    expect(matchesQuery(fields, "   ")).toBe(true);
    expect(matchesQuery([], "")).toBe(true);
  });

  it("istalgan maydondan, shu jumladan ruscha maydondan topadi", () => {
    expect(matchesQuery(fields, "REGISTON")).toBe(true);
    expect(matchesQuery(fields, "регистан")).toBe(true);
    expect(matchesQuery(fields, "samarqand")).toBe(true);
    expect(matchesQuery(fields, "buxoro")).toBe(false);
  });

  it("bir nechta so'z — hammasi bo'lishi shart (AND), tartibi muhim emas", () => {
    expect(matchesQuery(fields, "samarqand registon")).toBe(true);
    expect(matchesQuery(fields, "registon buxoro")).toBe(false);
  });

  it("null maydonlar e'tiborga olinmaydi", () => {
    expect(matchesQuery([null, undefined], "x")).toBe(false);
    expect(matchesQuery([null, "x"], "x")).toBe(true);
  });

  it("apostrof variantidan qat'i nazar topadi", () => {
    expect(matchesQuery(["O'zbekiston tarixi"], "O‘zbek")).toBe(true);
    expect(matchesQuery(["Oʻzbekiston tarixi"], "o'zbek")).toBe(true);
  });

  it("yilni satr sifatida topadi", () => {
    expect(matchesQuery(["Amir Temur taxtga chiqdi", String(1370), null], "1370")).toBe(true);
    expect(matchesQuery(["Amir Temur", String(1370)], "1371")).toBe(false);
  });
});
