import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatClock,
  GAME_KINDS,
  GAME_TXT,
  GAME_UI,
  gameHref,
  parsePoint,
  readRecord,
  recordKey,
  saveRecord,
  tartiblaAnswers,
  tartiblaMove,
  toViewBox,
} from "../games";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("formatClock", () => {
  it("millisekundni m:ss ga aylantiradi", () => {
    expect(formatClock(61000)).toBe("1:01");
    expect(formatClock(42000)).toBe("0:42");
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(-5)).toBe("0:00");
    expect(formatClock(599_999)).toBe("9:59");
  });
});

describe("tartiblaMove", () => {
  it("elementni ko'chiradi va asl massivga tegmaydi", () => {
    const order = ["a", "b", "c", "d", "e"];
    expect(tartiblaMove(order, 0, 1)).toEqual(["b", "a", "c", "d", "e"]);
    expect(tartiblaMove(order, 4, 3)).toEqual(["a", "b", "c", "e", "d"]);
    expect(tartiblaMove(order, 1, 4)).toEqual(["a", "c", "d", "e", "b"]);
    expect(order).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("chegaradan chiqsa o'zgarmaydi", () => {
    expect(tartiblaMove(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(tartiblaMove(["a", "b"], 1, 2)).toEqual(["a", "b"]);
    expect(tartiblaMove(["a", "b"], 1, 1)).toEqual(["a", "b"]);
  });

  it("javoblar joriy o'rinni yuboradi", () => {
    expect(tartiblaAnswers(["e2", "e1"])).toEqual([
      { itemId: "e2", value: "0" },
      { itemId: "e1", value: "1" },
    ]);
  });
});

describe("rekord", () => {
  it("birinchi natija va tezroq natija rekord, sekinroq — yo'q", () => {
    const key = recordKey("juftlash", "temuriylar", "hero");
    expect(readRecord(key)).toBeNull();
    expect(saveRecord(key, 52_000)).toBe(true);
    expect(readRecord(key)).toBe(52_000);
    expect(saveRecord(key, 60_000)).toBe(false);
    expect(readRecord(key)).toBe(52_000);
    expect(saveRecord(key, 42_000)).toBe(true);
    expect(readRecord(key)).toBe(42_000);
  });

  it("kalit o'yin, davr va variantga bog'liq", () => {
    expect(recordKey("juftlash", "a", "hero")).not.toBe(recordKey("juftlash", "a", "event"));
    expect(recordKey("juftlash", "a")).not.toBe(recordKey("tartibla", "a"));
  });

  it("localStorage xato tashlasa ham yiqilmaydi", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readRecord("k")).toBeNull();
    expect(saveRecord("k", 1000)).toBe(true);
  });

  it("buzuq yoki noto'g'ri qiymatni o'qimaydi, noto'g'ri vaqtni yozmaydi", () => {
    localStorage.setItem("k", "abc");
    expect(readRecord("k")).toBeNull();
    expect(saveRecord("k2", 0)).toBe(false);
    expect(saveRecord("k2", Number.NaN)).toBe(false);
    expect(readRecord("k2")).toBeNull();
  });
});

describe("xarita yordamchilari", () => {
  it("toViewBox masshtab va siljishni bekor qiladi", () => {
    // viewBox 1000 birlik ekranda 500 px, chapdan 10 px, yuqoridan 20 px
    const ctm = { a: 0.5, b: 0, c: 0, d: 0.5, e: 10, f: 20 };
    expect(toViewBox(110, 70, ctm)).toEqual({ x: 200, y: 100 });
    expect(toViewBox(0, 0, null)).toBeNull();
    expect(toViewBox(0, 0, { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 })).toBeNull();
  });

  it("parsePoint faqat «x,y» ni qabul qiladi", () => {
    expect(parsePoint("500,300")).toEqual([500, 300]);
    expect(parsePoint("1,2,3")).toBeNull();
    expect(parsePoint("a,b")).toBeNull();
    expect(parsePoint(null)).toBeNull();
  });
});

describe("matnlar va havolalar", () => {
  it("GAME_TXT: barcha o'yinlar uchun uz va ru", () => {
    for (const lang of ["uz", "ru"] as const) {
      for (const kind of GAME_KINDS) {
        expect(GAME_TXT[lang][kind].title.length).toBeGreaterThan(0);
        expect(GAME_TXT[lang][kind].desc.length).toBeGreaterThan(0);
      }
    }
    expect(GAME_KINDS).toHaveLength(5);
    expect(GAME_TXT.uz.juftlash.title).toBe("Juftlash");
    expect(GAME_TXT.ru.juftlash.title).toBe("Пары");
  });

  it("GAME_UI: uz va ru kalitlari mos", () => {
    expect(Object.keys(GAME_UI.ru).sort()).toEqual(Object.keys(GAME_UI.uz).sort());
    expect(GAME_UI.uz.timeUp).toBe("Vaqt tugadi!");
    expect(GAME_UI.ru.timeUp).toBe("Время вышло!");
  });

  it("gameHref proyektor havolasini beradi (B64)", () => {
    expect(gameHref("tartibla", "temuriylar", { projector: true })).toBe(
      "/oyinlar?kind=tartibla&era=temuriylar&projector=1",
    );
    expect(gameHref("tezkor", null)).toBe("/oyinlar?kind=tezkor");
  });
});
