import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import AnswerGrid, { columnPercents } from "../teacher/AnswerGrid";
import type { QuestionGrid } from "@/lib/teacher";

/**
 * Ustun × o'quvchi × savol jadvali (B57): 2 o'quvchi × 3 savol.
 * Anna: 1-savol to'g'ri, 2-savol xato, 3-savolga javob yo'q.
 * Bobur: 1-savol xato, 2-savol xato, 3-savol to'g'ri.
 */
const grid: QuestionGrid = {
  assignmentId: 1,
  questions: [
    { id: 10, questionUz: "Birinchi savol", questionRu: "Первый вопрос" },
    { id: 11, questionUz: "Ikkinchi savol", questionRu: null },
    { id: 12, questionUz: "Uchinchi savol", questionRu: "Третий вопрос" },
  ],
  pupils: [
    { profileId: 7, name: "Anna" },
    { profileId: 8, name: "Bobur" },
  ],
  cells: {
    "7": { "10": "OK", "11": "WRONG" },
    "8": { "10": "WRONG", "11": "WRONG", "12": "OK" },
  },
};

describe("AnswerGrid", () => {
  it("✔ / ✕ / bo'sh kataklar va ustun foizlari", () => {
    render(<AnswerGrid grid={grid} lang="uz" />);

    const annaRow = screen.getByRole("row", { name: /Anna/ });
    const annaCells = within(annaRow).getAllByRole("cell");
    expect(annaCells.map((c) => c.querySelector("[aria-hidden]")?.textContent)).toEqual(["✔", "✕", ""]);
    expect(annaCells.map((c) => c.getAttribute("data-cell"))).toEqual(["OK", "WRONG", "EMPTY"]);

    const boburCells = within(screen.getByRole("row", { name: /Bobur/ })).getAllByRole("cell");
    expect(boburCells.map((c) => c.querySelector("[aria-hidden]")?.textContent)).toEqual(["✕", "✕", "✔"]);

    // 1-ustun: 1 ta to'g'ri / 2 ta javob = 50 %; 2-ustun: 0 %; 3-ustun: faqat Bobur javob bergan = 100 %
    const footer = screen.getByRole("row", { name: /% to'g'ri/ });
    expect(within(footer).getAllByRole("cell").map((c) => c.textContent)).toEqual(["50%", "0%", "100%"]);
  });

  it("columnPercents: hech kim javob bermagan ustun — null", () => {
    expect(columnPercents(grid)).toEqual([50, 0, 100]);
    expect(columnPercents({ ...grid, cells: {} })).toEqual([null, null, null]);
  });

  it("ruscha: ruscha sarlavhalar va savol matni (yo'q bo'lsa o'zbekcha)", () => {
    render(<AnswerGrid grid={grid} lang="ru" />);
    expect(screen.getByRole("row", { name: /% верных/ })).toBeTruthy();
    expect(screen.getByText("Первый вопрос")).toBeTruthy();
    expect(screen.getByText("Ikkinchi savol")).toBeTruthy();
  });

  it("savollar yoki o'quvchilar bo'lmasa — jadval o'rniga izoh", () => {
    render(<AnswerGrid grid={{ ...grid, questions: [] }} lang="uz" />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Hali savollarga javoblar yo'q.")).toBeTruthy();
  });
});
