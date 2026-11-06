import { beforeEach, describe, expect, it } from "vitest";
import {
  buildRows, DEFAULT_THRESHOLDS, gradeFor, gradesCsv, gradesTsv, isTransferred, loadThresholds, markTransferred,
  PupilScore, saveThresholds, topicScores, validThresholds,
} from "@/lib/grades";

/**
 * Jurnalga eksport (B79): baho chegaralari, qatorlar, TSV/CSV va «tekshirildi» belgisi.
 */
const pupil = (profileId: number, firstName: string | null, lastName: string | null, displayName: string | null = null) => ({
  profileId, firstName, lastName, displayName,
});

beforeEach(() => {
  window.localStorage.clear();
});

describe("gradeFor", () => {
  it("standart chegaralarda chegara qiymatlari", () => {
    expect(gradeFor(100)).toBe(5);
    expect(gradeFor(90)).toBe(5);
    expect(gradeFor(89)).toBe(4);
    expect(gradeFor(70)).toBe(4);
    expect(gradeFor(69)).toBe(3);
    expect(gradeFor(50)).toBe(3);
    expect(gradeFor(49)).toBe(2);
    expect(gradeFor(0)).toBe(2);
  });

  it("natija yo'q (bajarmagan) — baho yo'q", () => {
    expect(gradeFor(null)).toBeNull();
    expect(gradeFor(undefined)).toBeNull();
  });

  it("o'zgargan chegaralar bilan", () => {
    const th = { five: 80, four: 60, three: 40 };
    expect(gradeFor(80, th)).toBe(5);
    expect(gradeFor(79, th)).toBe(4);
    expect(gradeFor(39, th)).toBe(2);
  });
});

describe("validThresholds", () => {
  it("kamayib boruvchi chegaralar yaroqli", () => {
    expect(validThresholds(DEFAULT_THRESHOLDS)).toBe(true);
    expect(validThresholds({ five: 100, four: 99, three: 0 })).toBe(true);
  });

  it("teng, o'sib boruvchi, 100 dan katta, manfiy yoki kasr — yaroqsiz", () => {
    expect(validThresholds({ five: 70, four: 70, three: 50 })).toBe(false);
    expect(validThresholds({ five: 60, four: 70, three: 50 })).toBe(false);
    expect(validThresholds({ five: 101, four: 70, three: 50 })).toBe(false);
    expect(validThresholds({ five: 90, four: 70, three: -1 })).toBe(false);
    expect(validThresholds({ five: 90.5, four: 70, three: 50 })).toBe(false);
    expect(validThresholds({ five: NaN, four: 70, three: 50 })).toBe(false);
  });
});

describe("loadThresholds / saveThresholds", () => {
  it("hech narsa saqlanmagan — standart", () => {
    expect(loadThresholds()).toEqual(DEFAULT_THRESHOLDS);
  });

  it("saqlangan chegaralar qayta yuklanadi", () => {
    expect(saveThresholds({ five: 85, four: 65, three: 45 })).toBe(true);
    expect(loadThresholds()).toEqual({ five: 85, four: 65, three: 45 });
  });

  it("yaroqsiz chegaralar saqlanmaydi", () => {
    expect(saveThresholds({ five: 50, four: 70, three: 90 })).toBe(false);
    expect(loadThresholds()).toEqual(DEFAULT_THRESHOLDS);
  });

  it("axlat yoki yaroqsiz JSON — standart", () => {
    window.localStorage.setItem("tirik-teacher-baho", "{buzuq");
    expect(loadThresholds()).toEqual(DEFAULT_THRESHOLDS);
    window.localStorage.setItem("tirik-teacher-baho", JSON.stringify({ five: 10, four: 20, three: 30 }));
    expect(loadThresholds()).toEqual(DEFAULT_THRESHOLDS);
    window.localStorage.setItem("tirik-teacher-baho", "null");
    expect(loadThresholds()).toEqual(DEFAULT_THRESHOLDS);
  });
});

describe("buildRows", () => {
  const pupils = [pupil(1, "Ali", "Valiyev"), pupil(2, "Gulnora", "Karimova"), pupil(3, null, null, "Zayd"), pupil(4, "Bobur", "Aliyev")];
  const scores = new Map<number, PupilScore>([
    [1, { score: 9, total: 10 }],
    [2, { pct: 65 }],
    [4, null],
  ]);

  it("«Familiya Ism» nomi va familiya bo'yicha saralash", () => {
    const rows = buildRows(pupils, scores);
    expect(rows.map((r) => r.name)).toEqual(["Aliyev Bobur", "Karimova Gulnora", "Valiyev Ali", "Zayd"]);
  });

  it("ball/jami foizga aylanadi, tayyor foiz saqlanadi, bajarmagan — null", () => {
    const rows = Object.fromEntries(buildRows(pupils, scores).map((r) => [r.profileId, r]));
    expect(rows[1]).toMatchObject({ score: 9, total: 10, pct: 90, grade: 5 });
    expect(rows[2]).toMatchObject({ score: null, total: null, pct: 65, grade: 3 });
    expect(rows[3]).toMatchObject({ pct: null, grade: null });
    expect(rows[4]).toMatchObject({ pct: null, grade: null });
  });

  it("jami 0 bo'lsa foiz yo'q (nolga bo'lish yo'q)", () => {
    const [r] = buildRows([pupil(1, "Ali", "Valiyev")], new Map([[1, { score: 0, total: 0 }]]));
    expect(r.pct).toBeNull();
    expect(r.grade).toBeNull();
  });
});

describe("gradesTsv / gradesCsv", () => {
  const rows = buildRows(
    [pupil(1, "Ali", "Valiyev"), pupil(2, "Gulnora", "Karimova"), pupil(3, "Zayd", "Zokirov")],
    new Map<number, PupilScore>([[1, { score: 9, total: 10 }], [2, { pct: 55 }]]),
  );

  it("TSV: \\t ustunlar, \\r\\n qatorlar, BOM yo'q, bo'sh baho — bo'sh katak", () => {
    const tsv = gradesTsv(rows, "uz");
    expect(tsv.charCodeAt(0)).not.toBe(0xfeff);
    const lines = tsv.split("\r\n");
    expect(lines).toEqual(["Ism\tBall\tBaho", "Karimova Gulnora\t55%\t3", "Valiyev Ali\t9/10\t5", "Zokirov Zayd\t\t"]);
  });

  it("TSV rus sarlavhasi", () => {
    expect(gradesTsv(rows, "ru").split("\r\n")[0]).toBe("Имя\tБалл\tОценка");
  });

  it("TSV: ismdagi tab va qator uzilishi ustunlarni buzmaydi", () => {
    const tricky = buildRows([pupil(1, "Ali\tX", "Val\niyev")], new Map());
    expect(gradesTsv(tricky).split("\r\n")[1].split("\t")).toHaveLength(3);
  });

  it("TSV: formula bilan boshlangan ism apostrof oladi (jadvalda bajarilmasin)", () => {
    for (const bad of ["=1+1", "+cmd", "-2", "@SUM(A1)", "\t=HYPERLINK(1)"]) {
      const row = buildRows([pupil(1, bad, "")], new Map());
      expect(gradesTsv(row).split("\r\n")[1].split("\t")[0].startsWith("'")).toBe(true);
    }
    const ok = buildRows([pupil(1, "Ali", "Valiyev")], new Map());
    expect(gradesTsv(ok).split("\r\n")[1].startsWith("Valiyev Ali")).toBe(true);
  });

  it("CSV: BOM va «;» ajratuvchi, qo'shtirnoqli matn", () => {
    const csv = gradesCsv(rows, "uz");
    expect(csv.startsWith("﻿")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toBe('"Ism";"Ball";"Baho"');
    expect(lines[2]).toBe('"Valiyev Ali";"9/10";"5"');
    expect(lines[3]).toBe('"Zokirov Zayd";"";""');
  });

  it("CSV: formula bilan boshlanuvchi taxallus himoyalanadi", () => {
    const csv = gradesCsv(buildRows([pupil(1, null, null, "=HYPERLINK(1)")], new Map()), "uz");
    expect(csv).toContain("\"'=HYPERLINK(1)\"");
  });
});

describe("isTransferred / markTransferred", () => {
  it("belgi qo'yiladi, olinadi va kalitlar bir-biriga tegmaydi", () => {
    expect(isTransferred("assignment:1")).toBe(false);
    markTransferred("assignment:1", true);
    markTransferred("topic:5:era:temuriylar", true);
    expect(isTransferred("assignment:1")).toBe(true);
    expect(isTransferred("assignment:2")).toBe(false);
    markTransferred("assignment:1", false);
    expect(isTransferred("assignment:1")).toBe(false);
    expect(isTransferred("topic:5:era:temuriylar")).toBe(true);
  });

  it("buzilgan saqlov bo'sh to'plam sifatida o'qiladi", () => {
    window.localStorage.setItem("tirik-teacher-tekshirildi", "{buzuq");
    expect(isTransferred("assignment:1")).toBe(false);
    markTransferred("assignment:1", true);
    expect(isTransferred("assignment:1")).toBe(true);
  });
});

describe("topicScores", () => {
  it("perPupil bo'lmasa yoki bo'sh bo'lsa — null", () => {
    expect(topicScores({})).toBeNull();
    expect(topicScores({ perPupil: [] })).toBeNull();
    expect(topicScores({ perPupil: null })).toBeNull();
  });

  it("perPupil dan profil → foiz xaritasi", () => {
    const m = topicScores({ perPupil: [{ profileId: 1, bestPct: 80, attempts: 2 }] });
    expect(m?.get(1)).toEqual({ pct: 80 });
  });
});
