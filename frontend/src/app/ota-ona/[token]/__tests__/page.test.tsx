import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import OtaOnaPage from "../page";
import type { ParentCard } from "@/lib/parentLink";

/** Ota-ona sahifasi (B50): `api` soxta, `ApiError` — haqiqiysi. */
const api = vi.fn();
let search = "";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: (...a: unknown[]) => api(...a),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => "/ota-ona/x",
}));

const TOKEN = "Ab3_-".repeat(8) + "xyz";

const CARD: ParentCard = {
  displayName: "Botir",
  level: 2,
  rankEmoji: "🌱",
  rankUz: "Boshlovchi",
  rankRu: "Начинающий",
  totalXp: 120,
  weekXp: 30,
  streakDays: 1,
  bestStreak: 4,
  weekFrom: "2026-12-04",
  weekTo: "2026-12-10",
  days: ["04", "05", "06", "07", "08", "09", "10"].map((d) => ({ date: `2026-12-${d}`, active: d === "10" })),
  activeDays: 1,
  quizzes: 2,
  accuracyPct: 50,
  bestEra: null,
  praises: [],
  album: null,
  pair: null,
  lastActiveDate: "2026-12-10",
  generatedAt: "2026-12-10T05:00:00Z",
};

async function renderPage(token: string) {
  await act(async () => {
    render(<OtaOnaPage params={Promise.resolve({ token })} />);
  });
}

describe("/ota-ona/[token]", () => {
  beforeEach(() => {
    api.mockReset();
    search = "";
  });

  it("noto'g'ri shakldagi token — so'rovsiz «Havola ishlamaydi»", async () => {
    await renderPage("abc");
    expect(await screen.findByText("Havola ishlamaydi")).toBeInTheDocument();
    expect(api).not.toHaveBeenCalled();
  });

  it("404 — «Havola ishlamaydi» va maslahat", async () => {
    const { ApiError } = await import("@/lib/api");
    api.mockRejectedValue(new ApiError("http", 404));
    await renderPage(TOKEN);
    expect(await screen.findByText("Havola ishlamaydi")).toBeInTheDocument();
    expect(screen.getByText(/Farzandingizdan yangisini so'rang/)).toBeInTheDocument();
  });

  it("429 — «Juda ko'p urinish»", async () => {
    const { ApiError } = await import("@/lib/api");
    api.mockRejectedValue(new ApiError("http", 429));
    await renderPage(TOKEN);
    expect(await screen.findByText(/Juda ko'p urinish/)).toBeInTheDocument();
  });

  it("muvaffaqiyat — karta, til tanlagich; preview belgisi yo'q", async () => {
    api.mockResolvedValue(CARD);
    await renderPage(TOKEN);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Botir");
    expect(api).toHaveBeenCalledWith(`/api/parent/${TOKEN}`);
    expect(screen.getByRole("group", { name: "Til / Язык" })).toBeInTheDocument();
    expect(screen.queryByText(/Ko'rinish/)).not.toBeInTheDocument();
  });

  it("?preview=1 — «Ko'rinish» belgisi va preview so'rovi", async () => {
    search = "preview=1";
    api.mockResolvedValue(CARD);
    await renderPage(TOKEN);
    expect(await screen.findByText("Ko'rinish: ota-onang shunday ko'radi")).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith(`/api/parent/${TOKEN}?preview=1`);
  });
});
