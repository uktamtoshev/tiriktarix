import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import type { Role } from "@/lib/api";
import Header from "../Header";

/**
 * Sarlavhadagi «O'qituvchi paneli» havolasi (B51): faqat TEACHER/ADMIN
 * rolida ko'rinadi, bolaga (USER) — yo'q. Rol va profil mock qilinadi;
 * mock faqat testda, ishlab chiqarish kodida soxta ma'lumot yo'q.
 */
const getRole = vi.fn<() => Role>();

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
    }),
  authApi: () => Promise.resolve({ gender: "MALE", archetype: "oddiy-yigit", equipped: {}, items: [], mascot: null }),
  getToken: () => "t",
  getClientId: () => "c1",
  getRole: () => getRole(),
  logout: vi.fn(),
}));

// Framer-motion va seyf-animatsiyasi matchMedia ni so'raydi — jsdom da yo'q
beforeEach(() => {
  getRole.mockReset();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
});

describe("Header — o'qituvchi paneli havolasi", () => {
  it("TEACHER rolida /oqituvchi havolasi bor (desktop va mobil menyu)", async () => {
    getRole.mockReturnValue("TEACHER");
    render(<Header />);

    const link = await screen.findByRole("link", { name: "O'qituvchi paneli" });
    expect(link).toHaveAttribute("href", "/oqituvchi");
    // Kirgan hisob — «Chiqish» ko'rinadi, ro'yxatdan o'tish emas
    expect(screen.getAllByRole("button", { name: "Chiqish" }).length).toBeGreaterThan(0);
  });

  it("ADMIN rolida ham havola bor", async () => {
    getRole.mockReturnValue("ADMIN");
    render(<Header />);
    expect(await screen.findByRole("link", { name: "O'qituvchi paneli" })).toHaveAttribute("href", "/oqituvchi");
  });

  it("USER rolida havola yo'q", async () => {
    getRole.mockReturnValue("USER");
    render(<Header />);

    // Profil va avatar yuklanib bo'lsin — havola o'shanda ham paydo bo'lmasligi kerak
    await waitFor(() => expect(getRole).toHaveBeenCalled());
    await screen.findByText("120 XP");
    expect(screen.queryByRole("link", { name: "O'qituvchi paneli" })).not.toBeInTheDocument();
    expect(screen.queryByText("O'qituvchi paneli")).not.toBeInTheDocument();
  });
});
