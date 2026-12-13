import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dayRangeLabel,
  fetchParentCard,
  isTokenShape,
  parentName,
  parentShareUrl,
  parentUrl,
  SHARE_TEXT,
  weekdayShort,
  weekVerdict,
} from "../parentLink";

const TOKEN = "Ab3_-".repeat(8) + "xyz"; // 43 belgi

describe("parentLink — sof yordamchilar", () => {
  it("parentUrl", () => {
    expect(parentUrl("https://tiriktarix.uz", TOKEN)).toBe(`https://tiriktarix.uz/ota-ona/${TOKEN}`);
  });

  it("parentShareUrl t.me havolasi va kodlangan url/matn", () => {
    const url = parentShareUrl("https://tiriktarix.uz/ota-ona/x?preview=1", "salom\nhafta");
    expect(url.startsWith("https://t.me/share/url?url=")).toBe(true);
    expect(url).toContain(encodeURIComponent("https://tiriktarix.uz/ota-ona/x?preview=1"));
    expect(url).toContain("%2F");
    expect(url).toContain("%3F");
    expect(url).toContain("&text=salom%0Ahafta");
    expect(url).not.toContain("\n");
  });

  it("isTokenShape — aynan 43 ta base64url belgi", () => {
    expect(TOKEN).toHaveLength(43);
    expect(isTokenShape(TOKEN)).toBe(true);
    expect(isTokenShape(TOKEN.slice(1))).toBe(false);
    expect(isTokenShape(TOKEN + "a")).toBe(false);
    expect(isTokenShape(TOKEN.slice(1) + "/")).toBe(false);
    expect(isTokenShape("")).toBe(false);
    expect(isTokenShape(null)).toBe(false);
  });

  it("weekVerdict", () => {
    expect(weekVerdict(7)).toBe("great");
    expect(weekVerdict(5)).toBe("great");
    expect(weekVerdict(4)).toBe("good");
    expect(weekVerdict(2)).toBe("good");
    expect(weekVerdict(1)).toBe("start");
    expect(weekVerdict(0)).toBe("start");
  });

  it("weekdayShort — sananing o'zidan", () => {
    expect(weekdayShort("2026-12-07", "uz")).toBe("Du");
    expect(weekdayShort("2026-12-13", "ru")).toBe("Вс");
    expect(weekdayShort("2026-12-10", "uz")).toBe("Pa");
  });

  it("dayRangeLabel — bir oy va ikki oy", () => {
    expect(dayRangeLabel("2026-12-04", "2026-12-10", "uz")).toBe("4–10 dekabr");
    expect(dayRangeLabel("2026-12-04", "2026-12-10", "ru")).toBe("4–10 декабря");
    expect(dayRangeLabel("2026-11-28", "2026-12-04", "ru")).toBe("28 ноября – 4 декабря");
    expect(dayRangeLabel("2026-11-28", "2026-12-04", "uz")).toBe("28 noyabr – 4 dekabr");
  });

  it("parentName — taxallus yoki «O'quvchi»", () => {
    expect(parentName("  Botir ", "uz")).toBe("Botir");
    expect(parentName(null, "uz")).toBe("O'quvchi");
    expect(parentName("", "ru")).toBe("Ученик");
  });

  it("SHARE_TEXT uz va ru da bor, qolip qavslarisiz", () => {
    for (const text of [SHARE_TEXT.uz, SHARE_TEXT.ru]) {
      expect(text.length).toBeGreaterThan(10);
      expect(text).not.toContain("{");
    }
  });
});

describe("parentLink — tarmoq", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("fetchParentCard ochiq yo'lga token yubormaydi, preview=1 qo'shadi", async () => {
    localStorage.setItem("tirik-tarix-token", "secret");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ displayName: "X" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await fetchParentCard(TOKEN, true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain(`/api/parent/${TOKEN}?preview=1`);
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });
});
