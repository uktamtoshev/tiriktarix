import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getInstallPrompt,
  isStandalone,
  markInstalled,
  readDismissed,
  saveDismissed,
  setInstallPrompt,
  shouldShowInstallBanner,
  type InstallPromptEvent,
} from "../pwa";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  setInstallPrompt(null);
});

describe("shouldShowInstallBanner", () => {
  it("taklif bo'lmasa — ko'rsatilmaydi", () => {
    expect(shouldShowInstallBanner({ hasPrompt: false, standalone: false, dismissedAt: null, now: NOW })).toBe(false);
  });

  it("ilova rejimida — ko'rsatilmaydi", () => {
    expect(shouldShowInstallBanner({ hasPrompt: true, standalone: true, dismissedAt: null, now: NOW })).toBe(false);
  });

  it("«Keyin» 14 kundan kam oldin bosilgan — ko'rsatilmaydi", () => {
    expect(shouldShowInstallBanner({ hasPrompt: true, standalone: false, dismissedAt: NOW - 13 * DAY, now: NOW })).toBe(false);
  });

  it("14 kun o'tgach yoki hech bosilmagan bo'lsa — ko'rsatiladi", () => {
    expect(shouldShowInstallBanner({ hasPrompt: true, standalone: false, dismissedAt: NOW - 14 * DAY, now: NOW })).toBe(true);
    expect(shouldShowInstallBanner({ hasPrompt: true, standalone: false, dismissedAt: NOW - 40 * DAY, now: NOW })).toBe(true);
    expect(shouldShowInstallBanner({ hasPrompt: true, standalone: false, dismissedAt: null, now: NOW })).toBe(true);
  });

  it("dismissDays sozlanadi", () => {
    expect(
      shouldShowInstallBanner({ hasPrompt: true, standalone: false, dismissedAt: NOW - 2 * DAY, now: NOW, dismissDays: 1 }),
    ).toBe(true);
  });
});

describe("isStandalone", () => {
  it("display-mode: standalone", () => {
    expect(isStandalone(true)).toBe(true);
  });

  it("iOS: navigator.standalone", () => {
    expect(isStandalone(false, true)).toBe(true);
  });

  it("oddiy brauzer oynasi", () => {
    expect(isStandalone(false)).toBe(false);
    expect(isStandalone(false, false)).toBe(false);
  });
});

describe("saveDismissed / readDismissed", () => {
  it("yozilgan vaqtni qaytaradi", () => {
    expect(readDismissed()).toBeNull();
    saveDismissed(NOW);
    expect(readDismissed()).toBe(NOW);
  });

  it("buzuq qiymatni e'tiborsiz qoldiradi", () => {
    window.localStorage.setItem("tirik-pwa-dismissed", "abc");
    expect(readDismissed()).toBeNull();
  });

  it("localStorage xato bersa ham yiqilmaydi", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => saveDismissed(NOW)).not.toThrow();
    expect(readDismissed()).toBeNull();
  });
});

describe("o'rnatish taklifi ombori", () => {
  it("setInstallPrompt saqlaydi, markInstalled tozalaydi", () => {
    const e = new Event("beforeinstallprompt") as InstallPromptEvent;
    setInstallPrompt(e);
    expect(getInstallPrompt()).toBe(e);
    markInstalled();
    expect(getInstallPrompt()).toBeNull();
  });
});

describe("isInAppBrowser (M4.8)", () => {
  it("Telegram, Instagram, Facebook ichki brauzerini taniydi", async () => {
    const { isInAppBrowser } = await import("@/lib/pwa");
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 13) ... Telegram-Android/11.2.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) ... Instagram 300.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 ... [FBAN/FBIOS;FBAV/400.0]")).toBe(true);
    expect(isInAppBrowser("", true)).toBe(true);
  });
  it("oddiy Chrome va Safari — yo'q", async () => {
    const { isInAppBrowser } = await import("@/lib/pwa");
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36")).toBe(false);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});
