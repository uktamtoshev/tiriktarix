import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { MyClass, Profile, Role, TodoBoard, TodoItem } from "@/lib/api";
import { invalidate } from "@/lib/cache";
import Header from "../Header";

/**
 * Sarlavhadagi «O'qituvchi paneli» havolasi (B51): faqat TEACHER/ADMIN
 * rolida ko'rinadi, bolaga (USER) — yo'q. Rol va profil mock qilinadi;
 * mock faqat testda, ishlab chiqarish kodida soxta ma'lumot yo'q.
 */
const getRole = vi.fn<() => Role>();
/** Sarlavhaga qaytariladigan profil — sinovlar activeToday/streakDays ni almashtiradi. */
const profileOverride = vi.fn<() => Partial<Profile>>(() => ({}));
/** GET /api/classroom/todo javobi. */
const todoBoard = vi.fn<() => TodoBoard>();
/** GET /api/classroom/mine javobi: null — bola sinfda emas (oddiy, maktabsiz hisob). */
const myClass = vi.fn<() => MyClass | null>();
const IN_CLASS: MyClass = { id: 9, code: "RC27ZW", nameUz: "5-a", schoolUz: null };

const EMPTY_BOARD: TodoBoard = {
  assigned: [],
  overdue: [],
  done: [],
  riddle: null,
  streak: { days: 0, activeToday: false, atRisk: false },
  now: "2026-11-12T10:00:00+05:00",
};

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
  authApi: (path: string) =>
    Promise.resolve(
      path === "/api/classroom/mine"
        ? myClass()
        : { gender: "MALE", archetype: "oddiy-yigit", equipped: {}, items: [], mascot: null },
    ),
  // «Vazifalar» belgisi (B28): sinov qaytaradigan javobni almashtiradi
  fetchTodo: () => Promise.resolve(todoBoard()),
  getToken: () => "t",
  isTeacherApplicant: () => false,
  getClientId: () => "c1",
  getRole: () => getRole(),
  logout: vi.fn(),
}));

// Framer-motion va seyf-animatsiyasi matchMedia ni so'raydi — jsdom da yo'q
beforeEach(() => {
  getRole.mockReset();
  profileOverride.mockReset();
  profileOverride.mockReturnValue({});
  todoBoard.mockReset();
  todoBoard.mockReturnValue(EMPTY_BOARD);
  myClass.mockReset();
  myClass.mockReturnValue(IN_CLASS);
  // Sinf umumiy keshda turadi — sinovlar bir-biriga ta'sir qilmasin
  invalidate("sinf:");
  sessionStorage.clear();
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

  /** O'qituvchida qahramon, XP va reyting yo'q: «0 XP» belgisi ko'rsatilmaydi (faqat o'quvchida). */
  it("TEACHER va ADMIN da XP belgisi yo'q", async () => {
    for (const role of ["TEACHER", "ADMIN"] as const) {
      getRole.mockReturnValue(role);
      const { unmount } = render(<Header />);
      await screen.findByRole("link", { name: "O'qituvchi paneli" });
      // Profil kelib bo'lsin (kesh bo'lishi mumkin): belgi shundan keyin ham chiqmasligi kerak
      await new Promise((r) => setTimeout(r, 50));
      expect(screen.queryByText("120 XP")).not.toBeInTheDocument();
      unmount();
    }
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

describe("Header — seriya belgisi (B04)", () => {
  it("bugun faol bo'lsa — rangli, /profil ga havola, aria-label kunlar bilan", async () => {
    getRole.mockReturnValue("USER");
    profileOverride.mockReturnValue({ streakDays: 7, activeToday: true });
    render(<Header />);

    const badge = await screen.findByRole("link", { name: /^Seriya: 7 kun — Bugun shug'ullanding/ });
    expect(badge).toHaveAttribute("href", "/profil");
    expect(badge).toHaveAttribute("title", "Bugun shug'ullanding — seriya saqlandi");
    // Telefonda ham ko'rinadi: hidden sinfi yo'q
    expect(badge.className).not.toMatch(/(^|\s)hidden(\s|$)/);
    expect(badge.className).not.toContain("grayscale");
  });

  it("bugun shug'ullanmagan bo'lsa — kulrang (grayscale) va boshqa izoh", async () => {
    getRole.mockReturnValue("USER");
    profileOverride.mockReturnValue({ streakDays: 3, activeToday: false, streakAtRisk: true });
    render(<Header />);

    const badge = await screen.findByRole("link", { name: /^Seriya: 3 kun — Bugun hali shug'ullanmading/ });
    expect(badge.className).toContain("grayscale");
    expect(badge).toHaveAttribute("title", "Bugun hali shug'ullanmading");
    // Xavf ostida — sarlavha ostida plashka ham bor
    expect(await screen.findByText(/Seriya xavf ostida \(3 kun\)/)).toBeInTheDocument();
  });

  it("seriya allaqachon uzilgan (streakDays > 0, lekin xavf ostida emas) — belgi yo'q", async () => {
    getRole.mockReturnValue("USER");
    profileOverride.mockReturnValue({ streakDays: 12, activeToday: false, streakAtRisk: false });
    render(<Header />);

    await screen.findByText("120 XP");
    expect(screen.queryByRole("link", { name: /^Seriya:/ })).not.toBeInTheDocument();
  });

  it("seriya 0 va bugun faol emas — belgi yo'q", async () => {
    getRole.mockReturnValue("USER");
    profileOverride.mockReturnValue({ streakDays: 0, activeToday: false });
    render(<Header />);

    await screen.findByText("120 XP");
    expect(screen.queryByRole("link", { name: /^Seriya:/ })).not.toBeInTheDocument();
  });
});

function item(id: string, status: TodoItem["status"], soon = false): TodoItem {
  return {
    id, kind: "ASSIGNMENT", titleUz: id, titleRu: id, dueAt: "2026-11-12T13:00:00Z",
    link: "/testlar", status, soon, scorePct: null, assignmentId: 1,
  };
}

describe("Header — «Vazifalar» belgisi (B28)", () => {
  it("bolada: havola va son (muddati o'tgan + yaqin + yechilmagan topishmoq)", async () => {
    getRole.mockReturnValue("USER");
    todoBoard.mockReturnValue({
      ...EMPTY_BOARD,
      overdue: [item("a1", "OVERDUE")],
      assigned: [item("a2", "ASSIGNED", true), item("a3", "ASSIGNED")],
      riddle: { ...item("riddle", "ASSIGNED"), kind: "RIDDLE", dueAt: null },
    });
    render(<Header />);

    const link = await screen.findByTestId("todo-link");
    expect(link).toHaveAttribute("href", "/vazifalar");
    await waitFor(() => expect(screen.getByTestId("todo-badge")).toHaveTextContent("3"));
    expect(link).toHaveAttribute("aria-label", "Vazifalar — 3 ta");
    // Kesh: keyingi sahifada son darhol chiziladi
    expect(JSON.parse(sessionStorage.getItem("tirik-vazifa-badge") ?? "{}").count).toBe(3);
  });

  it("son nol bo'lsa kruzhok yo'q; o'qituvchida havola umuman yo'q", async () => {
    getRole.mockReturnValue("USER");
    render(<Header />);
    await screen.findByTestId("todo-link");
    await waitFor(() => expect(todoBoard).toHaveBeenCalled());
    expect(screen.queryByTestId("todo-badge")).not.toBeInTheDocument();
  });

  it("5 daqiqadan yangi kesh bo'lsa serverga bormaydi", async () => {
    getRole.mockReturnValue("USER");
    sessionStorage.setItem("tirik-vazifa-badge", JSON.stringify({ count: 4, at: Date.now(), uid: "c1" }));
    render(<Header />);
    await waitFor(() => expect(screen.getByTestId("todo-badge")).toHaveTextContent("4"));
    expect(todoBoard).not.toHaveBeenCalled();
  });

  it("o'qituvchi hisobida «Vazifalar» havolasi yo'q", async () => {
    getRole.mockReturnValue("TEACHER");
    render(<Header />);
    await screen.findByRole("link", { name: "O'qituvchi paneli" });
    expect(screen.queryByTestId("todo-link")).not.toBeInTheDocument();
    expect(todoBoard).not.toHaveBeenCalled();
  });
});

describe("Header — sinfga bog'liq bo'limlar faqat sinfdagi bolaga", () => {
  it("sinfsiz (oddiy) hisobda «Vazifalar» va «Mening sinfim» yo'q, belgi uchun so'rov ketmaydi", async () => {
    getRole.mockReturnValue("USER");
    myClass.mockReturnValue(null);
    todoBoard.mockReturnValue({ ...EMPTY_BOARD, streak: { days: 3, activeToday: false, atRisk: true } });
    render(<Header />);

    await screen.findByText("120 XP");
    await waitFor(() => expect(myClass).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByTestId("todo-link")).not.toBeInTheDocument();
    expect(screen.queryByTestId("menu-dot")).not.toBeInTheDocument();
    expect(todoBoard).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /menyu/i }));
    expect(screen.queryByRole("link", { name: "Mening sinfim" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Vazifalar/ })).not.toBeInTheDocument();
  });

  it("sinfdagi bolada menyuda «Mening sinfim» va «Vazifalar» bor", async () => {
    getRole.mockReturnValue("USER");
    render(<Header />);

    await screen.findByTestId("todo-link");
    fireEvent.click(screen.getByRole("button", { name: /menyu/i }));
    expect(screen.getByRole("link", { name: "Mening sinfim" })).toHaveAttribute("href", "/sinfim");
  });
});
