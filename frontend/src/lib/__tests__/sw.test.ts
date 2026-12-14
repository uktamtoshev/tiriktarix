import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * public/sw.js — oddiy JS fayl; uni `new Function` orqali stub `self` bilan
 * ishga tushirib, sof `classify` funksiyasini tekshiramiz.
 */
type Classify = (url: string, mode?: string, origin?: string) => string;

type Overflow = (keys: string[], max: number) => string[];

type PageCacheable = (path: string) => boolean;

function load(): { classify: Classify; overflow: Overflow; pageCacheable: PageCacheable; listeners: string[] } {
  const src = readFileSync(path.resolve(__dirname, "../../../public/sw.js"), "utf8");
  const listeners: string[] = [];
  const self: Record<string, unknown> = {
    addEventListener: (type: string) => listeners.push(type),
  };
  new Function("self", "caches", "fetch", src)(self, {}, () => undefined);
  return {
    classify: self.__ttClassify as Classify,
    overflow: self.__ttOverflow as Overflow,
    pageCacheable: self.__ttPageCacheable as PageCacheable,
    listeners,
  };
}

describe("sw.js classify", () => {
  const { classify, listeners } = load();

  it("hodisa tinglovchilari ro'yxatdan o'tgan", () => {
    expect(listeners).toEqual(expect.arrayContaining(["install", "activate", "fetch", "message"]));
  });

  it("begona domen va API — tarmoq (keshlanmaydi)", () => {
    expect(classify("https://api.tiriktarix.uz/api/eras", "cors")).toBe("network");
    expect(classify("https://api.tiriktarix.uz/api/eras", "navigate")).toBe("network");
    expect(classify("https://cdn.example.com/_next/static/a.js")).toBe("network");
  });

  it("/api/ va /uploads/ — tarmoq", () => {
    expect(classify("/api/x")).toBe("network");
    expect(classify("/uploads/a.png")).toBe("network");
    expect(classify("/api/x", "navigate")).toBe("network");
  });

  it("o'zgarmas fayllar — cache-first", () => {
    expect(classify("/_next/static/chunks/a.js")).toBe("cache-first");
    expect(classify("/mascots/clay-01.svg")).toBe("cache-first");
    expect(classify("/logo/tirik-tarix-icon-192.png")).toBe("cache-first");
    expect(classify("/portretlar/amir-temur.webp")).toBe("cache-first");
    expect(classify("/film/a.mp4")).toBe("cache-first");
  });

  it("sahifa ochilishi — navigate", () => {
    expect(classify("/testlar", "navigate")).toBe("navigate");
    expect(classify("http://localhost/testlar", "navigate", "http://localhost")).toBe("navigate");
  });

  it("navigatsiyasiz boshqa yo'l — tarmoq", () => {
    expect(classify("/profil")).toBe("network");
    expect(classify("/profil", "cors")).toBe("network");
  });

  it("origin berilganda o'z domen aniqlanadi", () => {
    expect(classify("https://tiriktarix.uz/_next/static/a.css", "no-cors", "https://tiriktarix.uz")).toBe("cache-first");
    expect(classify("https://api.tiriktarix.uz/_next/static/a.css", "no-cors", "https://tiriktarix.uz")).toBe("network");
  });
});

describe("sw.js overflow (assets keshi chegarasi)", () => {
  const { overflow } = load();

  it("chegaradan oshmasa hech narsa o'chmaydi", () => {
    expect(overflow([], 3)).toEqual([]);
    expect(overflow(["a", "b", "c"], 3)).toEqual([]);
  });

  it("oshgan qismi — eng eski (boshidagi) yozuvlar, yangilari qoladi", () => {
    expect(overflow(["a", "b", "c", "d", "e"], 3)).toEqual(["a", "b"]);
    expect(overflow(["a", "b"], 0)).toEqual(["a", "b"]);
  });
});

describe("sw.js oflayn sahifalar (M12.4)", () => {
  const { pageCacheable } = load();

  it("bolalar sahifalari saqlanadi", () => {
    expect(pageCacheable("/")).toBe(true);
    expect(pageCacheable("/testlar")).toBe(true);
    expect(pageCacheable("/qahramonlar/amir-temur")).toBe(true);
  });

  it("formalar, /offline va panellar saqlanmaydi", () => {
    expect(pageCacheable("/offline")).toBe(false);
    expect(pageCacheable("/kirish")).toBe(false);
    expect(pageCacheable("/royxat")).toBe(false);
    expect(pageCacheable("/admin")).toBe(false);
    expect(pageCacheable("/admin/savollar")).toBe(false);
    expect(pageCacheable("/oqituvchi/sinf/9")).toBe(false);
    expect(pageCacheable("/oqituvchilar")).toBe(true);
  });
});
