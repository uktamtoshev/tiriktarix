import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import AlbumCard from "../AlbumCard";
import type { Hero } from "@/lib/api";
import type { AlbumCard as Card, AlbumEntry } from "@/lib/album";
import { Lang, useLang } from "@/lib/lang";

/** Albom kartasi (B48): yopiq — siluet, 🔒, maslahat; ochiq — kamyoblik; bayram — aylanish. */
const liteMock = vi.hoisted(() => vi.fn<() => boolean>(() => false));
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));

const mascotMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({
  tellMascot: (mood: string, msg: string) => mascotMock(mood, msg),
  authApi: vi.fn(),
  getClientId: () => "c1",
}));

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

function hero(over: Partial<Hero> = {}): Hero {
  return {
    id: 1,
    slug: "amir-temur",
    nameUz: "Amir Temur",
    titleUz: "Sohibqiron",
    birthYear: 1336,
    deathYear: 1405,
    eraId: 1,
    bioUz: "",
    greetingUz: "",
    portraitEmoji: "👑",
    portraitUrl: null,
    portraitKind: null,
    portraitCaptionUz: null,
    portraitSource: null,
    accent: null,
    nameRu: "Амир Темур",
    fameTier: "S",
    fameScore: 100,
    ...over,
  };
}

function entry(card: Partial<Card> = {}, h: Partial<Hero> = {}): AlbumEntry {
  return {
    hero: hero(h),
    card: { slug: "amir-temur", opened: false, via: null, correct: 0, hasQuestions: true, ...card },
  };
}

describe("AlbumCard", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    liteMock.mockReturnValue(false);
    mascotMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("yopiq karta: 🔒, ism, kamyoblik, «1/2» va mini-test havolasi", () => {
    const { container } = render(<AlbumCard entry={entry({ correct: 1 })} isNew={false} celebrate={false} />);
    expect(container.textContent).toContain("🔒");
    expect(screen.getByText("Amir Temur")).toBeInTheDocument();
    expect(screen.getByText("Afsonaviy")).toBeInTheDocument();
    expect(container.textContent).toContain("1/2");
    expect(container.textContent).toContain("yoki uning yana 1 ta savoliga to'g'ri javob ber");
    expect(screen.getByRole("link", { name: "Mini-test" })).toHaveAttribute("href", "/qahramonlar/amir-temur?mini=1");
    expect(screen.getByRole("link", { name: "Gaplashish" })).toHaveAttribute("href", "/qahramonlar/amir-temur");
    expect(screen.getByRole("group").getAttribute("aria-label")).toContain("Yopiq karta: Amir Temur, Afsonaviy.");
  });

  it("savolsiz ajdod — faqat «gaplash», mini-test yo'q", () => {
    const { container } = render(
      <AlbumCard entry={entry({ hasQuestions: false })} isNew={false} celebrate={false} />,
    );
    expect(screen.queryByRole("link", { name: "Mini-test" })).toBeNull();
    expect(container.textContent).toContain("Amir Temur bilan gaplash");
    expect(container.textContent).not.toContain("/2");
  });

  it("ochiq karta: kamyoblik muhri va ajdodga havola", () => {
    render(<AlbumCard entry={entry({ opened: true, via: "TALK" })} isNew={false} celebrate={false} />);
    expect(screen.getByText("Afsonaviy")).toBeInTheDocument();
    expect(screen.getByText("Suhbat orqali ochilgan")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Amir Temur — Afsonaviy karta, ochilgan" });
    expect(link).toHaveAttribute("href", "/qahramonlar/amir-temur");
    expect(screen.queryByText("Yangi!")).toBeNull();
  });

  it("engil rejimda bayram — .tt-flip yo'q, «Yangi!» bor", () => {
    liteMock.mockReturnValue(true);
    const { container } = render(
      <AlbumCard entry={entry({ opened: true, via: "QUIZ", correct: 2 })} isNew={false} celebrate />,
    );
    expect(container.querySelector(".tt-flip")).toBeNull();
    expect(screen.getByText("Yangi!")).toBeInTheDocument();
    expect(screen.getByText("Savollar orqali ochilgan")).toBeInTheDocument();
  });

  it("bayram — karta aylanadi va maskot bir marta gapiradi", () => {
    vi.useFakeTimers();
    const { container } = render(
      <AlbumCard entry={entry({ opened: true, via: "TALK" })} isNew celebrate delayIndex={0} />,
    );
    const flip = container.querySelector(".tt-flip");
    expect(flip).not.toBeNull();
    expect(flip).toHaveAttribute("data-flipped", "false");
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(flip).toHaveAttribute("data-flipped", "true");
    expect(mascotMock).toHaveBeenCalledTimes(1);
    expect(mascotMock).toHaveBeenCalledWith("celebrate", "Yangi karta: Amir Temur!");
  });

  it("ikkinchi bayram kartasi kechroq aylanadi va maskot jim", () => {
    vi.useFakeTimers();
    const { container } = render(
      <AlbumCard entry={entry({ opened: true, via: "TALK" })} isNew celebrate delayIndex={1} />,
    );
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(container.querySelector(".tt-flip")).toHaveAttribute("data-flipped", "false");
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(container.querySelector(".tt-flip")).toHaveAttribute("data-flipped", "true");
    expect(mascotMock).not.toHaveBeenCalled();
  });

  it("RU — «Легендарная» va ruscha ism", () => {
    switchLang("ru");
    render(<AlbumCard entry={entry({ opened: true, via: "TALK" })} isNew celebrate={false} />);
    expect(screen.getByText("Легендарная")).toBeInTheDocument();
    expect(screen.getByText("Амир Темур")).toBeInTheDocument();
    expect(screen.getByText("Новая!")).toBeInTheDocument();
    expect(screen.getByText("Открыта беседой")).toBeInTheDocument();
  });
});
