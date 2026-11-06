import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import type { QuizQuestion } from "@/lib/api";
import AssignmentQuestionsPage from "../page";

/**
 * «Xatolar ustida ish» sahifasi: topshiriq savollari yuklanadi va QuizRunner ga
 * `assignment:{id}` scope bilan beriladi; begona/yopilgan topshiriq va tizimga kirmagan
 * holat alohida xabar beradi.
 */
const fetchQuestions = vi.fn<(id: number) => Promise<QuizQuestion[]>>();
const getToken = vi.fn<() => string | null>();

vi.mock("@/lib/api", () => ({
  fetchAssignmentQuestions: (id: number) => fetchQuestions(id),
  submitAssignmentAnswers: vi.fn(),
  getToken: () => getToken(),
}));

vi.mock("@/components/QuizRunner", () => ({
  default: ({ scope, questions }: { scope: string; questions: unknown[] }) => (
    <div data-testid="runner" data-scope={scope}>
      {questions.length} savol
    </div>
  ),
}));

const Q = { id: 7, questionUz: "Savol", options: ["a", "b"] } as unknown as QuizQuestion;

/* `use(params)` allaqachon bajarilgan va'dani darrov o'qiydi — Suspense kerak emas */
async function renderPage(id = "12") {
  const params = Object.assign(Promise.resolve({ id }), { status: "fulfilled", value: { id } }) as Promise<{ id: string }>;
  await act(async () => {
    render(<AssignmentQuestionsPage params={params} />);
  });
}

beforeEach(() => {
  getToken.mockReturnValue("tok");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AssignmentQuestionsPage", () => {
  it("savollarni yuklab, topshiriq scope i bilan ishga tushiradi", async () => {
    fetchQuestions.mockResolvedValue([Q]);
    await renderPage();
    const runner = await screen.findByTestId("runner");
    expect(runner).toHaveAttribute("data-scope", "assignment:12");
    expect(fetchQuestions).toHaveBeenCalledWith(12);
  });

  it("404 — «topilmadi» xabari", async () => {
    fetchQuestions.mockRejectedValue(Object.assign(new Error("x"), { status: 404 }));
    await renderPage();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("topilmadi"));
  });

  it("noto'g'ri raqam so'rov yubormaydi", async () => {
    await renderPage("abc");
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(fetchQuestions).not.toHaveBeenCalled();
  });

  it("tarmoq xatosi — qayta urinish tugmasi", async () => {
    fetchQuestions.mockRejectedValue(Object.assign(new Error("x"), { status: 500 }));
    await renderPage();
    expect(await screen.findByRole("button", { name: "Qayta urinish" })).toBeInTheDocument();
  });

  it("tokensiz — kirish havolasi", async () => {
    getToken.mockReturnValue(null);
    fetchQuestions.mockRejectedValue(Object.assign(new Error("x"), { status: 403 }));
    await renderPage();
    expect(await screen.findByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
  });
});
