import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import StarterQuiz, { StarterQuestion } from "../StarterQuiz";
import { useLang } from "@/lib/lang";
import type { SubmitResult } from "@/lib/api";

/**
 * B34 «Birinchi sandiq» sinovi: rasmli savol, har javobda POST /api/quiz/check,
 * uchinchi savoldan keyin POST /api/quiz/submit (scope "starter") va onFinished.
 */
const apiMock = vi.fn();
vi.mock("@/lib/api", () => ({
  api: (...args: unknown[]) => apiMock(...args),
  getClientId: () => "11111111-2222-3333-4444-555555555555",
}));

function question(id: number): StarterQuestion {
  return {
    id,
    questionUz: `Savol ${id}`,
    options: [`A${id}`, `B${id}`, `C${id}`, `D${id}`],
    questionRu: `Вопрос ${id}`,
    optionsRu: [`РА${id}`, `РБ${id}`, `РВ${id}`, `РГ${id}`],
    heroSlug: `hero-${id}`,
    heroNameUz: `Ajdod ${id}`,
    heroNameRu: `Предок ${id}`,
    portraitUrl: id === 1 ? "/portraits/a.jpg" : null,
    portraitEmoji: "🛡️",
    eraCode: "qadimgi",
  };
}

const QUESTIONS = [question(1), question(2), question(3)];

const RESULT = {
  score: 3,
  total: 3,
  xpEarned: 30,
  totalXp: 30,
  streakDays: 1,
  firstAttempt: true,
  reviews: [],
  newlyUnlocked: [],
} as unknown as SubmitResult;

/** correctIndex = 1 (asl indeks); `correct` tanlangan asl indeksga qarab. */
function mockServer(submitted: { body?: unknown } = {}) {
  apiMock.mockImplementation((path: string, init?: RequestInit) => {
    if (path.startsWith("/api/quiz/starter")) return Promise.resolve(QUESTIONS);
    if (path === "/api/quiz/check") {
      const body = JSON.parse(String(init?.body));
      return Promise.resolve({
        questionId: body.questionId,
        chosenIndex: body.chosenIndex,
        correctIndex: 1,
        correct: body.chosenIndex === 1,
        explanationUz: "Izoh",
        explanationRu: null,
      });
    }
    if (path === "/api/quiz/submit") {
      submitted.body = JSON.parse(String(init?.body));
      return Promise.resolve(RESULT);
    }
    return Promise.reject(new Error(`kutilmagan: ${path}`));
  });
}

describe("StarterQuiz", () => {
  beforeEach(() => {
    localStorage.clear();
    apiMock.mockReset();
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("uz"));
  });

  it("birinchi savolni ajdod ismi va rasmi bilan ko'rsatadi; sinf so'rovga qo'shiladi", async () => {
    mockServer();
    render(<StarterQuiz grade={7} onFinished={vi.fn()} />);

    expect(await screen.findByText("Savol 1")).toBeInTheDocument();
    expect(screen.getByText("Ajdod 1")).toBeInTheDocument();
    expect(screen.getByAltText("Ajdod 1")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/api/quiz/starter?grade=7");
    // 4 ta variant, har biri kamida 56 px (min-h-[56px])
    const options = ["A1", "B1", "C1", "D1"].map((text) => screen.getByText(text).closest("button")!);
    options.forEach((b) => expect(b.className).toContain("min-h-[56px]"));
  });

  it("sinf noma'lum bo'lsa so'rovda grade yo'q", async () => {
    mockServer();
    render(<StarterQuiz grade={null} onFinished={vi.fn()} />);
    await screen.findByText("Savol 1");
    expect(apiMock).toHaveBeenCalledWith("/api/quiz/starter");
  });

  it("variantni bosish /api/quiz/check ni asl indeks bilan chaqiradi va javobni bo'yaydi", async () => {
    mockServer();
    render(<StarterQuiz grade={7} onFinished={vi.fn()} />);
    await screen.findByText("Savol 1");

    fireEvent.click(screen.getByText("B1"));

    await waitFor(() => {
      const call = apiMock.mock.calls.find((c) => c[0] === "/api/quiz/check");
      expect(call).toBeTruthy();
      // variantlar ekranda aralashtirilgan, serverga esa asl indeks ketadi: B1 = 1
      expect(JSON.parse(String(call![1].body))).toEqual({ questionId: 1, chosenIndex: 1 });
    });
    expect(await screen.findByText("To'g'ri!")).toBeInTheDocument();
    expect(screen.getByText("B1").closest("button")).toHaveAttribute("data-state", "correct");
    // Javobdan keyin boshqa variantni bosib bo'lmaydi
    expect(screen.getByText("A1").closest("button")).toBeDisabled();
  });

  it("noto'g'ri javobda to'g'risini ko'rsatadi", async () => {
    mockServer();
    render(<StarterQuiz grade={7} onFinished={vi.fn()} />);
    await screen.findByText("Savol 1");

    fireEvent.click(screen.getByText("A1"));

    expect(await screen.findByText("Unchalik emas.")).toBeInTheDocument();
    expect(screen.getByText("A1").closest("button")).toHaveAttribute("data-state", "wrong");
    expect(screen.getByText("B1").closest("button")).toHaveAttribute("data-state", "correct");
  });

  it("uch javobdan keyin starter scope bilan submit qiladi va onFinished chaqiriladi", async () => {
    const submitted: { body?: unknown } = {};
    mockServer(submitted);
    const onFinished = vi.fn();
    render(<StarterQuiz grade={7} onFinished={onFinished} />);

    for (const id of [1, 2, 3]) {
      await screen.findByText(`Savol ${id}`);
      fireEvent.click(screen.getByText(`B${id}`));
      await screen.findByText("To'g'ri!");
      const next = screen.getByRole("button", { name: id === 3 ? "Sandiqni och →" : "Keyingi →" });
      expect(next).not.toBeDisabled();
      fireEvent.click(next);
    }

    await waitFor(() => expect(onFinished).toHaveBeenCalledWith(RESULT));
    expect(submitted.body).toEqual({
      clientId: "11111111-2222-3333-4444-555555555555",
      scope: "starter",
      difficulty: "EASY",
      answers: [
        { questionId: 1, chosenIndex: 1, hintUsed: false },
        { questionId: 2, chosenIndex: 1, hintUsed: false },
        { questionId: 3, chosenIndex: 1, hintUsed: false },
      ],
    });
  });

  it("javob tanlanmaguncha «Keyingi» o'chiq", async () => {
    mockServer();
    render(<StarterQuiz grade={7} onFinished={vi.fn()} />);
    await screen.findByText("Savol 1");
    expect(screen.getByRole("button", { name: "Keyingi →" })).toBeDisabled();
  });

  it("yuborish yiqilsa «Qayta yuborish» chiqadi va qayta urinish ishlaydi", async () => {
    mockServer();
    const base = apiMock.getMockImplementation()!;
    let failures = 1;
    apiMock.mockImplementation((path: string, init?: RequestInit) => {
      if (path === "/api/quiz/submit" && failures-- > 0) return Promise.reject(new Error("tarmoq"));
      return base(path, init);
    });
    const onFinished = vi.fn();
    render(<StarterQuiz grade={7} onFinished={onFinished} />);

    for (const id of [1, 2, 3]) {
      await screen.findByText(`Savol ${id}`);
      fireEvent.click(screen.getByText(`B${id}`));
      await screen.findByText("To'g'ri!");
      fireEvent.click(screen.getByRole("button", { name: id === 3 ? "Sandiqni och →" : "Keyingi →" }));
    }

    const retry = await screen.findByRole("button", { name: "Qayta yuborish" });
    expect(onFinished).not.toHaveBeenCalled();
    fireEvent.click(retry);
    await waitFor(() => expect(onFinished).toHaveBeenCalledWith(RESULT));
  });

  it("ruscha tilda ruscha savol va variantlar ko'rsatiladi", async () => {
    mockServer();
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("ru"));
    render(<StarterQuiz grade={7} onFinished={vi.fn()} />);

    expect(await screen.findByText("Вопрос 1")).toBeInTheDocument();
    expect(screen.getByText("Предок 1")).toBeInTheDocument();
    expect(screen.getByText("РБ1")).toBeInTheDocument();
  });
});
