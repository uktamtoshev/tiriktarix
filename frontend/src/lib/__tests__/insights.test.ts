import { beforeEach, describe, expect, it } from "vitest";
import { buildInsights, fmtTime, readVisit, sinceLastVisit, VISIT_KEY, visitMarkFor, writeVisit } from "@/lib/insights";
import type { AssignmentSummary, ClassSummary, TeacherOverview } from "@/lib/teacher";

/**
 * «Diqqat talab» (B55): ustuvorlik, 5 ta chegarasi, har bir qoidaning shartlari
 * va «o'tgan tashrifdan» metkasi.
 */
const NOW = new Date(2026, 10, 6, 12, 0);
const inHours = (h: number) => new Date(NOW.getTime() + h * 3_600_000).toISOString();

const cls = (over: Partial<ClassSummary> = {}): ClassSummary => ({
  id: 1, code: "ABC123", nameUz: "7-A", schoolUz: null, pupils: 10, activeWeek: 10,
  quizzesWeek: 0, chatsWeek: 0, xpWeek: 0, avgScorePct: 70, ...over,
});

const overview = (over: Partial<TeacherOverview> = {}): TeacherOverview => ({
  classes: 1, pupils: 10, activeWeek: 10, idleWeek: 0, quizzesWeek: 0, chatsWeek: 0, xpWeek: 0, avgScorePct: 70,
  quizzesTotal: 100, chatsTotal: 50, perClass: [cls()], weeks: [], topics: [], topWeek: [], topAll: [], heroes: [],
  ...over,
});

const asg = (over: Partial<AssignmentSummary> = {}): AssignmentSummary => ({
  id: 5, classroomId: 1, titleUz: "Temuriylar testi", titleRu: "Тест по Тимуридам", dueAt: inHours(10), done: 18, total: 33, ...over,
});

describe("buildInsights", () => {
  it("hamma joyida — bo'sh ro'yxat", () => {
    expect(buildInsights(overview(), [], NOW)).toEqual([]);
  });

  it("muddati o'tgan topshiriq: «bajarmadi», sinf sahifasidagi topshiriqlar bo'limiga havola", () => {
    const [i] = buildInsights(overview(), [asg({ dueAt: inHours(-3), done: 30, total: 33 })], NOW);
    expect(i.kind).toBe("overdue");
    expect(i.tone).toBe("warn");
    expect(i.textUz).toBe("Temuriylar testi: 3 o'quvchi bajarmadi");
    expect(i.textRu).toContain("не выполнили 3 ученика");
    expect(i.href).toBe("/oqituvchi/sinf/1#topshiriqlar");
  });

  it("hamma bajargan muddati o'tgan topshiriq qator bermaydi", () => {
    expect(buildInsights(overview(), [asg({ dueAt: inHours(-3), done: 33, total: 33 })], NOW)).toEqual([]);
  });

  it("24 soat ichida tugaydi: done/total; 24 soatdan keyin — yo'q", () => {
    const soon = buildInsights(overview(), [asg()], NOW);
    expect(soon).toHaveLength(1);
    expect(soon[0].kind).toBe("due");
    // soat 22:00 — hali bugun
    expect(soon[0].textUz).toBe("Topshiriq muddati bugun: 18/33 — Temuriylar testi");
    expect(soon[0].textRu).toBe("Срок задания сегодня: 18/33 — Тест по Тимуридам");
    // ertangi 08:00 — «ertaga»
    const [tomorrow] = buildInsights(overview(), [asg({ dueAt: inHours(20) })], NOW);
    expect(tomorrow.textUz).toBe("Topshiriq muddati ertaga: 18/33 — Temuriylar testi");
    expect(tomorrow.textRu).toBe("Срок задания завтра: 18/33 — Тест по Тимуридам");
    expect(buildInsights(overview(), [asg({ dueAt: inHours(30) })], NOW)).toEqual([]);
  });

  it("ruscha sarlavha yo'q bo'lsa — o'zbekcha", () => {
    const [i] = buildInsights(overview(), [asg({ titleRu: null })], NOW);
    expect(i.textRu).toContain("Temuriylar testi");
  });

  it("kirmaganlar: eng ko'p kirmaganlar bor sinf, #oquvchilar langari", () => {
    const o = overview({
      idleWeek: 8,
      perClass: [cls({ id: 1, pupils: 10, activeWeek: 8 }), cls({ id: 2, nameUz: "7-B", pupils: 20, activeWeek: 13 })],
    });
    const [i] = buildInsights(o, [], NOW);
    expect(i.kind).toBe("idle");
    expect(i.textUz).toBe("7 o'quvchi 7 kun kirmadi (7-B)");
    expect(i.textRu).toBe("7 учеников не заходили 7 дней (7-B)");
    expect(i.href).toBe("/oqituvchi/sinf/2#oquvchilar");
    expect(i.tone).toBe("warn"); // 7 >= 20/3
  });

  it("kirmaganlar kam bo'lsa — info; idleWeek=0 bo'lsa qator yo'q", () => {
    const o = overview({ idleWeek: 1, perClass: [cls({ pupils: 30, activeWeek: 29 })] });
    expect(buildInsights(o, [], NOW)[0].tone).toBe("info");
    expect(buildInsights(overview({ idleWeek: 0, perClass: [cls({ pupils: 30, activeWeek: 29 })] }), [], NOW)).toEqual([]);
  });

  it("zaif mavzu faqat avg<60 va urinish>=3 bo'lganda", () => {
    const topic = { scope: "era:x", label: "Xonliklar", labelRu: "Ханства", attempts: 5, pupils: 4, avgScorePct: 42 };
    const [i] = buildInsights(overview({ topics: [topic] }), [], NOW);
    expect(i.kind).toBe("topic");
    expect(i.textUz).toBe("Eng qiyin mavzu: Xonliklar — 42%");
    expect(i.textRu).toBe("Самая трудная тема: Ханства — 42%");
    expect(i.href).toBe("/oqituvchi/statistika#mavzular");
    expect(buildInsights(overview({ topics: [{ ...topic, attempts: 2 }] }), [], NOW)).toEqual([]);
    expect(buildInsights(overview({ topics: [{ ...topic, avgScorePct: 60 }] }), [], NOW)).toEqual([]);
  });

  it("urinishi kam birinchi mavzu keyingisini to'smaydi", () => {
    const topics = [
      { scope: "a", label: "A", attempts: 1, pupils: 1, avgScorePct: 10 },
      { scope: "b", label: "B", attempts: 6, pupils: 3, avgScorePct: 50 },
    ];
    expect(buildInsights(overview({ topics }), [], NOW)[0].textUz).toContain("B — 50%");
  });

  it("maqsad: avg>=80 va hamma faol", () => {
    const [i] = buildInsights(overview({ perClass: [cls({ avgScorePct: 85 })] }), [], NOW);
    expect(i.kind).toBe("goal");
    expect(i.tone).toBe("ok");
    expect(i.textUz).toBe("7-A sinf maqsadiga yetdi: 85% va hamma faol");
    expect(i.href).toBe("/oqituvchi/sinf/1");
    expect(buildInsights(overview({ perClass: [cls({ avgScorePct: 85, activeWeek: 9 })] }), [], NOW)).toEqual([]);
    expect(buildInsights(overview({ perClass: [cls({ avgScorePct: 79 })] }), [], NOW)).toEqual([]);
    expect(buildInsights(overview({ perClass: [cls({ avgScorePct: 90, pupils: 0, activeWeek: 0 })] }), [], NOW)).toEqual([]);
  });

  it("ustuvorlik: muddati o'tgan → ertaga → kirmagan → mavzu → maqsad; ko'pi bilan 5 ta", () => {
    const o = overview({
      idleWeek: 3,
      topics: [{ scope: "a", label: "A", attempts: 9, pupils: 3, avgScorePct: 30 }],
      perClass: [cls({ id: 1, pupils: 10, activeWeek: 7, avgScorePct: 90 }), cls({ id: 2, nameUz: "7-B", avgScorePct: 95 })],
    });
    const list = buildInsights(o, [asg({ id: 1, dueAt: inHours(-1) }), asg({ id: 2, dueAt: inHours(5) })], NOW);
    expect(list.map((x) => x.kind)).toEqual(["overdue", "due", "idle", "topic", "goal"]);
    expect(list).toHaveLength(5);

    const many = Array.from({ length: 8 }, (_, k) => asg({ id: k, dueAt: inHours(-1 - k) }));
    const capped = buildInsights(o, many, NOW);
    expect(capped).toHaveLength(5);
    expect(capped.every((x) => x.kind === "overdue")).toBe(true);
  });
});

describe("sinceLastVisit", () => {
  const prev = { at: inHours(-5), quizzesTotal: 90, chatsTotal: 40, activeWeek: 12 };

  it("metka yo'q yoki 1 soatdan yangi — null", () => {
    expect(sinceLastVisit(null, overview(), NOW)).toBeNull();
    expect(sinceLastVisit({ ...prev, at: inHours(-0.5) }, overview(), NOW)).toBeNull();
  });

  it("farqni hisoblaydi; to'xtaganlar manfiy bo'lmaydi", () => {
    expect(sinceLastVisit(prev, overview({ activeWeek: 10 }), NOW)).toEqual({ quizzes: 10, chats: 10, stopped: 2, at: prev.at });
    expect(sinceLastVisit(prev, overview({ activeWeek: 20 }), NOW)?.stopped).toBe(0);
    expect(sinceLastVisit(prev, overview({ quizzesTotal: 10 }), NOW)?.quizzes).toBe(0);
  });

  it("yaroqsiz sana — null", () => {
    expect(sinceLastVisit({ ...prev, at: "yo'q" }, overview(), NOW)).toBeNull();
  });
});

describe("readVisit / writeVisit", () => {
  beforeEach(() => window.localStorage.clear());

  it("yozilgan metkani qaytaradi", () => {
    const mark = visitMarkFor(overview(), NOW);
    writeVisit(mark);
    expect(readVisit()).toEqual(mark);
  });

  it("axlat, noto'g'ri tur va manfiy son — null", () => {
    expect(readVisit()).toBeNull();
    for (const raw of ["{not json", "null", "42", "[]", JSON.stringify({ at: "x", quizzesTotal: 1, chatsTotal: 1, activeWeek: 1 }),
      JSON.stringify({ at: NOW.toISOString(), quizzesTotal: "1", chatsTotal: 1, activeWeek: 1 }),
      JSON.stringify({ at: NOW.toISOString(), quizzesTotal: -1, chatsTotal: 1, activeWeek: 1 })]) {
      window.localStorage.setItem(VISIT_KEY, raw);
      expect(readVisit()).toBeNull();
    }
  });
});

describe("fmtTime", () => {
  it("ikki xonali soat va daqiqa", () => {
    expect(fmtTime(new Date(2026, 10, 6, 9, 5))).toBe("09:05");
    expect(fmtTime(new Date(2026, 10, 6, 14, 5), "ru")).toBe("14:05");
  });
});
