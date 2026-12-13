import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { TodoBoard, TodoItem } from "@/lib/api";
import VazifalarPage from "../page";

/**
 * Sahifa tokenga va GET /api/classroom/todo ga bog'liq — ikkalasi mock qilinadi.
 * Mock faqat testda: ishlab chiqarish kodida soxta ma'lumot yo'q.
 */
const getToken = vi.fn<() => string | null>();
const fetchTodo = vi.fn<() => Promise<TodoBoard>>();

vi.mock("@/lib/api", () => ({
  getToken: () => getToken(),
  getClientId: () => "c1",
  fetchTodo: () => fetchTodo(),
}));

/** Bugun, ertaga kechqurun: mahalliy vaqt bo'yicha — hafta chizig'ida har doim ko'rinadigan kun. */
function dueIn(days: number, hour = 18): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function item(id: string, status: TodoItem["status"], dueAt: string | null, extra: Partial<TodoItem> = {}): TodoItem {
  return {
    id,
    kind: "ASSIGNMENT",
    titleUz: `Topshiriq ${id}`,
    titleRu: `Задание ${id}`,
    dueAt,
    link: `/testlar?era=${id}`,
    status,
    soon: false,
    scorePct: null,
    assignmentId: 1,
    ...extra,
  };
}

const RIDDLE: TodoItem = {
  id: "riddle",
  kind: "RIDDLE",
  titleUz: "Kunlik topishmoq",
  titleRu: "Ежедневная загадка",
  dueAt: null,
  link: "/#topishmoq",
  status: "ASSIGNED",
  soon: false,
  scorePct: null,
  assignmentId: null,
};

function board(over: Partial<TodoBoard> = {}): TodoBoard {
  return {
    assigned: [],
    overdue: [],
    done: [],
    riddle: { ...RIDDLE, status: "DONE" },
    streak: { days: 0, activeToday: false, atRisk: false },
    now: new Date().toISOString(),
    ...over,
  };
}

describe("«Vazifalar» sahifasi", () => {
  beforeEach(() => {
    getToken.mockReset();
    fetchTodo.mockReset();
    sessionStorage.clear();
  });

  it("mehmon kirishga chaqiriladi va so'rov yuborilmaydi", async () => {
    getToken.mockReturnValue(null);
    render(<VazifalarPage />);

    expect(await screen.findByText("Vazifalar faqat hisobga kirganlarga ko'rinadi")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
    expect(fetchTodo).not.toHaveBeenCalled();
  });

  it("uchta bo'lim sonlari bilan, hafta chizig'i va topshiriq qatorlari", async () => {
    getToken.mockReturnValue("t");
    fetchTodo.mockResolvedValue(
      board({
        assigned: [item("a1", "ASSIGNED", dueIn(1), { soon: true }), item("a2", "ASSIGNED", dueIn(6))],
        overdue: [item("o1", "OVERDUE", dueIn(-1))],
        done: [item("d1", "DONE", dueIn(-3), { scorePct: 90 })],
        riddle: RIDDLE,
      }),
    );
    render(<VazifalarPage />);

    expect(await screen.findByRole("button", { name: "Tayinlangan (2)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Kechikkan (1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bajarilgan (1)" })).toBeInTheDocument();

    // Hafta: Du..Ya
    const week = screen.getByRole("list", { name: "Hafta" });
    expect(within(week).getAllByRole("button")).toHaveLength(7);
    expect(within(week).getByText("Du")).toBeInTheDocument();
    expect(within(week).getByText("Ya")).toBeInTheDocument();

    // Tayinlanganlar: «Ertaga!» muhri va havola
    const row = screen.getByTestId("todo-a1");
    expect(row).toHaveTextContent("Topshiriq a1");
    expect(row).toHaveTextContent("Ertaga!");
    expect(row.querySelector("a")).toHaveAttribute("href", "/testlar?era=a1");

    // Topishmoq yechilmagan — qatori va «Bajarish» havolasi
    expect(screen.getByTestId("todo-riddle")).toHaveTextContent("Kunlik topishmoq");
    expect(within(screen.getByTestId("todo-riddle")).getByRole("link")).toHaveAttribute("href", "/#topishmoq");

    // Bo'limlarni almashtirish
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Kechikkan (1)" }));
    expect(screen.getByTestId("todo-o1")).toHaveTextContent("Kechikdi");
    await user.click(screen.getByRole("button", { name: "Bajarilgan (1)" }));
    expect(screen.getByTestId("todo-d1")).toHaveTextContent("90%");
    expect(within(screen.getByTestId("todo-d1")).queryByText("Bajarish →")).not.toBeInTheDocument();
  });

  it("kunni bosish ro'yxatni shu kunning muddatlariga qisqartiradi", async () => {
    getToken.mockReturnValue("t");
    // Haftaning bir kunida (bugun) va undan 20 kun keyin — ikkinchisi bu haftada emas
    fetchTodo.mockResolvedValue(
      board({
        assigned: [item("today", "ASSIGNED", dueIn(0, 23)), item("far", "ASSIGNED", dueIn(20))],
        riddle: RIDDLE,
      }),
    );
    render(<VazifalarPage />);
    await screen.findByRole("button", { name: "Tayinlangan (2)" });
    expect(screen.getByTestId("todo-today")).toBeInTheDocument();
    expect(screen.getByTestId("todo-far")).toBeInTheDocument();

    const user = userEvent.setup();
    const week = screen.getByRole("list", { name: "Hafta" });
    const todayCell = within(week)
      .getAllByRole("button")
      .find((b) => /1 ta ish/.test(b.getAttribute("aria-label") ?? ""));
    expect(todayCell).toBeDefined();
    await user.click(todayCell!);

    expect(screen.getByTestId("todo-today")).toBeInTheDocument();
    expect(screen.queryByTestId("todo-far")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hamma kunlar" }));
    expect(screen.getByTestId("todo-far")).toBeInTheDocument();
  });

  it("hamma narsa tayyor — maskotli bo'sh holat va /qahramonlar havolasi", async () => {
    getToken.mockReturnValue("t");
    fetchTodo.mockResolvedValue(board());
    render(<VazifalarPage />);

    const empty = await screen.findByTestId("todo-empty");
    expect(empty).toHaveTextContent("Bugun hammasi tayyor — ajdodlar bilan suhbatlash");
    expect(within(empty).getByRole("link")).toHaveAttribute("href", "/qahramonlar");
    expect(screen.queryByRole("button", { name: /Tayinlangan/ })).not.toBeInTheDocument();
  });

  it("seriya xavf ostida — qizil qator, bo'sh holat chizilmaydi", async () => {
    getToken.mockReturnValue("t");
    fetchTodo.mockResolvedValue(board({ streak: { days: 4, activeToday: false, atRisk: true } }));
    render(<VazifalarPage />);

    expect(await screen.findByTestId("todo-streak")).toHaveTextContent("Seriya xavf ostida — bitta test yetadi!");
    expect(screen.queryByTestId("todo-empty")).not.toBeInTheDocument();
  });

  it("o'yin-topshiriq (B90): «🎲 12 / 20 ball» va «O'ynash →» to'g'ri o'yinga", async () => {
    getToken.mockReturnValue("t");
    const link = "/oyinlar?kind=juftlash&era=temuriylar&topshiriq=42";
    fetchTodo.mockResolvedValue(
      board({
        assigned: [
          item("g1", "ASSIGNED", dueIn(3), {
            titleUz: "O'yin · Juftlash · Temuriylar davri",
            link,
            assignmentKind: "GAME",
            points: 12,
            goalPoints: 20,
          }),
        ],
      }),
    );
    render(<VazifalarPage />);

    const row = await screen.findByTestId("todo-g1");
    expect(row).toHaveTextContent("🎲 12 / 20 ball");
    const play = within(row).getByRole("link", { name: "O'ynash: O'yin · Juftlash · Temuriylar davri" });
    expect(play).toHaveAttribute("href", link);
    expect(play).toHaveTextContent("O'ynash →");
    expect(within(row).queryByText("Bajarish →")).not.toBeInTheDocument();
  });

  it("so'rov yiqilsa — xabar va «Qayta urinish»", async () => {
    getToken.mockReturnValue("t");
    fetchTodo.mockRejectedValueOnce(new Error("offline"));
    fetchTodo.mockResolvedValueOnce(board());
    render(<VazifalarPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Vazifalarni yuklab bo'lmadi");
    await userEvent.setup().click(screen.getByRole("button", { name: "Qayta urinish" }));
    await waitFor(() => expect(screen.getByTestId("todo-empty")).toBeInTheDocument());
  });
});
