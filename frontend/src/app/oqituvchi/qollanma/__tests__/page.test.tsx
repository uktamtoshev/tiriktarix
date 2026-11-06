import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import QollanmaPage from "../page";
import { Lang, useLang } from "@/lib/lang";

/** Qo'llanma: 4 bo'lim reja, 8 savol, chop etish tugmasi; til almashsa matn almashadi. */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  switchLang("uz");
});

describe("Qo'llanma sahifasi", () => {
  it("8 savol, 4 bo'lim va chop etish tugmasi", () => {
    render(<QollanmaPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Birinchi dars 45 daqiqada" })).toBeInTheDocument();
    expect(within(screen.getByTestId("faq")).getAllByRole("term")).toHaveLength(8);
    expect(screen.getByText("0–5 daqiqa")).toBeInTheDocument();
    expect(screen.getByText("35–45 daqiqa")).toBeInTheDocument();
    const print = vi.fn();
    vi.stubGlobal("print", print);
    fireEvent.click(screen.getByRole("button", { name: "Chop etish" }));
    expect(print).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it("ruscha tilda hamma matn ruscha", () => {
    switchLang("ru");
    render(<QollanmaPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Первый урок за 45 минут" })).toBeInTheDocument();
    expect(within(screen.getByTestId("faq")).getAllByRole("term")).toHaveLength(8);
    expect(screen.getByRole("button", { name: "Распечатать" })).toBeInTheDocument();
  });
});
