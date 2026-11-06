import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import QuizRunner from "../QuizRunner";
import { Lang, useLang } from "@/lib/lang";
import { quizKey, saveQuiz } from "@/lib/quizStorage";
import type { QuizQuestion, SubmitResult } from "@/lib/api";

/**
 * Test o'tkazuvchisi: «Yakunlash» da javobsiz savollar ogohlantirishi,
 * F5 dan keyin holatni tiklash va yuborilgach saqlangan yozuvni o'chirish.
 */
const apiMock = vi.fn();
vi.mock("@/lib/api", () => ({
  api: (...args: unknown[]) => apiMock(...args),
  getClientId: () => "bola-1",
  tellMascot: vi.fn(),
}));
vi.mock("canvas-confetti", () => ({ default: vi.fn() }));

function question(id: number): QuizQuestion {
  return {
    id,
    questionUz: `Savol ${id}`,
    options: [`A${id}`, `B${id}`],
    questionRu: null,
    optionsRu: null,
  };
}

const QUESTIONS = [question(1), question(2)];

const RESULT: SubmitResult = {
  score: 1,
  total: 2,
  xpEarned: 0,
  firstAttempt: false,
  streakDays: 0,
  newlyUnlocked: [],
  reviews: [
    { questionId: 1, correct: true, chosenIndex: 0, correctIndex: 0, explanationUz: "", explanationRu: null },
    { questionId: 2, correct: false, chosenIndex: -1, correctIndex: 1, explanationUz: "", explanationRu: null },
  ],
} as unknown as SubmitResult;

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

/** Birinchi savolga javob beradi — variantlar aralash, shuning uchun matn bo'yicha. */
function answerFirst() {
  fireEvent.click(screen.getByText("A1"));
}

describe("QuizRunner", () => {
  beforeEach(() => {
    localStorage.clear();
    apiMock.mockReset();
    apiMock.mockResolvedValue(RESULT);
    switchLang("uz");
  });

  it("javobsiz savol bor: «Yakunlash» ogohlantirish chiqaradi, serverga yubormaydi", () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    // 2-savolga javob bermasdan «Yakunlash» — faqat bitta javob bor
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    expect(screen.getByText("1 ta savolga javob berilmagan. Baribir yakunlaymi?")).toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("«Ha, yakunlash» — yuboriladi, javobsiz savol uchun chosenIndex -1; yozuv o'chadi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="EASY" />);
    answerFirst();
    const key = quizKey("era:temuriylar", "EASY", "bola-1");
    // Javobdan so'ng holat saqlanadi
    await waitFor(() => expect(localStorage.getItem(key)).not.toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    fireEvent.click(screen.getByRole("button", { name: "Ha, yakunlash" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalledTimes(1));
    const [path, init] = apiMock.mock.calls[0] as [string, { body: string }];
    expect(path).toBe("/api/quiz/submit");
    const body = JSON.parse(init.body);
    expect(body.answers).toEqual([
      { questionId: 1, chosenIndex: 0 },
      { questionId: 2, chosenIndex: -1 },
    ]);
    await waitFor(() => expect(localStorage.getItem(key)).toBeNull());
  });

  it("«Savollarga qaytish» — birinchi javobsiz savolga o'tadi, ogohlantirish yopiladi", () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    fireEvent.click(screen.getByRole("button", { name: "Savollarga qaytish" }));
    expect(screen.queryByText(/javob berilmagan/)).not.toBeInTheDocument();
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("saqlangan yozuv bor: joriy savol va javoblar tiklanadi", () => {
    saveQuiz({
      clientId: "bola-1",
      scope: "era:temuriylar",
      difficulty: "EASY",
      questions: QUESTIONS,
      chosen: [1, null],
      order: [
        [0, 1],
        [0, 1],
      ],
      current: 1,
      secondsLeft: null,
      savedAt: Date.now(),
    });
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="EASY" />);
    // 2-savol ochiq, 1-savolga javob berilgan: «Yakunlash» faol, lekin ogohlantiradi
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    expect(screen.getByText("1 ta savolga javob berilmagan. Baribir yakunlaymi?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Savollarga qaytish" }));
    fireEvent.click(screen.getByRole("button", { name: "← Oldingi" }));
    // 1-savolning B varianti (asl indeks 1) tanlangan
    expect(screen.getByText("B1").closest("button")?.className).toContain("border-zar/70");
  });

  it("boshqa savollar to'plami — saqlangan yozuv e'tiborga olinmaydi", () => {
    saveQuiz({
      clientId: "bola-1",
      scope: "era:temuriylar",
      difficulty: "EASY",
      questions: [question(8), question(9)],
      chosen: [0, 0],
      order: [
        [0, 1],
        [0, 1],
      ],
      current: 1,
      secondsLeft: null,
      savedAt: Date.now(),
    });
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="EASY" />);
    expect(screen.getByText("Savol 1")).toBeInTheDocument();
  });

  it("boshqa bolaning (clientId) saqlangan yozuvi tiklanmaydi", () => {
    saveQuiz({
      clientId: "bola-2",
      scope: "era:temuriylar",
      difficulty: "EASY",
      questions: QUESTIONS,
      chosen: [1, 1],
      order: [
        [0, 1],
        [0, 1],
      ],
      current: 1,
      secondsLeft: null,
      savedAt: Date.now(),
    });
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="EASY" />);
    expect(screen.getByText("Savol 1")).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
  });

  it("tarmoq xatosi: xabar va «Qayta yuborish» chiqadi, qayta bosilsa natija keladi", async () => {
    apiMock.mockRejectedValueOnce(new Error("tarmoq"));
    render(<QuizRunner questions={[question(1)]} scope="era:temuriylar" difficulty="EASY" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Javoblarni yuborib bo'lmadi");
    expect(apiMock).toHaveBeenCalledTimes(1);

    apiMock.mockResolvedValueOnce(RESULT);
    fireEvent.click(screen.getByRole("button", { name: "Qayta yuborish" }));
    await waitFor(() => expect(apiMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Sinov yakuni")).toBeInTheDocument();
  });

  it("kunlik topishmoq (riddle) localStorage ga tirik-quiz:* yozmaydi", async () => {
    render(<QuizRunner questions={[question(1)]} scope="riddle" />);
    answerFirst();
    await act(async () => {});
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("tirik-quiz:"));
    expect(keys).toEqual([]);
  });
});
