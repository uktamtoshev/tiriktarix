import { beforeEach, describe, expect, it } from "vitest";
import type { ClassPupil } from "@/lib/api";
import { logout, saveSession } from "@/lib/api";
import { adoptSiteSession, classAverage, csvCell, getTeacherToken, isIdle, loginCardText, parsePupilLines, previewUsername, pupilsCsv, rankPupils, remainingText, teacherLogout, teacherSignOut } from "@/lib/teacher";

const TEACHER_TOKEN_KEY = "tirik-tarix-teacher-token";

/**
 * Sayt sessiyasini panelga qarz olish (B51). getToken/getRole jsdom
 * localStorage dan o'qiydi — mock kerak emas, saveSession orqali to'ldiriladi.
 */
describe("adoptSiteSession", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("sayt tokeni bo'lmasa — false, panel tokeni yozilmaydi", () => {
    expect(adoptSiteSession()).toBe(false);
    expect(getTeacherToken()).toBeNull();
  });

  it("USER rolida — false: bola paneliga yo'l yo'q", () => {
    saveSession("site-jwt", "c1", "USER");
    expect(adoptSiteSession()).toBe(false);
    expect(getTeacherToken()).toBeNull();
  });

  it("TEACHER rolida — true va panel tokeni sayt tokeniga teng", () => {
    saveSession("site-jwt", "c1", "TEACHER");
    expect(adoptSiteSession()).toBe(true);
    expect(window.localStorage.getItem(TEACHER_TOKEN_KEY)).toBe("site-jwt");
  });

  it("ADMIN rolida ham qarz olinadi", () => {
    saveSession("admin-jwt", "c1", "ADMIN");
    expect(adoptSiteSession()).toBe(true);
    expect(getTeacherToken()).toBe("admin-jwt");
  });

  it("panel tokeni allaqachon bor — false, qiymat ustidan yozilmaydi", () => {
    window.localStorage.setItem(TEACHER_TOKEN_KEY, "own-jwt");
    saveSession("site-jwt", "c1", "TEACHER");
    expect(adoptSiteSession()).toBe(false);
    expect(getTeacherToken()).toBe("own-jwt");
  });

  it("paneldan chiqish sayt sessiyasiga tegmaydi", () => {
    saveSession("site-jwt", "c1", "TEACHER");
    adoptSiteSession();
    teacherLogout();
    expect(getTeacherToken()).toBeNull();
    expect(window.localStorage.getItem("tirik-tarix-token")).toBe("site-jwt");
  });

  it("teacherSignOut: qarz olingan token — sayt sessiyasi ham yopiladi, qayta qarz olinmaydi", () => {
    saveSession("site-jwt", "c1", "TEACHER");
    adoptSiteSession();
    teacherSignOut();
    expect(getTeacherToken()).toBeNull();
    expect(window.localStorage.getItem("tirik-tarix-token")).toBeNull();
    // /oqituvchi/kirish ochilganda adoptSiteSession hech narsa topolmaydi
    expect(adoptSiteSession()).toBe(false);
  });

  it("teacherSignOut: alohida kirilgan panel tokeni — saytdagi sessiyaga tegilmaydi", () => {
    window.localStorage.setItem(TEACHER_TOKEN_KEY, "own-jwt");
    saveSession("site-jwt", "c1", "TEACHER");
    teacherSignOut();
    expect(getTeacherToken()).toBeNull();
    expect(window.localStorage.getItem("tirik-tarix-token")).toBe("site-jwt");
  });

  it("saytdan chiqish (logout): qarz olingan panel tokeni va tugallanmagan sinovlar o'chadi", () => {
    saveSession("site-jwt", "c1", "TEACHER");
    adoptSiteSession();
    window.localStorage.setItem("tirik-tarix-teacher-name", "Aziza");
    window.localStorage.setItem("tirik-quiz:c1:era:a:EASY", "{}");
    logout();
    expect(getTeacherToken()).toBeNull();
    expect(window.localStorage.getItem("tirik-tarix-teacher-name")).toBeNull();
    expect(window.localStorage.getItem("tirik-quiz:c1:era:a:EASY")).toBeNull();
    expect(window.localStorage.getItem("tirik-tarix-token")).toBeNull();
  });

  it("saytdan chiqish: ajdod suhbati va saqlangan sinf kodi ham o'chadi (umumiy kompyuter)", () => {
    saveSession("site-jwt", "c1", "USER");
    window.sessionStorage.setItem("tirik-suhbat:amir-temur", "{}");
    window.sessionStorage.setItem("tirik-tarix-sinf-taklif", "K7M3PX");
    logout();
    expect(window.sessionStorage.getItem("tirik-suhbat:amir-temur")).toBeNull();
    expect(window.sessionStorage.getItem("tirik-tarix-sinf-taklif")).toBeNull();
  });

  it("saytdan chiqish: alohida panel sessiyasi (boshqa token) saqlanadi", () => {
    window.localStorage.setItem(TEACHER_TOKEN_KEY, "own-jwt");
    saveSession("site-jwt", "c1", "USER");
    logout();
    expect(getTeacherToken()).toBe("own-jwt");
  });
});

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

/** O'quvchilar ro'yxatini tahlil qilish (B53). */
describe("parsePupilLines", () => {
  it("bo'sh joy, vergul va nuqta-vergul ajratuvchi — hammasi ok", () => {
    const { ok, bad } = parsePupilLines("Ali Valiyev\nAli, Valiyev\nAli;Valiyev\nAli ; Valiyev");
    expect(bad).toEqual([]);
    expect(ok).toHaveLength(4);
    ok.forEach((p, i) => expect(p).toEqual({ firstName: "Ali", lastName: "Valiyev", line: i + 1 }));
  });

  it("bo'sh qatorlar o'tkazib yuboriladi, qator raqami asl matndagidek", () => {
    const { ok, bad } = parsePupilLines("\n  \nAli Valiyev\n\nMadina\n");
    expect(ok).toHaveLength(1);
    expect(ok[0].line).toBe(3);
    expect(bad).toEqual([{ line: 5, text: "Madina" }]);
  });

  it("bir so'zli qator bad ga tushadi", () => {
    const { ok, bad } = parsePupilLines("Ali Valiyev\nSardor\nMadina Karimova");
    expect(ok.map((p) => p.firstName)).toEqual(["Ali", "Madina"]);
    expect(bad).toEqual([{ line: 2, text: "Sardor" }]);
  });

  it("uch so'zli ism: birinchi so'z — ism, qolgani — familiya", () => {
    const { ok } = parsePupilLines("Ali Valiyev Karimovich");
    expect(ok).toEqual([{ firstName: "Ali", lastName: "Valiyev Karimovich", line: 1 }]);
  });

  it("boshidagi raqamlash va Windows qator oxiri tashlanadi", () => {
    const { ok } = parsePupilLines("1. Ali Valiyev\r\n2) Madina Karimova\r\n");
    expect(ok).toEqual([
      { firstName: "Ali", lastName: "Valiyev", line: 1 },
      { firstName: "Madina", lastName: "Karimova", line: 2 },
    ]);
  });

  it("bo'sh matn — hech narsa", () => {
    expect(parsePupilLines("")).toEqual({ ok: [], bad: [] });
  });
});

describe("previewUsername va loginCardText", () => {
  it("lotin va kirill ismdan login", () => {
    expect(previewUsername("Ali", "Valiyev")).toBe("ali_valiyev");
    expect(previewUsername("Ғозал", "Ўринова")).toBe("gozal_orinova");
    expect(previewUsername("Muhammadrasulxon", "Abdurahmonov").length).toBe(20);
  });

  it("nusxa matnida login, parol va sinf kodi bor", () => {
    const text = loginCardText(
      { profileId: 1, firstName: "Ali", lastName: "Valiyev", username: "ali_valiyev", password: "kamotu" },
      "K7M3PX",
      "ru",
    );
    expect(text).toContain("Логин: ali_valiyev");
    expect(text).toContain("Пароль: kamotu");
    expect(text).toContain("Код класса: K7M3PX");
    expect(text).toContain("tiriktarix.uz");
  });
});

describe("remainingText", () => {
  it("faqat o'tkazib yuborilgan va yaroqsiz qatorlar qoladi, bo'sh qatorlar tushadi", () => {
    const text = "Ali Valiyev\n\nSardor\nMadina Karimova\nAli Valiyev";
    // 5-qator takror deb o'tkazib yuborilgan, 3-qator yaroqsiz (bir so'z)
    expect(remainingText(text, [5], [3])).toBe("Sardor\nAli Valiyev");
  });

  it("hammasi yaratilgan bo'lsa — bo'sh matn", () => {
    expect(remainingText("Ali Valiyev\nMadina Karimova", [], [])).toBe("");
  });
});

describe("csvCell: formula in'ektsiyasidan himoya", () => {
  it("=, +, -, @ bilan boshlangan matn oldiga apostrof oladi", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(csvCell("@SUM(1)")).toBe("\"'@SUM(1)\"");
    expect(csvCell("+1")).toBe("\"'+1\"");
    expect(csvCell("-2")).toBe("\"'-2\"");
    expect(csvCell("\tx")).toBe("\"'\tx\"");
  });
  it("oddiy matn va raqamlarga tegmaydi", () => {
    expect(csvCell("Ali")).toBe('"Ali"');
    expect(csvCell(-5)).toBe('"-5"');
    expect(csvCell(null)).toBe('""');
    expect(csvCell('a"b')).toBe('"a""b"');
  });
});
