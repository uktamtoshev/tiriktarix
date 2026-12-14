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

// jsdom da PointerEvent yo'q — clientY ni MouseEvent orqali beramiz
describe("BottomSheet — tortib yopish", () => {
  it("tutqichni 80 px dan ko'p pastga tortish yopadi (tez tortishda ham)", () => {
    const onClose = vi.fn();
    render(<BottomSheet open onClose={onClose} title="Menyu">x</BottomSheet>);
    const handle = screen.getByTestId("sheet-handle");
    fireEvent(handle, new MouseEvent("pointerdown", { clientY: 100, bubbles: true }));
    fireEvent(handle, new MouseEvent("pointerup", { clientY: 260, bubbles: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it("qisqa tortish yopmaydi", () => {
    const onClose = vi.fn();
    render(<BottomSheet open onClose={onClose} title="Menyu">x</BottomSheet>);
    const handle = screen.getByTestId("sheet-handle");
    fireEvent(handle, new MouseEvent("pointerdown", { clientY: 100, bubbles: true }));
    fireEvent(handle, new MouseEvent("pointerup", { clientY: 140, bubbles: true }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
