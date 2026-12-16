import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import QuizRunner from "../QuizRunner";
import { useLang } from "@/lib/lang";
import type { QuizQuestion, SubmitResult } from "@/lib/api";

/**
 * Kirishsiz havola (B77): `/v/[code]` sahifasi QuizRunner ga o'z yuboruvchisini beradi
 * (`submitter`). Yuboruvchi berilganda /api/quiz/submit ga umuman murojaat bo'lmaydi,
 * javobsiz savol uchun chosenIndex -1 ketadi va natija chiziladi.
 */
const apiMock = vi.fn();
/* Oltin uchqunlar (lib/sparks) — jsdom da kanvas yo'q, bezakni o'chiramiz */
vi.mock("@/lib/sparks", () => ({ canSpark: () => false, fireSparks: () => false, fireSparksBurst: () => false }));
vi.mock("@/lib/api", () => ({
  api: (...args: unknown[]) => apiMock(...args),
  getClientId: () => "11111111-2222-3333-4444-555555555555",
  tellMascot: vi.fn(),
  fetchNextSteps: () => Promise.resolve([]),
}));

function question(id: number): QuizQuestion {
  return { id, questionUz: `Savol ${id}`, options: [`A${id}`, `B${id}`], questionRu: null, optionsRu: null };
}

const QUESTIONS = [question(1), question(2)];

const RESULT = {
  score: 1,
  total: 2,
  xpEarned: 5,
  firstAttempt: true,
  streakDays: 1,
  newlyUnlocked: [],
  guest: true,
  reviews: [
    { questionId: 1, correct: true, chosenIndex: 0, correctIndex: 0, explanationUz: "", explanationRu: null },
    { questionId: 2, correct: false, chosenIndex: -1, correctIndex: 1, explanationUz: "", explanationRu: null },
  ],
} as unknown as SubmitResult;

describe("QuizRunner: submitter (kirishsiz havola)", () => {
  const fetchSpy = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    apiMock.mockReset();
    // «Darhol tahlil» (/api/quiz/answer) soxta serverda yo'q — bo'sh javob, test faqat yuborishni tekshiradi
    apiMock.mockRejectedValue(new Error("tahlil kerak emas"));
    fetchSpy.mockReset();
    vi.stubGlobal("fetch", fetchSpy);
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("uz"));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("submitter berilsa /api/quiz/submit chaqirilmaydi; o'tkazib yuborilgan savol -1 bilan ketadi", async () => {
    const submitter = vi.fn().mockResolvedValue(RESULT);
    render(<QuizRunner questions={QUESTIONS} scope="guest:K7P3" submitter={submitter} />);

    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    fireEvent.click(screen.getByRole("button", { name: "Ha, yakunlash" }));

    await waitFor(() => expect(submitter).toHaveBeenCalledTimes(1));
    expect(submitter).toHaveBeenCalledWith([
      { questionId: 1, chosenIndex: 0, hintUsed: false },
      { questionId: 2, chosenIndex: -1, hintUsed: false },
    ]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(apiMock.mock.calls.some((c) => String(c[0]) === "/api/quiz/submit")).toBe(false);
    // Natija chiziladi
    expect(await screen.findByText("Sinov yakuni")).toBeInTheDocument();
  });

  it("submitter xato bersa «Qayta yuborish» chiqadi va qayta urinish ishlaydi", async () => {
    const submitter = vi.fn().mockRejectedValueOnce(new Error("tarmoq")).mockResolvedValue(RESULT);
    render(<QuizRunner questions={[question(1)]} scope="guest:K7P3" submitter={submitter} />);

    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));

    const retry = await screen.findByRole("button", { name: "Qayta yuborish" });
    fireEvent.click(retry);
    await waitFor(() => expect(submitter).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Sinov yakuni")).toBeInTheDocument();
  });
});
