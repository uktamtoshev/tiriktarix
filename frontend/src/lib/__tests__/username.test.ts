import { describe, expect, it } from "vitest";
import { isPersonName, isValidUsername, suggestUsername, usernameProblem } from "../username";

/** Qoida serverdagi `^[a-zA-Z0-9_]{3,20}$` bilan bir xil bo'lishi shart. */
describe("usernameProblem", () => {
  it("lotin harf, raqam va pastki chiziq — joyida", () => {
    expect(usernameProblem("qaldirgoch_21")).toBeNull();
    expect(usernameProblem("Uktam")).toBeNull();
    expect(usernameProblem("  abc  ")).toBeNull();
  });

  it("qisqa taxallus", () => {
    expect(usernameProblem("ab")).toBe("short");
    expect(usernameProblem("")).toBe("short");
  });

  /** Aynan shu holatlar 4-qadamda serverdan qaytardi. */
  it("kirill, apostrof, bo'shliq, tire — ruxsat etilmagan belgi", () => {
    expect(usernameProblem("Уктам")).toBe("chars");
    expect(usernameProblem("g'ozal")).toBe("chars");
    expect(usernameProblem("ali vali")).toBe("chars");
    expect(usernameProblem("ali-vali")).toBe("chars");
    expect(usernameProblem("a".repeat(21))).toBe("chars");
  });

  it("isValidUsername qisqa yordamchi", () => {
    expect(isValidUsername("ali_2015")).toBe(true);
    expect(isValidUsername("Али")).toBe(false);
  });
});

describe("suggestUsername", () => {
  it("kirillni lotinga o'giradi, apostrof va bo'shliqni tozalaydi", () => {
    expect(suggestUsername("Уктам Тошев")).toBe("uktam_toshev");
    expect(suggestUsername("G'ozal 2015")).toBe("gozal_2015");
    expect(suggestUsername("Ғани")).toBe("gani");
  });

  it("20 belgidan uzun bo'lmaydi", () => {
    expect(suggestUsername("a".repeat(30))).toHaveLength(20);
  });
});

/** Serverdagi `^[\p{L}][\p{L}'’`\- ]{1,59}$` bilan bir xil bo'lishi shart. */
describe("isPersonName", () => {
  it("harflar, apostrof, chiziqcha va bo'sh joy — joyida, kirill ham", () => {
    expect(isPersonName("Uktam")).toBe(true);
    expect(isPersonName("G'ozal")).toBe(true);
    expect(isPersonName("Abdul-Aziz")).toBe(true);
    expect(isPersonName("Mirzo Ulug'bek")).toBe(true);
    expect(isPersonName("Уктам")).toBe(true);
    expect(isPersonName("  Ali  ")).toBe(true);
  });

  it("raqam, nuqta, bitta harf, bo'sh — rad etiladi", () => {
    expect(isPersonName("Uktam1")).toBe(false);
    expect(isPersonName("Uktam.")).toBe(false);
    expect(isPersonName("A")).toBe(false);
    expect(isPersonName("")).toBe(false);
    expect(isPersonName("-Ali")).toBe(false);
    expect(isPersonName("a".repeat(61))).toBe(false);
  });
});
