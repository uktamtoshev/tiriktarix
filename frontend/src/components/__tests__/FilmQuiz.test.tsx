import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import FilmQuiz from "../FilmQuiz";
import { useLang } from "@/lib/lang";
import type { QuizQuestion } from "@/lib/api";

/** Film testi: savolma-savol tekshiruv /api/quiz/check, tahlil umumiy QuestionFeedback orqali (B22). */
const apiMock = vi.fn();
/* Oltin uchqunlar (lib/sparks) — jsdom da kanvas yo'q, bezakni o'chiramiz */
vi.mock("@/lib/sparks", () => ({ canSpark: () => false, fireSparks: () => false, fireSparksBurst: () => false }));
vi.mock("@/lib/api", () => ({
  api: (...args: unknown[]) => apiMock(...args),
  getClientId: () => "bola-1",
  tellMascot: vi.fn(),
  // «Keyingi qadam» (B07) natija ekranida tavsiya so'raydi — sinovda bo'sh
  fetchNextSteps: () => Promise.resolve([]),
}));

const QUESTIONS: QuizQuestion[] = [
  { id: 1, questionUz: "Savol 1", options: ["A1", "B1"], questionRu: null, optionsRu: null },
];

describe("FilmQuiz", () => {
  beforeEach(() => {
    localStorage.clear();
    apiMock.mockReset();
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("uz"));
  });

  it("variant bosilsa /api/quiz/check ketadi va QuestionFeedback chiqadi", async () => {
    apiMock.mockResolvedValue({
      questionId: 1,
      chosenIndex: 1,
      correctIndex: 0,
      correct: false,
      explanationUz: "Izoh",
      explanationRu: null,
      factCardId: 5,
      heroSlug: null,
    });
    render(<FilmQuiz filmId={9} questions={QUESTIONS} />);
    fireEvent.click(screen.getByText("B1"));

    const feedback = await screen.findByRole("status");
    expect(feedback).toHaveTextContent("Noto'g'ri…");
    expect(feedback).toHaveTextContent("To'g'ri javob: A1");
    expect(feedback).toHaveTextContent("Izoh");
    expect(feedback.className).toContain("border-qon/50");
    expect(apiMock.mock.calls[0][0]).toBe("/api/quiz/check");
    expect(screen.getByRole("link", { name: /Kartani o'qish/ })).toHaveAttribute("href", "/kutubxona?karta=5");
    expect(screen.queryByRole("link", { name: /Ajdoddan so'rash/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yakunlash" })).toBeInTheDocument();
  });
});
