import { describe, expect, it } from "vitest";
import { bottomTabs, isTabActive, MORE_LINKS } from "@/lib/bottomNav";

describe("bottomTabs", () => {
  it("sinfdagi bolada to'rtinchi bo'lim — Vazifalar", () => {
    expect(bottomTabs(true).map((t) => t.href)).toEqual(["/", "/qahramonlar", "/testlar", "/vazifalar"]);
  });
  it("sinfsiz — Yutuqlar", () => {
    expect(bottomTabs(false)[3]).toEqual({ key: "profile", href: "/profil" });
  });
});

describe("isTabActive", () => {
  it("bosh sahifa faqat «/» da", () => {
    expect(isTabActive("home", "/")).toBe(true);
    expect(isTabActive("home", "/qahramonlar")).toBe(false);
  });
  it("ichki sahifa o'z bo'limida faol", () => {
    expect(isTabActive("heroes", "/qahramonlar/amir-temur/tarjimai-hol")).toBe(true);
    expect(isTabActive("tests", "/oyinlar")).toBe(true);
    expect(isTabActive("tests", "/kim-bu")).toBe(true);
    expect(isTabActive("todo", "/sinfim")).toBe(true);
    expect(isTabActive("profile", "/albom")).toBe(true);
  });
  it("o'xshash prefiks adashtirmaydi", () => {
    expect(isTabActive("tests", "/voqealar")).toBe(false);
  });
});

describe("MORE_LINKS", () => {
  it("takrorsiz", () => {
    expect(new Set(MORE_LINKS).size).toBe(MORE_LINKS.length);
  });
});
