import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import JangBoard from "../JangBoard";
import JangScoreboard from "../JangScoreboard";
import { Lang, useLang } from "@/lib/lang";
import { answer, createGame } from "@/lib/sinfJangi";
import type { QuizQuestion } from "@/lib/api";

/** Doska: 16 ta aria-label li tugma, ochilgan plitka o'chiq; tablo joriy jamoani ko'rsatadi. */
const questions: QuizQuestion[] = Array.from({ length: 16 }, (_, i) => ({
  id: i + 1, questionUz: `Savol ${i + 1}`, options: ["a", "b", "c", "d"], questionRu: null, optionsRu: null,
}));

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
});

describe("JangBoard", () => {
  it("16 ta tugma, har birida Lavha N", () => {
    const game = createGame(questions, ["A", "B"], true, () => 0.5);
    render(<JangBoard game={game} onPick={() => {}} />);
    expect(screen.getAllByRole("button")).toHaveLength(16);
    expect(screen.getByLabelText("Lavha 7")).toBeInTheDocument();
  });

  it("bosilsa onPick, ochilgan plitka o'chiq", () => {
    const onPick = vi.fn();
    const game = answer(createGame(questions, ["A", "B"], false, () => 0.5), 2, true);
    render(<JangBoard game={game} onPick={onPick} />);
    fireEvent.click(screen.getByLabelText("Lavha 1"));
    expect(onPick).toHaveBeenCalledWith(0);
    const used = screen.getByLabelText("Lavha 3 · to'g'ri");
    expect(used).toBeDisabled();
  });

  it("ruscha yorliqlar", () => {
    switchLang("ru");
    const game = createGame(questions, ["A", "B"], false, () => 0.5);
    render(<JangBoard game={game} onPick={() => {}} />);
    expect(screen.getByLabelText("Плитка 1")).toBeInTheDocument();
  });
});

describe("JangScoreboard", () => {
  it("navbat jamoasi ko'rsatiladi", () => {
    const game = createGame(questions, ["Temuriylar", "Somoniylar", "Xorazmshohlar"], false);
    render(<JangScoreboard teams={game.teams} turn={1} />);
    expect(screen.getByText("Navbat: Somoniylar")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });
});
