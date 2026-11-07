import { describe, expect, it } from "vitest";
import { supportLink } from "../support";

describe("supportLink", () => {
  it("berilmagan yoki bo'sh qiymat — null (manzil uydirilmaydi)", () => {
    expect(supportLink(undefined)).toBeNull();
    expect(supportLink("   ")).toBeNull();
  });

  it("http(s) havola o'zgarishsiz, yorliqda sxemasiz", () => {
    expect(supportLink("https://t.me/tiriktarix")).toEqual({ href: "https://t.me/tiriktarix", label: "t.me/tiriktarix" });
  });

  it("e-mail va mailto: ikkalasi mailto: havolaga aylanadi", () => {
    expect(supportLink("info@tiriktarix.uz")).toEqual({ href: "mailto:info@tiriktarix.uz", label: "info@tiriktarix.uz" });
    expect(supportLink("mailto:info@tiriktarix.uz")?.href).toBe("mailto:info@tiriktarix.uz");
  });

  it("xavfli sxema (javascript:) rad etiladi", () => {
    expect(supportLink("javascript:alert(1)")).toBeNull();
  });
});
