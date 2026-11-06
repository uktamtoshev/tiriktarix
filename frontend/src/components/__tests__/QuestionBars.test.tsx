import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import QuestionBars from "../teacher/QuestionBars";
import type { QuestionStat } from "@/lib/teacher";

const stat: QuestionStat = {
  questionId: 1,
  questionUz: "Savol",
  questionRu: "Вопрос",
  options: ["Bir", "Ikki", "Uch", "To'rt"],
  optionsRu: ["Один", "Два", "Три", "Четыре"],
  correctIndex: 1,
  factCardId: 42,
  heroSlug: null,
  eraCode: "temuriylar",
  scopeLabel: "Temuriylar",
  scopeLabelRu: "Тимуриды",
  attempts: 8,
  pupils: 7,
  wrongPct: 75,
  distribution: [4, 2, 0, 1, 1],
  hintUsed: 3,
};

describe("QuestionBars", () => {
  it("har variant uchun son, javobsiz qator, to'g'ri javob matni va karta havolasi", () => {
    render(<QuestionBars stat={stat} lang="uz" />);

    const group = screen.getByRole("group", { name: "Javoblar taqsimoti" });
    expect(group.textContent).toContain("A");
    expect(screen.getByTitle("A: Bir — 4 marta")).toBeTruthy();
    expect(screen.getByTitle("B: Ikki — 2 marta (to'g'ri)")).toBeTruthy();
    expect(screen.getByTitle("javobsiz: 1")).toBeTruthy();
    // Variant matni ko'rinib turadi (faqat title emas): qatorda va «To'g'ri javob» da
    expect(screen.getAllByText("Ikki", { selector: "span" })).toHaveLength(2);
    expect(screen.getByText("Bir", { selector: "span" })).toBeTruthy();
    expect(screen.getByText("A: Bir — 4 marta", { selector: "span.sr-only" })).toBeTruthy();
    expect(screen.getByText("Maslahat bilan: 3")).toBeTruthy();

    const link = screen.getByRole("link", { name: "Kartani ko'rish →" });
    expect(link.getAttribute("href")).toBe("/kutubxona?karta=42");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("javobsiz yo'q va karta yo'q — qator va havola chizilmaydi", () => {
    render(<QuestionBars stat={{ ...stat, distribution: [4, 2, 0, 2, 0], factCardId: null, hintUsed: 0 }} lang="ru" />);

    expect(screen.queryByTitle(/без ответа/)).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getAllByText("Два", { selector: "span" })).toHaveLength(2);
    expect(screen.getByText(/Правильный ответ/)).toBeTruthy();
  });
});
