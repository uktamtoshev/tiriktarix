import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLiteSetting } from "../lite";

/**
 * View Transitions — faqat yaxshilash (W1.6). Asosiy talab: API yo'q bo'lsa,
 * engil rejimda yoki «harakatni qisqartirish»da navigatsiya oddiy bajariladi.
 */

const push = vi.fn();
let pathname = "/";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => pathname,
}));

import {
  canUseViewTransition,
  isViewTransitionRunning,
  wasViewTransitionNavigation,
  navigateWithTransition,
  useTransitionLinkClick,
  useViewTransitionRouter,
} from "../viewTransition";
import type { MouseEvent } from "react";

/** Test uchun: DOM tiplaridagi qat'iy ViewTransition o'rniga erkin maydon. */
type Doc = { startViewTransition?: unknown };

function mockReduced(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    })),
  );
}

/** Brauzerdagi kabi: callback ni darhol chaqiradi, va'dasini `finished` sifatida qaytaradi. */
function installViewTransition() {
  const start = vi.fn((cb: () => void | Promise<void>) => ({
    finished: Promise.resolve(cb()).then(() => undefined),
  }));
  (document as unknown as Doc).startViewTransition = start;
  return start;
}

beforeEach(() => {
  push.mockReset();
  pathname = "/";
  mockReduced(false);
  setLiteSetting("off");
});

afterEach(() => {
  delete (document as unknown as Doc).startViewTransition;
  vi.unstubAllGlobals();
  vi.useRealTimers();
  setLiteSetting("auto");
});

describe("navigateWithTransition", () => {
  it("API yo'q brauzerda — update oddiy chaqiriladi", () => {
    const update = vi.fn();
    expect(canUseViewTransition()).toBe(false);
    navigateWithTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("API bor — update view transition ichida bajariladi", () => {
    const start = installViewTransition();
    const update = vi.fn();
    navigateWithTransition(update);
    expect(start).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("engil rejimda — animatsiyasiz", () => {
    const start = installViewTransition();
    setLiteSetting("on");
    const update = vi.fn();
    navigateWithTransition(update);
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("«harakatni qisqartirish»da — animatsiyasiz", () => {
    const start = installViewTransition();
    mockReduced(true);
    const update = vi.fn();
    navigateWithTransition(update);
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("startViewTransition xato bersa ham navigatsiya bajariladi", () => {
    (document as unknown as Doc).startViewTransition = () => {
      throw new Error("InvalidStateError");
    };
    const update = vi.fn();
    navigateWithTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
  });
});

describe("useViewTransitionRouter", () => {
  it("API yo'q — oddiy router.push", () => {
    const { result } = renderHook(() => useViewTransitionRouter());
    act(() => result.current("/qahramonlar"));
    expect(push).toHaveBeenCalledWith("/qahramonlar");
  });

  it("o'tish yangi pathname chizilganda yakunlanadi", async () => {
    installViewTransition();
    const { result, rerender } = renderHook(() => useViewTransitionRouter());
    let settled = false;
    const start = (document as unknown as Doc).startViewTransition as ReturnType<typeof vi.fn>;
    act(() => result.current("/qahramonlar"));
    expect(push).toHaveBeenCalledWith("/qahramonlar");
    const finished = start.mock.results[0].value.finished as Promise<void>;
    finished.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    pathname = "/qahramonlar";
    rerender();
    await act(async () => {
      await finished;
    });
    expect(settled).toBe(true);
  });

  it("pathname o'zgarmasa — 1,5 soniyadan keyin baribir yakunlanadi", async () => {
    vi.useFakeTimers();
    installViewTransition();
    const { result } = renderHook(() => useViewTransitionRouter());
    const start = (document as unknown as Doc).startViewTransition as ReturnType<typeof vi.fn>;
    act(() => result.current("/"));
    let settled = false;
    (start.mock.results[0].value.finished as Promise<void>).then(() => (settled = true));
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(settled).toBe(true);
  });
});

describe("useTransitionLinkClick (W6.1)", () => {
  function click(href: string, init: Partial<{ button: number; metaKey: boolean; target: string }> = {}) {
    const a = document.createElement("a");
    a.setAttribute("href", href);
    if (init.target) a.target = init.target;
    const preventDefault = vi.fn();
    const e = {
      defaultPrevented: false,
      button: init.button ?? 0,
      metaKey: init.metaKey ?? false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      currentTarget: a,
      preventDefault,
    } as unknown as MouseEvent<HTMLAnchorElement>;
    return { e, preventDefault };
  }

  it("oddiy chap bosish — o'tish view transition ichida, havola o'zi ketmaydi", () => {
    const start = installViewTransition();
    const { result } = renderHook(() => useTransitionLinkClick());
    const { e, preventDefault } = click("/testlar");
    act(() => result.current(e));
    expect(preventDefault).toHaveBeenCalled();
    expect(start).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/testlar");
  });

  it("xuddi shu sahifa, modifikator, yangi oyna, tashqi havola — oddiy havola", () => {
    const start = installViewTransition();
    pathname = "/testlar";
    const { result } = renderHook(() => useTransitionLinkClick());
    for (const [href, init] of [
      ["/testlar", {}],
      ["/profil", { metaKey: true }],
      ["/profil", { button: 1 }],
      ["/profil", { target: "_blank" }],
      ["https://example.com/x", {}],
      ["//evil.example/x", {}],
    ] as const) {
      const { e, preventDefault } = click(href, init);
      act(() => result.current(e));
      expect(preventDefault).not.toHaveBeenCalled();
    }
    expect(start).not.toHaveBeenCalled();
  });

  it("engil rejimda — oddiy havola", () => {
    installViewTransition();
    setLiteSetting("on");
    const { result } = renderHook(() => useTransitionLinkClick());
    const { e, preventDefault } = click("/testlar");
    act(() => result.current(e));
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("ikki o'tish ustma-ust — birinchisi tugasa ham «ketyapti» holati saqlanadi", async () => {
    let finishFirst!: () => void;
    let call = 0;
    (document as unknown as Doc).startViewTransition = vi.fn((cb: () => void) => {
      cb();
      call++;
      const finished = call === 1 ? new Promise<void>((r) => (finishFirst = r)) : new Promise<void>(() => {});
      return { finished };
    });
    navigateWithTransition(() => {});
    navigateWithTransition(() => {});
    expect(isViewTransitionRunning()).toBe(true);
    finishFirst();
    await Promise.resolve();
    await Promise.resolve();
    expect(isViewTransitionRunning()).toBe(true);
  });
});

describe("wasViewTransitionNavigation (W6.1)", () => {
  it("view transition bilan boshlangan manzil eslab qolinadi — sekin sahifa kelganda parda chiqmaydi", () => {
    installViewTransition();
    const { result } = renderHook(() => useViewTransitionRouter());
    act(() => result.current("/xaritalar?era=3"));
    expect(wasViewTransitionNavigation("/xaritalar")).toBe(true);
    expect(wasViewTransitionNavigation("/testlar")).toBe(false);
  });
});
