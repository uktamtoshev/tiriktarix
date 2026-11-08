import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import LessonKitCard from "../LessonKitCard";
import { Lang, useLang } from "@/lib/lang";
import type { LessonKit } from "@/lib/teacher";

/** «Bugungi dars» to'plami (B64): bo'sh film holati, javobni ochish, matnni nusxalash, til almashinuvi. */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

function kit(over: Partial<LessonKit> = {}): LessonKit {
  return {
    eraCode: "temuriylar",
    eraNameUz: "Temuriylar davri",
    eraNameRu: "Эпоха Темуридов",
    grades: [7],
    questions: Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      questionUz: `Savol raqami ${i + 1}`,
      questionRu: `Вопрос номер ${i + 1}`,
      options: ["birinchi", "ikkinchi", "uchinchi", "to'rtinchi"],
      optionsRu: ["первый", "второй", "третий", "четвёртый"],
      correctIndex: 2,
      explanationUz: `Izoh ${i + 1}`,
      explanationRu: `Пояснение ${i + 1}`,
      heroSlug: null,
      heroNameUz: null,
      heroNameRu: null,
    })),
    heroes: [],
    film: null,
    filmQuestions: [],
    chatPrompts: [],
    events: [{ id: 1, titleUz: "Voqea bir", titleRu: "Событие один", yearFrom: 1370 }],
    games: ["tezkor", "qaysi-davr"],
    ...over,
  };
}

const writeText = vi.fn();

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  writeText.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LessonKitCard", () => {
  it("film yo'q bo'lsa — bo'sh holat matni", () => {
    render(<LessonKitCard kit={kit({ film: null })} />);
    expect(screen.getByText("Bu davr uchun film hali yo'q")).toBeInTheDocument();
  });

  it("savolni ochish to'g'ri variantni ko'rsatadi, yopiqda variantlar yo'q", () => {
    render(<LessonKitCard kit={kit()} />);
    expect(screen.queryByTestId("correct-option")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /1-savol: Savol raqami 1$/ }));
    const correct = screen.getByTestId("correct-option");
    expect(correct).toHaveTextContent("uchinchi");
    expect(screen.getByText("Izoh 1")).toBeInTheDocument();
  });

  it("nusxa tugmasi 10 ta savolni to'g'ri javob belgisi bilan buferga yozadi", async () => {
    render(<LessonKitCard kit={kit()} />);
    fireEvent.click(screen.getByRole("button", { name: "Nusxa: savollar matni" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain("1. Savol raqami 1");
    expect(text).toContain("10. Savol raqami 10");
    expect(text.match(/ ✓/g)).toHaveLength(10);
    expect(text).toContain("C) uchinchi ✓");
    expect(await screen.findByText("Savollar nusxalandi")).toBeInTheDocument();
  });

  it("6 plitka va o'yin havolalari proyektor rejimida", () => {
    render(<LessonKitCard kit={kit()} classes={[{ id: 5, nameUz: "7-A" }]} classId={5} />);
    expect(screen.getByRole("link", { name: "Tezkor takror" }).getAttribute("href")).toContain("projector=1");
    expect(screen.getByRole("link", { name: "Qaysi davr?" }).getAttribute("href")).toContain("era=temuriylar");
    const assign = screen.getByRole("link", { name: /Topshiriq yaratish/ }).getAttribute("href") ?? "";
    expect(assign).toContain("/oqituvchi/sinf/5");
    expect(assign).toContain("due=7");
  });

  it("ruscha rejimda matnlar almashadi", () => {
    switchLang("ru");
    render(<LessonKitCard kit={kit()} />);
    expect(screen.getByText("Для этой эпохи пока нет фильма")).toBeInTheDocument();
    expect(screen.getByText("Начать урок")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Копировать текст вопросов" })).toBeInTheDocument();
  });

  it("clipboard xato bersa — xabar ko'rsatiladi, sahifa yiqilmaydi", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    render(<LessonKitCard kit={kit()} />);
    fireEvent.click(screen.getByRole("button", { name: "Nusxa: savollar matni" }));
    expect(await screen.findByText("Nusxalab bo'lmadi")).toBeInTheDocument();
  });
});
