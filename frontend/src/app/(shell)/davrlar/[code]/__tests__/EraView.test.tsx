import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Era } from "@/lib/api";

/**
 * Davr sahifasi: serverda olingan davr (`initialEra`) darhol ko'rinadi —
 * katalog so'rovi hali javob bermagan bo'lsa ham (telefonda LCP — davr
 * tavsifi). Server davri yo'q bo'lsa — avvalgidek «Yuklanmoqda».
 */
const never = () => new Promise<never>(() => undefined);
vi.mock("@/lib/api", () => ({
  api: () => never(),
  rememberLastEra: () => undefined,
  fetchProgressSummary: () => never(),
  getClientId: () => "bola-1",
}));
vi.mock("@/components/EraPath", () => ({ default: () => null }));

import EraView from "../EraView";

const ERA: Era = {
  id: 12,
  code: "temuriylar",
  nameUz: "Temuriylar davri",
  ordinal: 5,
  yearFrom: 1370,
  yearTo: 1506,
  descriptionUz: "Amir Temur saltanati va Uyg'onish davri.",
  biographyUz: null,
  biographySources: null,
  biographyVerified: false,
  nameRu: "Эпоха Тимуридов",
  descriptionRu: "Империя Тимура.",
};

describe("EraView", () => {
  it("server davri katalog kelmasdan ko'rinadi", () => {
    render(<EraView code="temuriylar" initialEra={ERA} />);
    expect(screen.getByRole("heading", { level: 1, name: "Temuriylar davri" })).toBeInTheDocument();
    expect(screen.getByText("Amir Temur saltanati va Uyg'onish davri.")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("server davri boshqa kodga tegishli bo'lsa ishlatilmaydi", () => {
    render(<EraView code="jadidlar" initialEra={ERA} />);
    expect(screen.getByRole("status")).toHaveTextContent("Yuklanmoqda");
  });

  it("server davri yo'q — klientda yuklanadi", () => {
    render(<EraView code="temuriylar" initialEra={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("Yuklanmoqda");
  });
});
