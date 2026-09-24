import { describe, expect, it } from "vitest";
import type { ClassPupil } from "@/lib/api";
import { classAverage, isIdle, pupilsCsv, rankPupils } from "@/lib/teacher";

function pupil(over: Partial<ClassPupil> = {}): ClassPupil {
  return {
    profileId: 1,
    displayName: "ali",
    firstName: "Ali",
    lastName: "Valiyev",
    xp: 100,
    level: 2,
    rankUz: "Boshlovchi",
    streakDays: 3,
    lastActiveDate: "2026-09-20",
    quizzesTotal: 4,
    quizzesWeek: 1,
    heroesTalked: 2,
    chatsWeek: 0,
    chatsTotal: 3,
    xpWeek: 30,
    xpMonth: 60,
    avgScorePct: 70,
    perfectQuizzes: 1,
    filmsCompleted: 0,
    achievementsEarned: 2,
    achievementsTotal: 10,
    avatar: null,
    ...over,
  };
}

describe("Sinf reytingi", () => {
  const a = pupil({ profileId: 1, displayName: "a", xp: 500, xpWeek: 0, xpMonth: 40 });
  const b = pupil({ profileId: 2, displayName: "b", xp: 200, xpWeek: 90, xpMonth: 90 });
  const c = pupil({ profileId: 3, displayName: "c", xp: 200, xpWeek: 90, xpMonth: 120 });

  it("«hammasi» — jami XP bo'yicha, hamma qatnashadi", () => {
    expect(rankPupils([a, b, c], "ALL").map((p) => p.profileId)).toEqual([1, 2, 3]);
  });

  it("hafta kesimida XP olmaganlar chiqarilmaydi, teng XP da jami XP hal qiladi", () => {
    // b va c haftada 90 XP; jami ham teng (200) — ism bo'yicha
    expect(rankPupils([a, b, c], "WEEK").map((p) => p.profileId)).toEqual([2, 3]);
    expect(rankPupils([a, b, c], "MONTH").map((p) => p.profileId)).toEqual([3, 2, 1]);
  });

  it("kirish ro'yxatini o'zgartirmaydi", () => {
    const list = [a, b, c];
    rankPupils(list, "MONTH");
    expect(list.map((p) => p.profileId)).toEqual([1, 2, 3]);
  });
});

describe("Sinf ko'rsatkichlari", () => {
  it("o'rtacha faqat test yechganlar bo'yicha; hech kim yechmasa — null", () => {
    expect(classAverage([pupil({ avgScorePct: 40 }), pupil({ avgScorePct: 80 }), pupil({ avgScorePct: null })])).toBe(60);
    expect(classAverage([pupil({ avgScorePct: null })])).toBeNull();
    expect(classAverage([])).toBeNull();
  });

  it("7 kunda test ham, suhbat ham bo'lmasa — to'xtab qolgan", () => {
    expect(isIdle(pupil({ quizzesWeek: 0, chatsWeek: 0 }))).toBe(true);
    expect(isIdle(pupil({ quizzesWeek: 0, chatsWeek: 1 }))).toBe(false);
  });

  it("CSV: BOM, «;» ajratuvchi, qo'shtirnoq ichidagi qo'shtirnoq ikkilanadi", () => {
    const csv = pupilsCsv([pupil({ firstName: 'Ali "Sher"', avgScorePct: null })]);
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0].startsWith('"Ism";"Familiya";"Taxallus"')).toBe(true);
    expect(lines[1]).toContain('"Ali ""Sher"""');
    // O'rtacha yo'q — bo'sh katak, «null» yozilmaydi
    expect(lines[1]).not.toContain("null");
  });
});
