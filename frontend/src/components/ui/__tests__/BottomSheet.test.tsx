import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import BottomSheet from "../BottomSheet";

describe("BottomSheet", () => {
  it("yopiq bo'lsa hech narsa chizmaydi", () => {
    render(<BottomSheet open={false} onClose={() => {}} title="Menyu">ichki</BottomSheet>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ochiq: sarlavha, mazmun, fon aylanmaydi", () => {
    render(<BottomSheet open onClose={() => {}} title="Menyu">ichki</BottomSheet>);
    expect(screen.getByRole("dialog", { name: "Menyu" })).toBeInTheDocument();
    expect(screen.getByText("ichki")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("✕, Esc va parda yopadi", () => {
    const onClose = vi.fn();
    render(<BottomSheet open onClose={onClose} title="Menyu" closeLabel="Yopish">ichki</BottomSheet>);
    fireEvent.click(screen.getByRole("button", { name: "Yopish" }));
    fireEvent.keyDown(document, { key: "Escape" });
    const backdrop = screen.getByTestId("bottom-sheet").firstElementChild as HTMLElement;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("yopilganda fon aylanishi qaytadi", () => {
    const { rerender } = render(<BottomSheet open onClose={() => {}} title="Menyu">x</BottomSheet>);
    rerender(<BottomSheet open={false} onClose={() => {}} title="Menyu">x</BottomSheet>);
    expect(document.body.style.overflow).toBe("");
  });
});
