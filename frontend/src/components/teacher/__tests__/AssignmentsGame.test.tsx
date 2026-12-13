import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Assignments from "../Assignments";
import { Lang, useLang } from "@/lib/lang";

/**
 * O'yin-topshiriq mastyori (B90): «O'yin» turi → 6 o'yin; «Qaysi davr?» davrsiz;
 * davrda ma'lumot kam bo'lsa ogohlantirish va «Keyingi» bloklanadi; maqsad presetlari va
 * chegarasi; «Bugungi dars» havolasidan oldindan to'ldirilgan mastyor.
 */
const createMock = vi.fn();
const kitGamesMock = vi.fn();

vi.mock("@/lib/teacher", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/teacher")>();
  return {
    ...actual,
    fetchAssignments: () => Promise.resolve([]),
    createAssignment: (...a: unknown[]) => createMock(...a),
    fetchKitGames: (era: string) => kitGamesMock(era),
  };
});

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: (path: string) => {
      if (path.startsWith("/api/eras")) {
        return Promise.resolve([
          { id: 1, code: "temuriylar", nameUz: "Temuriylar davri", nameRu: "Эпоха Тимуридов" },
          { id: 2, code: "arab", nameUz: "Arab xalifaligi", nameRu: "Арабский халифат" },
        ]);
      }
      return Promise.resolve([]);
    },
  };
});

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  createMock.mockReset();
  createMock.mockResolvedValue({});
  kitGamesMock.mockReset();
  kitGamesMock.mockResolvedValue(["juftlash", "tartibla", "qaysi-davr", "tezkor"]);
});
afterEach(() => cleanup());

async function openGameWizard() {
  render(<Assignments classroomId={5} pupils={[]} />);
  fireEvent.click(await screen.findByRole("button", { name: "Yangi topshiriq" }));
  // katalog (davrlar) yuklanib bo'lsin
  await screen.findByLabelText("Mavzu");
  fireEvent.click(screen.getByRole("button", { name: "O'yin" }));
}

const next = () => screen.getByRole("button", { name: "Keyingi" });

describe("Assignments — o'yin-topshiriq (B90)", () => {
  it("«O'yin» turi 6 ta o'yinni ko'rsatadi", async () => {
    await openGameWizard();
    for (const title of ["Juftlash", "Tartibla", "Qaysi davr?", "Tezkor takror", "Xaritada top", "Qachon?"]) {
      expect(screen.getByRole("button", { name: title })).toBeInTheDocument();
    }
    expect(next()).toBeDisabled();
  });

  it("«Qaysi davr?» — davr tanlanmaydi, «Keyingi» faol", async () => {
    await openGameWizard();
    fireEvent.click(screen.getByRole("button", { name: "Qaysi davr?" }));
    expect(screen.getByRole("button", { name: "Qaysi davr?" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByLabelText("Davr")).not.toBeInTheDocument();
    expect(screen.getByText("Barcha davrlar bo'yicha — davr tanlanmaydi")).toBeInTheDocument();
    expect(next()).toBeEnabled();
    expect(kitGamesMock).not.toHaveBeenCalled();
  });

  it("«Tezkor takror» da «Barcha davrlar» bor", async () => {
    await openGameWizard();
    fireEvent.click(screen.getByRole("button", { name: "Tezkor takror" }));
    const select = (await screen.findByLabelText("Davr")) as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toContain("all");
  });

  it("davrda o'yin uchun ma'lumot kam — ogohlantirish va «Keyingi» bloklangan", async () => {
    await openGameWizard();
    fireEvent.click(screen.getByRole("button", { name: "Xaritada top" }));
    const select = (await screen.findByLabelText("Davr")) as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).not.toContain("all");
    fireEvent.change(select, { target: { value: "temuriylar" } });

    expect(await screen.findByText("Bu davr uchun ma'lumot kam — boshqa o'yin yoki davrni tanlang")).toBeInTheDocument();
    expect(kitGamesMock).toHaveBeenCalledWith("temuriylar");
    expect(next()).toBeDisabled();

    // Boshqa o'yin — kesh ishlatiladi, server qayta so'ralmaydi
    fireEvent.click(screen.getByRole("button", { name: "Juftlash" }));
    expect(screen.queryByText(/ma'lumot kam/)).not.toBeInTheDocument();
    expect(next()).toBeEnabled();
    expect(kitGamesMock).toHaveBeenCalledTimes(1);
  });

  it("to'liq yo'l: «≈3 raund» preseti bilan createAssignment", async () => {
    await openGameWizard();
    fireEvent.click(screen.getByRole("button", { name: "Juftlash" }));
    fireEvent.change(await screen.findByLabelText("Davr"), { target: { value: "temuriylar" } });
    await waitFor(() => expect(kitGamesMock).toHaveBeenCalled());
    await waitFor(() => expect(next()).toBeEnabled());
    fireEvent.click(next());
    fireEvent.click(next());

    expect(screen.queryByLabelText("Eng kam natija, %")).not.toBeInTheDocument();
    const goal = screen.getByLabelText("Maqsad: jami ball") as HTMLInputElement;
    expect(goal.value).toBe("18");
    fireEvent.change(goal, { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "≈3 raund · 18" }));
    expect(goal.value).toBe("18");
    expect(screen.getByRole("button", { name: "≈3 raund · 18" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "≈2 raund · 12" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "≈5 raund · 30" })).toBeInTheDocument();
    expect((screen.getByLabelText("Sarlavha") as HTMLInputElement).value).toBe("O'yin · Juftlash · Temuriylar davri");

    fireEvent.click(screen.getByRole("button", { name: "Berish" }));
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    const [classId, input] = createMock.mock.calls[0];
    expect(classId).toBe(5);
    expect(input).toMatchObject({
      kind: "GAME",
      scope: "game:juftlash:temuriylar",
      goalPoints: 18,
      minScore: null,
      attempts: null,
    });
    expect(input.titleUz).toBeUndefined();
  });

  it("maqsad 0 — «Maqsad 1 dan 200 gacha bo'lsin.»", async () => {
    await openGameWizard();
    fireEvent.click(screen.getByRole("button", { name: "Qaysi davr?" }));
    fireEvent.click(next());
    fireEvent.click(next());
    fireEvent.change(screen.getByLabelText("Maqsad: jami ball"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Berish" }));
    expect(await screen.findByText("Maqsad 1 dan 200 gacha bo'lsin.")).toBeInTheDocument();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("prefill game:tezkor:all — mastyor o'yin va «Barcha davrlar» bilan ochiladi", async () => {
    render(<Assignments classroomId={5} pupils={[]} prefill={{ scope: "game:tezkor:all", days: 7 }} />);
    expect(screen.getByRole("button", { name: "O'yin" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Tezkor takror" })).toHaveAttribute("aria-pressed", "true");
    const select = (await screen.findByLabelText("Davr")) as HTMLSelectElement;
    expect(select.value).toBe("all");
    expect(next()).toBeEnabled();
    fireEvent.click(next());
    fireEvent.click(next());
    expect((screen.getByLabelText("Maqsad: jami ball") as HTMLInputElement).value).toBe("30");
    fireEvent.click(screen.getByRole("button", { name: "Berish" }));
    await waitFor(() => expect(createMock).toHaveBeenCalled());
    expect(createMock.mock.calls[0][1]).toMatchObject({ kind: "GAME", scope: "game:tezkor:all", goalPoints: 30 });
  });

  it("ruscha matnlar", async () => {
    switchLang("ru");
    render(<Assignments classroomId={5} pupils={[]} />);
    fireEvent.click(await screen.findByRole("button", { name: "Новое задание" }));
    await screen.findByLabelText("Тема");
    fireEvent.click(screen.getByRole("button", { name: "Игра" }));
    expect(screen.getByRole("button", { name: "Пары" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Какая эпоха?" }));
    expect(screen.getByText("По всем эпохам — эпоху выбирать не нужно")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Дальше" }));
    fireEvent.click(screen.getByRole("button", { name: "Дальше" }));
    expect(screen.getByLabelText("Цель: сумма очков")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "≈3 раунда · 24" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "≈5 раундов · 40" })).toBeInTheDocument();
  });
});
