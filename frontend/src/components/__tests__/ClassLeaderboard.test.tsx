import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ClassLeaderboard from "../ClassLeaderboard";
import AvatarFigure from "../ui/AvatarFigure";
import { Lang, useLang } from "@/lib/lang";
import type { ClassLeaderboard as ClassBoard, LeaderboardRow } from "@/lib/api";

/**
 * «Sinf reytingi»: o'rin, haftalik podium, davr almashtirgichi va xatoda
 * «Qayta urinish». Tarmoq mock qilinadi — ishlab chiqarish kodida soxta ma'lumot yo'q.
 */
const fetchMock = vi.fn<(period: "WEEK" | "ALL") => Promise<ClassBoard | null>>();

vi.mock("@/lib/api", () => ({
  fetchClassLeaderboard: (period: "WEEK" | "ALL") => fetchMock(period),
}));

function row(rank: number, name: string, xp: number, extra: Partial<LeaderboardRow> = {}): LeaderboardRow {
  return {
    rank, clientId: `c-${rank}`, displayName: name, rankEmoji: "🛡️", rankUz: "Jangchi", rankRu: "Воин",
    level: 3, xp, streakDays: 0, me: false, avatar: { gender: "MALE", archetype: null, equipped: {}, mascot: "critter-01" },
    ...extra,
  };
}

function board(over: Partial<ClassBoard> = {}): ClassBoard {
  const rows = [row(1, "Ali", 90), row(2, "Vali", 60, { me: true, streakDays: 4 }), row(3, "Sardor", 30), row(4, "Madina", 0)];
  return {
    period: "WEEK", classroomId: 1, classroomName: "7-A", classSize: 28, classRank: 2,
    rows, podium: rows.slice(0, 3), me: rows[1], ...over,
  };
}

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

describe("ClassLeaderboard", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    fetchMock.mockReset();
  });

  it("sinfdagi o'rinni, uchta pedestalni va o'z qatorini ko'rsatadi", async () => {
    fetchMock.mockResolvedValue(board());

    render(<ClassLeaderboard />);

    expect(await screen.findByText("Sinfda 2-o'rin (28 tadan)")).toBeInTheDocument();
    expect(screen.getByLabelText("1-o'rin: Ali, 90 XP")).toBeInTheDocument();
    expect(screen.getByLabelText("2-o'rin: Vali, 60 XP")).toBeInTheDocument();
    expect(screen.getByLabelText("3-o'rin: Sardor, 30 XP")).toBeInTheDocument();
    // Ro'yxatda hamma bor (0 XP li ham), joriy o'quvchi ajratilgan
    const items = screen.getByRole("list", { name: "Sinf o'quvchilari" }).querySelectorAll("li");
    expect(items).toHaveLength(4);
    expect(items[1]).toHaveAttribute("aria-current", "true");
    expect(items[1].className).toContain("border-zar");
    expect(items[0]).not.toHaveAttribute("aria-current");
  });

  it("podium bo'sh bo'lsa rag'batlantiruvchi matn chiqadi", async () => {
    fetchMock.mockResolvedValue(board({ podium: [] }));

    render(<ClassLeaderboard />);

    expect(await screen.findByText(/birinchi bo'l!/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/1-o'rin:/)).not.toBeInTheDocument();
  });

  it("Hafta/Hammasi almashtirgichi kerakli davr bilan so'raydi", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(board());

    render(<ClassLeaderboard />);
    await screen.findByText(/Sinfda 2-o'rin/);
    expect(fetchMock).toHaveBeenLastCalledWith("WEEK");
    expect(screen.getByRole("button", { name: "Hafta" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Hammasi" }));

    await waitFor(() => expect(fetchMock).toHaveBeenLastCalledWith("ALL"));
    expect(screen.getByRole("button", { name: "Hammasi" })).toHaveAttribute("aria-pressed", "true");
  });

  it("sinfsiz o'quvchi (null) uchun hech narsa chizmaydi", async () => {
    fetchMock.mockResolvedValue(null);

    const { container } = render(<ClassLeaderboard />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("tarmoq xatosida «Aloqa yo'q» va «Qayta urinish» — qayta so'rov ro'yxatni tiklaydi", async () => {
    const user = userEvent.setup();
    fetchMock.mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValue(board());

    render(<ClassLeaderboard />);

    expect(await screen.findByText("Aloqa yo'q")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Qayta urinish" }));

    expect(await screen.findByText("Sinfda 2-o'rin (28 tadan)")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("ruscha matn va ruscha unvon", async () => {
    switchLang("ru");
    fetchMock.mockResolvedValue(board());

    render(<ClassLeaderboard />);

    expect(await screen.findByText("2-е место в классе (из 28)")).toBeInTheDocument();
    expect(screen.getByText("Подиум недели")).toBeInTheDocument();
    expect(screen.getAllByText(/Воин/).length).toBeGreaterThan(0);
  });
});

describe("AvatarFigure", () => {
  it("maskot tanlangan bo'lsa maskot rasmini chizadi", () => {
    const { container } = render(
      <AvatarFigure avatar={{ gender: null, archetype: null, equipped: {}, mascot: "critter-01" }} size={40} />,
    );
    expect(container.querySelector("img")).toHaveAttribute("src", "/mascots/critter-01.svg");
  });

  it("maskot bo'lmasa qahramonni (SVG) chizadi", () => {
    const { container } = render(<AvatarFigure avatar={null} size={40} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
