import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import QalaBattlefield from "../QalaBattlefield";
import { Lang, useLang } from "@/lib/lang";
import { createSiege, siegeAnswer, type Siege } from "@/lib/sinfJangi";
import type { QuizQuestion } from "@/lib/api";

/** Qal'a tablosi (B88): qo'shin kuchi shkalasi, devorgacha masofa, oxirgi voqea, engil rejim. */
const liteMock = vi.fn(() => false);
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));

const questions: QuizQuestion[] = Array.from({ length: 16 }, (_, i) => ({
  id: i + 1, questionUz: `Savol ${i + 1}`, options: ["a", "b", "c", "d"], questionRu: null, optionsRu: null,
}));

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

const fresh = (): Siege => createSiege(questions, false, () => 0.5, { scope: "era:x", label: "X" });

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  liteMock.mockReturnValue(false);
});
afterEach(cleanup);

describe("QalaBattlefield", () => {
  it("progressbar: aria-valuenow = qo'shin kuchi, nom «Qo'shin kuchi»", () => {
    const s = siegeAnswer(fresh(), 0, true);
    render(<QalaBattlefield siege={s} />);
    const bar = screen.getByRole("progressbar", { name: "Qo'shin kuchi" });
    expect(bar).toHaveAttribute("aria-valuenow", "90");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(screen.getByTestId("qala-army-value")).toHaveTextContent("90 / 100");
    expect(screen.getByTestId("qala-event")).toHaveTextContent("Zarba! Qo'shin kuchi −10");
  });

  it("boshida «Devorgacha: 7 qadam», xatodan keyin 6 va live-qator", () => {
    const { rerender } = render(<QalaBattlefield siege={fresh()} />);
    expect(screen.getByText("Devorgacha: 7 qadam")).toBeInTheDocument();
    expect(screen.getByTestId("qala-event")).toHaveTextContent("");
    rerender(<QalaBattlefield siege={siegeAnswer(fresh(), 0, false)} />);
    expect(screen.getByText("Devorgacha: 6 qadam")).toBeInTheDocument();
    const live = screen.getByTestId("qala-event");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toHaveTextContent("Qo'shin bir qadam yaqinlashdi");
  });

  it("qo'shin yo'lakda masofaga mos katakda turadi", () => {
    let s = fresh();
    s = siegeAnswer(s, 0, false);
    s = siegeAnswer(s, 1, false);
    render(<QalaBattlefield siege={s} />);
    // 8 katak, qo'shin 2-katakda (0 dan): translateX(200%)
    expect(screen.getByTestId("qala-army").style.transform).toBe("translateX(200%)");
  });

  it("qalqon: aria-label «Qalqon: 1» va «Qalqon qo'shinni to'xtatdi»", () => {
    const base = fresh();
    const withShield: Siege = { ...base, tumarsOn: true, shields: 1 };
    render(<QalaBattlefield siege={withShield} />);
    expect(screen.getByLabelText("Qalqon: 1")).toBeInTheDocument();
    cleanup();
    render(<QalaBattlefield siege={siegeAnswer(withShield, 0, false)} />);
    expect(screen.getByTestId("qala-event")).toHaveTextContent("Qalqon qo'shinni to'xtatdi");
    expect(screen.getByText("Devorgacha: 7 qadam")).toBeInTheDocument();
  });

  it("rus tilida: «Сила войска», «До стены: 5 шагов»", () => {
    switchLang("ru");
    let s = fresh();
    s = siegeAnswer(s, 0, false);
    s = siegeAnswer(s, 1, false);
    render(<QalaBattlefield siege={s} />);
    expect(screen.getByRole("progressbar", { name: "Сила войска" })).toBeInTheDocument();
    expect(screen.getByText("До стены: 5 шагов")).toBeInTheDocument();
    expect(screen.getByTestId("qala-event")).toHaveTextContent("Войско приблизилось на шаг");
  });

  it("odatda shkala va qo'shin silliq o'zgaradi, zarbada silkinadi", () => {
    render(<QalaBattlefield siege={siegeAnswer(fresh(), 0, true)} />);
    expect(screen.getByTestId("qala-army-fill").className).toContain("transition-[width]");
    expect(screen.getByTestId("qala-army").className).toContain("transition-transform");
    expect(screen.getByTestId("qala-army").querySelector(".tt-qala-hit")).not.toBeNull();
  });

  it("engil rejimda o'tish va tt-qala-hit yo'q", () => {
    liteMock.mockReturnValue(true);
    render(<QalaBattlefield siege={siegeAnswer(fresh(), 0, true)} />);
    expect(screen.getByTestId("qala-army-fill").className).not.toContain("transition-[width]");
    expect(screen.getByTestId("qala-army").className).not.toContain("transition-transform");
    expect(document.querySelector(".tt-qala-hit")).toBeNull();
  });
});
