import { beforeEach, describe, expect, it } from "vitest";
import type { ClassPupil } from "@/lib/api";
import { getClientId, logout, saveSession } from "@/lib/api";
import { adoptSiteSession, AWARD_SKILLS, AWARD_TEXT_MAX, classAverage, csvCell, errorText, getTeacherToken, isIdle, loginCardText, notTeacherMessage, parsePupilLines, previewUsername, pupilsCsv, rankPupils, remainingText, teacherLogout, teacherSignOut } from "@/lib/teacher";

import { assignmentCsv, isGuestSolvable, type AssignmentView, type GridRow } from "@/lib/teacher";
import { assignHref, erasForGrade as kitErasForGrade, eraPlacement, FALLBACK_CURRICULUM, filterErasByGrade, kitLinks, kitQuestionsText, parseAssignPrefill, type KitQuestion } from "@/lib/teacher";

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

  it("saytdan chiqish: hisobning clientId si qolmaydi — mehmon yangi id oladi, kirganda eskisi tiklanadi", () => {
    saveSession("site-jwt", "acct-client", "USER");
    expect(getClientId()).toBe("acct-client");
    logout();
    const guest = getClientId();
    expect(guest).not.toBe("acct-client");
    expect(guest).toMatch(/^[0-9a-f-]{36}$/);
    saveSession("site-jwt", "acct-client", "USER");
    expect(getClientId()).toBe("acct-client");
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
    awardsTotal: 0,
    awardedToday: false,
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

describe("Maqtov plitkalari (B30)", () => {
  it("oltita kod, XP 5 yoki 10, takrorlanmaydi", () => {
    expect(AWARD_SKILLS.map((s) => s.code)).toEqual([
      "BARAKALLA", "FAOL", "DARSDA_SORAYMAN", "YANA_URIN", "TEZ_OSDI", "YORDAMCHI",
    ]);
    for (const s of AWARD_SKILLS) {
      expect([5, 10]).toContain(s.xp);
      expect(s.title.uz.length).toBeGreaterThan(0);
      expect(s.title.ru.length).toBeGreaterThan(0);
      expect(s.emoji.length).toBeGreaterThan(0);
    }
    expect(new Set(AWARD_SKILLS.map((s) => s.emoji)).size).toBe(6);
  });

  it("nomlar serverdagi AwardSkill bilan bir xil", () => {
    const uz = Object.fromEntries(AWARD_SKILLS.map((s) => [s.code, s.title.uz]));
    expect(uz.BARAKALLA).toBe("Barakalla!");
    expect(uz.DARSDA_SORAYMAN).toBe("Darsda javobingni kutaman");
    expect(uz.YANA_URIN).toBe("Yana urinib ko'r");
    expect(AWARD_SKILLS.find((s) => s.code === "TEZ_OSDI")?.title.ru).toBe("Быстро растёшь");
  });

  it("matn chegarasi 300", () => {
    expect(AWARD_TEXT_MAX).toBe(300);
  });

  it("maqtov ko'rsatkichlari bola qatorida bor (fixtura)", () => {
    const p = pupil({ awardsTotal: 3, awardedToday: true });
    expect(p.awardsTotal).toBe(3);
    expect(p.awardedToday).toBe(true);
    expect(isIdle(pupil())).toBe(isIdle(pupil({ awardsTotal: 5 })));
  });
});

describe("notTeacherMessage", () => {
  it("ariza bergan o'qituvchiga arizasi holati aytiladi, oddiy hisobga umumiy matn", () => {
    expect(notTeacherMessage("PENDING", "ru")).toContain("рассматривается");
    expect(notTeacherMessage("PENDING", "uz")).toContain("ko'rib chiqilmoqda");
    expect(notTeacherMessage("REJECTED", "ru")).toContain("отклонена");
    expect(notTeacherMessage("REJECTED", "uz")).toContain("rad etilgan");
    expect(notTeacherMessage(null, "ru")).toContain("не учительский");
    expect(notTeacherMessage(undefined, "uz")).toContain("o'qituvchi emas");
  });
});

describe("teacher applicant flag", () => {
  it("PENDING/REJECTED saqlanadi, TEACHER roli yoki chiqish uni o'chiradi", async () => {
    const api = await import("@/lib/api");
    api.saveSession("tok", "c-1", "USER", "PENDING");
    expect(api.isTeacherApplicant()).toBe(true);
    api.saveSession("tok", "c-1", "TEACHER", "APPROVED");
    expect(api.isTeacherApplicant()).toBe(false);
    api.saveSession("tok", "c-1", "USER", "REJECTED");
    expect(api.isTeacherApplicant()).toBe(true);
    api.logout();
    expect(api.isTeacherApplicant()).toBe(false);
    api.saveSession("tok", "c-1", "USER", null);
    expect(api.isTeacherApplicant()).toBe(false);
    api.logout();
  });
});

describe("errorText", () => {
  it("server xabari o'zbekcha — faqat uz interfeysda ko'rsatiladi, ruscha interfeysda o'z matni", () => {
    const err = new Error("Noma'lum maqtov turi");
    expect(errorText(err, "Не удалось", "uz")).toBe("Noma'lum maqtov turi");
    expect(errorText(err, "Не удалось", "ru")).toBe("Не удалось");
    expect(errorText(new Error(""), "Xato", "uz")).toBe("Xato");
    expect(errorText("nimadir", "Xato", "uz")).toBe("Xato");
  });
});

describe("«Bugungi dars» (B64): sinf bo'yicha davrlar", () => {
  it("erasForGrade sinfni filtrlaydi, takrorsiz va choraklar tartibida", () => {
    expect(kitErasForGrade(FALLBACK_CURRICULUM, 7)).toEqual(["qadimgi", "antik", "arab", "xorazmshohlar", "temuriylar"]);
    expect(kitErasForGrade(FALLBACK_CURRICULUM, 8)).toEqual(["xonliklar", "jadidlar"]);
    expect(kitErasForGrade(FALLBACK_CURRICULUM, 9)).toEqual(["jadidlar", "xx-asr", "mustaqillik"]);
    expect(kitErasForGrade(FALLBACK_CURRICULUM, 5)).toEqual([]);
  });

  it("choraklar aralash kelsa ham tartib chorak bo'yicha", () => {
    const rows = [
      { grade: 7, quarter: 3, eras: ["c"] },
      { grade: 7, quarter: 1, eras: ["a", "b"] },
      { grade: 7, quarter: 2, eras: ["b"] },
    ];
    expect(kitErasForGrade(rows, 7)).toEqual(["a", "b", "c"]);
  });

  it("filterErasByGrade: null — hammasi; sinf — faqat shu sinfning davrlari shu tartibda", () => {
    const eras = [{ code: "temuriylar" }, { code: "arab" }, { code: "jadidlar" }];
    expect(filterErasByGrade(eras, FALLBACK_CURRICULUM, null)).toHaveLength(3);
    expect(filterErasByGrade(eras, FALLBACK_CURRICULUM, 7).map((e) => e.code)).toEqual(["arab", "temuriylar"]);
  });

  it("eraPlacement: birinchi sinf/chorak", () => {
    expect(eraPlacement(FALLBACK_CURRICULUM, "temuriylar")).toEqual({ grade: 7, quarter: 4 });
    expect(eraPlacement(FALLBACK_CURRICULUM, "jadidlar", 9)).toEqual({ grade: 9, quarter: 1 });
    expect(eraPlacement(FALLBACK_CURRICULUM, "yoq")).toBeNull();
  });
});

describe("«Bugungi dars» (B64): havolalar", () => {
  it("o'yin havolasi kind, era va projector=1 ni o'z ichiga oladi", () => {
    const href = kitLinks("temuriylar").games("juftlash");
    expect(href).toContain("kind=juftlash");
    expect(href).toContain("era=temuriylar");
    expect(href).toContain("projector=1");
  });

  it("topshiriq havolasi mavzu va due=7 ni olib yuradi", () => {
    const href = kitLinks("temuriylar").assign(5);
    expect(href).toContain("/oqituvchi/sinf/5");
    expect(href).toContain("scope=era%3Atemuriylar");
    expect(href).toContain("due=7");
    expect(kitLinks("temuriylar").assign()).toBe("/oqituvchi");
  });

  it("hisobotdagi mavzu uchun havola", () => {
    expect(assignHref(3, "hero:amir-temur")).toContain("scope=hero%3Aamir-temur&due=7");
  });

  it("parseAssignPrefill: faqat era/hero/film va to'g'ri muddat", () => {
    expect(parseAssignPrefill("?scope=era%3Atemuriylar&due=7")).toEqual({ scope: "era:temuriylar", days: 7 });
    expect(parseAssignPrefill("?scope=film:3&due=900")).toEqual({ scope: "film:3", days: 7 });
    expect(parseAssignPrefill("?scope=lesson:x:1")).toBeNull();
    expect(parseAssignPrefill("")).toBeNull();
  });

  it("chop, film, ajdod va jang havolalari", () => {
    const l = kitLinks("temuriylar");
    expect(l.print).toContain("/oqituvchi/chop/");
    expect(l.film(9)).toBe("/filmlar?film=9");
    expect(l.hero("amir-temur")).toBe("/qahramonlar/amir-temur");
    expect(l.sinfJangi).toContain("/oqituvchi/jang");
  });

  it("kitLinks.qala (B88): qal'a rejimi va davr mavzusi", () => {
    expect(kitLinks("temuriylar").qala).toBe("/oqituvchi/jang?scope=era%3Atemuriylar&mode=qala");
    expect(kitLinks("temuriylar").sinfJangi).toBe("/oqituvchi/jang?scope=era%3Atemuriylar");
  });
});

describe("O'yin-topshiriq (B90)", () => {
  it("parseAssignPrefill: game: scope'i qabul qilinadi, noto'g'risi — yo'q", () => {
    expect(parseAssignPrefill("?scope=game%3Ajuftlash%3Atemuriylar&due=7")).toEqual({
      scope: "game:juftlash:temuriylar",
      days: 7,
    });
    expect(parseAssignPrefill("?scope=game%3Atezkor%3Aall&due=3")).toEqual({ scope: "game:tezkor:all", days: 3 });
    expect(parseAssignPrefill("?scope=game:bad")).toBeNull();
    expect(parseAssignPrefill("?scope=game%3Anope%3Atemuriylar")).toBeNull();
  });

  it("kitLinks.assignGame: qaysi-davr — barcha davrlar, sinf sahifasiga", () => {
    const href = kitLinks("temuriylar").assignGame("qaysi-davr", 5);
    expect(href).toContain("/oqituvchi/sinf/5");
    expect(href).toContain("scope=game%3Aqaysi-davr%3Aall");
    expect(kitLinks("temuriylar").assignGame("juftlash", 5)).toBe(
      "/oqituvchi/sinf/5?scope=game%3Ajuftlash%3Atemuriylar&due=7#topshiriqlar",
    );
  });

  it("isGuestSolvable: o'yin havola orqali yechilmaydi", () => {
    expect(isGuestSolvable("GAME")).toBe(false);
    expect(isGuestSolvable("QUIZ_ERA")).toBe(true);
  });

  it("assignmentCsv: o'yinda «Ball» ustuni va «12/20», sinovda o'zgarishsiz", () => {
    const view: AssignmentView = {
      id: 1, kind: "GAME", scope: "game:juftlash:temuriylar", titleUz: "O'yin", titleRu: null,
      dueAt: "2026-12-20T18:59:00Z", minScore: null, attempts: null, bonusXp: 20, createdAt: "2026-12-10T10:00:00Z",
      closedAt: null, targets: null, done: 1, doneWithThreshold: 0, notStarted: 0, total: 1, goalPoints: 20,
    };
    const row: GridRow = {
      profileId: 7, displayName: null, firstName: "Ali", lastName: "Valiyev", status: "DONE", bestScorePct: 60,
      attempts: 2, completedAt: null, late: false, points: 12,
    };
    const csv = assignmentCsv({ assignment: view, rows: [row] });
    const [head, line] = csv.replace("\ufeff", "").split("\r\n");
    expect(head.split(";")[3]).toBe('"Ball"');
    expect(line.split(";")[3]).toBe('"12/20"');
    // Maqsadga yetmagan o'yinchi «Bajardi» emas — ekrandagi «12 / 20 ball» bilan bir xil ma'no
    expect(line.split(";")[2]).toBe("\"O'ynamoqda (maqsadga yetmadi)\"");
    const ru = assignmentCsv({ assignment: view, rows: [row] }, "ru").split("\r\n");
    expect(ru[0]).toContain("Очки");
    expect(ru[1]).toContain("Играет (цель не достигнута)");

    const quiz = assignmentCsv({ assignment: { ...view, kind: "QUIZ_ERA", goalPoints: null }, rows: [row] });
    const [qHead, qLine] = quiz.replace("\ufeff", "").split("\r\n");
    expect(qHead.split(";")[3]).toBe('"Eng yaxshi %"');
    expect(qLine.split(";")[3]).toBe("\"60\"");
    expect(qLine.split(";")[2]).toBe('"Bajardi (chegaradan past)"');
  });
});

describe("«Bugungi dars» (B64): savollar matni", () => {
  const q: KitQuestion = {
    id: 1, questionUz: "Savol?", questionRu: "Вопрос?", options: ["a", "b", "c"], optionsRu: ["а", "б", "в"],
    correctIndex: 1, explanationUz: null, explanationRu: null, heroSlug: null, heroNameUz: null, heroNameRu: null,
  };
  it("to'g'ri javob ✓ bilan belgilanadi, til almashadi", () => {
    const uz = kitQuestionsText([q], "uz", "Sarlavha");
    expect(uz).toContain("Sarlavha");
    expect(uz).toContain("1. Savol?");
    expect(uz).toContain("B) b ✓");
    expect(uz).not.toContain("A) a ✓");
    expect(kitQuestionsText([q], "ru")).toContain("B) б ✓");
  });
});

describe("Halol nazorat (B91)", () => {
  it("isGuestSolvable: halol nazorat havola orqali yechilmaydi", () => {
    expect(isGuestSolvable("QUIZ_ERA", true)).toBe(false);
    expect(isGuestSolvable("QUIZ_ERA")).toBe(true);
    expect(isGuestSolvable("QUIZ_HERO", false)).toBe(true);
  });

  it("fetchVariantPool: mavzu kodlangan holda pool manziliga", async () => {
    const { fetchVariantPool } = await import("@/lib/teacher");
    const calls: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = ((url: string) => {
      calls.push(String(url));
      return Promise.resolve(new Response(JSON.stringify({ pool: 34, size: 10, min: 15 }), { status: 200 }));
    }) as typeof fetch;
    try {
      const info = await fetchVariantPool("era:temuriylar");
      expect(info).toEqual({ pool: 34, size: 10, min: 15 });
      expect(calls[0]).toMatch(/\/api\/teacher\/assignments\/pool\?scope=era%3Atemuriylar$/);
    } finally {
      globalThis.fetch = original;
    }
  });
});
