import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import KitSlides, { buildSlides } from "../KitSlides";
import type { LessonKit } from "@/lib/teacher";

/** «Slaydlar» (B92): tartib, savolda javobni ochish, klaviatura va bo'sh bo'limlar. */
function kit(over: Partial<LessonKit> = {}): LessonKit {
  return {
    eraCode: "temuriylar",
    eraNameUz: "Temuriylar davri",
    eraNameRu: "Эпоха Темуридов",
    grades: [7],
    questions: [0, 1].map((i) => ({
      id: i + 1,
      questionUz: `Savol ${i + 1}`,
      questionRu: null,
      options: ["a1", "a2", "a3", "a4"],
      optionsRu: null,
      correctIndex: 2,
      explanationUz: `Izoh ${i + 1}`,
      explanationRu: null,
      heroSlug: null,
      heroNameUz: null,
      heroNameRu: null,
    })),
    heroes: [{ slug: "temur", nameUz: "Amir Temur", nameRu: null, titleUz: "Sohibqiron", titleRu: null, portraitUrl: null, questionCount: 3 }],
    film: null,
    filmQuestions: [],
    chatPrompts: [],
    events: [
      { id: 2, titleUz: "Ikkinchi voqea", titleRu: null, yearFrom: 1400 },
      { id: 1, titleUz: "Birinchi voqea", titleRu: null, yearFrom: 1370 },
    ],
    games: [],
    ...over,
  };
}

afterEach(cleanup);

describe("KitSlides", () => {
  it("slaydlar tartibi: sarlavha, voqealar, ajdodlar, kirish, savollar, yakun", () => {
    expect(buildSlides(kit()).map((s) => s.kind)).toEqual(["title", "events", "heroes", "intro", "question", "question", "end"]);
  });

  it("bo'sh bo'limlar tushirib qoldiriladi", () => {
    const k = kit({ events: [], heroes: [], questions: [] });
    expect(buildSlides(k).map((s) => s.kind)).toEqual(["title", "end"]);
  });

  it("→ keyingi slaydga o'tadi, voqealar yil bo'yicha tartiblanadi", () => {
    render(<KitSlides kit={kit()} backHref="/oqituvchi/dars/temuriylar" />);
    expect(screen.getByRole("heading", { name: /Temuriylar davri/ })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    const items = screen.getAllByRole("listitem").map((li) => li.textContent ?? "");
    expect(items[0]).toContain("Birinchi voqea");
    expect(items[1]).toContain("Ikkinchi voqea");
  });

  it("savolda avval javob ochiladi, keyin keyingi slayd; ← javobni yopadi", () => {
    render(<KitSlides kit={kit()} backHref="/x" />);
    for (let i = 0; i < 4; i++) fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("Savol 1")).toBeInTheDocument();
    expect(screen.queryByTestId("slide-explanation")).toBeNull();

    fireEvent.keyDown(window, { key: " " });
    expect(screen.getByTestId("slide-explanation").textContent).toContain("Izoh 1");
    const good = screen.getAllByRole("listitem").filter((li) => li.getAttribute("data-correct") === "true");
    expect(good).toHaveLength(1);
    expect(good[0].textContent).toContain("a3");

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.queryByTestId("slide-explanation")).toBeNull();
    expect(screen.getByText("Savol 1")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("Savol 2")).toBeInTheDocument();
  });

  it("tugmalar: «Javobni ko'rsatish», oxirgi slaydda «Oldinga» o'chiq, orqaga havola bor", () => {
    render(<KitSlides kit={kit({ events: [], heroes: [] })} backHref="/oqituvchi/dars/temuriylar" />);
    expect(screen.getByRole("link", { name: /Darsga qaytish/ })).toHaveAttribute("href", "/oqituvchi/dars/temuriylar");
    fireEvent.click(screen.getByRole("button", { name: "Oldinga" })); // intro
    fireEvent.click(screen.getByRole("button", { name: "Oldinga" })); // savol 1
    expect(screen.getByRole("button", { name: "Javobni ko'rsatish" })).toBeInTheDocument();
    for (let i = 0; i < 6; i++) fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("Dars tugadi")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Oldinga" })).toBeDisabled();
  });
});
