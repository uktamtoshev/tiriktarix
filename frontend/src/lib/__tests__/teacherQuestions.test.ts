import { beforeEach, describe, expect, it } from "vitest";
import {
  addManyToNextLesson, addToNextLesson, clearNextLesson, correctAnswerText, dueInDays, getNextLesson, HARD_WRONG_PCT,
  NEXT_LESSON_KEY, pickedQuestionIds, questionOptions, questionsCsv, QuestionStat,
} from "@/lib/teacher";

/** «Eng qiyin savollar» yordamchilari (B57): CSV, tanlash, «keyingi dars» ro'yxati. */
function stat(over: Partial<QuestionStat> = {}): QuestionStat {
  return {
    questionId: 1,
    questionUz: "Amir Temur qachon tug'ilgan?",
    questionRu: "Когда родился Амир Темур?",
    options: ["1336", "1405", "1370", "1500"],
    optionsRu: ["1336 г.", "1405 г.", "1370 г.", "1500 г."],
    correctIndex: 0,
    factCardId: 12,
    heroSlug: "amir-temur",
    eraCode: null,
    scopeLabel: "Amir Temur",
    scopeLabelRu: "Амир Темур",
    attempts: 7,
    pupils: 6,
    wrongPct: 57,
    distribution: [3, 1, 0, 2, 1],
    hintUsed: 2,
    ...over,
  };
}

describe("questionsCsv", () => {
  it("BOM, «;» ajratuvchi, sarlavha va taqsimot «3/1/0/2/1»", () => {
    const csv = questionsCsv([stat()], "uz");
    expect(csv.startsWith("﻿")).toBe(true);
    const [head, row] = csv.slice(1).split("\r\n");
    expect(head).toBe(
      '"Savol";"Urinishlar";"O\'quvchilar";"Xato %";"To\'g\'ri javob";"A/B/C/D taqsimot";"Maslahat"',
    );
    expect(row).toBe('"Amir Temur qachon tug\'ilgan?";"7";"6";"57";"1336";"3/1/0/2/1";"2"');
  });

  it("qo'shtirnoq ikkilanadi, formula belgisi bilan boshlanuvchi matn apostrof oladi", () => {
    const csv = questionsCsv([stat({ questionUz: '=1+1 "salom"', options: ["+x", "b"], correctIndex: 0 })], "uz");
    const row = csv.split("\r\n")[1];
    expect(row.startsWith('"\'=1+1 ""salom"""')).toBe(true);
    expect(row).toContain('"\'+x"');
  });

  it("ruscha: ruscha sarlavha, savol va to'g'ri javob", () => {
    const csv = questionsCsv([stat()], "ru");
    const [head, row] = csv.slice(1).split("\r\n");
    expect(head.startsWith('"Вопрос";"Попытки"')).toBe(true);
    expect(row.startsWith('"Когда родился Амир Темур?";"7"')).toBe(true);
    expect(row).toContain('"1336 г."');
  });

  it("bo'sh ro'yxat — faqat sarlavha", () => {
    expect(questionsCsv([], "uz").split("\r\n")).toHaveLength(1);
  });
});

describe("matn yordamchilari", () => {
  it("ruscha variantlar soni mos kelmasa — o'zbekcha", () => {
    expect(questionOptions(stat({ optionsRu: ["a"] }), "ru")).toEqual(["1336", "1405", "1370", "1500"]);
    expect(correctAnswerText(stat({ correctIndex: 9 }), "uz")).toBe("—");
  });
});

describe("pickedQuestionIds", () => {
  const list = [stat({ questionId: 1, wrongPct: 90 }), stat({ questionId: 2, wrongPct: HARD_WRONG_PCT }), stat({ questionId: 3, wrongPct: 20 })];

  it("tanlov bo'lsa — faqat tanlanganlar (ro'yxat tartibida)", () => {
    expect(pickedQuestionIds(list, new Set([3, 1]))).toEqual([1, 3]);
  });
  it("tanlov bo'lmasa — xatosi ≥ 40 % hammasi", () => {
    expect(pickedQuestionIds(list, new Set())).toEqual([1, 2]);
  });
  it("ro'yxatda yo'q id e'tiborga olinmaydi", () => {
    expect(pickedQuestionIds(list, [99])).toEqual([1, 2]);
  });
});

describe("«Keyingi darsga qo'shish»", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("id takrorlanmaydi va saqlanadi", () => {
    expect(getNextLesson()).toEqual([]);
    addToNextLesson(5);
    addToNextLesson(5);
    expect(addToNextLesson(7)).toEqual([5, 7]);
    expect(JSON.parse(window.localStorage.getItem(NEXT_LESSON_KEY) ?? "[]")).toEqual([5, 7]);
  });

  it("bir nechta qo'shish aralash takrorlarni tashlaydi; clear tozalaydi", () => {
    addToNextLesson(1);
    expect(addManyToNextLesson([1, 2, 2, 3])).toEqual([1, 2, 3]);
    clearNextLesson();
    expect(getNextLesson()).toEqual([]);
  });

  it("buzilgan qiymat — bo'sh ro'yxat, yiqilmaydi", () => {
    window.localStorage.setItem(NEXT_LESSON_KEY, "{not json");
    expect(getNextLesson()).toEqual([]);
    window.localStorage.setItem(NEXT_LESSON_KEY, JSON.stringify({ a: 1 }));
    expect(getNextLesson()).toEqual([]);
    window.localStorage.setItem(NEXT_LESSON_KEY, JSON.stringify([1, "x", null, 2]));
    expect(getNextLesson()).toEqual([1, 2]);
  });
});

describe("dueInDays", () => {
  it("n kundan keyin, o'sha kun oxirida (23:59)", () => {
    const due = new Date(dueInDays(7, new Date(2026, 10, 6, 10, 0)));
    expect(due.getFullYear()).toBe(2026);
    expect(due.getMonth()).toBe(10);
    expect(due.getDate()).toBe(13);
    expect(due.getHours()).toBe(23);
    expect(due.getMinutes()).toBe(59);
  });
});
