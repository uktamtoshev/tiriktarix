import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AssignmentGoal from "../AssignmentGoal";
import type { MyAssignment } from "@/lib/api";
import { Lang, useLang } from "@/lib/lang";
import { setLiteSetting } from "@/lib/lite";

/**
 * O'yin-topshiriq polosasi (B90): ballar va polosa, `tirik-xp` dan keyin yangilanish,
 * maqsadga yetganda «bajarildi», boshqa o'yin/davr va mehmon — hech narsa chizilmaydi.
 */
const TOKEN_KEY = "tirik-tarix-token";

const GAME: MyAssignment = {
  id: 42,
  kind: "GAME",
  scope: "game:juftlash:temuriylar",
  titleUz: "O'yin · Juftlash · Temuriylar davri",
  titleRu: "Игра · Пары · Эпоха Тимуридов",
  dueAt: "2026-12-20T18:59:00Z",
  minScore: null,
  bonusXp: 20,
  status: "DONE",
  bestScorePct: 60,
  completedAt: null,
  late: false,
  href: "/oyinlar?kind=juftlash&era=temuriylar&topshiriq=42",
  points: 12,
  goalPoints: 20,
};

const fetchMock = vi.fn();

function reply(body: unknown, status = 200) {
  const text = JSON.stringify(body);
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => text };
}

function answer(list: MyAssignment[]) {
  fetchMock.mockImplementation(async () => reply(list));
}

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  setLiteSetting("off");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  localStorage.setItem(TOKEN_KEY, "jwt");
  answer([GAME]);
});

describe("AssignmentGoal", () => {
  it("ballar, polosa (60 %) va qoida matni", async () => {
    render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);

    expect(await screen.findByText("12 / 20 ball")).toBeInTheDocument();
    expect(screen.getByText("🎯 Topshiriq: O'yin · Juftlash · Temuriylar davri")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "12 / 20 ball" });
    expect(bar).toHaveAttribute("aria-valuenow", "60");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(screen.getByText(/XP kuniga bir marta/)).toBeInTheDocument();
    expect(screen.getByTestId("assignment-goal-fill").className).toContain("transition-[width]");
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain("/api/classroom/assignments/mine");
  });

  it("«Qachon?»: o'yin ochkosi va topshiriq balli farqi tushuntiriladi (har 100 ochko = 1 ball)", async () => {
    answer([{ ...GAME, scope: "game:qachon:temuriylar", points: 4, goalPoints: 15 }]);
    render(<AssignmentGoal assignmentId={42} kind="qachon" era="temuriylar" />);
    expect(await screen.findByText("4 / 15 ball")).toBeInTheDocument();
    expect(screen.getByText(/«Qachon\?»da har 100 ochko — topshiriqqa 1 ball/)).toBeInTheDocument();
  });

  it("«tirik-xp» dan keyin qayta so'raydi va yangi progressni ko'rsatadi", async () => {
    render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);
    expect(await screen.findByText("12 / 20 ball")).toBeInTheDocument();

    answer([{ ...GAME, points: 17, bestScorePct: 85 }]);
    act(() => {
      window.dispatchEvent(new Event("tirik-xp"));
    });

    expect(await screen.findByText("17 / 20 ball")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "85");
  });

  it("maqsadga yetganda — «✓ Topshiriq bajarildi! +20 XP» va «Vazifalarga →»", async () => {
    answer([{ ...GAME, status: "DONE_THRESHOLD", points: 21, bestScorePct: 100 }]);
    render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);

    expect(await screen.findByText("✓ Topshiriq bajarildi! +20 XP")).toBeInTheDocument();
    expect(screen.getByText("✓ Topshiriq bajarildi! +20 XP")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("21 / 20 ball")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vazifalarga →" })).toHaveAttribute("href", "/vazifalar");
  });

  it("kech bajarilgan — bonusning yarmi", async () => {
    answer([{ ...GAME, status: "DONE_THRESHOLD", points: 20, late: true }]);
    render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);
    expect(await screen.findByText("✓ Topshiriq bajarildi! +10 XP")).toBeInTheDocument();
  });

  it("boshqa o'yin yoki davr — polosa yo'q", async () => {
    const { container } = render(<AssignmentGoal assignmentId={42} kind="juftlash" era="arab" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();

    const other = render(<AssignmentGoal assignmentId={42} kind="tartibla" era="temuriylar" />);
    await act(async () => {});
    expect(other.container).toBeEmptyDOMElement();
  });

  it("begona id yoki o'yin bo'lmagan topshiriq — polosa yo'q", async () => {
    answer([{ ...GAME, id: 7 }, { ...GAME, id: 42, kind: "QUIZ_ERA" }]);
    const { container } = render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it("token yo'q — so'rov yuborilmaydi", async () => {
    localStorage.removeItem(TOKEN_KEY);
    const { container } = render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);
    await act(async () => {});
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it("yengil rejimda polosada transition yo'q", async () => {
    setLiteSetting("on");
    render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);
    expect(await screen.findByText("12 / 20 ball")).toBeInTheDocument();
    expect(screen.getByTestId("assignment-goal-fill").className).not.toContain("transition-[width]");
  });

  it("ruscha matnlar", async () => {
    switchLang("ru");
    answer([{ ...GAME, status: "DONE_THRESHOLD", points: 21 }]);
    render(<AssignmentGoal assignmentId={42} kind="juftlash" era="temuriylar" />);
    expect(await screen.findByText("✓ Задание выполнено! +20 XP")).toBeInTheDocument();
    expect(screen.getByText("🎯 Задание: Игра · Пары · Эпоха Тимуридов")).toBeInTheDocument();
    expect(screen.getByText("21 / 20 очков")).toBeInTheDocument();
  });
});
