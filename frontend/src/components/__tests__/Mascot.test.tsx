import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/lib/api";
import { useLang } from "@/lib/lang";
import Mascot from "../Mascot";

/**
 * Maskot salomlashuvi: seriya haqida faqat u hali tirik bo'lsa gapiradi. Uzilgan
 * seriyaning eski soni bilan «Seriyang 5 kun bo'ldi — davom ettiramizmi?» deyilmaydi.
 */
const profileMock = vi.hoisted(() => vi.fn<() => { data: Profile | undefined }>());
vi.mock("@/lib/catalog", () => ({ useProfile: () => profileMock() }));
vi.mock("@/lib/api", async (orig) => {
  const actual = await orig<typeof import("@/lib/api")>();
  return { ...actual, isTeacherApplicant: () => false };
});

function profile(over: Partial<Profile>): Profile {
  return {
    clientId: "c1",
    xp: 120,
    level: 2,
    streakDays: 0,
    rankUz: "Talaba",
    rankEmoji: "📜",
    xpIntoLevel: 20,
    xpForNext: 100,
    activeToday: false,
    rankRu: "Ученик",
    mascot: null,
    streakAtRisk: false,
    streakShields: 0,
    shieldUsedToday: false,
    pendingMilestone: 0,
    weekDays: [false, false, false, false, false, false, false],
    ...over,
  };
}

async function greeting(p: Profile): Promise<string> {
  profileMock.mockReturnValue({ data: p });
  render(<Mascot />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1500);
  });
  return screen.getByRole("button", { name: "Xabarni yopish" }).textContent ?? "";
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang("uz"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Mascot salomlashuvi", () => {
  it("kecha faol (seriya xavf ostida) — seriya haqida gapiradi", async () => {
    expect(await greeting(profile({ streakDays: 5, streakAtRisk: true }))).toContain("Seriyang 5 kun bo'ldi");
  });

  it("seriya uzilgan (eski son, xavf belgisi yo'q) — seriya tilga olinmaydi", async () => {
    const text = await greeting(profile({ streakDays: 5, streakAtRisk: false }));
    expect(text).not.toContain("Seriyang");
    expect(text).toContain("Seni sog'indim");
  });
});
