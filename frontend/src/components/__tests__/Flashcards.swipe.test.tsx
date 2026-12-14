import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Flashcards from "../Flashcards";

vi.mock("@/lib/api", async (orig) => ({
  ...(await orig<typeof import("@/lib/api")>()),
  reportCardSession: vi.fn(() => Promise.resolve()),
  tellMascot: vi.fn(),
}));

const deck = [
  { key: "a", frontUz: "Savol A", backUz: "Javob A", subjectUz: null, href: null },
  { key: "b", frontUz: "Savol B", backUz: "Javob B", subjectUz: null, href: null },
];

function pointer(el: Element, type: string, x: number, y = 0) {
  // jsdom da PointerEvent yo'q — koordinatalarni MouseEvent orqali beramiz
  fireEvent(el, new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }));
}

describe("Flashcards — surish (M8.5)", () => {
  it("o'ngga surish «Bilaman» deb belgilab keyingi kartaga o'tadi, ag'darmaydi", () => {
    render(<Flashcards filteredCards={[]} preset={{ cards: deck as never, title: "t" } as never} onExit={() => {}} />);
    const card = screen.getByTestId("flashcard");
    expect(card).toHaveTextContent("Savol A");
    pointer(card, "pointerdown", 100);
    pointer(card, "pointermove", 260);
    pointer(card, "pointerup", 260);
    fireEvent.click(card.querySelector("button")!);
    expect(screen.getByTestId("flashcard")).toHaveTextContent("Savol B");
    expect(screen.getByTestId("flashcard")).toHaveAttribute("data-flipped", "false");
    expect(screen.getByText(/✓ 1/)).toBeInTheDocument();
  });
});
