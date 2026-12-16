import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import QuizRunner from "../QuizRunner";
import { Lang, useLang } from "@/lib/lang";
import type { QuizQuestion, SubmitResult } from "@/lib/api";

/**
 * Halol nazorat (B91), `mode="sealed"`: darhol tekshiruv (/api/quiz/answer) va «Maslahat» yo'q,
 * orqaga qaytib javobni almashtirish mumkin; yuborishdan oldin «o'zgartirib bo'lmaydi» tasdig'i;
 * natijada faqat `renderSealed` — ball, tahlil va salyut yo'q; barcha savollar (-1 bilan) yuboriladi.
 */
const apiMock = vi.fn();
const tellMascot = vi.fn();
vi.mock("@/lib/api", () => ({
  api: (...args: unknown[]) => apiMock(...args),
  getClientId: () => "bola-1",
  tellMascot: (...args: unknown[]) => tellMascot(...args),
  fetchNextSteps: () => Promise.resolve([]),
}));
const sparksMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/sparks", () => ({
  canSpark: () => true,
  fireSparks: (...a: unknown[]) => sparksMock(...a),
  fireSparksBurst: (...a: unknown[]) => sparksMock(...a),
}));

function question(id: number): QuizQuestion {
  return { id, questionUz: `Savol ${id}`, options: [`A${id}`, `B${id}`], questionRu: null, optionsRu: null };
}

const QUESTIONS = [question(1), question(2), question(3)];

/** Server niqoblagan javob: ball 0, tahlil bo'sh. */
const MASKED = {
  score: 0,
  total: 3,
  xpEarned: 0,
  totalXp: 120,
  streakDays: 2,
  firstAttempt: false,
  reviews: [],
  newlyUnlocked: [],
  recordBeaten: false,
  bestBeforePct: null,
  bestStreak: 0,
  streakBonusXp: 0,
  shieldUsed: false,
  streakShields: 0,
  milestone: 0,
  shieldGranted: false,
} as unknown as SubmitResult;

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  switchLang("uz");
  apiMock.mockReset();
  tellMascot.mockReset();
  sparksMock.mockClear();
});
afterEach(() => cleanup());

function renderSealed(submitter = vi.fn().mockResolvedValue(MASKED)) {
  render(
    <QuizRunner
      scope="assignment:12"
      questions={QUESTIONS}
      mode="sealed"
      submitter={submitter}
      renderSealed={() => <p data-testid="sealed-done">Javoblaring qabul qilindi</p>}
    />,
  );
  return submitter;
}

describe("QuizRunner — sealed (B91)", () => {
  it("javob tanlash serverga bormaydi, maslahat yo'q, orqaga qaytib almashtirish mumkin", async () => {
    renderSealed();
    fireEvent.click(screen.getByRole("button", { name: /A1/ }));
    // Variantlar qulflanmaydi va rang (to'g'ri/xato) ko'rsatilmaydi
    expect(screen.getByRole("button", { name: /B1/ })).toBeEnabled();
    expect(screen.queryByText("✔")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Maslahat" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    const back = screen.getByRole("button", { name: "← Oldingi" });
    fireEvent.click(back);
    fireEvent.click(screen.getByRole("button", { name: /B1/ }));
    await new Promise((r) => setTimeout(r, 20));
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("yuborishdan oldin tasdiq; natijada faqat renderSealed, ball va salyut yo'q", async () => {
    const submitter = renderSealed();
    fireEvent.click(screen.getByRole("button", { name: /A1/ }));
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByRole("button", { name: /B2/ }));
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    // 3-savol javobsiz — yakunlash so'raladi
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    expect(screen.getByText("1 ta savolga javob berilmagan. Baribir yakunlaymi?")).toBeInTheDocument();
    expect(screen.getByText("Yuborgandan keyin javobni o'zgartirib bo'lmaydi")).toBeInTheDocument();
    expect(submitter).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ha, yakunlash" }));

    expect(await screen.findByTestId("sealed-done")).toBeInTheDocument();
    expect(submitter).toHaveBeenCalledWith([
      { questionId: 1, chosenIndex: 0, hintUsed: false },
      { questionId: 2, chosenIndex: 1, hintUsed: false },
      { questionId: 3, chosenIndex: -1, hintUsed: false },
    ]);
    expect(screen.queryByText(/\/ 3/)).not.toBeInTheDocument();
    expect(screen.queryByText("Sinov yakuni")).not.toBeInTheDocument();
    expect(sparksMock).not.toHaveBeenCalled();
    expect(tellMascot).toHaveBeenCalledWith("happy", "Javoblaring qabul qilindi! Natijani muddat tugagach ko'rasan.");
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("hamma javob berilgan bo'lsa ham tasdiq so'raladi (RU)", async () => {
    switchLang("ru");
    const submitter = renderSealed();
    for (const [i, opt] of [[1, "A1"], [2, "A2"], [3, "A3"]] as const) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(opt) }));
      if (i < 3) fireEvent.click(screen.getByRole("button", { name: "Следующий →" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Завершить" }));
    expect(screen.getByText("После отправки ответы изменить нельзя")).toBeInTheDocument();
    expect(submitter).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Да, отправить" }));
    await waitFor(() => expect(submitter).toHaveBeenCalledTimes(1));
    expect(await screen.findByTestId("sealed-done")).toBeInTheDocument();
  });

  it("409 (nazorat yopildi) — «aloqa xatosi» va qayta yuborish yo'q, onSubmitConflict chaqiriladi", async () => {
    const conflict = vi.fn();
    const submitter = vi.fn().mockRejectedValue(
      Object.assign(new Error("Muddat tugadi — nazorat yopildi"), { kind: "http", status: 409 }),
    );
    render(
      <QuizRunner
        scope="assignment:12"
        questions={QUESTIONS}
        mode="sealed"
        submitter={submitter}
        onSubmitConflict={conflict}
        renderSealed={() => <p data-testid="sealed-done">Javoblaring qabul qilindi</p>}
      />,
    );
    for (const i of [1, 2, 3]) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(`A${i}`) }));
      if (i < 3) fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Ha, yuborish" }));
    });
    await waitFor(() => expect(conflict).toHaveBeenCalledTimes(1));
    expect(submitter).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: /Qayta yuborish/ })).toBeNull();
  });
});
