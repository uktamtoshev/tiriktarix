import { describe, expect, it } from "vitest";
import { isLastStep, stepsFor, teacherPayload } from "@/lib/register";

/** Ro'yxatdan o'tish yo'llari (B52): o'quvchi 5 qadam, o'qituvchi 2 qadam va qisqa tana. */
describe("stepsFor", () => {
  it("o'quvchi — beshta qadam", () => {
    expect(stepsFor("pupil")).toEqual([1, 2, 3, 4, 5]);
  });

  it("o'qituvchi — ikkita qadam: hisob va ma'lumotlar", () => {
    expect(stepsFor("teacher")).toEqual([1, 2]);
  });
});

describe("isLastStep", () => {
  it("o'qituvchida 2-qadam oxirgi, o'quvchida — 5-qadam", () => {
    expect(isLastStep("teacher", 2)).toBe(true);
    expect(isLastStep("teacher", 1)).toBe(false);
    expect(isLastStep("pupil", 2)).toBe(false);
    expect(isLastStep("pupil", 5)).toBe(true);
  });
});

describe("teacherPayload", () => {
  const form = {
    username: " ustoz_1 ",
    password: "parol123",
    firstName: " Dilnoza ",
    lastName: "Karimova",
    region: "Toshkent shahri",
    district: "Yunusobod",
    school: " 45-maktab ",
  };

  it("teacher:true bor, bola maydonlari yo'q", () => {
    const body = teacherPayload(form) as Record<string, unknown>;
    expect(body.teacher).toBe(true);
    for (const key of ["birthDate", "gender", "archetype", "mascot", "anonymousClientId"]) {
      expect(key in body).toBe(false);
    }
  });

  it("matnlar kesiladi, parol o'zgarmaydi", () => {
    const body = teacherPayload(form);
    expect(body.username).toBe("ustoz_1");
    expect(body.firstName).toBe("Dilnoza");
    expect(body.school).toBe("45-maktab");
    expect(body.password).toBe("parol123");
  });
});
