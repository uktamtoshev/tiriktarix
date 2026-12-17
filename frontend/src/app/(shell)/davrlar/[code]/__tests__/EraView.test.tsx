import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { useLang, type LangChoice } from "@/lib/lang";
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

  afterEach(() => switchLang("uz"));

  it("kirill yozuvida gidratatsiya serverdagi lotin HTML bilan to'qnashmaydi (React #418)", async () => {
    // Qadimgi davr: «m.a.» yili va tugash yili yo'q («hozirgacha») — ikkalasi ham yozuvga o'giriladi
    const era: Era = { ...ERA, yearFrom: -3000, yearTo: null };
    // Server: localStorage yo'q — lotin
    switchLang("uz");
    const html = renderToString(<EraView code="temuriylar" initialEra={era} />);
    expect(html).toContain("Temuriylar davri");
    // Brauzer: bola kirill yozuvini tanlagan
    switchLang("uz-cyrl");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);
    const errors: unknown[] = [];
    await act(async () => {
      hydrateRoot(container, <EraView code="temuriylar" initialEra={era} />, {
        onRecoverableError: (e) => errors.push(e),
      });
    });
    expect(errors).toEqual([]);
    // Gidratatsiyadan keyin — tanlangan yozuvda
    expect(container.querySelector("h1")?.textContent).toBe("Темурийлар даври");
    container.remove();
  });
});

/* Til ombori modul darajasida keshlanadi — setChoice orqali almashtiriladi. */
function switchLang(choice: LangChoice) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setChoice(choice));
}
