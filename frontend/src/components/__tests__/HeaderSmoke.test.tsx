import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Header from "../Header";

/**
 * Sarlavha umumiy keshdan (useProfile/useAvatar) ma'lumot oladi (B44). Kesh hali bo'sh —
 * `data` undefined — bo'lganda ham sarlavha yiqilmasligi va XP belgisini ko'rsatmasligi kerak.
 */
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/lib/catalog", () => ({
  useProfile: () => ({ data: undefined, error: undefined, refresh: vi.fn() }),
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

beforeEach(() => {
  sessionStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});

describe("Header — kesh bo'sh bo'lganda", () => {
  it("yiqilmay chiziladi, XP belgisi yo'q, mehmon tugmalari bor", () => {
    render(<Header />);
    expect(screen.getAllByText("Tirik tarix").length).toBeGreaterThan(0);
    expect(screen.queryByText(/XP$/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Ro'yxatdan o'tish" }).length).toBeGreaterThan(0);
  });
});
