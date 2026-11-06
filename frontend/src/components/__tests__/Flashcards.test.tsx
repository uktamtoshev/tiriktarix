import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import Flashcards from "../Flashcards";
import { DeckCard } from "@/lib/flashcards";
import { useLang } from "@/lib/lang";

/* Server va tashqi do'kon mock: komponent faqat o'z mantig'i bilan sinaladi. */
vi.mock("@/lib/flashcards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/flashcards")>();
  return { ...actual, loadOwnCards: vi.fn().mockResolvedValue(undefined) };
});

const reportCardSession = vi.fn().mockResolvedValue(undefined);
const tellMascot = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    reportCardSession: (...a: unknown[]) => reportCardSession(...a),
    tellMascot: (...a: unknown[]) => tellMascot(...a),
  };
});

function card(key: string): DeckCard {
  return { key, subjectUz: null, frontUz: `Savol ${key}`, backUz: `Javob ${key}`, source: null, link: null };
}

const CARDS = [card("a"), card("b")];

function setup(cards: DeckCard[] = CARDS) {
  const onExit = vi.fn();
  render(<Flashcards preset={{ title: "Test", cards, scope: "era:temuriylar" }} onExit={onExit} />);
  return { onExit };
}

beforeEach(() => {
  sessionStorage.clear();
  reportCardSession.mockClear();
  tellMascot.mockClear();
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang("uz"));
});

describe("Flashcards · Bilaman / Bilmadim", () => {
  it("preset: darrov mashq; Bilmadim → Bilaman → yakun 'Bilaman: 1 · Bilmadim: 1'", () => {
    setup();
    expect(screen.getByText(/1 \/ 2 · ✓ 0 · ✗ 0/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Bilmadim" }));
    expect(screen.getByText(/2 \/ 2 · ✓ 0 · ✗ 1/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Bilaman" }));
    expect(screen.getByText("To'plam yakuni")).toBeInTheDocument();
    expect(screen.getByText("Bilaman: 1 · Bilmadim: 1")).toBeInTheDocument();
    // 2 ta karta — «to'plam» emas: topshiriq uchun fakt yuborilmaydi
    expect(reportCardSession).not.toHaveBeenCalled();
    expect(tellMascot).toHaveBeenCalledWith("happy", expect.stringContaining("1"));
  });

  it("kamida 3 ta kutubxona kartasi tugatilsa — topshiriq uchun fakt yuboriladi", () => {
    setup([card("fact:1"), card("fact:2"), card("fact:3")]);
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.keyDown(window, { key: "2" });
    expect(reportCardSession).toHaveBeenCalledWith("era:temuriylar", 3);
  });

  it("o'z kartalari bilan fakt yuborilmaydi", () => {
    setup([card("own:1"), card("own:2"), card("own:3")]);
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.keyDown(window, { key: "2" });
    expect(screen.getByText("To'plam yakuni")).toBeInTheDocument();
    expect(reportCardSession).not.toHaveBeenCalled();
  });

  it("probel tugma fokusda bo'lsa kartani ag'darmaydi (tugmaning o'zi bosiladi)", () => {
    setup();
    const flipBefore = screen.getByRole("button", { name: /Savol a/ });
    fireEvent.keyDown(flipBefore, { key: " " });
    expect(screen.queryByRole("button", { name: /Javob a/ })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: " " });
    expect(screen.getByRole("button", { name: /Javob a/ })).toBeInTheDocument();
  });

  it("'Bilmaganlarimni takrorlash' faqat bilinmagan kartadan iborat kolodani boshlaydi", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Bilmadim" }));
    fireEvent.click(screen.getByRole("button", { name: "Bilaman" }));

    fireEvent.click(screen.getByRole("button", { name: "Bilmaganlarimni takrorlash" }));
    expect(screen.getByText(/1 \/ 1 · ✓ 0 · ✗ 0/)).toBeInTheDocument();
  });

  it("klavishalar: 2 — bilaman; hammasi to'g'ri bo'lsa takrorlash tugmasi yo'q va maskot nishonlaydi", () => {
    setup();
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.keyDown(window, { key: "2" });
    expect(screen.getByText("Bilaman: 2 · Bilmadim: 0")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bilmaganlarimni takrorlash" })).toBeNull();
    expect(tellMascot).toHaveBeenCalledWith("celebrate", expect.any(String));
  });

  it("klavisha 1 — bilmadim", () => {
    setup();
    fireEvent.keyDown(window, { key: "1" });
    expect(screen.getByText(/2 \/ 2 · ✓ 0 · ✗ 1/)).toBeInTheDocument();
  });

  it("oxirgi kartadan keyin 'Keyingisi' aylantirmaydi, yakunga olib boradi", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Keyingisi" }));
    expect(screen.getByText(/2 \/ 2 · ✓/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Keyingisi" }));
    expect(screen.getByText("To'plam yakuni")).toBeInTheDocument();
  });

  it("yakundan 'Chiqish' sessiyani tozalaydi va onExit ni chaqiradi", () => {
    const { onExit } = setup();
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.click(screen.getByRole("button", { name: "Chiqish" }));
    expect(onExit).toHaveBeenCalled();
    expect(sessionStorage.getItem("tirik-flesh-deck")).toBeNull();
  });
});
