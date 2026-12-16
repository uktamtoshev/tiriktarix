import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import MicroLesson from "../MicroLesson";
import { Lang, useLang } from "@/lib/lang";
import { setLiteSetting } from "@/lib/lite";
import type { FactCard, Lesson, QuizQuestion, SubmitResult } from "@/lib/api";

/**
 * Mikro-dars (B71): kartalar bittadan, oxirgisida «Savollarga o'tish»; savol
 * darhol tekshiriladi (/api/quiz/check) va «Keyingi» chiqadi; yakunda submit
 * BIR marta, scope darsniki; natijada +XP, «tirik-xp» voqeasi, keyingi dars.
 */
const apiMock = vi.fn();
const fetchNextLessonMock = vi.fn();
const tellMascotMock = vi.fn();
const sparksMock = vi.fn();
vi.mock("@/lib/api", () => ({
  api: (...args: unknown[]) => apiMock(...args),
  fetchNextLesson: (...args: unknown[]) => fetchNextLessonMock(...args),
  getClientId: () => "bola-1",
  tellMascot: (...args: unknown[]) => tellMascotMock(...args),
}));
/* W4.5: oltin uchqunlar (lib/sparks) — canvas-confetti o'rniga */
vi.mock("@/lib/sparks", () => ({
  canSpark: () => true,
  fireSparks: (...a: unknown[]) => sparksMock(...a),
  fireSparksBurst: (...a: unknown[]) => sparksMock(...a),
}));

function card(id: number): FactCard {
  return {
    id,
    heroId: null,
    eraId: 3,
    topicUz: `Mavzu ${id}`,
    questionUz: null,
    factUz: `Fakt ${id}`,
    detailUz: null,
    hasDetail: false,
    source: "Manba kitobi",
    topicRu: `Тема ${id}`,
    factRu: `Факт ${id}`,
  };
}

function question(id: number): QuizQuestion {
  return {
    id,
    questionUz: `Savol ${id}`,
    options: [`A${id}`, `B${id}`, `C${id}`],
    questionRu: `Вопрос ${id}`,
    optionsRu: [`АР${id}`, `БР${id}`, `ВР${id}`],
  };
}

const LESSON: Lesson = {
  topic: "era:temuriylar",
  index: 3,
  total: 12,
  cycleDone: false,
  cards: [card(1), card(2)],
  questions: [question(10), question(11)],
  scope: "lesson:era:temuriylar:3",
};

/** To'g'ri javob — har savolda 1-variant (B). */
function checkResponse(questionId: number, chosenIndex: number) {
  return {
    questionId,
    chosenIndex,
    correctIndex: 1,
    correct: chosenIndex === 1,
    explanationUz: "Izoh matni",
    explanationRu: "Текст пояснения",
  };
}

const RESULT = {
  score: 2,
  total: 2,
  xpEarned: 10,
  totalXp: 110,
  streakDays: 1,
  firstAttempt: true,
  reviews: [],
  newlyUnlocked: [],
} as unknown as SubmitResult;

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  apiMock.mockReset();
  fetchNextLessonMock.mockReset();
  tellMascotMock.mockReset();
  sparksMock.mockReset();
  setLiteSetting("off");
  switchLang("uz");
  window.scrollTo = vi.fn();
  apiMock.mockImplementation((path: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (path === "/api/quiz/check") return Promise.resolve(checkResponse(body.questionId, body.chosenIndex));
    if (path === "/api/quiz/submit") return Promise.resolve(RESULT);
    return Promise.reject(new Error(`kutilmagan so'rov: ${path}`));
  });
});

/** Kartalarni o'qib, savollarga o'tadi. */
function toQuestions() {
  fireEvent.click(screen.getByRole("button", { name: "Keyingi karta →" }));
  fireEvent.click(screen.getByRole("button", { name: "Savollarga o'tish →" }));
}

describe("MicroLesson", () => {
  it("sarlavha va kartalar bittadan; oxirgi kartada «Savollarga o'tish»", () => {
    render(<MicroLesson lesson={LESSON} backHref="/davrlar/temuriylar" />);

    expect(screen.getByText("Mikro-dars 4 / 12 · ~3 daqiqa")).toBeInTheDocument();
    expect(screen.getByText("Karta 1 / 2")).toBeInTheDocument();
    expect(screen.getByText("Fakt 1")).toBeInTheDocument();
    expect(screen.queryByText("Fakt 2")).toBeNull();
    expect(screen.queryByRole("button", { name: "Savollarga o'tish →" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Keyingi karta →" }));
    expect(screen.getByText("Karta 2 / 2")).toBeInTheDocument();
    expect(screen.getByText("Fakt 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Savollarga o'tish →" })).toBeInTheDocument();
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("savol: javob darhol tekshiriladi, asl indeks ketadi, rangli izoh va «Keyingi» chiqadi", async () => {
    render(<MicroLesson lesson={LESSON} backHref="/davrlar/temuriylar" />);
    toQuestions();

    expect(screen.getByText("Savol 1 / 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Keyingi →" })).toBeNull();

    // Variantlar aralash — matn bo'yicha topamiz; B10 — to'g'ri (asl indeks 1)
    fireEvent.click(screen.getByText("A10"));

    await waitFor(() => expect(screen.getByTestId("lesson-feedback")).toBeInTheDocument());
    expect(apiMock).toHaveBeenCalledWith(
      "/api/quiz/check",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ questionId: 10, chosenIndex: 0 }) }),
    );
    expect(screen.getByText("Noto'g'ri…")).toBeInTheDocument();
    expect(screen.getByText("Izoh matni")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Keyingi →" })).toBeInTheDocument();
    // javobdan keyin variantlar qulflanadi
    // (to'g'ri javob matni izohda ham bor — variant ro'yxatdagi birinchisi)
    expect(screen.getAllByText("B10")[0].closest("button")).toBeDisabled();
  });

  it("to'g'ri javobda «To'g'ri!» chiqadi", async () => {
    render(<MicroLesson lesson={LESSON} backHref="/davrlar/temuriylar" />);
    toQuestions();
    fireEvent.click(screen.getByText("B10"));
    await waitFor(() => expect(screen.getByText("To'g'ri! ✔")).toBeInTheDocument());
  });

  it("yakun: submit BIR marta darsning scope i bilan; +XP, tirik-xp voqeasi, konfetti", async () => {
    const xpEvents = vi.fn();
    window.addEventListener("tirik-xp", xpEvents);
    render(<MicroLesson lesson={LESSON} backHref="/davrlar/temuriylar" />);
    toQuestions();

    fireEvent.click(screen.getByText("B10"));
    await screen.findByRole("button", { name: "Keyingi →" });
    fireEvent.click(screen.getByRole("button", { name: "Keyingi →" }));
    fireEvent.click(screen.getByText("B11"));
    const finish = await screen.findByRole("button", { name: "Yakunlash" });
    // ikki marta tez bosish ikkita submit yubormasin
    fireEvent.click(finish);
    fireEvent.click(finish);

    expect(await screen.findByTestId("lesson-result")).toBeInTheDocument();
    const submits = apiMock.mock.calls.filter((c) => c[0] === "/api/quiz/submit");
    expect(submits).toHaveLength(1);
    expect(JSON.parse(submits[0][1].body)).toEqual({
      clientId: "bola-1",
      scope: "lesson:era:temuriylar:3",
      difficulty: "EASY",
      answers: [
        { questionId: 10, chosenIndex: 1, hintUsed: false },
        { questionId: 11, chosenIndex: 1, hintUsed: false },
      ],
    });
    expect(screen.getByTestId("lesson-xp")).toHaveTextContent("+10 XP");
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(xpEvents).toHaveBeenCalledTimes(1);
    expect(tellMascotMock).toHaveBeenCalledWith("celebrate", "Dars tugadi! +10 XP");
    await waitFor(() => expect(sparksMock).toHaveBeenCalled());
    expect(screen.getByRole("link", { name: "Davrga qaytish" })).toHaveAttribute("href", "/davrlar/temuriylar");
    window.removeEventListener("tirik-xp", xpEvents);
  });

  it("takroriy dars: XP yo'q — mashq rejimi yozuvi", async () => {
    apiMock.mockImplementation((path: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (path === "/api/quiz/check") return Promise.resolve(checkResponse(body.questionId, body.chosenIndex));
      return Promise.resolve({ ...RESULT, xpEarned: 0, firstAttempt: false });
    });
    render(<MicroLesson lesson={{ ...LESSON, questions: [question(10)] }} backHref="/davrlar/temuriylar" />);
    toQuestions();
    fireEvent.click(screen.getByText("B10"));
    fireEvent.click(await screen.findByRole("button", { name: "Yakunlash" }));

    expect(await screen.findByText("Mashq rejimi — XP birinchi urinishda beriladi")).toBeInTheDocument();
    expect(screen.queryByTestId("lesson-xp")).toBeNull();
  });

  it("submit yiqilsa: xato yoziladi va qayta bosish mumkin", async () => {
    let fail = true;
    apiMock.mockImplementation((path: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (path === "/api/quiz/check") return Promise.resolve(checkResponse(body.questionId, body.chosenIndex));
      if (fail) return Promise.reject(new Error("tarmoq"));
      return Promise.resolve(RESULT);
    });
    render(<MicroLesson lesson={{ ...LESSON, questions: [question(10)] }} backHref="/davrlar/temuriylar" />);
    toQuestions();
    fireEvent.click(screen.getByText("B10"));
    fireEvent.click(await screen.findByRole("button", { name: "Yakunlash" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Natijani yuborib bo'lmadi");
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Yakunlash" }));
    expect(await screen.findByTestId("lesson-result")).toBeInTheDocument();
  });

  it("«Keyingi dars» serverdan yangisini oladi va birinchi kartadan boshlaydi", async () => {
    fetchNextLessonMock.mockResolvedValue({
      ...LESSON,
      index: 4,
      cards: [card(7), card(8)],
      questions: [question(20)],
      scope: "lesson:era:temuriylar:4",
    });
    render(<MicroLesson lesson={{ ...LESSON, questions: [question(10)] }} backHref="/davrlar/temuriylar" />);
    toQuestions();
    fireEvent.click(screen.getByText("B10"));
    fireEvent.click(await screen.findByRole("button", { name: "Yakunlash" }));
    fireEvent.click(await screen.findByRole("button", { name: "Keyingi dars →" }));

    expect(await screen.findByText("Mikro-dars 5 / 12 · ~3 daqiqa")).toBeInTheDocument();
    expect(fetchNextLessonMock).toHaveBeenCalledWith("era", "temuriylar");
    expect(screen.getByText("Fakt 7")).toBeInTheDocument();
    expect(screen.getByText("Karta 1 / 2")).toBeInTheDocument();
  });

  it("barcha darslar o'tilgan: sarlavha «takrorlash»", () => {
    render(<MicroLesson lesson={{ ...LESSON, index: 0, cycleDone: true }} backHref="/davrlar/temuriylar" />);
    expect(screen.getByText("Hamma darslar o'tildi — takrorlash")).toBeInTheDocument();
  });

  it("ruscha: matnlar va kartochka/savol ruscha tarjimada", async () => {
    switchLang("ru");
    render(<MicroLesson lesson={LESSON} backHref="/davrlar/temuriylar" />);

    expect(screen.getByText("Микро-урок 4 / 12 · ~3 минуты")).toBeInTheDocument();
    expect(screen.getByText("Тема 1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Следующая карточка →" }));
    fireEvent.click(screen.getByRole("button", { name: "К вопросам →" }));
    expect(screen.getByText("Вопрос 10")).toBeInTheDocument();
    fireEvent.click(screen.getByText("БР10"));
    await waitFor(() => expect(screen.getByText("Верно! ✔")).toBeInTheDocument());
    expect(screen.getByText("Текст пояснения")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Далее →" })).toBeInTheDocument();
  });

  it("engil rejimda konfetti yo'q", async () => {
    setLiteSetting("on");
    render(<MicroLesson lesson={{ ...LESSON, questions: [question(10)] }} backHref="/davrlar/temuriylar" />);
    toQuestions();
    fireEvent.click(screen.getByText("B10"));
    fireEvent.click(await screen.findByRole("button", { name: "Yakunlash" }));

    expect(await screen.findByTestId("lesson-xp")).toBeInTheDocument();
    await act(async () => {
      await Promise.resolve();
    });
    expect(sparksMock).not.toHaveBeenCalled();
  });

  it("qahramon darsida orqaga havola ajdodga qaytaradi", async () => {
    render(
      <MicroLesson
        lesson={{ ...LESSON, topic: "hero:amir-temur", questions: [question(10)] }}
        backHref="/qahramonlar/amir-temur"
      />,
    );
    toQuestions();
    fireEvent.click(screen.getByText("B10"));
    fireEvent.click(await screen.findByRole("button", { name: "Yakunlash" }));
    expect(await screen.findByRole("link", { name: "Ajdodga qaytish" })).toHaveAttribute(
      "href",
      "/qahramonlar/amir-temur",
    );
  });
});
