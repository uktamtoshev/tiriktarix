import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import AssignmentReveal from "../AssignmentReveal";
import { Lang, useLang } from "@/lib/lang";
import type { AssignmentRevealView } from "@/lib/api";

/**
 * Halol nazorat tahlili (B91): ball «7 / 10», ✔/✕ va «To'g'ri javob»; «Xatolarni takrorlash»
 * faqat xato bo'lsa; 409 — «Javoblar … da ochiladi»; RU matnlar; lite rejimda kechikish yo'q.
 */
const revealMock = vi.fn<(id: number) => Promise<AssignmentRevealView>>();
const liteMock = vi.hoisted(() => vi.fn<() => boolean>(() => false));

vi.mock("@/lib/api", () => ({
  fetchAssignmentReveal: (id: number) => revealMock(id),
}));
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));
vi.mock("@/components/ReviewQuiz", () => ({
  default: ({ ids }: { ids?: number[] }) => <div data-testid="review-quiz">{ids?.join(",")}</div>,
}));

function q(id: number) {
  return { id, questionUz: `Savol ${id}`, options: [`A${id}`, `B${id}`], questionRu: `Вопрос ${id}`, optionsRu: [`А${id}`, `Б${id}`] };
}

function review(id: number, correct: boolean, chosenIndex = correct ? 0 : 1) {
  return {
    questionId: id, chosenIndex, correctIndex: 0, correct, explanationUz: `Izoh ${id}`, explanationRu: null,
    factCardId: null, factUz: null, factRu: null, heroSlug: null, heroNameUz: null, heroNameRu: null, hintUsed: false,
  };
}

function view(reviews: ReturnType<typeof review>[], score: number): AssignmentRevealView {
  return {
    id: 12, titleUz: "Nazorat", titleRu: null, score, total: 10, submittedAt: null,
    questions: reviews.map((r) => q(r.questionId)), reviews,
  } as AssignmentRevealView;
}

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  revealMock.mockReset();
  liteMock.mockReturnValue(false);
});
afterEach(() => cleanup());

describe("AssignmentReveal", () => {
  it("ball, ✔/✕, to'g'ri javob va «Xatolarni takrorlash»", async () => {
    revealMock.mockResolvedValue(view([review(1, true), review(2, false), review(3, false, -1)], 7));
    render(<AssignmentReveal id={12} />);
    expect(await screen.findByTestId("reveal-score")).toHaveTextContent("7 / 10");
    expect(screen.getByText("Nazorat natijasi")).toBeInTheDocument();
    expect(screen.getAllByText("✔")).toHaveLength(1);
    expect(screen.getAllByText("✕")).toHaveLength(2);
    expect(screen.getAllByText("To'g'ri javob:")).toHaveLength(3);
    expect(screen.getByText("Javobsiz")).toBeInTheDocument();
    expect(screen.getByText("Izoh 2")).toBeInTheDocument();
    // Animatsiya kechikishi — oddiy rejimda bor
    expect(screen.getAllByTestId("reveal-item")[1].style.animationDelay).toBe("70ms");

    fireEvent.click(screen.getByRole("button", { name: "Xatolarni takrorlash" }));
    expect(screen.getByTestId("review-quiz")).toHaveTextContent("2,3");
    expect(revealMock).toHaveBeenCalledWith(12);
  });

  it("xatosiz — takrorlash tugmasi yo'q", async () => {
    revealMock.mockResolvedValue(view([review(1, true), review(2, true)], 10));
    render(<AssignmentReveal id={12} />);
    await screen.findByTestId("reveal-score");
    expect(screen.queryByRole("button", { name: "Xatolarni takrorlash" })).not.toBeInTheDocument();
  });

  it("409 — javoblar hali ochilmagan, 404 — natija yo'q", async () => {
    revealMock.mockRejectedValue(Object.assign(new Error("x"), { status: 409 }));
    render(<AssignmentReveal id={12} dueAt="2026-12-12T18:00:00" />);
    expect(await screen.findByRole("status")).toHaveTextContent("Javoblar 12.12, 18:00 da ochiladi");
    cleanup();

    revealMock.mockRejectedValue(Object.assign(new Error("x"), { status: 404 }));
    render(<AssignmentReveal id={12} />);
    expect(await screen.findByRole("status")).toHaveTextContent("Bu nazoratga javob yuborilmagan");
  });

  it("ruscha matnlar va savol", async () => {
    switchLang("ru");
    revealMock.mockResolvedValue(view([review(1, false)], 9));
    render(<AssignmentReveal id={12} />);
    expect(await screen.findByText("Результат контрольной")).toBeInTheDocument();
    expect(screen.getByText("Вопрос 1")).toBeInTheDocument();
    expect(screen.getByText("Правильный ответ:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Повторить ошибки" })).toBeInTheDocument();
  });

  it("lite rejimda animatsiya kechikishi va tt-reveal yo'q", async () => {
    liteMock.mockReturnValue(true);
    revealMock.mockResolvedValue(view([review(1, true), review(2, false)], 5));
    render(<AssignmentReveal id={12} />);
    await screen.findByTestId("reveal-score");
    for (const item of screen.getAllByTestId("reveal-item")) {
      expect(item.style.animationDelay).toBe("");
      expect(item.className).not.toContain("tt-reveal");
    }
  });
});
