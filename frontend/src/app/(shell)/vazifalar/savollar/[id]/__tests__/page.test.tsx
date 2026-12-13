import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import type { AssignmentSheet, QuizQuestion } from "@/lib/api";
import AssignmentQuestionsPage from "../page";

/**
 * Topshiriq sahifasi: «Xatolar ustida ish» (B57) va halol nazorat (B91). Varaq (sheet)
 * holatiga qarab — savollar (QuizRunner, nazoratda `sealed`), «qabul qilindi», «yopildi»
 * yoki tahlil (AssignmentReveal). Begona/yopilgan topshiriq va tizimga kirmagan holat — alohida.
 */
const fetchSheet = vi.fn<(id: number) => Promise<AssignmentSheet>>();
const getToken = vi.fn<() => string | null>();

vi.mock("@/lib/api", () => ({
  fetchAssignmentSheet: (id: number) => fetchSheet(id),
  submitAssignmentAnswers: vi.fn(),
  getToken: () => getToken(),
}));

vi.mock("@/components/QuizRunner", () => ({
  default: ({
    scope,
    questions,
    mode,
    onSubmitConflict,
  }: {
    scope: string;
    questions: unknown[];
    mode?: string;
    onSubmitConflict?: () => void;
  }) => (
    <div data-testid="runner" data-scope={scope} data-mode={mode ?? "quiz"}>
      {questions.length} savol
      {onSubmitConflict && (
        <button type="button" onClick={onSubmitConflict}>
          409
        </button>
      )}
    </div>
  ),
}));

vi.mock("@/components/AssignmentReveal", () => ({
  default: ({ id }: { id: number }) => <div data-testid="reveal">tahlil {id}</div>,
}));

const Q = { id: 7, questionUz: "Savol", options: ["a", "b"] } as unknown as QuizQuestion;

function sheet(over: Partial<AssignmentSheet> = {}): AssignmentSheet {
  return {
    id: 12, kind: "QUESTIONS", titleUz: "Xatolar", titleRu: null, dueAt: "2026-12-12T18:00:00",
    revealAfterDue: false, perPupilVariant: false, state: "OPEN", questions: [Q], ...over,
  };
}

/* `use(params)` allaqachon bajarilgan va'dani darrov o'qiydi — Suspense kerak emas */
async function renderPage(id = "12") {
  const params = Object.assign(Promise.resolve({ id }), { status: "fulfilled", value: { id } }) as Promise<{ id: string }>;
  await act(async () => {
    render(<AssignmentQuestionsPage params={params} />);
  });
}

beforeEach(() => {
  localStorage.clear();
  getToken.mockReturnValue("tok");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AssignmentQuestionsPage", () => {
  it("«Xatolar ustida ish»: savollarni topshiriq scope i bilan, oddiy rejimda", async () => {
    fetchSheet.mockResolvedValue(sheet());
    await renderPage();
    const runner = await screen.findByTestId("runner");
    expect(runner).toHaveAttribute("data-scope", "assignment:12");
    expect(runner).toHaveAttribute("data-mode", "quiz");
    expect(screen.getByText("Xatolar ustida ish")).toBeInTheDocument();
    expect(screen.queryByTestId("sealed-intro")).not.toBeInTheDocument();
    expect(fetchSheet).toHaveBeenCalledWith(12);
  });

  it("nazorat OPEN: kirish matni va sealed rejim, o'qituvchi sarlavhasi", async () => {
    fetchSheet.mockResolvedValue(sheet({ kind: "QUIZ_ERA", titleUz: "Temuriylar nazorati", revealAfterDue: true }));
    await renderPage();
    expect(await screen.findByTestId("runner")).toHaveAttribute("data-mode", "sealed");
    expect(screen.getByTestId("sealed-intro")).toHaveTextContent("Bu nazorat: javoblar va natija 12.12, 18:00 da ochiladi");
    expect(screen.getByText("Temuriylar nazorati")).toBeInTheDocument();
  });

  it("faqat variant — «shaxsiy varianting» belgisi, oddiy rejim", async () => {
    fetchSheet.mockResolvedValue(sheet({ kind: "QUIZ_ERA", perPupilVariant: true }));
    await renderPage();
    expect(await screen.findByTestId("runner")).toHaveAttribute("data-mode", "quiz");
    expect(screen.getByText(/Bu — sening shaxsiy varianting/)).toBeInTheDocument();
  });

  it("SUBMITTED — «Javoblaring qabul qilindi», savollar yo'q", async () => {
    fetchSheet.mockResolvedValue(sheet({ kind: "QUIZ_ERA", revealAfterDue: true, state: "SUBMITTED", questions: [] }));
    await renderPage();
    expect(await screen.findByRole("status")).toHaveTextContent("Javoblaring qabul qilindi");
    expect(screen.queryByTestId("runner")).not.toBeInTheDocument();
  });

  it("yuborishda 409 — varaq qayta so'raladi va LOCKED ko'rsatiladi (qayta yuborish aylanmasi yo'q)", async () => {
    fetchSheet
      .mockResolvedValueOnce(sheet({ kind: "QUIZ_ERA", revealAfterDue: true }))
      .mockResolvedValueOnce(sheet({ kind: "QUIZ_ERA", revealAfterDue: true, state: "LOCKED", questions: [] }));
    await renderPage();
    const runner = await screen.findByTestId("runner");
    await act(async () => {
      runner.querySelector("button")?.click();
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Muddat tugadi");
    expect(fetchSheet).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId("runner")).not.toBeInTheDocument();
  });

  it("LOCKED — «Muddat tugadi»", async () => {
    fetchSheet.mockResolvedValue(sheet({ kind: "QUIZ_ERA", revealAfterDue: true, state: "LOCKED", questions: [] }));
    await renderPage();
    expect(await screen.findByRole("status")).toHaveTextContent("Muddat tugadi");
  });

  it("REVEALED — tahlil komponenti", async () => {
    fetchSheet.mockResolvedValue(sheet({ kind: "QUIZ_ERA", revealAfterDue: true, state: "REVEALED", questions: [] }));
    await renderPage();
    expect(await screen.findByTestId("reveal")).toHaveTextContent("tahlil 12");
    expect(screen.queryByTestId("runner")).not.toBeInTheDocument();
  });

  it("OPEN, lekin savolsiz — «topilmadi»", async () => {
    fetchSheet.mockResolvedValue(sheet({ questions: [] }));
    await renderPage();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("topilmadi"));
  });

  it("404 — «topilmadi» xabari", async () => {
    fetchSheet.mockRejectedValue(Object.assign(new Error("x"), { status: 404 }));
    await renderPage();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("topilmadi"));
  });

  it("noto'g'ri raqam so'rov yubormaydi", async () => {
    await renderPage("abc");
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(fetchSheet).not.toHaveBeenCalled();
  });

  it("tarmoq xatosi — qayta urinish tugmasi", async () => {
    fetchSheet.mockRejectedValue(Object.assign(new Error("x"), { status: 500 }));
    await renderPage();
    expect(await screen.findByRole("button", { name: "Qayta urinish" })).toBeInTheDocument();
  });

  it("tokensiz — kirish havolasi", async () => {
    getToken.mockReturnValue(null);
    fetchSheet.mockRejectedValue(Object.assign(new Error("x"), { status: 403 }));
    await renderPage();
    expect(await screen.findByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
  });
});
