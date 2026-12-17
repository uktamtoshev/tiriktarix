import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import EraPath, { pathNodes } from "../EraPath";
import type { Hero, ProgressSummary } from "@/lib/api";

let impl: () => Promise<ProgressSummary> = () => Promise.resolve({ eras: {}, heroes: {}, films: [] });
let calls = 0;
vi.mock("@/lib/api", async (orig) => ({
  ...(await orig<typeof import("@/lib/api")>()),
  fetchProgressSummary: () => {
    calls++;
    return impl();
  },
}));

const heroes = [{ slug: "amir-temur" }, { slug: "ulugbek" }] as unknown as Hero[];
const empty: ProgressSummary = { eras: {}, heroes: {}, films: [] };

beforeEach(() => {
  calls = 0;
});
afterEach(cleanup);

describe("pathNodes", () => {
  it("progress yo'q — belgisiz", () => {
    const r = pathNodes("temuriylar", ["a"], null);
    expect(r.nodes.map((n) => n.done)).toEqual([null, null, null, null]);
  });
  it("suhbat va test o'tdi chegarasi", () => {
    const p: ProgressSummary = {
      eras: { temuriylar: { best: 12, total: 20, difficulty: "EASY", attempts: 1 } },
      heroes: { a: { talked: true, quizBest: null, quizTotal: null, attempts: 0 } },
      films: [],
    };
    const r = pathNodes("temuriylar", ["a", "b"], p);
    expect(r.talked).toBe(1);
    expect(r.nodes.find((n) => n.id === "talk")?.done).toBe(true);
    expect(r.nodes.find((n) => n.id === "quiz")?.done).toBe(true); // 12/20 = 0.6
    const low = pathNodes("temuriylar", [], { ...p, eras: { temuriylar: { ...p.eras.temuriylar, best: 11 } } });
    expect(low.nodes.find((n) => n.id === "quiz")?.done).toBe(false);
  });
});

describe("EraPath", () => {
  it("yangi o'quvchi: birinchi tugun «navbat shunda», havolalar to'g'ri", async () => {
    impl = () => Promise.resolve(empty);
    render(<EraPath eraCode="temuriylar" heroes={heroes} />);
    await waitFor(() => expect(document.querySelector('[data-node="talk"]')?.getAttribute("data-state")).toBe("current"));
    expect(screen.getByRole("link", { name: /Ajdod bilan gaplash/ })).toHaveAttribute("href", "/qahramonlar?davr=temuriylar");
    expect(screen.getByRole("link", { name: /Mikro-dars/ })).toHaveAttribute("href", "/mikro-dars/era/temuriylar");
    expect(screen.getByRole("link", { name: /Davr testi/ })).toHaveAttribute("href", "/testlar?era=temuriylar");
    expect(screen.getByText("Hali yechilmagan")).toBeInTheDocument();
  });

  it("suhbat bo'lgan: «Bajarildi», navbat — testga", async () => {
    impl = () => Promise.resolve({ ...empty, heroes: { "amir-temur": { talked: true, quizBest: null, quizTotal: null, attempts: 0 } } });
    render(<EraPath eraCode="temuriylar" heroes={heroes} />);
    await waitFor(() => expect(document.querySelector('[data-node="talk"]')?.getAttribute("data-state")).toBe("done"));
    expect(document.querySelector('[data-node="quiz"]')?.getAttribute("data-state")).toBe("current");
    expect(screen.getByText("1 / 2 ajdod bilan gaplashdingiz")).toBeInTheDocument();
  });

  it("server xatosida yo'l belgisiz ko'rinadi", async () => {
    impl = () => Promise.reject(new Error("x"));
    render(<EraPath eraCode="temuriylar" heroes={heroes} />);
    await waitFor(() => expect(calls).toBeGreaterThan(0));
    expect(document.querySelector('[data-state="current"]')).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });

  it("ajdodlar ro'yxati hali kelmagan — «0 ta ajdod» yozilmaydi", async () => {
    impl = () => Promise.resolve(empty);
    render(<EraPath eraCode="temuriylar" heroes={null} />);
    expect(screen.getByText("Davr ajdodlari sizni kutmoqda")).toBeInTheDocument();
    expect(screen.queryByText(/0 ta ajdod/)).toBeNull();
    await waitFor(() => expect(calls).toBeGreaterThan(0));
  });
});
