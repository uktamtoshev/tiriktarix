import { afterEach, describe, expect, it, vi } from "vitest";
import type { TodoBoard, TodoItem } from "@/lib/api";
import {
  badgeCount,
  BADGE_TTL_MS,
  clearTodoBadge,
  filterByDay,
  formatDue,
  isAllClear,
  isToday,
  itemsOn,
  nextTeacherTask,
  readBadgeCache,
  weekDays,
  writeBadgeCache,
} from "../todo";

function item(id: string, status: TodoItem["status"], dueAt: string | null, extra: Partial<TodoItem> = {}): TodoItem {
  return {
    id,
    kind: "ASSIGNMENT",
    titleUz: id,
    titleRu: id,
    dueAt,
    link: "/testlar",
    status,
    soon: false,
    scorePct: null,
    assignmentId: 1,
    ...extra,
  };
}

const RIDDLE_OPEN = item("riddle", "ASSIGNED", null, { kind: "RIDDLE", assignmentId: null });
const RIDDLE_DONE = { ...RIDDLE_OPEN, status: "DONE" as const };

function board(over: Partial<TodoBoard> = {}): TodoBoard {
  return {
    assigned: [],
    overdue: [],
    done: [],
    riddle: RIDDLE_DONE,
    streak: { days: 0, activeToday: false, atRisk: false },
    now: "2026-11-12T10:00:00+05:00",
    ...over,
  };
}

describe("badgeCount", () => {
  it("bo'sh holat — 0", () => {
    expect(badgeCount(board())).toBe(0);
    expect(badgeCount(null)).toBe(0);
  });

  it("muddati o'tgan + yaqin + yechilmagan topishmoq + xavfdagi seriya", () => {
    const b = board({
      overdue: [item("o1", "OVERDUE", "2026-11-10T10:00:00Z"), item("o2", "OVERDUE", "2026-11-11T10:00:00Z")],
      assigned: [item("s1", "ASSIGNED", "2026-11-13T10:00:00Z", { soon: true }), item("s2", "ASSIGNED", "2026-11-20T10:00:00Z")],
      riddle: RIDDLE_OPEN,
      streak: { days: 5, activeToday: false, atRisk: true },
    });
    // 2 kechikkan + 1 yaqin (uzoq topshiriq sanalmaydi) + topishmoq + seriya
    expect(badgeCount(b)).toBe(5);
  });

  it("yechilgan topishmoq va bajarilgan topshiriqlar sanalmaydi", () => {
    expect(badgeCount(board({ done: [item("d", "DONE", "2026-11-01T10:00:00Z")] }))).toBe(0);
  });
});

describe("weekDays", () => {
  it("har qanday kunda dushanbadan boshlanadi va 7 kun beradi", () => {
    // 2026-11-02 — dushanba; 2026-11-08 — yakshanba
    for (let d = 2; d <= 8; d++) {
      const days = weekDays(new Date(2026, 10, d, 15, 30));
      expect(days).toHaveLength(7);
      expect(days[0].date.getDay()).toBe(1);
      expect(days[0].date.getDate()).toBe(2);
      expect(days[6].date.getDay()).toBe(0);
      expect(days[6].date.getDate()).toBe(8);
    }
  });

  it("yakshanba haftaning oxirgi kuni (oldingi dushanbadan)", () => {
    const days = weekDays(new Date(2026, 10, 8));
    expect(days[0].date.getDate()).toBe(2);
  });

  it("oy chegarasidan o'tadi", () => {
    // 2026-12-02 — chorshanba: hafta 11-30 dan boshlanadi
    const days = weekDays(new Date(2026, 11, 2));
    expect(days[0].date.getMonth()).toBe(10);
    expect(days[0].date.getDate()).toBe(30);
    expect(days[2].date.getMonth()).toBe(11);
  });

  it("uz va ru yorliqlari", () => {
    const now = new Date(2026, 10, 12);
    expect(weekDays(now, "uz").map((d) => d.label)).toEqual(["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"]);
    expect(weekDays(now, "ru").map((d) => d.label)).toEqual(["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]);
    expect(weekDays(now)[0].label).toBe("Du");
  });

  it("isToday mahalliy sana bo'yicha", () => {
    const now = new Date(2026, 10, 12, 23, 59);
    expect(isToday(new Date(2026, 10, 12, 0, 0), now)).toBe(true);
    expect(isToday(new Date(2026, 10, 13, 0, 0), now)).toBe(false);
  });
});

describe("itemsOn / filterByDay", () => {
  // Mahalliy vaqt bo'yicha qurilgan: sinov mintaqaga bog'liq emas
  const at = (d: number, h: number) => new Date(2026, 10, d, h, 0).toISOString();
  const b = board({
    assigned: [item("a", "ASSIGNED", at(12, 18)), item("a2", "ASSIGNED", at(14, 9))],
    overdue: [item("o", "OVERDUE", at(12, 8))],
    done: [item("d", "DONE", at(10, 12)), item("n", "DONE", null)],
  });

  it("muddati shu mahalliy kunga tushganlarni beradi", () => {
    expect(itemsOn(b, new Date(2026, 10, 12)).map((i) => i.id).sort()).toEqual(["a", "o"]);
    expect(itemsOn(b, new Date(2026, 10, 10)).map((i) => i.id)).toEqual(["d"]);
    expect(itemsOn(b, new Date(2026, 10, 11))).toEqual([]);
  });

  it("muddatsiz va yaroqsiz sana hech qaysi kunga tegishli emas", () => {
    const bad = board({ assigned: [item("x", "ASSIGNED", "not-a-date"), item("y", "ASSIGNED", null)] });
    expect(itemsOn(bad, new Date(2026, 10, 12))).toEqual([]);
  });

  it("filterByDay: null — hammasi, kun — faqat shu kun", () => {
    expect(filterByDay(b.assigned, null)).toHaveLength(2);
    expect(filterByDay(b.assigned, new Date(2026, 10, 14)).map((i) => i.id)).toEqual(["a2"]);
  });
});

describe("isAllClear", () => {
  it("hamma ro'yxat bo'sh, topishmoq yechilgan, seriya xavfsiz", () => {
    expect(isAllClear(board())).toBe(true);
  });
  it("bitta narsa bo'lsa — yo'q", () => {
    expect(isAllClear(board({ riddle: RIDDLE_OPEN }))).toBe(false);
    expect(isAllClear(board({ streak: { days: 2, activeToday: false, atRisk: true } }))).toBe(false);
    expect(isAllClear(board({ done: [item("d", "DONE", null)] }))).toBe(false);
    expect(isAllClear(null)).toBe(false);
  });
});

describe("nextTeacherTask", () => {
  it("muddati kelmaganlardan eng yaqini", () => {
    const b = board({
      assigned: [item("s1", "ASSIGNED", "2026-11-13T10:00:00Z"), item("s2", "ASSIGNED", "2026-11-20T10:00:00Z")],
      overdue: [item("o", "OVERDUE", "2026-11-01T10:00:00Z")],
    });
    expect(nextTeacherTask(b)?.id).toBe("s1");
  });
  it("tayinlangan yo'q bo'lsa — eng so'nggi kechikkan", () => {
    const b = board({ overdue: [item("o1", "OVERDUE", "2026-11-01T10:00:00Z"), item("o2", "OVERDUE", "2026-11-09T10:00:00Z")] });
    expect(nextTeacherTask(b)?.id).toBe("o2");
  });
  it("hech narsa yoki noto'g'ri javob — null", () => {
    expect(nextTeacherTask(board())).toBeNull();
    expect(nextTeacherTask(null)).toBeNull();
    expect(nextTeacherTask({ xp: 5 } as unknown as TodoBoard)).toBeNull();
  });
});

describe("formatDue", () => {
  it("«12.11, 18:00»", () => {
    expect(formatDue(new Date(2026, 10, 12, 18, 0).toISOString())).toBe("12.11, 18:00");
    expect(formatDue(new Date(2026, 0, 5, 9, 5).toISOString())).toBe("05.01, 09:05");
  });
  it("yaroqsiz — bo'sh", () => {
    expect(formatDue(null)).toBe("");
    expect(formatDue("xx")).toBe("");
  });
});

describe("belgi keshi", () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("yozilgan son o'qiladi; 5 daqiqadan keyin eskirgan, lekin ko'rsatish mumkin", () => {
    writeBadgeCache("c1", 4, 1_000);
    expect(readBadgeCache("c1", 1_000 + 1000)).toEqual({ count: 4, fresh: true });
    expect(readBadgeCache("c1", 1_000 + BADGE_TTL_MS + 1)).toEqual({ count: 4, fresh: false });
  });

  it("boshqa foydalanuvchining keshi ko'rinmaydi", () => {
    writeBadgeCache("c1", 4);
    expect(readBadgeCache("c2")).toBeNull();
  });

  it("buzilgan kesh — null; tozalash ishlaydi", () => {
    sessionStorage.setItem("tirik-vazifa-badge", "{oops");
    expect(readBadgeCache("c1")).toBeNull();
    writeBadgeCache("c1", 2);
    clearTodoBadge();
    expect(readBadgeCache("c1")).toBeNull();
  });

  it("sessionStorage yopiq bo'lsa yiqilmaydi", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readBadgeCache("c1")).toBeNull();
    expect(() => writeBadgeCache("c1", 1)).not.toThrow();
    expect(() => clearTodoBadge()).not.toThrow();
  });
});
