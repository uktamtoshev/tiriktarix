import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useOnline } from "../online";

afterEach(() => {
  vi.restoreAllMocks();
});

function setOnLine(value: boolean) {
  vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(value);
}

describe("useOnline", () => {
  it("boshida true, offline voqeasidan keyin false, online dan keyin yana true", () => {
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);

    act(() => {
      setOnLine(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(result.current).toBe(false);

    act(() => {
      setOnLine(true);
      window.dispatchEvent(new Event("online"));
    });
    expect(result.current).toBe(true);
  });

  it("brauzer oflayn bo'lib ochilsa — darhol false", () => {
    setOnLine(false);
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(false);
  });

  it("serverda (gidratatsiyagacha) true", () => {
    setOnLine(false);
    function Probe() {
      return createElement("span", null, String(useOnline()));
    }
    // renderToString serverning getServerSnapshot ini ishlatadi
    expect(renderToString(createElement(Probe))).toContain("true");
  });

  it("obuna o'chirilganda tinglovchilar olib tashlanadi", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useOnline());
    unmount();
    const removed = remove.mock.calls.map((c) => c[0]);
    expect(removed).toContain("online");
    expect(removed).toContain("offline");
  });
});
