import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import QuizRunner from "../QuizRunner";
import { Lang, useLang } from "@/lib/lang";
import { quizKey, saveQuiz } from "@/lib/quizStorage";
import type { AnswerReview, QuizQuestion, SubmitResult } from "@/lib/api";

/**
 * Test o'tkazuvchisi: «Yakunlash» da javobsiz savollar ogohlantirishi,
 * F5 dan keyin holatni tiklash va yuborilgach saqlangan yozuvni o'chirish.
 * B22: javobdan so'ng darhol tahlil (/api/quiz/answer), «Maslahat», taymer pauzasi.
 */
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
const PAUSED = "Taymer to'xtadi — izohni o'qib, «Keyingi» ni bos";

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

/** To'g'ri javob — har savolda 0-variant (A{id}). */
function reviewFor(body: { questionId: number; chosenIndex: number; hintUsed: boolean }, extra: Partial<AnswerReview> = {}): AnswerReview {
  return {
    questionId: body.questionId,
    chosenIndex: body.chosenIndex,
    correctIndex: 0,
    correct: body.chosenIndex === 0,
    explanationUz: "Izoh matni",
    explanationRu: null,
    factCardId: 10,
    factUz: "Kartochka matni",
    factRu: null,
    heroSlug: "amir-temur",
    heroNameUz: "Amir Temur",
    heroNameRu: null,
    hintUsed: body.hintUsed,
    ...extra,
  };
}

type Handler = (path: string, init?: { body?: string }) => unknown;
let answerExtra: Partial<AnswerReview> = {};
let hintError: unknown = null;
let submitError: unknown = null;

/** Yo'l bo'yicha javob beruvchi soxta server. */
const server: Handler = (path, init) => {
  if (path === "/api/quiz/answer") {
    return Promise.resolve(reviewFor(JSON.parse(init!.body!), answerExtra));
  }
  if (path.startsWith("/api/quiz/hint/")) {
    if (hintError) return Promise.reject(hintError);
    return Promise.resolve({
      questionId: Number(path.split("/").pop()),
      hintUz: "Maslahat matni",
      hintRu: null,
      factCardId: 10,
    });
  }
  if (path === "/api/quiz/submit") {
    if (submitError) {
      const e = submitError;
      submitError = null;
      return Promise.reject(e);
    }
    return Promise.resolve(RESULT);
  }
  return Promise.reject(new Error("noma'lum yo'l " + path));
};

function callsTo(prefix: string) {
  return apiMock.mock.calls.filter((c) => String(c[0]).startsWith(prefix)) as [string, { body: string }][];
}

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
    answerExtra = {};
    hintError = null;
    submitError = null;
    apiMock.mockImplementation(server);
    switchLang("uz");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("javobsiz savol bor: «Yakunlash» ogohlantirish chiqaradi, serverga yubormaydi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    // 2-savolga javob bermasdan «Yakunlash» — faqat bitta javob bor
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    expect(screen.getByText("1 ta savolga javob berilmagan. Baribir yakunlaymi?")).toBeInTheDocument();
    expect(callsTo("/api/quiz/submit")).toHaveLength(0);
    await act(async () => {}); // /api/quiz/answer javobi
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

    await waitFor(() => expect(callsTo("/api/quiz/submit")).toHaveLength(1));
    const [, init] = callsTo("/api/quiz/submit")[0];
    const body = JSON.parse(init.body);
    expect(body.answers).toEqual([
      { questionId: 1, chosenIndex: 0, hintUsed: false },
      { questionId: 2, chosenIndex: -1, hintUsed: false },
    ]);
    await waitFor(() => expect(localStorage.getItem(key)).toBeNull());
  });

  it("«Savollarga qaytish» — birinchi javobsiz savolga o'tadi, ogohlantirish yopiladi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    fireEvent.click(screen.getByRole("button", { name: "Savollarga qaytish" }));
    expect(screen.queryByText(/javob berilmagan/)).not.toBeInTheDocument();
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
    expect(callsTo("/api/quiz/submit")).toHaveLength(0);
    await act(async () => {});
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
    // Javoblar qayd etilgan: orqaga qaytish tugmasi yo'q
    expect(screen.queryByRole("button", { name: /Oldingi/ })).not.toBeInTheDocument();
  });

  it("tiklangan javob uchun tahlil qayta so'raladi va ko'rsatiladi", async () => {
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
      current: 0,
      secondsLeft: null,
      savedAt: Date.now(),
    });
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="EASY" />);
    expect(await screen.findByText("Noto'g'ri…")).toBeInTheDocument();
    expect(callsTo("/api/quiz/answer")).toHaveLength(1);
    expect(JSON.parse(callsTo("/api/quiz/answer")[0][1].body)).toMatchObject({ questionId: 1, chosenIndex: 1 });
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
    submitError = new Error("tarmoq");
    render(<QuizRunner questions={[question(1)]} scope="era:temuriylar" difficulty="EASY" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Javoblarni yuborib bo'lmadi");
    expect(callsTo("/api/quiz/submit")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Qayta yuborish" }));
    await waitFor(() => expect(callsTo("/api/quiz/submit")).toHaveLength(2));
    expect(await screen.findByText("Sinov yakuni")).toBeInTheDocument();
  });

  it("kunlik topishmoq (riddle) localStorage ga tirik-quiz:* yozmaydi", async () => {
    render(<QuizRunner questions={[question(1)]} scope="riddle" />);
    answerFirst();
    await act(async () => {});
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("tirik-quiz:"));
    expect(keys).toEqual([]);
  });
  // ============================ B22: zudlik bilan tahlil ============================

  it("variant bosilsa /api/quiz/answer ketadi, ramka chiqadi, variantlar qulflanadi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="EASY" />);
    answerFirst();

    const feedback = await screen.findByRole("status");
    expect(feedback).toHaveTextContent("To'g'ri! ✔");
    expect(feedback.className).toContain("border-feruza/45");
    expect(callsTo("/api/quiz/answer")).toHaveLength(1);
    expect(JSON.parse(callsTo("/api/quiz/answer")[0][1].body)).toEqual({
      questionId: 1,
      chosenIndex: 0,
      hintUsed: false,
    });
    expect(screen.getByText("A1").closest("button")).toBeDisabled();
    expect(screen.getByText("B1").closest("button")).toBeDisabled();
    // qulflangan variant yana bosilsa — qayta so'rov ketmaydi
    fireEvent.click(screen.getByText("B1"));
    await act(async () => {});
    expect(callsTo("/api/quiz/answer")).toHaveLength(1);
  });

  it("noto'g'ri javob: qizil ramka, to'g'ri javob matni va izoh", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    fireEvent.click(screen.getByText("B1"));

    const feedback = await screen.findByRole("status");
    expect(feedback).toHaveTextContent("Noto'g'ri…");
    expect(feedback.className).toContain("border-qon/50");
    expect(feedback).toHaveTextContent("To'g'ri javob: A1");
    expect(feedback).toHaveTextContent("Izoh matni");
  });

  it("izoh bo'sh bo'lsa fakt kartochkasi matni ko'rsatiladi", async () => {
    answerExtra = { explanationUz: null };
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    expect(await screen.findByText("Kartochka matni")).toBeInTheDocument();
  });

  it("«Kartani o'qish» va «Ajdoddan so'rash» havolalari kartochka/ajdod bo'lsa chiqadi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    const card = await screen.findByRole("link", { name: /Kartani o'qish/ });
    expect(card).toHaveAttribute("href", "/kutubxona?karta=10");
    const hero = screen.getByRole("link", { name: /Ajdoddan so'rash/ });
    expect(hero).toHaveAttribute("href", `/qahramonlar/amir-temur?savol=${encodeURIComponent("Savol 1")}`);
  });

  it("kartochka va ajdod yo'q bo'lsa havolalar chizilmaydi", async () => {
    answerExtra = { factCardId: null, heroSlug: null };
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    await screen.findByRole("status");
    expect(screen.queryByRole("link", { name: /Kartani o'qish/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Ajdoddan so'rash/ })).not.toBeInTheDocument();
  });

  it("ajdod sahifasida (onAskHero) «Ajdoddan so'rash» tugma bo'lib, savolni uzatadi", async () => {
    const onAskHero = vi.fn();
    render(<QuizRunner questions={QUESTIONS} scope="hero:amir-temur" onAskHero={onAskHero} />);
    answerFirst();
    fireEvent.click(await screen.findByRole("button", { name: /Ajdoddan so'rash/ }));
    expect(onAskHero).toHaveBeenCalledWith("Savol 1");
  });

  it("«Oldingi» tugmasi yo'q; keyingi savolga faqat «Keyingi →» bilan o'tiladi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    expect(screen.queryByRole("button", { name: /Oldingi/ })).not.toBeInTheDocument();
    answerFirst();
    await screen.findByRole("status");
    expect(screen.getByText("Savol 1")).toBeInTheDocument(); // avtomatik o'tmaydi (taymersiz)
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Oldingi/ })).not.toBeInTheDocument();
  });

  it("tarmoq uzilsa tahlilsiz davom etiladi, javob submit ga baribir ketadi", async () => {
    apiMock.mockImplementation((path: string, init?: { body?: string }) =>
      path === "/api/quiz/answer" ? Promise.reject(new Error("tarmoq")) : server(path, init),
    );
    render(<QuizRunner questions={[question(1)]} scope="era:temuriylar" />);
    answerFirst();
    await act(async () => {});
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    await waitFor(() => expect(callsTo("/api/quiz/submit")).toHaveLength(1));
    expect(JSON.parse(callsTo("/api/quiz/submit")[0][1].body).answers).toEqual([
      { questionId: 1, chosenIndex: 0, hintUsed: false },
    ]);
  });

  // ============================ B22: maslahat ============================

  it("QIYIN rejimda «Maslahat» tugmasi yo'q; boshqa rejimlarda bor", () => {
    const { unmount } = render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="HARD" />);
    expect(screen.queryByRole("button", { name: "Maslahat" })).not.toBeInTheDocument();
    unmount();
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="MEDIUM" />);
    expect(screen.getByRole("button", { name: "Maslahat" })).toBeInTheDocument();
  });

  it("kunlik topishmoqda maslahat yo'q (XP unga bog'liq emas)", () => {
    render(<QuizRunner questions={[question(1)]} scope="riddle" />);
    expect(screen.queryByRole("button", { name: "Maslahat" })).not.toBeInTheDocument();
  });

  it("maslahat ochilsa matn va «yarim XP» yozuvi chiqadi; javob va submit hintUsed=true bilan ketadi", async () => {
    render(<QuizRunner questions={[question(1)]} scope="era:temuriylar" difficulty="EASY" />);
    fireEvent.click(screen.getByRole("button", { name: "Maslahat" }));

    expect(await screen.findByText("Maslahat matni")).toBeInTheDocument();
    expect(screen.getByText("Maslahat bilan — yarim XP")).toBeInTheDocument();
    // ochilgach tugma yo'qoladi (bir marta)
    expect(screen.queryByRole("button", { name: "Maslahat" })).not.toBeInTheDocument();

    answerFirst();
    await screen.findByRole("status");
    expect(JSON.parse(callsTo("/api/quiz/answer")[0][1].body).hintUsed).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    await waitFor(() => expect(callsTo("/api/quiz/submit")).toHaveLength(1));
    expect(JSON.parse(callsTo("/api/quiz/submit")[0][1].body).answers).toEqual([
      { questionId: 1, chosenIndex: 0, hintUsed: true },
    ]);
  });

  it("javob berilgach «Maslahat» tugmasi yo'qoladi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    await screen.findByRole("status");
    expect(screen.queryByRole("button", { name: "Maslahat" })).not.toBeInTheDocument();
  });

  it("kartochkasiz savol: 404 — «Bu savolga maslahat yo'q», hintUsed belgilanmaydi", async () => {
    hintError = Object.assign(new Error("yo'q"), { status: 404 });
    render(<QuizRunner questions={[question(1)]} scope="era:temuriylar" />);
    fireEvent.click(screen.getByRole("button", { name: "Maslahat" }));
    expect(await screen.findByText("Bu savolga maslahat yo'q")).toBeInTheDocument();
    answerFirst();
    await screen.findByRole("status");
    expect(JSON.parse(callsTo("/api/quiz/answer")[0][1].body).hintUsed).toBe(false);
  });

  it("ruscha: maslahat hintRu bo'lsa shuni ko'rsatadi", async () => {
    switchLang("ru");
    apiMock.mockImplementation((path: string, init?: { body?: string }) =>
      path.startsWith("/api/quiz/hint/")
        ? Promise.resolve({ questionId: 1, hintUz: "Uz matn", hintRu: "Ru текст", factCardId: 10 })
        : server(path, init),
    );
    render(<QuizRunner questions={[question(1)]} scope="era:temuriylar" />);
    fireEvent.click(screen.getByRole("button", { name: "Подсказка" }));
    expect(await screen.findByText("Ru текст")).toBeInTheDocument();
    expect(screen.getByText("С подсказкой — половина XP")).toBeInTheDocument();
  });

  // ============================ B22: taymer pauzasi ============================

  it("taymerli rejim: tahlil ko'rinayotganda taymer to'xtaydi va o'zi keyingi savolga o'tmaydi", async () => {
    vi.useFakeTimers();
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="MEDIUM" timerSeconds={60} />);

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("58")).toBeInTheDocument();

    answerFirst();
    await act(async () => {}); // /api/quiz/answer javobi
    expect(screen.getByText(PAUSED)).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(20000);
    });
    // 20 soniyadan keyin ham tahlil joyida, taymer 58 da turibdi
    expect(screen.getByText("Savol 1")).toBeInTheDocument();
    expect(screen.getByText("58")).toBeInTheDocument();
    expect(screen.getByText(PAUSED)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
    expect(screen.queryByText(PAUSED)).not.toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("56")).toBeInTheDocument();
  });

  it("taymerli rejim: qo'lda «Keyingi →» pauzani tugatadi", async () => {
    vi.useFakeTimers();
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" difficulty="MEDIUM" timerSeconds={60} />);
    answerFirst();
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
    expect(screen.queryByText(PAUSED)).not.toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(3500);
    });
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
  });

  it("taymersiz rejimda pauza va avtomatik o'tish yo'q", async () => {
    vi.useFakeTimers();
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    await act(async () => {});
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Savol 1")).toBeInTheDocument();
  });

  it("natija ekrani: maslahat bilan berilgan javob «maslahat bilan» belgisini oladi", async () => {
    apiMock.mockImplementation((path: string, init?: { body?: string }) =>
      path === "/api/quiz/submit"
        ? Promise.resolve({
            ...RESULT,
            reviews: [{ ...RESULT.reviews[0], hintUsed: true }, RESULT.reviews[1]],
          })
        : server(path, init),
    );
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    fireEvent.click(screen.getByRole("button", { name: "Ha, yakunlash" }));
    expect(await screen.findByText("Sinov yakuni")).toBeInTheDocument();
    expect(screen.getAllByText("maslahat bilan")).toHaveLength(1);
  });

  it("natija ekrani: qalqon berilgani yoki ishlatilgani sababi bilan yoziladi", async () => {
    for (const [extra, text] of [
      [{ shieldGranted: true }, "🛡️ +1 qalqon: xatosiz test uchun!"],
      [{ shieldUsed: true }, "🛡️ Qalqon seriyangni saqladi"],
    ] as const) {
      apiMock.mockImplementation((path: string, init?: { body?: string }) =>
        path === "/api/quiz/submit" ? Promise.resolve({ ...RESULT, ...extra }) : server(path, init),
      );
      const { unmount } = render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
      answerFirst();
      fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
      fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
      fireEvent.click(screen.getByRole("button", { name: "Ha, yakunlash" }));
      expect(await screen.findByTestId("shield-line")).toHaveTextContent(text);
      unmount();
      localStorage.clear();
    }
  });

  it("natija ekrani: qalqon belgisi bo'lmasa qator chizilmaydi", async () => {
    render(<QuizRunner questions={QUESTIONS} scope="era:temuriylar" />);
    answerFirst();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    fireEvent.click(screen.getByRole("button", { name: "Ha, yakunlash" }));
    expect(await screen.findByText("Sinov yakuni")).toBeInTheDocument();
    expect(screen.queryByTestId("shield-line")).toBeNull();
  });
});
