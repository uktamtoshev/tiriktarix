import { describe, expect, it } from "vitest";
import type { MyAssignment } from "@/lib/api";
import {
  ASSIGNMENT_KIND_LABEL, defaultGoal, GAME_GOAL_TXT, GAME_ROUND_POINTS, gameScope, goalPct, goalPresets,
  MAX_GOAL_POINTS, parseGameScope, selectAssignments,
} from "@/lib/assignments";
import {
  assignmentCsv, AssignmentGrid, AssignmentView, ddmmyyyy, daysLeft, dateInputValue, endOfDayIso, extendedDue, gridName,
  notDoneRows, reminderText,
} from "@/lib/teacher";

/**
 * Topshiriqlar (B27): eslatma matni, CSV, muddat hisobi. Sanalar mahalliy
 * vaqtda yasaladi — testlar mintaqaga bog'liq emas.
 */
const DUE = new Date(2026, 8, 19, 23, 59).toISOString(); // 19.09.2026

const view = (over: Partial<AssignmentView> = {}): AssignmentView => ({
  id: 1, kind: "QUIZ_ERA", scope: "era:temuriylar", titleUz: "Temuriylar testi", titleRu: "Тест по Тимуридам",
  dueAt: DUE, minScore: 80, attempts: null, bonusXp: 20, createdAt: DUE, closedAt: null, targets: null,
  done: 2, doneWithThreshold: 1, notStarted: 1, total: 3, ...over,
});

const grid: AssignmentGrid = {
  assignment: view(),
  rows: [
    { profileId: 1, displayName: "Ali77", firstName: "Ali", lastName: "Valiyev", status: "DONE_THRESHOLD", bestScorePct: 90, attempts: 2, completedAt: new Date(2026, 8, 15, 10).toISOString(), late: false },
    { profileId: 2, displayName: "Gul", firstName: "Gulnora", lastName: "Karimova", status: "DONE", bestScorePct: 60, attempts: 1, completedAt: new Date(2026, 8, 20, 9).toISOString(), late: true },
    { profileId: 3, displayName: "Zayd", firstName: null, lastName: null, status: "NOT_STARTED", bestScorePct: null, attempts: 0, completedAt: null, late: false },
  ],
};

describe("reminderText", () => {
  it("o'zbekcha: bajarmaganlar ismlari va muddat", () => {
    expect(reminderText(grid, "uz")).toBe(
      "Assalomu alaykum! «Temuriylar testi» topshirig'ini hali bajarmaganlar: Gulnora Karimova, Zayd. Muddat: 19.09.2026. Sayt: tiriktarix.uz",
    );
  });

  it("ruscha: ruscha sarlavha va matn", () => {
    expect(reminderText(grid, "ru")).toBe(
      "Здравствуйте! Задание «Тест по Тимуридам» ещё не выполнили: Gulnora Karimova, Zayd. Срок: 19.09.2026. Сайт: tiriktarix.uz",
    );
  });

  it("ruscha sarlavha yo'q bo'lsa — o'zbekcha sarlavha", () => {
    const g = { ...grid, assignment: view({ titleRu: null }) };
    expect(reminderText(g, "ru")).toContain("«Temuriylar testi»");
  });

  it("hamma bajargan bo'lsa — bo'sh matn", () => {
    const g: AssignmentGrid = { ...grid, rows: [grid.rows[0]] };
    expect(reminderText(g, "uz")).toBe("");
    expect(notDoneRows(g)).toHaveLength(0);
  });
});

describe("gridName", () => {
  it("haqiqiy ism, bo'lmasa taxallus, bo'lmasa raqam", () => {
    expect(gridName(grid.rows[0])).toBe("Ali Valiyev");
    expect(gridName(grid.rows[2])).toBe("Zayd");
    expect(gridName({ profileId: 9, firstName: null, lastName: null, displayName: " " })).toBe("#9");
  });
});

describe("assignmentCsv", () => {
  it("BOM, «;» va holatlar (uz)", () => {
    const csv = assignmentCsv(grid, "uz");
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toBe('"Ism";"Familiya";"Holat";"Eng yaxshi %";"Bajarilgan sana";"Kech"');
    expect(lines[1]).toBe('"Ali";"Valiyev";"Bajardi";"90";"15.09.2026";""');
    expect(lines[2]).toBe('"Gulnora";"Karimova";"Bajardi (chegaradan past)";"60";"20.09.2026";"Ha"');
    expect(lines[3]).toBe('"Zayd";"";"Boshlamadi";"";"";""');
  });

  it("ruscha sarlavhalar va holatlar", () => {
    const lines = assignmentCsv(grid, "ru").slice(1).split("\r\n");
    expect(lines[0]).toBe('"Имя";"Фамилия";"Статус";"Лучший %";"Дата выполнения";"Опоздал"');
    expect(lines[1]).toContain('"Выполнил"');
    expect(lines[3]).toContain('"Не начал"');
  });

  it("qo'shtirnoq ikkilanadi", () => {
    const g: AssignmentGrid = { ...grid, rows: [{ ...grid.rows[0], firstName: 'A"li' }] };
    expect(assignmentCsv(g, "uz")).toContain('"A""li"');
  });
});

describe("daysLeft", () => {
  const now = new Date(2026, 8, 17, 15, 30);

  it("kalendar kunlari bo'yicha: soat hisobga olinmaydi", () => {
    expect(daysLeft(new Date(2026, 8, 19, 23, 59), now)).toBe(2);
    expect(daysLeft(new Date(2026, 8, 19, 0, 1), now)).toBe(2);
  });

  it("bugun — 0, kecha — -1", () => {
    expect(daysLeft(new Date(2026, 8, 17, 8, 0), now)).toBe(0);
    expect(daysLeft(new Date(2026, 8, 17, 23, 59), now)).toBe(0);
    expect(daysLeft(new Date(2026, 8, 16, 23, 59), now)).toBe(-1);
  });

  it("yaroqsiz sana — 0", () => {
    expect(daysLeft("bu sana emas", now)).toBe(0);
  });
});

describe("sana yordamchilari", () => {
  it("ddmmyyyy", () => {
    expect(ddmmyyyy(new Date(2026, 0, 5, 12).toISOString())).toBe("05.01.2026");
    expect(ddmmyyyy(null)).toBe("");
    expect(ddmmyyyy("xato")).toBe("");
  });

  it("endOfDayIso — shu kunning oxiri; yaroqsiz qiymat null", () => {
    const iso = endOfDayIso("2026-09-19");
    expect(iso).not.toBeNull();
    const d = new Date(iso as string);
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2026, 8, 19, 23, 59]);
    expect(endOfDayIso("")).toBeNull();
    expect(endOfDayIso("19.09.2026")).toBeNull();
  });

  it("dateInputValue", () => {
    expect(dateInputValue(new Date(2026, 8, 5))).toBe("2026-09-05");
  });

  it("extendedDue — kelajak muddatdan, o'tgan muddat bo'lsa bugun oxiridan", () => {
    const now = new Date(2026, 8, 17, 15, 30);
    const future = extendedDue(new Date(2026, 8, 19, 23, 59).toISOString(), 3, now);
    expect(daysLeft(future, now)).toBe(5);
    const past = extendedDue(new Date(2026, 8, 10, 23, 59).toISOString(), 3, now);
    expect(daysLeft(past, now)).toBe(3);
    expect(new Date(past).getTime()).toBeGreaterThan(now.getTime());
  });
});

describe("selectAssignments", () => {
  const now = new Date(2026, 8, 17, 12, 0);
  const day = (n: number) => new Date(2026, 8, 17 + n, 23, 59).toISOString();
  const mk = (id: number, over: Partial<MyAssignment>): MyAssignment => ({
    id, kind: "QUIZ_ERA", scope: "era:x", titleUz: `T${id}`, titleRu: null, dueAt: day(1), minScore: 80, bonusXp: 20,
    status: "NOT_STARTED", bestScorePct: null, completedAt: null, late: false, href: "/testlar", ...over,
  });

  it("muddati o'tgan bajarilmagan — birinchi, so'ng muddat bo'yicha", () => {
    const list = selectAssignments([mk(1, { dueAt: day(5) }), mk(2, { dueAt: day(-2) }), mk(3, { dueAt: day(1) })], 3, now);
    expect(list.map((a) => a.id)).toEqual([2, 3, 1]);
  });

  it("bajarilganlar oxirida, eski bajarilgani ko'rinmaydi, limit ishlaydi", () => {
    const list = selectAssignments([
      mk(1, { status: "DONE_THRESHOLD", completedAt: new Date(2026, 8, 16).toISOString() }),
      mk(2, { status: "DONE_THRESHOLD", completedAt: new Date(2026, 7, 1).toISOString() }),
      mk(3, { dueAt: day(4) }),
      mk(4, { dueAt: day(2) }),
    ], 3, now);
    expect(list.map((a) => a.id)).toEqual([4, 3, 1]);
  });
});

describe("O'yin-topshiriq (B90)", () => {
  it("ASSIGNMENT_KIND_LABEL — GAME ikki tilda", () => {
    expect(ASSIGNMENT_KIND_LABEL.uz.GAME).toBe("O'yin");
    expect(ASSIGNMENT_KIND_LABEL.ru.GAME).toBe("Игра");
  });

  it("gameScope: qaysi-davr doim «all»", () => {
    expect(gameScope("qaysi-davr", "temuriylar")).toBe("game:qaysi-davr:all");
    expect(gameScope("juftlash", "temuriylar")).toBe("game:juftlash:temuriylar");
    expect(gameScope("tezkor", "all")).toBe("game:tezkor:all");
  });

  it("parseGameScope: to'g'ri, noto'g'ri va noma'lum o'yin", () => {
    expect(parseGameScope("game:juftlash:temuriylar")).toEqual({ kind: "juftlash", era: "temuriylar" });
    expect(parseGameScope("game:qaysi-davr:all")).toEqual({ kind: "qaysi-davr", era: "all" });
    expect(parseGameScope("game:nope:temuriylar")).toBeNull();
    expect(parseGameScope("game:juftlash")).toBeNull();
    expect(parseGameScope("era:temuriylar")).toBeNull();
    expect(parseGameScope("game:juftlash:a b")).toBeNull();
    expect(parseGameScope(null)).toBeNull();
    expect(parseGameScope("game:toString:x")).toBeNull();
  });

  it("presetlar, standart maqsad va server bilan bir xil raund ballari", () => {
    expect(goalPresets("juftlash").map((p) => p.points)).toEqual([12, 18, 30]);
    expect(goalPresets("tezkor").map((p) => p.points)).toEqual([20, 30, 50]);
    expect(goalPresets("juftlash").map((p) => p.rounds)).toEqual([2, 3, 5]);
    expect(defaultGoal("qaysi-davr")).toBe(24);
    expect(defaultGoal("juftlash")).toBe(18);
    expect(GAME_ROUND_POINTS).toEqual({ juftlash: 6, tartibla: 5, "qaysi-davr": 8, tezkor: 10, xaritada: 5, qachon: 5 });
    expect(MAX_GOAL_POINTS).toBe(200);
  });

  it("goalPct: 0..100", () => {
    expect(goalPct(15, 20)).toBe(75);
    expect(goalPct(25, 20)).toBe(100);
    expect(goalPct(5, 0)).toBe(0);
    expect(goalPct(null, 20)).toBe(0);
    expect(goalPct(5, null)).toBe(0);
  });

  it("GAME_GOAL_TXT: kalitlar bir xil, ruscha ko'plik", () => {
    expect(Object.keys(GAME_GOAL_TXT.ru).sort()).toEqual(Object.keys(GAME_GOAL_TXT.uz).sort());
    expect(GAME_GOAL_TXT.uz.points(12, 20)).toBe("12 / 20 ball");
    expect(GAME_GOAL_TXT.ru.points(0, 1)).toBe("0 / 1 очко");
    expect(GAME_GOAL_TXT.ru.points(1, 2)).toBe("1 / 2 очка");
    expect(GAME_GOAL_TXT.ru.points(12, 20)).toBe("12 / 20 очков");
    expect(GAME_GOAL_TXT.uz.goalShort(18)).toBe("maqsad 18 ball");
    expect(GAME_GOAL_TXT.ru.goalShort(21)).toBe("цель 21 очко");
  });
});

describe("Halol nazorat (B91)", () => {
  it("canBeHonest: faqat davr va ajdod testlari", async () => {
    const { canBeHonest } = await import("@/lib/assignments");
    expect(canBeHonest("QUIZ_ERA")).toBe(true);
    expect(canBeHonest("QUIZ_HERO")).toBe(true);
    for (const k of ["FILM", "CARDS", "HERO_TALK", "QUESTIONS", "GAME"] as const) expect(canBeHonest(k)).toBe(false);
  });

  it("isHonest: istalgan bayroq yetadi", async () => {
    const { isHonest } = await import("@/lib/assignments");
    expect(isHonest({})).toBe(false);
    expect(isHonest({ revealAfterDue: false, perPupilVariant: false })).toBe(false);
    expect(isHonest({ revealAfterDue: true })).toBe(true);
    expect(isHonest({ perPupilVariant: true })).toBe(true);
  });

  it("poolState: null — noma'lum, 14 — kam, 15 — yetarli", async () => {
    const { poolState, MIN_VARIANT_POOL, VARIANT_SIZE } = await import("@/lib/assignments");
    expect(MIN_VARIANT_POOL).toBe(15);
    expect(VARIANT_SIZE).toBe(10);
    expect(poolState(null)).toBe("unknown");
    expect(poolState(undefined)).toBe("unknown");
    expect(poolState(14)).toBe("small");
    expect(poolState(15)).toBe("ok");
  });

  it("HONEST_TXT: uz va ru kalitlari bir xil", async () => {
    const { HONEST_TXT } = await import("@/lib/assignments");
    expect(Object.keys(HONEST_TXT.ru).sort()).toEqual(Object.keys(HONEST_TXT.uz).sort());
    expect(HONEST_TXT.uz.sealedBadge("12.12, 18:00")).toBe("🔒 Yuborildi · natija 12.12, 18:00");
    expect(HONEST_TXT.ru.seeAnswers).toBe("Посмотреть ответы →");
  });
});
