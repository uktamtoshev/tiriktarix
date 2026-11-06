import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearLast, LAST_TTL_MS, readLast, rememberLast } from "../lastActivity";

/**
 * «Davom etish» ombori. Karta faqat SHU bolaning, yaqinda qoldirilgan,
 * buzilmagan yozuvini ko'rsatishi kerak — qoidalar shu yerda qotiriladi.
 */
const KEY = "tirik-last";
const CLIENT_KEY = "tirik-tarix-client-id";

describe("lastActivity", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(CLIENT_KEY, "bola-1");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("rememberLast → readLast: ts va clientId o'zi qo'shiladi", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-01T10:00:00Z"));
    rememberLast({ kind: "hero", href: "/qahramonlar/amir-temur", labelUz: "Amir Temur", labelRu: "Амир Темур" });
    const entry = readLast();
    expect(entry).toEqual({
      kind: "hero",
      href: "/qahramonlar/amir-temur",
      labelUz: "Amir Temur",
      labelRu: "Амир Темур",
      clientId: "bola-1",
      ts: new Date("2026-03-01T10:00:00Z").getTime(),
    });
    // localStorage da aynan shu JSON yotadi
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(entry);
  });

  it("buzuq JSON → null, xato otilmaydi", () => {
    localStorage.setItem(KEY, "{bu json emas");
    expect(readLast()).toBeNull();
    localStorage.setItem(KEY, JSON.stringify({ kind: "nimadir", href: "/x" }));
    expect(readLast()).toBeNull();
    localStorage.setItem(KEY, JSON.stringify({ kind: "quiz", href: "https://boshqa.sayt", labelUz: "x", labelRu: null, clientId: "bola-1", ts: Date.now() }));
    expect(readLast()).toBeNull();
    // Protokolsiz tashqi manzil («//evil.com») ham o'tmaydi
    localStorage.setItem(KEY, JSON.stringify({ kind: "quiz", href: "//evil.com/x", labelUz: "x", labelRu: null, clientId: "bola-1", ts: Date.now() }));
    expect(readLast()).toBeNull();
  });

  it("30 kundan eski yozuv → null, yangisi — ko'rinadi", () => {
    const now = 1_800_000_000_000;
    localStorage.setItem(
      KEY,
      JSON.stringify({ kind: "quiz", href: "/testlar", labelUz: "Sinov", labelRu: null, clientId: "bola-1", ts: now - LAST_TTL_MS - 1 }),
    );
    expect(readLast(now)).toBeNull();
    localStorage.setItem(
      KEY,
      JSON.stringify({ kind: "quiz", href: "/testlar", labelUz: "Sinov", labelRu: null, clientId: "bola-1", ts: now - LAST_TTL_MS + 1000 }),
    );
    expect(readLast(now)?.href).toBe("/testlar");
  });

  it("boshqa clientId ning yozuvi → null (boshqa akkaunt bilan kirganda karta o'chadi)", () => {
    rememberLast({ kind: "film", href: "/filmlar?film=3", labelUz: "Film", labelRu: null });
    expect(readLast()).not.toBeNull();
    localStorage.setItem(CLIENT_KEY, "bola-2");
    expect(readLast()).toBeNull();
  });

  it("serverda (window yo'q) → null, yozish ham jim o'tadi", () => {
    vi.stubGlobal("window", undefined);
    expect(readLast()).toBeNull();
    expect(() => rememberLast({ kind: "era", href: "/davrlar/x", labelUz: "Davr", labelRu: null })).not.toThrow();
    expect(() => clearLast()).not.toThrow();
  });

  it("clearLast kalitni o'chiradi", () => {
    rememberLast({ kind: "library", href: "/kutubxona?davr=temuriylar", labelUz: "Temuriylar", labelRu: null });
    expect(localStorage.getItem(KEY)).not.toBeNull();
    clearLast();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(readLast()).toBeNull();
  });
});
