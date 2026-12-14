import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HeroShelf from "../HeroShelf";

/** M5.2: bosh sahifadagi ajdodlar polkasi — 12 tadan ko'p emas, har biri suhbatga olib boradi. */
const heroes = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  slug: `ajdod-${i + 1}`,
  nameUz: `Ajdod ${i + 1}`,
  titleUz: "",
  bioUz: "",
  portraitEmoji: "👤",
  portraitUrl: null,
}));

vi.mock("@/lib/catalog", () => ({ useHeroes: () => ({ data: heroes }) }));
vi.mock("@/lib/country", () => ({ useCountry: () => ({ country: "uz" }) }));

describe("HeroShelf", () => {
  it("12 ta ajdod va «Barchasi» havolasi", () => {
    render(<HeroShelf />);
    const shelf = screen.getByTestId("hero-shelf");
    expect(shelf.querySelectorAll("li")).toHaveLength(12);
    expect(shelf.querySelector('a[href="/qahramonlar/ajdod-1"]')).not.toBeNull();
    expect(shelf.querySelector('a[href="/qahramonlar"]')).not.toBeNull();
  });
});
