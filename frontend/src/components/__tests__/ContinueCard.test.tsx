import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import ContinueCard from "../ContinueCard";
import { Lang, useLang } from "@/lib/lang";
import type { LastActivity } from "@/lib/lastActivity";

/**
 * «Davom etish» kartasi: mehmonga ko'rinmaydi, kirgan bolaga oxirgi joyni
 * havola bilan ko'rsatadi, ruscha tilda ruscha yorliqni oladi.
 */
const tokenMock = vi.fn<() => string | null>(() => null);
const lastMock = vi.fn<() => LastActivity | null>(() => null);

vi.mock("@/lib/api", () => ({
  getToken: () => tokenMock(),
  getClientId: () => "bola-1",
}));

vi.mock("@/lib/lastActivity", () => ({
  useLastActivity: () => lastMock(),
}));

const HERO: LastActivity = {
  kind: "hero",
  href: "/qahramonlar/amir-temur",
  labelUz: "Amir Temur",
  labelRu: "Амир Темур",
  clientId: "bola-1",
  ts: Date.now(),
};

/* Til ombori modul darajasida keshlanadi (lib/lang.tsx) — localStorage ga
   yozish yetmaydi, LangSwitch kabi setLang orqali almashtiriladi. */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

describe("ContinueCard", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    tokenMock.mockReturnValue(null);
    lastMock.mockReturnValue(null);
  });

  it("token bo'lmasa — yozuv bo'lsa ham bo'sh", () => {
    lastMock.mockReturnValue(HERO);
    const { container } = render(<ContinueCard />);
    expect(container).toBeEmptyDOMElement();
  });

  it("token bor, yozuv yo'q — bo'sh", () => {
    tokenMock.mockReturnValue("jwt");
    const { container } = render(<ContinueCard />);
    expect(container).toBeEmptyDOMElement();
  });

  it("token va ajdod yozuvi — yorliq va havola ko'rinadi (o'zbekcha)", () => {
    tokenMock.mockReturnValue("jwt");
    lastMock.mockReturnValue(HERO);
    render(<ContinueCard />);
    expect(screen.getByTestId("continue-card")).toBeInTheDocument();
    expect(screen.getByText("Amir Temur")).toBeInTheDocument();
    expect(screen.getByText("Sen shu yerda to'xtagan eding:")).toBeInTheDocument();
    expect(screen.getByText("Ajdod bilan suhbat")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Davom etish/ });
    expect(link).toHaveAttribute("href", "/qahramonlar/amir-temur");
  });

  it("ruscha tilda ruscha yorliq va matnlar", () => {
    switchLang("ru");
    tokenMock.mockReturnValue("jwt");
    lastMock.mockReturnValue(HERO);
    render(<ContinueCard />);
    expect(screen.getByText("Амир Темур")).toBeInTheDocument();
    expect(screen.queryByText("Amir Temur")).toBeNull();
    expect(screen.getByText("Здесь можно продолжить:")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Продолжить/ })).toHaveAttribute("href", "/qahramonlar/amir-temur");
  });

  it("ruscha yorliq yo'q bo'lsa — o'zbekchasi", () => {
    switchLang("ru");
    tokenMock.mockReturnValue("jwt");
    lastMock.mockReturnValue({ ...HERO, kind: "quiz", href: "/testlar", labelUz: "Temuriylar · Oson", labelRu: null });
    render(<ContinueCard />);
    expect(screen.getByText("Temuriylar · Oson")).toBeInTheDocument();
    expect(screen.getByText("Испытание")).toBeInTheDocument();
  });
});
