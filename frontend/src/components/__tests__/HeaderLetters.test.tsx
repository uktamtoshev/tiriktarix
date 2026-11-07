import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import type { Profile } from "@/lib/api";
import Header from "../Header";

/** Sarlavhadagi ustoz xati konverti (B30): ochilmagan maqtov bo'lsagina, /profil#maqtovlar ga olib boradi. */
const profileOverride = vi.fn<() => Partial<Profile>>(() => ({}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  api: () =>
    Promise.resolve({
      clientId: "c1",
      xp: 120,
      level: 2,
      streakDays: 1,
      rankUz: "Boshlovchi",
      rankRu: "Новичок",
      rankEmoji: "🌱",
      xpIntoLevel: 20,
      xpForNext: 100,
      activeToday: true,
      mascot: null,
      streakAtRisk: false,
      ...profileOverride(),
    }),
  authApi: () => Promise.resolve({ gender: "MALE", archetype: "oddiy-yigit", equipped: {}, items: [], mascot: null }),
  fetchTodo: () =>
    Promise.resolve({
      assigned: [],
      overdue: [],
      done: [],
      riddle: null,
      streak: { days: 0, activeToday: false, atRisk: false },
      now: "2026-11-12T10:00:00+05:00",
    }),
  isTeacherApplicant: () => false,
  getToken: () => "t",
  getClientId: () => "c1",
  getRole: () => "USER",
  logout: vi.fn(),
}));

beforeEach(() => {
  profileOverride.mockReset();
  profileOverride.mockReturnValue({});
  sessionStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
});

describe("Header — ustoz xatlari konverti", () => {
  it("ochilmagan xat bor — konvert son bilan, /profil#maqtovlar ga havola", async () => {
    profileOverride.mockReturnValue({ unseenAwards: 2 });
    render(<Header />);

    const link = await screen.findByTestId("letters-link");
    expect(link).toHaveAttribute("href", "/profil#maqtovlar");
    expect(link).toHaveAttribute("aria-label", "Ustozdan xatlar: 2 ta");
    expect(link).toHaveTextContent("2");
  });

  it("xat yo'q (0 yoki maydon kelmadi) — konvert chizilmaydi", async () => {
    profileOverride.mockReturnValue({ unseenAwards: 0 });
    render(<Header />);

    await screen.findByText("120 XP");
    await waitFor(() => expect(screen.queryByTestId("letters-link")).toBeNull());
  });
});
