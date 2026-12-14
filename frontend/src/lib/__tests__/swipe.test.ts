import { describe, expect, it } from "vitest";
import { swipeVerdict } from "@/lib/swipe";

describe("swipeVerdict", () => {
  it("o'ngga — bilaman, chapga — bilmadim", () => {
    expect(swipeVerdict(120, 10)).toBe("known");
    expect(swipeVerdict(-120, 5)).toBe("unknown");
  });
  it("qisqa surish va tik aylantirish — hech narsa", () => {
    expect(swipeVerdict(40, 0)).toBeNull();
    expect(swipeVerdict(100, 90)).toBeNull();
  });
});
