import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setLiteSetting } from "../lite";
import { resolveMotionTier, useMotionTier } from "../motionTier";

/**
 * Effekt darajasi (W1.3): har «vau» effekti shu uch holatga tayanadi,
 * shuning uchun ustunlik tartibi shu yerda qotiriladi.
 */
describe("resolveMotionTier", () => {
  it("odatiy qurilma — full", () => {
    expect(resolveMotionTier(false, false)).toBe("full");
  });

  it("engil rejim — lite", () => {
    expect(resolveMotionTier(false, true)).toBe("lite");
  });

  it("harakatni qisqartirish engil rejimdan ustun — reduced", () => {
    expect(resolveMotionTier(true, false)).toBe("reduced");
    expect(resolveMotionTier(true, true)).toBe("reduced");
  });
});

/** matchMedia soxtasi: `set(true)` tizim sozlamasini almashtiradi va tinglovchilarni chaqiradi. */
function mockReducedMotion(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  const mql = {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    addListener: (cb: () => void) => listeners.add(cb),
    removeListener: (cb: () => void) => listeners.delete(cb),
  };
  vi.stubGlobal("matchMedia", vi.fn(() => mql));
  return {
    set(next: boolean) {
      matches = next;
      listeners.forEach((l) => l());
    },
  };
}

describe("useMotionTier", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    act(() => setLiteSetting("auto"));
  });

  it("engil rejim o'chiq va harakat cheklanmagan — full", () => {
    mockReducedMotion(false);
    act(() => setLiteSetting("off"));
    const { result } = renderHook(() => useMotionTier());
    expect(result.current).toBe("full");
  });

  it("foydalanuvchi engil rejimni yoqsa — lite", () => {
    mockReducedMotion(false);
    act(() => setLiteSetting("off"));
    const { result } = renderHook(() => useMotionTier());
    act(() => setLiteSetting("on"));
    expect(result.current).toBe("lite");
  });

  it("tizimda «harakatni qisqartirish» yoqilsa, qayta yuklamasdan reduced bo'ladi", () => {
    const media = mockReducedMotion(false);
    act(() => setLiteSetting("off"));
    const { result } = renderHook(() => useMotionTier());
    expect(result.current).toBe("full");
    act(() => media.set(true));
    expect(result.current).toBe("reduced");
    act(() => media.set(false));
    expect(result.current).toBe("full");
  });
});
