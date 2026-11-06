import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearAllTranscripts, clearTranscript, loadTranscript, MAX_SAVED, saveTranscript, StoredMessage } from "../chatHistory";

/**
 * Ajdod suhbati ombori: slug bo'yicha ajratish, vaqtinchalik xabarlar,
 * 40 ta chegara, buzuq yozuv va yopiq storage.
 */
const key = (slug: string) => `tirik-suhbat:${slug}`;

const greeting: StoredMessage = { role: "hero", text: "Salom", greeting: true };
const q = (i: number): StoredMessage => ({ role: "user", text: `Savol ${i}` });
const a = (i: number): StoredMessage => ({
  role: "hero",
  text: `Javob ${i}`,
  textRu: `Ответ ${i}`,
  source: "Manba",
  refusal: "NONE",
});

describe("chatHistory", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("clearAllTranscripts: barcha suhbatlarni o'chiradi, boshqa kalitlarga tegmaydi", () => {
    saveTranscript("amir-temur", [greeting, q(1)]);
    saveTranscript("ulugbek", [greeting, q(2)]);
    sessionStorage.setItem("boshqa-kalit", "1");
    clearAllTranscripts();
    expect(loadTranscript("amir-temur")).toBeNull();
    expect(loadTranscript("ulugbek")).toBeNull();
    expect(sessionStorage.getItem("boshqa-kalit")).toBe("1");
  });

  it("save → load: bir xil xabarlar qaytadi", () => {
    const msgs = [greeting, q(1), a(1)];
    saveTranscript("amir-temur", msgs);
    expect(loadTranscript("amir-temur")).toEqual(msgs);
    expect(JSON.parse(sessionStorage.getItem(key("amir-temur"))!)).toMatchObject({ v: 1 });
  });

  it("transient xabarlar saqlanmaydi", () => {
    saveTranscript("x", [greeting, q(1), { role: "hero", text: "Aloqa uzildi", transient: true }]);
    expect(loadTranscript("x")).toEqual([greeting, q(1)]);
  });

  it("MAX_SAVED dan ko'p bo'lsa oxirgilari qoladi", () => {
    const msgs = [greeting, ...Array.from({ length: 60 }, (_, i) => q(i))];
    saveTranscript("x", msgs);
    const loaded = loadTranscript("x")!;
    expect(loaded).toHaveLength(MAX_SAVED);
    expect(loaded[loaded.length - 1]).toEqual(q(59));
    expect(loaded[0]).toEqual(q(60 - MAX_SAVED));
  });

  it("faqat salomlashuv bo'lsa kalit o'chiriladi", () => {
    saveTranscript("x", [greeting, q(1)]);
    expect(sessionStorage.getItem(key("x"))).not.toBeNull();
    saveTranscript("x", [greeting]);
    expect(sessionStorage.getItem(key("x"))).toBeNull();
    // transient ham hisobga olinmaydi
    saveTranscript("y", [greeting, { role: "hero", text: "uzildi", transient: true }]);
    expect(sessionStorage.getItem(key("y"))).toBeNull();
  });

  it("yozuv yo'q, buzuq JSON yoki boshqa versiya → null", () => {
    expect(loadTranscript("yoq")).toBeNull();
    sessionStorage.setItem(key("b"), "{bu json emas");
    expect(loadTranscript("b")).toBeNull();
    sessionStorage.setItem(key("v"), JSON.stringify({ v: 2, messages: [greeting, q(1)] }));
    expect(loadTranscript("v")).toBeNull();
    sessionStorage.setItem(key("m"), JSON.stringify({ v: 1, messages: "yo'q" }));
    expect(loadTranscript("m")).toBeNull();
  });

  it("noto'g'ri tuzilgan xabarlar o'qishda tashlanadi", () => {
    sessionStorage.setItem(
      key("s"),
      JSON.stringify({ v: 1, messages: [greeting, { role: "bot", text: "x" }, { role: "user" }, null, q(1)] }),
    );
    expect(loadTranscript("s")).toEqual([greeting, q(1)]);
  });

  it("clearTranscript kalitni o'chiradi", () => {
    saveTranscript("x", [greeting, q(1)]);
    clearTranscript("x");
    expect(sessionStorage.getItem(key("x"))).toBeNull();
    expect(loadTranscript("x")).toBeNull();
  });

  it("ajdodlar bir-biridan ajratilgan", () => {
    saveTranscript("a", [greeting, q(1)]);
    saveTranscript("b", [greeting, q(2)]);
    expect(loadTranscript("a")).toEqual([greeting, q(1)]);
    expect(loadTranscript("b")).toEqual([greeting, q(2)]);
    clearTranscript("a");
    expect(loadTranscript("b")).not.toBeNull();
  });

  it("sessionStorage xato otsa funksiyalar yiqilmaydi", () => {
    const boom = () => {
      throw new Error("yopiq");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(boom);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(boom);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(boom);
    expect(() => saveTranscript("x", [greeting, q(1)])).not.toThrow();
    expect(() => saveTranscript("x", [greeting])).not.toThrow();
    expect(() => clearTranscript("x")).not.toThrow();
    expect(loadTranscript("x")).toBeNull();
  });
});
