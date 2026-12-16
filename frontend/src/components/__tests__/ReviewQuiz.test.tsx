import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import ReviewQuiz from "../ReviewQuiz";
import QuizRunner from "../QuizRunner";
import { Lang, useLang } from "@/lib/lang";
import type { QuizQuestion, ReviewResult, SubmitResult } from "@/lib/api";

/**
 * Xatolar daftari (B11): bo'sh va «vaqti kelmadi» holatlari, taymersiz
 * mini-test, «Yopildi: N ta xato» natijasi va QuizRunner ning yangi propslari
 * (submitter, mode, onReviewNow).
 */
const apiMock = vi.fn();
const fetchQuizMock = vi.fn();
const fetchSummaryMock = vi.fn();
const submitReviewMock = vi.fn();
/* Oltin uchqunlar (lib/sparks) — jsdom da kanvas yo'q, bezakni o'chiramiz */
vi.mock("@/lib/sparks", () => ({ canSpark: () => false, fireSparks: () => false, fireSparksBurst: () => false }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: (...args: unknown[]) => apiMock(...args),
  getClientId: () => "bola-1",
  tellMascot: vi.fn(),
  fetchReviewQuiz: (...args: unknown[]) => fetchQuizMock(...args),
  fetchReviewSummary: (...args: unknown[]) => fetchSummaryMock(...args),
  submitReview: (...args: unknown[]) => submitReviewMock(...args),
}));

function question(id: number): QuizQuestion {
  return {
    id,
    questionUz: `Savol ${id}`,
    options: [`A${id}`, `B${id}`],
    questionRu: null,
    optionsRu: null,
  };
}

function result(partial: Partial<ReviewResult> & { correct: boolean }): ReviewResult {
  const { correct, ...rest } = partial;
  return {
    score: correct ? 1 : 0,
    total: 1,
    xpEarned: 0,
    totalXp: 10,
    streakDays: 1,
    firstAttempt: false,
    newlyUnlocked: [],
    closedCount: 0,
    reviews: [
      { questionId: 1, correct, chosenIndex: 0, correctIndex: 0, explanationUz: "", explanationRu: null },
    ],
    ...rest,
  } as ReviewResult;
}

function switchLang(lang: Lang) {
  const { result: r } = renderHook(() => useLang());
  act(() => r.current.setLang(lang));
}

describe("ReviewQuiz", () => {
  beforeEach(() => {
    localStorage.clear();
    apiMock.mockReset();
    fetchQuizMock.mockReset();
    fetchSummaryMock.mockReset();
    submitReviewMock.mockReset();
    switchLang("uz");
  });

  it("daftar bo'sh: «Xatolar yo'q — barakalla»", async () => {
    fetchQuizMock.mockResolvedValue([]);
    fetchSummaryMock.mockResolvedValue({ open: 0, due: 0, closedTotal: 2 });
    render(<ReviewQuiz />);

    expect(screen.getByText("Daftar ochilmoqda…")).toBeInTheDocument();
    expect(await screen.findByText("Xatolar yo'q — barakalla")).toBeInTheDocument();
  });

  it("vaqti kelmagan: ochiq xato bor, lekin takrorlash hali erta", async () => {
    fetchQuizMock.mockResolvedValue([]);
    fetchSummaryMock.mockResolvedValue({ open: 3, due: 0, closedTotal: 0 });
    render(<ReviewQuiz />);

    expect(
      await screen.findByText("Hozircha takrorlash vaqti kelmadi — 3 ta xato keyinroq"),
    ).toBeInTheDocument();
  });

  it("ruscha: пустая тетрадь", async () => {
    switchLang("ru");
    fetchQuizMock.mockResolvedValue([]);
    fetchSummaryMock.mockResolvedValue({ open: 0, due: 0, closedTotal: 0 });
    render(<ReviewQuiz />);

    expect(await screen.findByText("Ошибок нет — молодец")).toBeInTheDocument();
  });

  it("ids berilsa serverdan aynan shular so'raladi, summary so'ralmaydi", async () => {
    fetchQuizMock.mockResolvedValue([question(1)]);
    render(<ReviewQuiz ids={[1, 2]} />);

    await screen.findByText("Savol 1");
    expect(fetchQuizMock).toHaveBeenCalledWith([1, 2]);
    expect(fetchSummaryMock).not.toHaveBeenCalled();
  });

  it("savollar bor: taymersiz, mashq plashkasi yo'q; yuborilgach «Yopildi: 1 ta xato»", async () => {
    fetchQuizMock.mockResolvedValue([question(1)]);
    submitReviewMock.mockResolvedValue(result({ correct: true, closedCount: 1, xpEarned: 5 }));
    const { container } = render(<ReviewQuiz />);

    expect(await screen.findByText("Savol 1")).toBeInTheDocument();
    // Taymer halqasi (svg) chizilmaydi
    expect(container.querySelector("svg")).toBeNull();

    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));

    expect(await screen.findByText(/Yopildi: 1 ta xato/)).toBeInTheDocument();
    expect(screen.getByText(/\+5 XP/)).toBeInTheDocument();
    expect(screen.getByText("Har bir xato ikki marta ketma-ket to'g'ri yechilsa yopiladi")).toBeInTheDocument();
    expect(screen.queryByText(/Mashq rejimi/)).toBeNull();
    // /api/quiz/submit chaqirilmaydi — natija daftar orqali
    expect(apiMock).not.toHaveBeenCalled();
    expect(submitReviewMock).toHaveBeenCalledWith([{ questionId: 1, chosenIndex: expect.any(Number) }]);
  });

  it("hech narsa yopilmasa XP plashkasi yo'q, hali xato qolgan bo'lsa «Qolganlarini takrorlash» chiqadi", async () => {
    fetchQuizMock.mockResolvedValue([question(1)]);
    submitReviewMock.mockResolvedValue(result({ correct: false, closedCount: 0 }));
    render(<ReviewQuiz onExit={() => {}} />);

    await screen.findByText("Savol 1");
    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));

    expect(await screen.findByText(/Yopildi: 0 ta xato/)).toBeInTheDocument();
    expect(screen.queryByText(/\+\d+ XP/)).toBeNull();
    expect(screen.getByRole("button", { name: "Qolganlarini takrorlash" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sinovlarga qaytish" })).toBeInTheDocument();
  });

  it("«Qolganlarini takrorlash» hali yopilmagan savollarni qayta so'raydi", async () => {
    fetchQuizMock.mockResolvedValue([question(1)]);
    submitReviewMock.mockResolvedValue(result({ correct: false }));
    render(<ReviewQuiz />);

    await screen.findByText("Savol 1");
    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    fireEvent.click(await screen.findByRole("button", { name: "Qolganlarini takrorlash" }));

    await waitFor(() => expect(fetchQuizMock).toHaveBeenLastCalledWith([1]));
  });
});

describe("QuizRunner: submitter, mode va onReviewNow", () => {
  beforeEach(() => {
    localStorage.clear();
    apiMock.mockReset();
    switchLang("uz");
  });

  it("mode='review' taymerni yashiradi va submitter ni chaqiradi, fetch emas", async () => {
    const submitter = vi.fn().mockResolvedValue(result({ correct: true, closedCount: 0 }) as SubmitResult);
    const { container } = render(
      <QuizRunner questions={[question(1)]} scope="review" mode="review" timerSeconds={60} submitter={submitter} />,
    );
    expect(container.querySelector("svg")).toBeNull();

    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));

    await screen.findByText(/Yopildi: 0 ta xato/);
    expect(submitter).toHaveBeenCalledTimes(1);
    expect(apiMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/Mashq rejimi/)).toBeNull();
  });

  it("oddiy rejimda xato bo'lsa «Xatolarni hozir takrorlash» noto'g'ri savollar id lari bilan", async () => {
    apiMock.mockResolvedValue({
      ...result({ correct: false }),
      reviews: [
        { questionId: 1, correct: true, chosenIndex: 0, correctIndex: 0, explanationUz: "", explanationRu: null },
        { questionId: 2, correct: false, chosenIndex: 0, correctIndex: 1, explanationUz: "", explanationRu: null },
      ],
      total: 2,
      score: 1,
    });
    const onReviewNow = vi.fn();
    render(<QuizRunner questions={[question(1), question(2)]} scope="era:temuriylar" onReviewNow={onReviewNow} />);

    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByText("A2"));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));

    fireEvent.click(await screen.findByRole("button", { name: "Xatolarni hozir takrorlash" }));
    expect(onReviewNow).toHaveBeenCalledWith([2]);
  });

  it("xato yo'q: «Xatolarni hozir takrorlash» tugmasi chiqmaydi", async () => {
    apiMock.mockResolvedValue(result({ correct: true }));
    render(<QuizRunner questions={[question(1)]} scope="era:temuriylar" onReviewNow={vi.fn()} />);

    fireEvent.click(screen.getByText("A1"));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));

    await screen.findByText("Sinov yakuni");
    expect(screen.queryByRole("button", { name: "Xatolarni hozir takrorlash" })).toBeNull();
  });
});
