import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";

/** W5.1: vaqt g'ildiragi — faqat ikki haqiqiy davr orasida; qolgani parda. */
const liteMock = vi.hoisted(() => vi.fn(() => false));
vi.mock("@/lib/lite", () => ({ isLiteMode: () => liteMock() }));
vi.mock("@/lib/motionTier", () => ({ prefersReducedMotion: () => false }));
vi.mock("@/components/EraSceneLazy", () => ({ default: ({ code }: { code: string }) => <i data-scene={code} /> }));

import EraBackdrop, { ERA_TURN_COOLDOWN_MS, ERA_TURN_MS } from "../EraBackdrop";

const root = () => document.querySelector<HTMLElement>("[data-era-backdrop]")!;
/** jsdom da AnimationEvent yo'q — animationName qo'lda beriladi. */
function animEnd(el: Element, animationName: string) {
  const ev = new Event("animationend", { bubbles: true });
  Object.defineProperty(ev, "animationName", { value: animationName });
  act(() => {
    el.dispatchEvent(ev);
  });
}
const layers = () => [...document.querySelectorAll<HTMLElement>("[data-era-layer]")];

beforeEach(() => {
  vi.useFakeTimers();
  liteMock.mockReturnValue(false);
});
afterEach(() => vi.useRealTimers());

describe("EraBackdrop", () => {
  it("birinchi ko'rinishda animatsiya yo'q", () => {
    render(<EraBackdrop code="temuriylar" />);
    expect(layers()).toHaveLength(1);
    expect(layers()[0].className).not.toMatch(/tt-era-(turn|fade)/);
    expect(root().dataset.eraMode).toBe("idle");
  });

  it("davr → davr: burilish, oltin nur, yo'nalish xronologiya bo'yicha; animationend eski qatlamni oladi", () => {
    const r = render(<EraBackdrop code="arab" />);
    r.rerender(<EraBackdrop code="temuriylar" />);
    expect(root().dataset.eraMode).toBe("turn");
    const [out, inn] = layers();
    expect(out.className).toContain("tt-era-turn-out");
    expect(inn.className).toContain("tt-era-turn-in");
    expect(document.querySelector(".tt-era-light")).not.toBeNull();
    expect(root().style.getPropertyValue("--tt-era-dir")).toBe("1");
    animEnd(inn, "tt-era-turn-in-kf");
    expect(layers()).toHaveLength(1);
    expect(document.querySelector(".tt-era-light")).toBeNull();
  });

  it("orqaga — teskari yo'nalish", () => {
    const r = render(<EraBackdrop code="temuriylar" />);
    r.rerender(<EraBackdrop code="arab" />);
    expect(root().style.getPropertyValue("--tt-era-dir")).toBe("-1");
  });

  it("xazina ishtirokida — oddiy parda, burilish yo'q", () => {
    const r = render(<EraBackdrop code={null} />);
    r.rerender(<EraBackdrop code="temuriylar" />);
    expect(root().dataset.eraMode).toBe("fade");
    expect(layers()[1].className).toContain("tt-era-fade");
    expect(document.querySelector(".tt-era-turn-out")).toBeNull();
  });

  it("o'tish paytida yangi almashish va sovish vaqtida — parda; keyin yana burilish", () => {
    const r = render(<EraBackdrop code="arab" />);
    r.rerender(<EraBackdrop code="temuriylar" />);
    r.rerender(<EraBackdrop code="xonliklar" />);
    expect(root().dataset.eraMode).toBe("fade");
    act(() => vi.advanceTimersByTime(ERA_TURN_MS + 200));
    expect(layers()).toHaveLength(1);
    // Sovish: xaritadagi «Avto» har 3 s — fon aylanmaydi
    r.rerender(<EraBackdrop code="jadidlar" />);
    expect(root().dataset.eraMode).toBe("fade");
    act(() => vi.advanceTimersByTime(ERA_TURN_MS + 200));
    act(() => vi.advanceTimersByTime(ERA_TURN_COOLDOWN_MS + 10));
    r.rerender(<EraBackdrop code="xx-asr" />);
    expect(root().dataset.eraMode).toBe("turn");
  });

  it("engil rejimda eski qatlam darrov ketadi", () => {
    liteMock.mockReturnValue(true);
    const r = render(<EraBackdrop code="arab" />);
    r.rerender(<EraBackdrop code="temuriylar" />);
    act(() => vi.advanceTimersByTime(1));
    expect(layers()).toHaveLength(1);
    expect(layers()[0].dataset.eraLayer).toBe("temuriylar");
  });

  it("sahna ichidagi animatsiya tugashi qatlamni olmaydi", () => {
    const r = render(<EraBackdrop code="arab" />);
    r.rerender(<EraBackdrop code="temuriylar" />);
    animEnd(document.querySelector('[data-scene="temuriylar"]')!, "tt-twinkle");
    expect(layers()).toHaveLength(2);
  });
});
