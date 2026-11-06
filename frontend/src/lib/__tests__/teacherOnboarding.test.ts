import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  allDone, deriveSteps, doneCount, firstClassId, hideChecklist, markStep, markTipsSeen, parseState, readState,
  STEPS, STORAGE_KEY,
} from "../teacherOnboarding";

/**
 * O'qituvchi onboardingi: qadamlar qaysilari ma'lumotdan, qaysilari qo'lda
 * belgilanishi va saqlash buzuq bo'lganda xatti-harakat shu yerda qotiriladi.
 */
const cls = (id: number, pupils: number) => ({ id, pupils });

function saved() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
}

describe("deriveSteps", () => {
  it("sinf yo'q — hammasi false", () => {
    expect(deriveSteps([], [])).toEqual({ sinf: false, oquvchi: false, jang: false, hisobot: false });
  });

  it("o'quvchisiz sinf — faqat sinf qadami", () => {
    const s = deriveSteps([cls(1, 0)], []);
    expect(s.sinf).toBe(true);
    expect(s.oquvchi).toBe(false);
  });

  it("kamida bitta sinfda o'quvchi bor — oquvchi true", () => {
    expect(deriveSteps([cls(1, 0), cls(2, 3)], []).oquvchi).toBe(true);
  });

  it("jang va hisobot faqat qo'lda belgilanganda true", () => {
    const s = deriveSteps([], ["jang", "hisobot"]);
    expect(s.jang).toBe(true);
    expect(s.hisobot).toBe(true);
    expect(s.sinf).toBe(false);
  });

  it("allDone faqat 4/4 bo'lganda", () => {
    expect(allDone(deriveSteps([cls(1, 2)], ["jang"]))).toBe(false);
    expect(allDone(deriveSteps([cls(1, 2)], ["jang", "hisobot"]))).toBe(true);
    expect(doneCount(deriveSteps([cls(1, 2)], ["jang"]))).toBe(3);
  });
});

describe("firstClassId", () => {
  it("birinchi sinf yoki null", () => {
    expect(firstClassId([])).toBeNull();
    expect(firstClassId([cls(7, 0), cls(9, 0)])).toBe(7);
  });
});

describe("saqlash", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("bo'sh ombor — bo'sh holat", () => {
    expect(readState()).toEqual({ manual: [], hidden: false, tipsSeen: false });
  });

  it("markStep takrorlanmaydi va yoziladi", () => {
    markStep("jang");
    markStep("jang");
    markStep("hisobot");
    expect(readState().manual).toEqual(["jang", "hisobot"]);
    expect(saved().manual).toEqual(["jang", "hisobot"]);
  });

  it("hideChecklist va markTipsSeen localStorage ga yozadi, bir-birini o'chirmaydi", () => {
    markStep("jang");
    hideChecklist();
    markTipsSeen();
    expect(saved()).toEqual({ manual: ["jang"], hidden: true, tipsSeen: true });
    expect(readState().hidden).toBe(true);
  });

  it("localStorage tozalansa — cheklist qaytadi", () => {
    hideChecklist();
    expect(readState().hidden).toBe(true);
    localStorage.clear();
    expect(readState().hidden).toBe(false);
  });

  it("holat o'zgarmasa — bir xil obyekt (useSyncExternalStore uchun)", () => {
    markStep("jang");
    expect(readState()).toBe(readState());
  });

  it("localStorage yozilmasa — holat xotirada qoladi, keyingi o'qishda tiklanib ketmaydi", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    hideChecklist();
    expect(readState().hidden).toBe(true);
    expect(readState().hidden).toBe(true);
    spy.mockRestore();
    // Yozish yana ishlagach xotira bayrog'i tushadi; keyingi sinovlar toza boshlanadi
    markStep("hisobot");
    localStorage.clear();
    expect(readState().hidden).toBe(false);
  });
});

describe("parseState", () => {
  it("buzuq JSON — bo'sh holat", () => {
    expect(parseState("{not json")).toEqual({ manual: [], hidden: false, tipsSeen: false });
    expect(parseState("[1,2]")).toEqual({ manual: [], hidden: false, tipsSeen: false });
    expect(parseState(null)).toEqual({ manual: [], hidden: false, tipsSeen: false });
  });

  it("begona qadamlar va takrorlar tashlanadi", () => {
    const s = parseState(JSON.stringify({ manual: ["jang", "jang", "xato", 5], hidden: "ha", tipsSeen: true }));
    expect(s).toEqual({ manual: ["jang"], hidden: false, tipsSeen: true });
  });

  it("buzuq yozuv bor paytda markStep ishlaydi", () => {
    localStorage.setItem(STORAGE_KEY, "{buzuq");
    markStep("hisobot");
    expect(saved().manual).toEqual(["hisobot"]);
  });

  it("qadamlar ro'yxati to'rtta", () => {
    expect(STEPS).toEqual(["sinf", "oquvchi", "jang", "hisobot"]);
  });
});
