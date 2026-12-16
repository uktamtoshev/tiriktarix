import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import YearDrum from "../YearDrum";

/** W5.2: yil matni darhol o'qiladi; faqat raqamlar barabanda, qo'shimchalar — matn. */
describe("YearDrum", () => {
  it("to'liq yil sr-only da, baraban aria-hidden", () => {
    const { container } = render(<YearDrum text="329 m.a. — 1991" />);
    expect(screen.getByText("329 m.a. — 1991")).toHaveClass("sr-only");
    const drum = container.querySelector("[data-year-drum]")!;
    expect(drum).toHaveAttribute("aria-hidden", "true");
    const digits = [...drum.querySelectorAll("[data-digit]")].map((d) => d.getAttribute("data-digit"));
    expect(digits).toEqual(["3", "2", "9", "1", "9", "9", "1"]);
    expect(drum.textContent).toContain(" m.a. — ");
  });

  it("kirill qo'shimchasi va «hozirgacha» raqamga aylanmaydi; yakuniy holat inline", () => {
    const { container } = render(<YearDrum text="1991 — ҳозиргача" />);
    expect(container.querySelectorAll("[data-digit]")).toHaveLength(4);
    const col = container.querySelector<HTMLElement>("[data-digit='9'] .tt-drum-col")!;
    // 9 + 10 = 19-qator, har biri 1.2em
    expect(col.style.transform).toBe("translateY(-22.8em)");
  });
});
