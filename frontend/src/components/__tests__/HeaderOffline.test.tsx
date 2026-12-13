import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import Header from "../Header";
import { peek } from "@/lib/cache";

/**
 * «Internetsiz rejim» belgisi (B38): oflayn bo'lsa XP/seriya va kirish tugmalari
 * o'rniga belgi chiqadi, tarmoq qaytganda profil keshi tozalanadi.
 */
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const profile = {
  xp: 120, level: 2, rankEmoji: "🛡️", rankUz: "Askar", rankRu: "Воин",
  streakDays: 3, streakShields: 0, activeToday: true, streakAtRisk: false, unseenAwards: 0,
};

vi.mock("@/lib/catalog", () => ({
  useProfile: () => ({ data: profile, error: undefined, refresh: vi.fn() }),
  useAvatar: () => ({ data: undefined, error: undefined, refresh: vi.fn() }),
  // Mehmon sinfda emas
  useMyClass: () => ({ mine: undefined, inClass: false, error: undefined, refresh: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  fetchTodo: () => Promise.resolve(null),
  getToken: () => null,
  isTeacherApplicant: () => false,
  getClientId: () => "c1",
  getRole: () => "USER",
  logout: vi.fn(),
}));

let online = true;
vi.mock("@/lib/online", () => ({ useOnline: () => online }));

beforeEach(() => {
  online = true;
  sessionStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});

describe("Header — internetsiz rejim", () => {
  it("onlaynda belgi yo'q, XP va «Ro'yxatdan o'tish» bor", () => {
    render(<Header />);
    expect(screen.queryByTestId("offline-pill")).not.toBeInTheDocument();
    expect(screen.getByText(/120 XP/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Ro'yxatdan o'tish" }).length).toBeGreaterThan(0);
  });

  it("oflaynda belgi chiqadi, XP va kirish tugmalari yashirinadi", () => {
    online = false;
    render(<Header />);
    expect(screen.getByTestId("offline-pill")).toHaveAttribute("aria-label", "Internetsiz rejim");
    expect(screen.queryByText(/120 XP/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ro'yxatdan o'tish" })).not.toBeInTheDocument();
  });

  it("tarmoq qaytganda belgi yo'qoladi va XP qaytadi", () => {
    online = false;
    const { rerender } = render(<Header />);
    expect(screen.getByTestId("offline-pill")).toBeInTheDocument();
    online = true;
    act(() => rerender(<Header />));
    expect(screen.queryByTestId("offline-pill")).not.toBeInTheDocument();
    expect(screen.getByText(/120 XP/)).toBeInTheDocument();
    expect(peek("profile:c1")).toBeUndefined();
  });
});
