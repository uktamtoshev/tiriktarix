import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FactCard, QuizQuestion } from "@/lib/api";
import {
  clearAllDecks,
  clearDeckSession,
  DECK_LIMIT,
  DECK_SESSION_KEY,
  DeckCard,
  deckQuestion,
  factToDeck,
  loadDeckSession,
  loadQuizDeck,
  pickDeck,
  quizDeckScopesSnapshot,
  quizToDeck,
  saveDeckSession,
  saveQuizDeck,
  subscribeQuizDecks,
} from "../flashcards";

/**
 * Flesh-kartalar yordamchilari: 20 talik chegara, savol zaxirasi,
 * sessiya xotirasi (va uning xatoga chidamliligi), test kolodasi.
 */

function fact(overrides: Partial<FactCard> = {}): FactCard {
  return {
    id: 1,
    heroId: null,
    eraId: null,
    topicUz: "Tug'ilishi",
    questionUz: "Amir Temur qachon tug'ilgan?",
    factUz: "1336-yilda.",
    detailUz: null,
    hasDetail: false,
    source: "Manba",
    topicRu: null,
    questionRu: null,
    factRu: null,
    detailRu: null,
    ...overrides,
  };
}

function card(key: string): DeckCard {
  return { key, subjectUz: null, frontUz: `Savol ${key}`, backUz: `Javob ${key}`, source: null, link: null };
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("pickDeck", () => {
  it("ko'pi bilan 20 ta oladi va kirish massivini o'zgartirmaydi", () => {
    const input = Array.from({ length: 50 }, (_, i) => i);
    const copy = [...input];
    const out = pickDeck(input);
    expect(out).toHaveLength(DECK_LIMIT);
    expect(new Set(out).size).toBe(DECK_LIMIT);
    expect(input).toEqual(copy);
  });

  it("20 tadan kam bo'lsa — hammasini oladi", () => {
    const out = pickDeck([1, 2, 3]);
    expect([...out].sort()).toEqual([1, 2, 3]);
  });

  it("limit parametri ishlaydi", () => {
    expect(pickDeck([1, 2, 3, 4, 5], 2)).toHaveLength(2);
    expect(pickDeck([1, 2, 3], 0)).toEqual([]);
  });
});

describe("deckQuestion", () => {
  it("tayyor savolni oladi (uz va ru)", () => {
    expect(deckQuestion(fact(), "uz")).toBe("Amir Temur qachon tug'ilgan?");
    expect(deckQuestion(fact({ questionRu: "Когда родился Амир Темур?" }), "ru")).toBe(
      "Когда родился Амир Темур?",
    );
  });

  it("savol bo'sh bo'lsa — mavzudan zaxira matn", () => {
    expect(deckQuestion(fact({ questionUz: "  " }), "uz")).toBe("Tug'ilishi haqida nima bilasan?");
    expect(deckQuestion(fact({ questionUz: null, topicRu: "Рождение" }), "ru")).toBe(
      "Что ты знаешь про «Рождение»?",
    );
  });
});

describe("factToDeck", () => {
  it("kartochkani kolodaga aylantiradi", () => {
    const link = { href: "/x", label: "Batafsil", ariaSubject: "x" };
    const d = factToDeck(fact({ id: 7 }), "uz", () => "👑 Amir Temur", () => link);
    expect(d).toEqual({
      key: "fact:7",
      subjectUz: "👑 Amir Temur",
      frontUz: "Amir Temur qachon tug'ilgan?",
      backUz: "1336-yilda.",
      source: "Manba",
      link,
    });
  });
});

describe("quizToDeck", () => {
  const questions: QuizQuestion[] = [
    { id: 1, questionUz: "Savol 1", options: ["a", "b", "c"], questionRu: null, optionsRu: null },
    { id: 2, questionUz: "Savol 2", options: ["x", "y"], questionRu: null, optionsRu: null },
  ];

  it("to'g'ri javob va izohni orqa tomonga qo'yadi", () => {
    const deck = quizToDeck(
      questions,
      [
        { questionId: 1, correctIndex: 2, explanationUz: "Izoh" },
        { questionId: 2, correctIndex: 0, explanationUz: null },
      ],
      "uz",
    );
    expect(deck).toHaveLength(2);
    expect(deck[0]).toMatchObject({ key: "q:1", frontUz: "Savol 1", backUz: "c\n\nIzoh", link: null });
    expect(deck[1].backUz).toBe("x");
  });

  it("noma'lum savol yoki chegaradan tashqari indeks tashlab ketiladi", () => {
    const deck = quizToDeck(
      questions,
      [
        { questionId: 99, correctIndex: 0, explanationUz: null },
        { questionId: 2, correctIndex: 5, explanationUz: null },
      ],
      "uz",
    );
    expect(deck).toEqual([]);
  });
});

describe("deck session", () => {
  it("saqlash → o'qish → tozalash", () => {
    const s = { cards: [card("a"), card("b")], index: 1, known: ["a"], unknown: [] };
    saveDeckSession(s);
    expect(loadDeckSession()).toEqual(s);
    clearDeckSession();
    expect(loadDeckSession()).toBeNull();
  });

  it("buzuq yoki noto'g'ri shakldagi yozuv — null", () => {
    sessionStorage.setItem(DECK_SESSION_KEY, "{not json");
    expect(loadDeckSession()).toBeNull();
    sessionStorage.setItem(
      DECK_SESSION_KEY,
      JSON.stringify({ cards: [card("a")], index: 3, known: [], unknown: [] }),
    );
    expect(loadDeckSession()).toBeNull();
    sessionStorage.setItem(DECK_SESSION_KEY, JSON.stringify({ cards: [], index: 0, known: [], unknown: [] }));
    expect(loadDeckSession()).toBeNull();
  });

  it("sessionStorage xato tashlasa ham yiqilmaydi", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => saveDeckSession({ cards: [card("a")], index: 0, known: [], unknown: [] })).not.toThrow();
    expect(loadDeckSession()).toBeNull();
    expect(() => clearDeckSession()).not.toThrow();
    expect(() => saveQuizDeck("era:x", [card("a")])).not.toThrow();
    expect(loadQuizDeck("era:x")).toEqual([]);
  });
});

describe("quiz deck", () => {
  it("davr bo'yicha saqlanadi va o'qiladi; bo'sh koloda yozuvni o'chiradi", () => {
    expect(loadQuizDeck("era:a")).toEqual([]);
    saveQuizDeck("era:a", [card("q:1")]);
    expect(loadQuizDeck("era:a")).toEqual([card("q:1")]);
    expect(loadQuizDeck("era:b")).toEqual([]);
    saveQuizDeck("era:a", []);
    expect(loadQuizDeck("era:a")).toEqual([]);
  });

  it("scopes snapshot va obunachilar", () => {
    const listener = vi.fn();
    const off = subscribeQuizDecks(listener);
    saveQuizDeck("era:b", [card("q:1")]);
    saveQuizDeck("era:a", [card("q:2")]);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(quizDeckScopesSnapshot()).toBe("era:a|era:b");
    off();
    saveQuizDeck("era:c", [card("q:3")]);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("clearAllDecks (chiqish): sessiya va barcha sinov kolodalarini o'chiradi, boshqa kalitga tegmaydi", () => {
    saveQuizDeck("era:a", [card("q:1")]);
    saveQuizDeck("hero:b", [card("q:2")]);
    saveDeckSession({ cards: [card("a")], index: 0, known: [], unknown: [] });
    sessionStorage.setItem("boshqa", "1");
    const listener = vi.fn();
    const off = subscribeQuizDecks(listener);

    clearAllDecks();
    off();

    expect(loadQuizDeck("era:a")).toEqual([]);
    expect(loadQuizDeck("hero:b")).toEqual([]);
    expect(loadDeckSession()).toBeNull();
    expect(sessionStorage.getItem("boshqa")).toBe("1");
    expect(quizDeckScopesSnapshot()).toBe("");
    expect(listener).toHaveBeenCalled();
  });

  it("buzuq JSON — bo'sh koloda", () => {
    sessionStorage.setItem("tirik-sinov-koloda:era:z", "[1,2");
    expect(loadQuizDeck("era:z")).toEqual([]);
  });
});
