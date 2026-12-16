import { afterEach, describe, expect, it, vi } from "vitest";
import { buzz } from "@/lib/haptics";

const original = Object.getOwnPropertyDescriptor(window.navigator, "vibrate");
afterEach(() => {
  if (original) Object.defineProperty(window.navigator, "vibrate", original);
  else delete (window.navigator as { vibrate?: unknown }).vibrate;
  document.documentElement.removeAttribute("data-lite");
});

describe("buzz", () => {
  it("vibrate yo'q qurilmada yiqilmaydi va false qaytaradi", () => {
    Object.defineProperty(window.navigator, "vibrate", { value: undefined, configurable: true });
    expect(buzz()).toBe(false);
  });
  it("bor bo'lsa chaqiradi", () => {
    const v = vi.fn(() => true);
    Object.defineProperty(window.navigator, "vibrate", { value: v, configurable: true });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    expect(buzz(30)).toBe(true);
    expect(v).toHaveBeenCalledWith(30);
  });
  it("engil rejimda titramaydi", () => {
    const v = vi.fn(() => true);
    Object.defineProperty(window.navigator, "vibrate", { value: v, configurable: true });
    document.documentElement.setAttribute("data-lite", "");
    expect(buzz()).toBe(false);
    expect(v).not.toHaveBeenCalled();
  });
});

describe("titrash sozlamasi (W4.6)", () => {
  it("o'chirilsa — mukofot ham, xato javob ham titramaydi; yoqilsa qaytadi", async () => {
    const { setHapticsEnabled, isHapticsEnabled, CELEBRATE_PATTERN } = await import("@/lib/haptics");
    const v = vi.fn(() => true);
    Object.defineProperty(window.navigator, "vibrate", { value: v, configurable: true });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    setHapticsEnabled(false);
    expect(isHapticsEnabled()).toBe(false);
    expect(localStorage.getItem("tirik-titrash")).toBe("off");
    expect(buzz(CELEBRATE_PATTERN)).toBe(false);
    expect(buzz([30, 40, 30])).toBe(false);
    expect(v).not.toHaveBeenCalled();
    setHapticsEnabled(true);
    expect(buzz(CELEBRATE_PATTERN)).toBe(true);
    expect(v).toHaveBeenCalledWith(CELEBRATE_PATTERN);
  });
});
