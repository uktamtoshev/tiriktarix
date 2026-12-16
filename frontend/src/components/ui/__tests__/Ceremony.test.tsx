import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

/** W4.1: marosim — tugma birinchi kadrdan fokusda, Esc/tugma yopadi, fonga erta bosish e'tiborsiz. */
const buzzMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/haptics", () => ({ buzz: buzzMock, CELEBRATE_PATTERN: [1, 2, 3] }));
vi.mock("@/lib/sparks", () => ({ canSpark: () => false, fireSparks: vi.fn() }));

import Ceremony from "../Ceremony";

afterEach(() => {
  vi.useRealTimers();
  document.body.style.overflow = "";
});

function renderIt(onClose = vi.fn()) {
  const before = document.createElement("button");
  before.textContent = "oldingi";
  document.body.appendChild(before);
  before.focus();
  const r = render(
    <Ceremony overline="Yangi unvon" title="Bilimdon" text="Matn" emblem={<span>🏛️</span>} actionLabel="Davom etish" onClose={onClose} />,
  );
  return { ...r, onClose, before };
}

describe("Ceremony", () => {
  it("matn va tugma darrov bor, tugma fokusda, fon aylanmaydi, titraydi", () => {
    const { before } = renderIt();
    expect(screen.getByRole("dialog", { name: "Bilimdon" })).toBeInTheDocument();
    expect(screen.getByText("Yangi unvon")).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Davom etish" }));
    expect(document.body.style.overflow).toBe("hidden");
    expect(buzzMock).toHaveBeenCalledWith([1, 2, 3]);
    before.remove();
  });

  it("tugma va Esc yopadi — bir marta; yopilgach fokus qaytadi", () => {
    const { onClose, unmount, before } = renderIt();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Davom etish" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    expect(document.activeElement).toBe(before);
    expect(document.body.style.overflow).toBe("");
    before.remove();
  });

  it("fonga birinchi 350 ms ichida bosish e'tiborsiz, keyin yopadi", () => {
    const now = vi.spyOn(performance, "now");
    now.mockReturnValue(1000);
    const { onClose, before } = renderIt();
    const panel = screen.getByRole("dialog").lastElementChild as HTMLElement;
    now.mockReturnValue(1200);
    fireEvent.click(panel);
    expect(onClose).not.toHaveBeenCalled();
    now.mockReturnValue(1400);
    act(() => {
      fireEvent.click(panel);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    now.mockRestore();
    before.remove();
  });
});
