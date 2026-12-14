import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { useHtmlFlag } from "../useHtmlFlag";

function Flag({ on = true }: { on?: boolean }) {
  useHtmlFlag("data-focus", on);
  return null;
}

describe("useHtmlFlag", () => {
  it("ochiqda qo'yadi, yopilganda oladi; ikki komponentda oxirgisigacha turadi", () => {
    const a = render(<Flag />);
    const b = render(<Flag />);
    expect(document.documentElement.hasAttribute("data-focus")).toBe(true);
    a.unmount();
    expect(document.documentElement.hasAttribute("data-focus")).toBe(true);
    b.unmount();
    expect(document.documentElement.hasAttribute("data-focus")).toBe(false);
  });

  it("on=false — atribut qo'yilmaydi", () => {
    render(<Flag on={false} />);
    expect(document.documentElement.hasAttribute("data-focus")).toBe(false);
  });
});
