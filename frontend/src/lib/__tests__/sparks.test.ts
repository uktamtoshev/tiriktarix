import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** W4.5: oltin uchqunlar — engil rejim/kam harakatda chizilmaydi, kanvas o'zini o'chiradi. */
const liteMock = vi.hoisted(() => vi.fn(() => false));
const reducedMock = vi.hoisted(() => vi.fn(() => false));
vi.mock("@/lib/lite", () => ({ isLiteMode: () => liteMock() }));
vi.mock("@/lib/motionTier", () => ({ prefersReducedMotion: () => reducedMock() }));

import { canSpark, fireSparks, MAX_SPARKS, SPARKS_MS } from "@/lib/sparks";

/** Har qanday kanvas chaqiruviga jim javob beradigan soxta kontekst. */
function fakeCtx() {
  const props: Record<string, unknown> = {};
  return new Proxy(props, {
    get: (t, k: string) => (k in t ? t[k] : (t[k] = vi.fn())),
    set: (t, k: string, v) => ((t[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
}

beforeEach(() => {
  vi.useFakeTimers();
  liteMock.mockReturnValue(false);
  reducedMock.mockReturnValue(false);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.querySelectorAll("[data-tt-sparks]").forEach((n) => n.remove());
});

describe("sparks", () => {
  it("engil rejimda va kam harakatda — yo'q", () => {
    liteMock.mockReturnValue(true);
    expect(canSpark()).toBe(false);
    expect(fireSparks()).toBe(false);
    liteMock.mockReturnValue(false);
    reducedMock.mockReturnValue(true);
    expect(canSpark()).toBe(false);
    expect(fireSparks()).toBe(false);
    expect(document.querySelector("[data-tt-sparks]")).toBeNull();
  });

  it("kanvas konteksti bo'lmasa — yiqilmaydi, iz qoldirmaydi", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    expect(fireSparks()).toBe(false);
    expect(document.querySelector("[data-tt-sparks]")).toBeNull();
  });

  it("kanvas bosilmaydi, ekran o'quvchidan yashirin va o'zini o'chiradi", () => {
    const ctx = fakeCtx();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
    expect(fireSparks({ count: 500 })).toBe(true);
    const c = document.querySelector<HTMLCanvasElement>("[data-tt-sparks]")!;
    expect(c).not.toBeNull();
    expect(c.getAttribute("aria-hidden")).toBe("true");
    expect(c.style.pointerEvents).toBe("none");
    vi.advanceTimersByTime(SPARKS_MS + 500);
    expect(document.querySelector("[data-tt-sparks]")).toBeNull();
    expect(MAX_SPARKS).toBeLessThanOrEqual(60);
  });
});
