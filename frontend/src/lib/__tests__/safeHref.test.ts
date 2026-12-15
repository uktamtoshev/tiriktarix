import { describe, expect, it } from "vitest";
import { safeHref } from "../safeHref";

describe("safeHref", () => {
  it("http(s) va ichki yo'llarni o'tkazadi", () => {
    expect(safeHref("https://uz.wikipedia.org/wiki/Temur")).toBe("https://uz.wikipedia.org/wiki/Temur");
    expect(safeHref("http://example.uz")).toBe("http://example.uz");
    expect(safeHref("/davrlar/temuriylar")).toBe("/davrlar/temuriylar");
  });

  it("xavfli sxemalarni va protokolsiz tashqi manzilni to'xtatadi", () => {
    expect(safeHref("javascript:alert(1)")).toBeUndefined();
    expect(safeHref(" JavaScript:alert(1)")).toBeUndefined();
    expect(safeHref("data:text/html,<script>1</script>")).toBeUndefined();
    expect(safeHref("//evil.example")).toBeUndefined();
    expect(safeHref("/\\evil.example")).toBeUndefined();
    expect(safeHref("")).toBeUndefined();
    expect(safeHref(null)).toBeUndefined();
  });
});
