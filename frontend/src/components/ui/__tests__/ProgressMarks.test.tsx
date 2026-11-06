import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

/**
 * Engil rejim `useLite` orqali o'qiladi — uni sinovdan boshqariladigan qilib
 * almashtiramiz. Til sukut bo'yicha o'zbekcha.
 */
const lite = vi.hoisted(() => ({ value: false }));
vi.mock("@/lib/lite", () => ({ useLite: () => lite.value }));

import { EraProgressBadge, HeroProgressDots } from "../ProgressMarks";

beforeEach(() => {
  lite.value = false;
});

describe("EraProgressBadge", () => {
  it("natija yo'q — «Hali yechilmagan»", () => {
    render(<EraProgressBadge entry={undefined} />);
    expect(screen.getByText("Hali yechilmagan")).toBeInTheDocument();
  });

  it("natija bor — matn va halqa (svg)", () => {
    const { container } = render(
      <EraProgressBadge entry={{ best: 14, total: 20, difficulty: "HARD", attempts: 2 }} />,
    );
    expect(screen.getByText("Eng yaxshi: 14/20 · Qiyin")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("to'liq natijada halqa feruza rangda", () => {
    const { container } = render(
      <EraProgressBadge entry={{ best: 20, total: 20, difficulty: "EASY", attempts: 1 }} />,
    );
    const arcs = container.querySelectorAll("circle");
    expect(arcs[1]).toHaveClass("text-feruza-bright");
  });

  it("engil rejimda svg yo'q, faqat matn", () => {
    lite.value = true;
    const { container } = render(
      <EraProgressBadge entry={{ best: 14, total: 20, difficulty: "MEDIUM", attempts: 1 }} />,
    );
    expect(screen.getByText("Eng yaxshi: 14/20 · O'rta")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("HeroProgressDots", () => {
  it("suhbat ham, mini-test ham bor — ikkala nuqta faol", () => {
    const { container } = render(
      <HeroProgressDots entry={{ talked: true, quizBest: 4, quizTotal: 5, attempts: 1 }} />,
    );
    const items = container.querySelectorAll("[data-active]");
    expect(items).toHaveLength(2);
    expect(Array.from(items).map((i) => i.getAttribute("data-active"))).toEqual(["true", "true"]);
    expect(screen.getByText("gaplashilgan")).toBeInTheDocument();
    expect(screen.getByText("mini-test")).toBeInTheDocument();
    // Holat matn bilan beriladi (ekran o'quvchi uchun), faqat faol nuqtada ✓ bor
    expect(container.querySelectorAll(".sr-only")).toHaveLength(2);
    expect(container.querySelectorAll(".sr-only")[0]).toHaveTextContent(": bor");
    expect(container.textContent).toContain("✓");
  });

  it("faqat suhbat — mini-test nuqtasi o'chiq", () => {
    const { container } = render(
      <HeroProgressDots entry={{ talked: true, quizBest: null, quizTotal: null, attempts: 0 }} />,
    );
    const items = container.querySelectorAll("[data-active]");
    expect(Array.from(items).map((i) => i.getAttribute("data-active"))).toEqual(["true", "false"]);
  });

  it("ma'lumot yo'q — ikkala nuqta o'chiq, yozuvlar turadi", () => {
    const { container } = render(<HeroProgressDots entry={undefined} />);
    const items = container.querySelectorAll("[data-active]");
    expect(Array.from(items).map((i) => i.getAttribute("data-active"))).toEqual(["false", "false"]);
    expect(screen.getByText("gaplashilgan")).toBeInTheDocument();
    // Bajarilmagan nuqtada ✓ yo'q, ekran o'quvchi «hali yo'q» deb eshitadi
    expect(container.textContent).not.toContain("✓");
    expect(container.querySelectorAll(".sr-only")[1]).toHaveTextContent(": hali yo'q");
  });

  it("engil rejimda nuqtalar o'rniga matn", () => {
    lite.value = true;
    const { container, rerender } = render(
      <HeroProgressDots entry={{ talked: true, quizBest: 3, quizTotal: 5, attempts: 1 }} />,
    );
    expect(screen.getByText("✓ suhbat · ✓ test")).toBeInTheDocument();
    expect(container.querySelector("[data-active]")).toBeNull();

    rerender(<HeroProgressDots entry={undefined} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
