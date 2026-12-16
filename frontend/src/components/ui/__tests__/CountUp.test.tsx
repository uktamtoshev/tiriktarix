import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLiteSetting } from "@/lib/lite";
import CountUp from "../CountUp";

/**
 * W2.5: raqam ko'ringanda 0 dan sanaladi, lekin ekran o'quvchi va engil rejim
 * yakuniy raqamni darhol oladi, kenglik esa o'zgarmaydi.
 */

let observerCallback: IntersectionObserverCallback | null = null;

class FakeIO {
  constructor(cb: IntersectionObserverCallback) {
    observerCallback = cb;
  }
  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

function mockReduced(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })),
  );
}

function showOnScreen() {
  act(() => {
    observerCallback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
  });
}

beforeEach(() => {
  observerCallback = null;
  vi.stubGlobal("IntersectionObserver", FakeIO);
  mockReduced(false);
  act(() => setLiteSetting("off"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  act(() => setLiteSetting("auto"));
});

describe("CountUp", () => {
  it("ko'rinmaguncha 0, ko'ringach 1,2 s da yakuniy raqamga yetadi", () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    render(<CountUp value={1500} />);
    expect(screen.getByTestId("countup-value")).toHaveTextContent(/^0$/);
    showOnScreen();
    act(() => {
      vi.advanceTimersByTime(300);
    });
    const mid = Number(screen.getByTestId("countup-value").textContent!.replace(/\D/g, ""));
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1500);
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(screen.getByTestId("countup-value").textContent).toBe((1500).toLocaleString("uz-UZ"));
  });

  it("ekran o'quvchi birinchi lahzadan yakuniy raqamni oladi", () => {
    const { container } = render(<CountUp value={1500} />);
    // textContent bilan: uz-UZ ming ajratuvchisi — bo'linmas bo'shliq, toHaveTextContent uni o'zgartiradi
    expect(container.querySelector(".sr-only")?.textContent).toBe((1500).toLocaleString("uz-UZ"));
    // Sanalayotgan va kenglik ushlab turuvchi qatlamlar o'qilmaydi
    expect(screen.getByTestId("countup-value")).toHaveAttribute("aria-hidden", "true");
  });

  it("kenglikni yakuniy raqam ushlab turadi — joylashuv siljimaydi", () => {
    const { container } = render(<CountUp value={1500} />);
    const holder = container.querySelector(".invisible");
    expect(holder?.textContent).toBe((1500).toLocaleString("uz-UZ"));
    expect(holder?.className).toContain("col-start-1");
    expect(screen.getByTestId("countup-value").className).toContain("col-start-1");
  });

  it("engil rejimda — darhol yakuniy raqam", () => {
    act(() => setLiteSetting("on"));
    render(<CountUp value={42} />);
    expect(screen.getByTestId("countup-value")).toHaveTextContent("42");
  });

  it("«harakatni qisqartirish»da — darhol yakuniy raqam", () => {
    mockReduced(true);
    render(<CountUp value={42} />);
    expect(screen.getByTestId("countup-value")).toHaveTextContent("42");
  });

  it("IntersectionObserver yo'q brauzerda — darhol yakuniy raqam", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<CountUp value={42} />);
    expect(screen.getByTestId("countup-value")).toHaveTextContent("42");
  });
});
