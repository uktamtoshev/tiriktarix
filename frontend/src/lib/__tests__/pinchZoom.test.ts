import { describe, expect, it } from "vitest";
import { clampView, initialView, isTap, panBy, viewBoxOf, zoomAt } from "@/lib/pinchZoom";

const base = { w: 1000, h: 700 };

describe("pinchZoom", () => {
  it("boshida butun xarita", () => {
    expect(viewBoxOf(initialView(base), base)).toBe("0 0 1000 700");
  });

  it("nuqta atrofida kattalashtirish — o'sha nuqta joyida qoladi", () => {
    const v = zoomAt(initialView(base), 2, { x: 250, y: 175 }, base);
    expect(v.scale).toBe(2);
    // Chap-yuqori chorak markazi kattalashtirilganda ham ekran chorak nuqtasida
    expect(viewBoxOf(v, base)).toBe("125 87.5 500 350");
  });

  it("masshtab 1–6 oralig'ida qoladi", () => {
    expect(zoomAt(initialView(base), 100, { x: 500, y: 350 }, base).scale).toBe(6);
    expect(zoomAt(initialView(base), 0.1, { x: 500, y: 350 }, base).scale).toBe(1);
  });

  it("surish xaritadan tashqariga chiqarmaydi", () => {
    const v = zoomAt(initialView(base), 2, { x: 500, y: 350 }, base);
    const moved = panBy(v, 10_000, 10_000, 1, base);
    expect(viewBoxOf(moved, base)).toBe("0 0 500 350");
    expect(clampView({ scale: 1, cx: 0, cy: 0 }, base)).toEqual({ scale: 1, cx: 500, cy: 350 });
  });

  it("tap gestdan ajraladi: siljish yoki ikki barmoq — tap emas", () => {
    expect(isTap(3, false)).toBe(true);
    expect(isTap(12, false)).toBe(false);
    expect(isTap(0, true)).toBe(false);
  });
});
