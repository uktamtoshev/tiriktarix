import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import FirstLessonChecklist from "../FirstLessonChecklist";
import FirstVisitTips from "../FirstVisitTips";
import { Lang, useLang } from "@/lib/lang";
import { markStep, STORAGE_KEY } from "@/lib/teacherOnboarding";
import type { TeacherClass } from "@/lib/api";

/**
 * «Birinchi dars» cheklisti: qadamlar ma'lumotdan hisoblanadi, «Yashirish»
 * kartani olib tashlaydi, til almashganda matn almashadi.
 */
const klass = (pupils: number): TeacherClass => ({ id: 5, code: "ABC123", nameUz: "7-A", schoolUz: null, pupils, activeWeek: 0 });

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
});

describe("FirstLessonChecklist", () => {
  it("sinf yo'q — 4 qadam, «0 / 4», 2-qadam tugmasi o'chirilgan", () => {
    render(<FirstLessonChecklist classes={[]} onCreateClass={() => {}} />);
    expect(screen.getByText("Birinchi dars: 4 qadam")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByText("0 / 4")).toBeInTheDocument();
    expect(screen.getByTestId("step-oquvchi-action")).toBeDisabled();
    expect(screen.getByTestId("step-hisobot-action")).toBeDisabled();
    expect(screen.getByTestId("step-jang-action")).toHaveAttribute("href", "/oqituvchi/jang");
  });

  it("1-qadam tugmasi onCreateClass ni chaqiradi", () => {
    const onCreate = vi.fn();
    render(<FirstLessonChecklist classes={[]} onCreateClass={onCreate} />);
    fireEvent.click(screen.getByTestId("step-sinf-action"));
    expect(onCreate).toHaveBeenCalledOnce();
  });

  it("3 o'quvchili sinf — «2 / 4», havolalar sinf sahifasiga", () => {
    render(<FirstLessonChecklist classes={[klass(3)]} onCreateClass={() => {}} />);
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
    expect(screen.getByTestId("step-sinf")).toHaveAttribute("data-done", "true");
    expect(screen.getByTestId("step-oquvchi")).toHaveAttribute("data-done", "true");
    expect(screen.getByTestId("step-hisobot-action")).toHaveAttribute("href", "/oqituvchi/sinf/5");
  });

  it("«Yashirish» — komponent yo'qoladi va holat saqlanadi", () => {
    const { container } = render(<FirstLessonChecklist classes={[]} onCreateClass={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Cheklistni yashirish" }));
    expect(container).toBeEmptyDOMElement();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}").hidden).toBe(true);
  });

  it("jang va hisobot belgilansa — 4/4 va karta yo'qoladi", () => {
    const { container } = render(<FirstLessonChecklist classes={[klass(2)]} onCreateClass={() => {}} />);
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
    act(() => {
      markStep("jang");
      markStep("hisobot");
    });
    expect(container).toBeEmptyDOMElement();
  });

  it("ruscha tilda ruscha matn", () => {
    switchLang("ru");
    render(<FirstLessonChecklist classes={[]} onCreateClass={() => {}} />);
    expect(screen.getByText("Первый урок: 4 шага")).toBeInTheDocument();
    expect(screen.getByText("Создать класс", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Памятка: первый урок за 45 минут →")).toBeInTheDocument();
  });
});

describe("FirstVisitTips", () => {
  it("uchta maslahat; «Tushunarli» ularni olib tashlaydi", () => {
    const { container } = render(<FirstVisitTips />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Tushunarli" }));
    expect(container).toBeEmptyDOMElement();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}").tipsSeen).toBe(true);
  });
});
