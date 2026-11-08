import { afterEach, describe, expect, it } from "vitest";
import {
  CurriculumRow,
  GRADE_KEY,
  getGrade,
  gradeEraCodes,
  isGradeEra,
  orderErasForGrade,
  setGrade,
} from "../grade";

/** Sinf jadvali (B64 nusxasi): 7 — qadimdan temuriylargacha, 8 — xonliklar/jadidlar. */
const ROWS: CurriculumRow[] = [
  { grade: 7, quarter: 2, eras: ["arab"] },
  { grade: 7, quarter: 1, eras: ["qadimgi", "antik"] },
  { grade: 7, quarter: 3, eras: ["xorazmshohlar"] },
  { grade: 7, quarter: 4, eras: ["temuriylar"] },
  { grade: 8, quarter: 1, eras: ["xonliklar"] },
  { grade: 8, quarter: 2, eras: ["xonliklar"] },
  { grade: 8, quarter: 3, eras: ["jadidlar"] },
];

const ERAS = ["qadimgi", "antik", "arab", "xorazmshohlar", "temuriylar", "xonliklar", "jadidlar", "xx-asr"].map(
  (code) => ({ code }),
);

const codes = (list: { code: string }[]) => list.map((e) => e.code);

afterEach(() => localStorage.clear());

describe("orderErasForGrade", () => {
  it("sinf davrlarini choraklar tartibida birinchi qo'yadi, qolganlari o'z tartibida", () => {
    // Jadvalda choraklar aralash berilgan, tartib chorak raqamidan olinadi
    expect(codes(orderErasForGrade(ERAS, ROWS, 7))).toEqual([
      "qadimgi",
      "antik",
      "arab",
      "xorazmshohlar",
      "temuriylar",
      "xonliklar",
      "jadidlar",
      "xx-asr",
    ]);
    expect(codes(orderErasForGrade(ERAS, ROWS, 8))).toEqual([
      "xonliklar",
      "jadidlar",
      "qadimgi",
      "antik",
      "arab",
      "xorazmshohlar",
      "temuriylar",
      "xx-asr",
    ]);
  });

  it("sinf noma'lum yoki jadvalda yo'q bo'lsa tartib o'zgarmaydi", () => {
    expect(codes(orderErasForGrade(ERAS, ROWS, null))).toEqual(codes(ERAS));
    expect(codes(orderErasForGrade(ERAS, ROWS, 6))).toEqual(codes(ERAS));
    expect(codes(orderErasForGrade(ERAS, [], 7))).toEqual(codes(ERAS));
  });

  it("asl massivga tegmaydi va jadvaldagi, lekin ro'yxatda yo'q davrni e'tiborsiz qoldiradi", () => {
    const before = codes(ERAS);
    const short = ERAS.filter((e) => e.code !== "antik");
    const out = orderErasForGrade(short, ROWS, 7);
    expect(codes(ERAS)).toEqual(before);
    expect(codes(out).slice(0, 2)).toEqual(["qadimgi", "arab"]);
    expect(out).toHaveLength(short.length);
  });
});

describe("gradeEraCodes / isGradeEra", () => {
  it("takrorlarsiz, choraklar tartibida", () => {
    expect(gradeEraCodes(ROWS, 8)).toEqual(["xonliklar", "jadidlar"]);
    expect(gradeEraCodes(ROWS, null)).toEqual([]);
  });

  it("badge uchun: davr shu sinfniki yoki yo'q", () => {
    expect(isGradeEra(ROWS, 8, "jadidlar")).toBe(true);
    expect(isGradeEra(ROWS, 8, "arab")).toBe(false);
    expect(isGradeEra(ROWS, null, "arab")).toBe(false);
  });
});

describe("getGrade / setGrade", () => {
  it("saqlanadi va qaytib o'qiladi", () => {
    expect(getGrade()).toBeNull();
    setGrade(7);
    expect(getGrade()).toBe(7);
    expect(localStorage.getItem(GRADE_KEY)).toBe("7");
  });

  it("null («Boshqa») saqlanganni o'chiradi", () => {
    setGrade(8);
    setGrade(null);
    expect(getGrade()).toBeNull();
  });

  it("buzuq qiymat — null", () => {
    for (const bad of ["abc", "", "7.5", "0", "12", "-3"]) {
      localStorage.setItem(GRADE_KEY, bad);
      expect(getGrade()).toBeNull();
    }
  });

  it("localStorage yopiq bo'lsa istisno chiqarmaydi", () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error("blocked");
    };
    try {
      expect(getGrade()).toBeNull();
    } finally {
      Storage.prototype.getItem = original;
    }
  });
});
