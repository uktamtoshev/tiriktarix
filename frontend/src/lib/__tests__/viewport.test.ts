import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { keyboardInset, useKeyboardInset, useMediaQuery } from "@/lib/viewport";

describe("keyboardInset", () => {
  it("visualViewport bo'lmasa 0", () => {
    expect(keyboardInset(800, null)).toBe(0);
  });
  it("klaviatura ochiq: farqni qaytaradi", () => {
    expect(keyboardInset(800, { height: 470, offsetTop: 0 })).toBe(330);
  });
  it("sahifa siljigan bo'lsa offsetTop hisobga olinadi", () => {
    expect(keyboardInset(800, { height: 470, offsetTop: 30 })).toBe(300);
  });
  it("manzil satri kabi mayda farq klaviatura emas", () => {
    expect(keyboardInset(800, { height: 744, offsetTop: 0 })).toBe(0);
  });
});

describe("useMediaQuery", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("matchMedia natijasini va o'zgarishini qaytaradi", () => {
    let listener: (() => void) | null = null;
    const mql = {
      matches: true,
      addEventListener: (_: string, fn: () => void) => (listener = fn),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("matchMedia", vi.fn(() => mql));
    const { result } = renderHook(() => useMediaQuery("(max-width: 639px)"));
    expect(result.current).toBe(true);
    mql.matches = false;
    act(() => listener?.());
    expect(result.current).toBe(false);
  });
});

describe("useKeyboardInset", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("--kb o'zgaruvchisini yozadi va unmountda olib tashlaydi", () => {
    const handlers: Record<string, () => void> = {};
    const vv = {
      height: 800,
      offsetTop: 0,
      addEventListener: (e: string, fn: () => void) => (handlers[e] = fn),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("visualViewport", vv);
    vi.stubGlobal("innerHeight", 800);
    const { result, unmount } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(0);
    vv.height = 450;
    act(() => handlers.resize());
    expect(result.current).toBe(350);
    expect(document.documentElement.style.getPropertyValue("--kb")).toBe("350px");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--kb")).toBe("");
  });
});

describe("hiddenByKeyboard (M5.5)", () => {
  it("klaviatura ortidagi maydon — yashirin", async () => {
    const { hiddenByKeyboard } = await import("@/lib/viewport");
    expect(hiddenByKeyboard({ top: 500, bottom: 548 }, { height: 420, offsetTop: 0 })).toBe(true);
  });
  it("ko'rinadigan qismdagi maydon — yo'q", async () => {
    const { hiddenByKeyboard } = await import("@/lib/viewport");
    expect(hiddenByKeyboard({ top: 200, bottom: 248 }, { height: 420, offsetTop: 0 })).toBe(false);
  });
  it("yuqoriga chiqib ketgan maydon — yashirin", async () => {
    const { hiddenByKeyboard } = await import("@/lib/viewport");
    expect(hiddenByKeyboard({ top: 40, bottom: 88 }, { height: 420, offsetTop: 100 })).toBe(true);
  });
});
