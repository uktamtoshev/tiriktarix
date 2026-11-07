import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import StreakBanner, { shouldShowStreakBanner, STREAK_BANNER_KEY, todayKey } from "../StreakBanner";
import { Lang, useLang } from "@/lib/lang";
import type { Profile } from "@/lib/api";

/**
 * «Seriya xavf ostida» plashkasi (B04): faqat kecha faol bo'lgan, bugun hali
 * yo'q bolaga, /testlar dan tashqarida va bugun yopilmagan bo'lsa ko'rinadi.
 */
const pathnameMock = vi.fn<() => string>(() => "/");

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock(),
}));

const AT_RISK: Profile = {
  clientId: "c1",
  xp: 120,
  level: 2,
  streakDays: 5,
  rankUz: "Boshlovchi",
  rankRu: "Новичок",
  rankEmoji: "🌱",
  xpIntoLevel: 20,
  xpForNext: 100,
  activeToday: false,
  mascot: null,
  streakAtRisk: true,
  streakShields: 0,
  shieldUsedToday: false,
  pendingMilestone: 0,
  weekDays: [false, false, false, false, false, true, false],
};

/* Til ombori modul darajasida keshlanadi — setLang orqali almashtiriladi. */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

describe("shouldShowStreakBanner", () => {
  it("xavf ostida, bugun faol emas, yopilmagan — ko'rinadi", () => {
    expect(shouldShowStreakBanner(AT_RISK, "/", false)).toBe(true);
  });

  it("profil yo'q, xavf yo'q yoki bugun faol — ko'rinmaydi", () => {
    expect(shouldShowStreakBanner(null, "/", false)).toBe(false);
    expect(shouldShowStreakBanner({ ...AT_RISK, streakAtRisk: false }, "/", false)).toBe(false);
    expect(shouldShowStreakBanner({ ...AT_RISK, activeToday: true }, "/", false)).toBe(false);
  });

  it("eski server streakAtRisk bermasa (undefined) — ko'rinmaydi", () => {
    const legacy = { ...AT_RISK, streakAtRisk: undefined } as unknown as Profile;
    expect(shouldShowStreakBanner(legacy, "/", false)).toBe(false);
  });

  it("/testlar va uning ichida, yoki yopilgan bo'lsa — ko'rinmaydi", () => {
    expect(shouldShowStreakBanner(AT_RISK, "/testlar", false)).toBe(false);
    expect(shouldShowStreakBanner(AT_RISK, "/testlar/amir-temur", false)).toBe(false);
    expect(shouldShowStreakBanner(AT_RISK, "/", true)).toBe(false);
  });
});

describe("StreakBanner", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    switchLang("uz");
    pathnameMock.mockReturnValue("/");
  });

  it("matn va /testlar havolasini ko'rsatadi", () => {
    render(<StreakBanner profile={AT_RISK} />);
    expect(screen.getByText(/Seriya xavf ostida \(5 kun\) — 1 ta sinov yech/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sinovlarga/ })).toHaveAttribute("href", "/testlar");
  });

  it("bugun faol bo'lsa — bo'sh", () => {
    const { container } = render(<StreakBanner profile={{ ...AT_RISK, activeToday: true }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("profil yo'q bo'lsa — bo'sh", () => {
    const { container } = render(<StreakBanner profile={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("/testlar sahifasida — bo'sh", () => {
    pathnameMock.mockReturnValue("/testlar");
    const { container } = render(<StreakBanner profile={AT_RISK} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("✕ bosilsa sessionStorage ga bugungi sanani yozadi va plashkani yashiradi", () => {
    const { container } = render(<StreakBanner profile={AT_RISK} />);
    fireEvent.click(screen.getByRole("button", { name: "Yopish" }));
    expect(sessionStorage.getItem(STREAK_BANNER_KEY)).toBe(todayKey());
    expect(container).toBeEmptyDOMElement();
  });

  it("bugun yopilgan bo'lsa qayta chizilganda ham ko'rinmaydi", () => {
    sessionStorage.setItem(STREAK_BANNER_KEY, todayKey());
    const { container } = render(<StreakBanner profile={AT_RISK} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("kechagi yopilish bugunga ta'sir qilmaydi", () => {
    sessionStorage.setItem(STREAK_BANNER_KEY, "2000-01-01");
    render(<StreakBanner profile={AT_RISK} />);
    expect(screen.getByRole("link", { name: /Sinovlarga/ })).toBeInTheDocument();
  });

  it("ruscha tilda ruscha matn", () => {
    switchLang("ru");
    render(<StreakBanner profile={AT_RISK} />);
    expect(screen.getByText(/Серия под угрозой \(5 дн\.\) — реши 1 тест/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /К тестам/ })).toHaveAttribute("href", "/testlar");
    expect(screen.getByRole("button", { name: "Закрыть" })).toBeInTheDocument();
  });
});
