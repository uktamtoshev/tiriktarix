import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  afterSignInPath,
  clearInviteCode,
  copyText,
  inviteUrl,
  peekInviteCode,
  readInviteCodeFromUrl,
  rememberInviteCode,
  takeInviteCode,
} from "../classInvite";

/** Sinfga taklif: havola, kodni eslab qolish va nusxalash (clipboard + zaxira). */
beforeEach(() => sessionStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("inviteUrl", () => {
  it("/sinfim?kod= havolasini yasaydi", () => {
    expect(inviteUrl("K7M3PX", "https://tiriktarix.uz")).toBe("https://tiriktarix.uz/sinfim?kod=K7M3PX");
  });

  it("origin berilmasa — joriy sayt manzili", () => {
    expect(inviteUrl("ABC234")).toBe(`${window.location.origin}/sinfim?kod=ABC234`);
  });
});

describe("readInviteCodeFromUrl", () => {
  it("?kod= qiymatini o'qiydi, yo'q bo'lsa bo'sh qator", () => {
    expect(readInviteCodeFromUrl()).toBe("");
    window.history.replaceState(null, "", "/sinfim?kod=k7m3px");
    expect(readInviteCodeFromUrl()).toBe("k7m3px");
  });
});

describe("eslab qolingan kod", () => {
  it("remember → peek o'chirmaydi, take o'qiydi va tozalaydi", () => {
    rememberInviteCode(" K7M3PX ");
    expect(peekInviteCode()).toBe("K7M3PX");
    expect(peekInviteCode()).toBe("K7M3PX");
    expect(takeInviteCode()).toBe("K7M3PX");
    expect(takeInviteCode()).toBeNull();
  });

  it("qiymat bo'lmasa take — null; bo'sh kod yozilmaydi", () => {
    expect(takeInviteCode()).toBeNull();
    rememberInviteCode("   ");
    expect(peekInviteCode()).toBeNull();
  });

  it("clearInviteCode saqlangan kodni o'chiradi (logout)", () => {
    rememberInviteCode("K7M3PX");
    clearInviteCode();
    expect(peekInviteCode()).toBeNull();
  });

  it("afterSignInPath: taklif bor — /sinfim?kod=, yo'q — /profil", () => {
    expect(afterSignInPath()).toBe("/profil");
    rememberInviteCode("K7M3PX");
    expect(afterSignInPath()).toBe("/sinfim?kod=K7M3PX");
    expect(afterSignInPath()).toBe("/profil");
  });
});

describe("copyText", () => {
  it("navigator.clipboard bo'lsa — shuni ishlatadi", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await expect(copyText("K7M3PX")).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("K7M3PX");
  });

  it("clipboard yo'q — execCommand('copy') zaxirasi", async () => {
    vi.stubGlobal("navigator", {});
    const exec = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    await expect(copyText("K7M3PX")).resolves.toBe(true);
    expect(exec).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull();
  });

  it("clipboard xato bersa ham zaxira ishlaydi; zaxira ham bo'lmasa false", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    const exec = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    await expect(copyText("X")).resolves.toBe(true);
    exec.mockReturnValue(false);
    await expect(copyText("X")).resolves.toBe(false);
  });
});
