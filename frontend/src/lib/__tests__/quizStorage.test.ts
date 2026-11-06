import { beforeEach, describe, expect, it } from "vitest";
import type { QuizQuestion } from "@/lib/api";
import {
  clearAllQuizzes,
  clearQuiz,
  listSavedQuizzes,
  loadQuiz,
  matchesQuestions,
  QUIZ_TTL_MS,
  quizKey,
  saveQuiz,
  SavedQuiz,
} from "../quizStorage";

/**
 * Sinov holatini saqlash: kalit shakli, saqlash→o'qish, 2 soatlik muddat,
 * buzuq JSON va savollar mosligi.
 */
function question(id: number): QuizQuestion {
  return { id, questionUz: `Savol ${id}`, options: ["a", "b", "c"], questionRu: null, optionsRu: null };
}

const CID = "cid-A";

function sample(overrides: Partial<SavedQuiz> = {}): SavedQuiz {
  return {
    clientId: CID,
    scope: "era:temuriylar",
    difficulty: "MEDIUM",
    questions: [question(1), question(2)],
    chosen: [2, null],
    order: [
      [2, 0, 1],
      [0, 1, 2],
    ],
    current: 1,
    secondsLeft: 90,
    savedAt: 1_000_000,
    ...overrides,
  };
}

describe("quizStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("quizKey: tirik-quiz:<clientId>:<scope>:<qiyinlik>", () => {
    expect(quizKey("era:temuriylar", "HARD", "u1")).toBe("tirik-quiz:u1:era:temuriylar:HARD");
    expect(quizKey("hero:amir-temur", "EASY", "u2")).toBe("tirik-quiz:u2:hero:amir-temur:EASY");
  });

  it("saveQuiz → loadQuiz: yozuv aynan qaytadi", () => {
    const saved = sample();
    saveQuiz(saved);
    expect(loadQuiz(quizKey(saved.scope, saved.difficulty, saved.clientId), CID, saved.savedAt + 1000)).toEqual(saved);
  });

  it("2 soatdan eski yozuv — null va o'chiriladi", () => {
    const saved = sample();
    const key = quizKey(saved.scope, saved.difficulty, saved.clientId);
    saveQuiz(saved);
    expect(loadQuiz(key, CID, saved.savedAt + QUIZ_TTL_MS)).not.toBeNull();
    expect(loadQuiz(key, CID, saved.savedAt + QUIZ_TTL_MS + 1)).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("buzuq JSON yoki noto'g'ri tuzilma — null, xato otilmaydi", () => {
    localStorage.setItem("tirik-quiz:a:EASY", "{buzuq");
    localStorage.setItem("tirik-quiz:b:EASY", JSON.stringify({ scope: "b" }));
    expect(loadQuiz("tirik-quiz:a:EASY", CID)).toBeNull();
    expect(loadQuiz("tirik-quiz:b:EASY", CID)).toBeNull();
    expect(loadQuiz("tirik-quiz:yoq:EASY", CID)).toBeNull();
  });

  it("clearQuiz yozuvni o'chiradi", () => {
    const saved = sample();
    const key = quizKey(saved.scope, saved.difficulty, saved.clientId);
    saveQuiz(saved);
    clearQuiz(key);
    expect(loadQuiz(key, CID, saved.savedAt)).toBeNull();
  });

  it("matchesQuestions: bir xil id lar bir xil tartibda — true, boshqa to'plam yoki tartib — false", () => {
    const saved = sample();
    expect(matchesQuestions(saved, [question(1), question(2)])).toBe(true);
    expect(matchesQuestions(saved, [question(2), question(1)])).toBe(false);
    expect(matchesQuestions(saved, [question(1), question(3)])).toBe(false);
    expect(matchesQuestions(saved, [question(1)])).toBe(false);
  });

  it("listSavedQuizzes: faqat tirik-quiz: kalitlari, yangisi birinchi", () => {
    const a = sample({ scope: "era:a", savedAt: 1000 });
    const b = sample({ scope: "era:b", difficulty: "EASY", savedAt: 2000 });
    saveQuiz(a);
    saveQuiz(b);
    localStorage.setItem("tirik-last", JSON.stringify({ kind: "quiz" }));
    localStorage.setItem("boshqa-kalit", "x");
    const list = listSavedQuizzes(CID, 3000);
    expect(list.map((q) => q.scope)).toEqual(["era:b", "era:a"]);
  });

  it("boshqa clientId ning yozuvi: loadQuiz null, listSavedQuizzes ko'rsatmaydi", () => {
    const mine = sample({ scope: "era:a", savedAt: 1000 });
    const theirs = sample({ clientId: "cid-B", scope: "era:b", savedAt: 2000 });
    saveQuiz(mine);
    saveQuiz(theirs);
    expect(loadQuiz(quizKey("era:b", "MEDIUM", "cid-B"), CID, 3000)).toBeNull();
    expect(loadQuiz(quizKey("era:b", "MEDIUM", "cid-B"), "cid-B", 3000)).toEqual(theirs);
    expect(listSavedQuizzes(CID, 3000).map((q) => q.scope)).toEqual(["era:a"]);
    expect(listSavedQuizzes("cid-B", 3000).map((q) => q.scope)).toEqual(["era:b"]);
  });

  it("clearAllQuizzes: barcha tirik-quiz: kalitlarini o'chiradi, boshqalariga tegmaydi", () => {
    saveQuiz(sample({ scope: "era:a" }));
    saveQuiz(sample({ clientId: "cid-B", scope: "era:b" }));
    localStorage.setItem("boshqa-kalit", "x");
    clearAllQuizzes();
    expect(listSavedQuizzes(CID, 2000)).toEqual([]);
    expect(listSavedQuizzes("cid-B", 2000)).toEqual([]);
    expect(localStorage.getItem("boshqa-kalit")).toBe("x");
  });
});
