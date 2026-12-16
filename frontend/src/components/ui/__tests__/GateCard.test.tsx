import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLiteSetting } from "@/lib/lite";

/**
 * W2.3: darvoza bosilganda view transition bilan modulga o'tiladi, kartochka
 * sarlavhasi modul sarlavhasiga «uchadi». API yo'q, engil rejim yoki havola
 * yangi oynada ochilsa — oddiy Link, hech narsa to'xtatilmaydi.
 */

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, prefetch: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("@/components/EraSceneLazy", () => ({ default: () => null }));

import GateCard, { GATE_TITLE_TRANSITION } from "../GateCard";
import SectionTitle from "../SectionTitle";

type Doc = { startViewTransition?: unknown };

const GATE = {
  href: "/qahramonlar",
  emblem: "suhbat" as const,
  numeral: "I",
  accent: "zar" as const,
  scene: "temuriylar",
  title: "Ajdodlar bilan suhbat",
  text: "Savol ber",
};

function installViewTransition() {
  const start = vi.fn((cb: () => void | Promise<void>) => {
    void cb();
    return { finished: new Promise<void>(() => {}) };
  });
  (document as unknown as Doc).startViewTransition = start;
  return start;
}

beforeEach(() => {
  push.mockReset();
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })),
  );
  act(() => setLiteSetting("off"));
});

afterEach(() => {
  delete (document as unknown as Doc).startViewTransition;
  vi.unstubAllGlobals();
  act(() => setLiteSetting("auto"));
});

describe("GateCard", () => {
  it("havola va manzil o'z joyida (JS siz ham ishlaydi)", () => {
    render(<GateCard gate={GATE} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/qahramonlar");
  });

  it("view transition bor — o'tish ichida router.push, sarlavha nom oladi", () => {
    const start = installViewTransition();
    render(<GateCard gate={GATE} />);
    const link = screen.getByRole("link");
    const notPrevented = fireEvent.click(link);
    expect(notPrevented).toBe(false);
    expect(start).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/qahramonlar");
    const title = screen.getByRole("heading", { name: GATE.title });
    expect(title.style.viewTransitionName).toBe(GATE_TITLE_TRANSITION);
  });

  it("Ctrl/Cmd bilan bosish — yangi oyna uchun oddiy havola", () => {
    const start = installViewTransition();
    render(<GateCard gate={GATE} />);
    fireEvent.click(screen.getByRole("link"), { ctrlKey: true });
    fireEvent.click(screen.getByRole("link"), { metaKey: true });
    expect(start).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("engil rejimda — view transition yo'q, sarlavha nomsiz", () => {
    const start = installViewTransition();
    act(() => setLiteSetting("on"));
    render(<GateCard gate={GATE} />);
    fireEvent.click(screen.getByRole("link"));
    expect(start).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: GATE.title }).style.viewTransitionName).toBe("");
  });

  it("manzara ravoq «derazasi» qatlamida (.tt-gate-portal)", () => {
    const { container } = render(<GateCard gate={GATE} />);
    expect(container.querySelector(".tt-gate-portal")).not.toBeNull();
  });
});

describe("SectionTitle transitionName", () => {
  it("modul sarlavhasi darvoza bilan bir xil nom oladi", () => {
    render(<SectionTitle title="Ajdodlar zali" transitionName={GATE_TITLE_TRANSITION} />);
    expect(screen.getByRole("heading", { name: "Ajdodlar zali" }).style.viewTransitionName).toBe(GATE_TITLE_TRANSITION);
  });

  it("nom berilmasa — style yo'q", () => {
    render(<SectionTitle title="Boshqa" />);
    expect(screen.getByRole("heading", { name: "Boshqa" }).getAttribute("style")).toBeNull();
  });
});
