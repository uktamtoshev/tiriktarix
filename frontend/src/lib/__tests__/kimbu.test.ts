import { afterEach, describe, expect, it, vi } from "vitest";
import {
  centuryLabel,
  formatDay,
  KIMBU_TXT,
  readKimbuCache,
  saveKimbuCache,
  shareGrid,
  shareText,
  tashkentToday,
  telegramShareUrl,
  toRoman,
} from "@/lib/kimbu";

/** «Kim bu?» (B47): asr, sana, kvadratchalar, ulashish matni (spoylersiz), Telegram havolasi, kesh. */
describe("kimbu", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("rim raqami va asr", () => {
    expect(toRoman(14)).toBe("XIV");
    expect(toRoman(1)).toBe("I");
    expect(toRoman(19)).toBe("XIX");
    expect(toRoman(21)).toBe("XXI");
    expect(centuryLabel(14, "uz")).toBe("XIV asr");
    expect(centuryLabel(-4, "uz")).toBe("mil. avv. IV asr");
    expect(centuryLabel(14, "ru")).toBe("XIV век");
    expect(centuryLabel(-4, "ru")).toBe("IV век до н. э.");
  });

  it("sana va Toshkent kuni", () => {
    expect(formatDay("2026-12-10")).toBe("10.12.2026");
    expect(formatDay("boshqa")).toBe("boshqa");
    // 2026-12-09 20:30 UTC — Toshkentda allaqachon 10-dekabr
    expect(tashkentToday(new Date("2026-12-09T20:30:00Z"))).toBe("2026-12-10");
  });

  it("kvadratchalar qatori", () => {
    expect(shareGrid("SOLVED", 3)).toBe("🟥🟥🟩⬜");
    expect(shareGrid("SOLVED", 1)).toBe("🟩⬜⬜⬜");
    expect(shareGrid("SOLVED", 4)).toBe("🟥🟥🟥🟩");
    expect(shareGrid("FAILED", 4)).toBe("🟥🟥🟥🟥");
  });

  const day = {
    date: "2026-12-10",
    status: "SOLVED" as const,
    attemptsUsed: 3,
    stats: { finished: 100, solved: 41, solvedPct: 41 },
  };

  it("ulashish matni: sana, kvadratlar, 3/4 va foiz — ajdod nomisiz", () => {
    const uz = shareText(day, "uz");
    expect(uz).toBe("Kim bu? · 10.12.2026\n🟥🟥🟩⬜ 3/4 urinish\nBugun 41% topdi. Sen-chi?");
    const ru = shareText(day, "ru");
    expect(ru).toBe("Kim bu? · 10.12.2026\n🟥🟥🟩⬜ 3/4 попытки\nСегодня угадали 41%. А ты?");
    for (const text of [uz, ru]) {
      expect(text).not.toContain("Amir Temur");
      expect(text).not.toContain("amir-temur");
    }
  });

  it("ulashish matni: foiz yo'q bo'lsa — qator tashlanadi; yutqazilganda ✗/4", () => {
    const noPct = shareText({ ...day, stats: { finished: 3, solved: 1, solvedPct: null } }, "uz");
    expect(noPct).toContain("3/4");
    expect(noPct).not.toContain("%");
    expect(noPct.endsWith("Sen-chi?")).toBe(true);
    const failed = shareText({ ...day, status: "FAILED", attemptsUsed: 4, stats: null }, "uz");
    expect(failed).toContain("🟥🟥🟥🟥 ✗/4 urinish");
  });

  it("Telegram havolasi \\n va % ni kodlaydi", () => {
    const url = telegramShareUrl("https://tiriktarix.uz/kim-bu", "a\nBugun 41% topdi");
    expect(url.startsWith("https://t.me/share/url?url=https%3A%2F%2Ftiriktarix.uz%2Fkim-bu&text=")).toBe(true);
    expect(url).toContain("%0A");
    expect(url).toContain("41%25");
    expect(url).not.toContain("\n");
  });

  it("kesh: yozish va o'qish", () => {
    saveKimbuCache("bola", "2026-12-10", { status: "SOLVED", attemptsUsed: 3, answerSlug: "x" });
    expect(readKimbuCache("bola", "2026-12-10")).toEqual({ status: "SOLVED", attemptsUsed: 3, answerSlug: "x" });
    expect(readKimbuCache("bola", "2026-12-11")).toBeNull();
  });

  it("kesh: buzilgan JSON va localStorage istisnosi — null / jimlik", () => {
    localStorage.setItem("tirik-kimbu:bola:2026-12-10", "{buzuq");
    expect(readKimbuCache("bola", "2026-12-10")).toBeNull();
    localStorage.setItem("tirik-kimbu:bola:2026-12-10", JSON.stringify({ status: "NIMA", attemptsUsed: 1 }));
    expect(readKimbuCache("bola", "2026-12-10")).toBeNull();

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("yopiq");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("to'la");
    });
    expect(readKimbuCache("bola", "2026-12-10")).toBeNull();
    expect(() =>
      saveKimbuCache("bola", "2026-12-10", { status: "FAILED", attemptsUsed: 4, answerSlug: null }),
    ).not.toThrow();
  });

  it("KIMBU_TXT: uz va ru da barcha kalitlar bor", () => {
    const uzKeys = Object.keys(KIMBU_TXT.uz).sort();
    expect(Object.keys(KIMBU_TXT.ru).sort()).toEqual(uzKeys);
    expect(Object.keys(KIMBU_TXT.uk ?? {}).sort()).toEqual(uzKeys);
    for (const lang of ["uz", "ru"] as const) {
      for (const [key, value] of Object.entries(KIMBU_TXT[lang])) {
        const text = typeof value === "function" ? (value as (a: never) => string)(2 as never) : value;
        expect(typeof text, `${lang}.${key}`).toBe("string");
        expect((text as string).length, `${lang}.${key}`).toBeGreaterThan(0);
      }
    }
  });
});
