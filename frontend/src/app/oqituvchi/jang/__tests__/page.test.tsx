import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import JangPage from "../page";
import { Lang, useLang } from "@/lib/lang";
import { createSiege, saveSiege, SIEGE_STORAGE_KEY, siegeAnswer, STORAGE_KEY } from "@/lib/sinfJangi";
import type { QuizQuestion } from "@/lib/api";

/**
 * /oqituvchi/jang (B88): rejim almashtirgich, ?scope=&mode=qala query'si, qamal
 * boshlanishi va javob, F5 dan keyin «Davom ettirish».
 */
vi.mock("@/lib/lite", () => ({ useLite: () => true }));

const questions: QuizQuestion[] = Array.from({ length: 16 }, (_, i) => ({
  id: i + 1, questionUz: `Savol ${i + 1}`, options: ["a", "b", "c", "d"], questionRu: null, optionsRu: null,
}));

const ERAS = [
  { code: "somoniylar", nameUz: "Somoniylar davri", nameRu: "Эпоха Саманидов" },
  { code: "temuriylar", nameUz: "Temuriylar davri", nameRu: "Эпоха Темуридов" },
];
const CLASSES = [
  { id: 4, code: "AAA", nameUz: "6-B", schoolUz: null, pupils: 20, activeWeek: 3 },
  { id: 5, code: "BBB", nameUz: "7-A", schoolUz: null, pupils: 24, activeWeek: 5 },
];

const fetchMock = vi.fn();

function reply(body: unknown) {
  const text = JSON.stringify(body);
  return Promise.resolve({ ok: true, status: 200, json: async () => JSON.parse(text), text: async () => text });
}

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  switchLang("uz");
  window.history.replaceState(null, "", "/oqituvchi/jang");
  fetchMock.mockReset().mockImplementation((url: string) => {
    if (url.includes("/api/eras")) return reply(ERAS);
    if (url.includes("/api/heroes")) return reply([]);
    if (url.includes("/api/films")) return reply([]);
    if (url.includes("/api/teacher/classes")) return reply(CLASSES);
    if (url.includes("/api/quiz/era/")) return reply(questions);
    return Promise.reject(new Error("offline"));
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("JangPage · qal'a rejimi", () => {
  it("rejim almashtirgich: aria-pressed, qal'ada jamoalar o'rniga sinf tanlovi", async () => {
    render(<JangPage />);
    const group = screen.getByRole("group", { name: "O'yin turi" });
    const teams = screen.getByRole("button", { name: "Jamoalar jangi" });
    const qala = screen.getByRole("button", { name: "Qal'ani himoya qil" });
    expect(group).toContainElement(teams);
    expect(teams).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Jamoalar soni")).toBeInTheDocument();

    fireEvent.click(qala);
    expect(qala).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Jamoalar soni")).toBeNull();
    const select = await screen.findByLabelText("Maqtov uchun sinf (ixtiyoriy)");
    await waitFor(() => expect((select as HTMLSelectElement).value).toBe("4"));
    expect(screen.getByRole("option", { name: "Sinfsiz" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Qal'ani himoya qilish" })).toBeInTheDocument();
  });

  it("?scope=era:temuriylar&mode=qala — rejim va mavzu oldindan tanlangan, saqlangan sinf tanlanadi", async () => {
    localStorage.setItem("tirik-oqituvchi-dars-sinf", "5");
    window.history.replaceState(null, "", "/oqituvchi/jang?scope=era%3Atemuriylar&mode=qala");
    render(<JangPage />);
    expect(screen.getByRole("button", { name: "Qal'ani himoya qil" })).toHaveAttribute("aria-pressed", "true");
    const topic = await screen.findByRole("button", { name: /Temuriylar davri/ });
    expect(topic).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect((screen.getByLabelText("Maqtov uchun sinf (ixtiyoriy)") as HTMLSelectElement).value).toBe("5"));
  });

  it("qamal boshlanadi: tablo, ✓ — zarba, ✗ — qadam; holat saqlanadi", async () => {
    sessionStorage.setItem(STORAGE_KEY, "eski");
    window.history.replaceState(null, "", "/oqituvchi/jang?scope=era%3Atemuriylar&mode=qala");
    render(<JangPage />);
    await screen.findByRole("button", { name: /Temuriylar davri/ });
    await waitFor(() => expect((screen.getByLabelText("Maqtov uchun sinf (ixtiyoriy)") as HTMLSelectElement).value).toBe("4"));
    // tumarsiz — natija sahnasi tasodifiy plitkada chiqmasin
    fireEvent.click(screen.getByRole("checkbox", { name: /Tumarlar/ }));
    fireEvent.click(screen.getByRole("button", { name: "Qal'ani himoya qilish" }));
    const bar = await screen.findByRole("progressbar", { name: "Qo'shin kuchi" });
    expect(bar).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("Devorgacha: 7 qadam")).toBeInTheDocument();
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();

    fireEvent.click(screen.getByLabelText("Lavha 1"));
    fireEvent.click(screen.getByRole("button", { name: "✓ To'g'ri — zarba" }));
    expect(bar).toHaveAttribute("aria-valuenow", "90");

    fireEvent.click(screen.getByLabelText("Lavha 2"));
    expect(screen.getByText(/Lavha 2 · Qal'ani himoya qil/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "✗ Noto'g'ri" }));
    expect(screen.getByText("Devorgacha: 6 qadam")).toBeInTheDocument();

    const saved = JSON.parse(sessionStorage.getItem(SIEGE_STORAGE_KEY)!);
    expect([saved.mode, saved.armyHp, saved.distance, saved.classId]).toEqual(["qala", 90, 6, 4]);
  });

  it("F5 dan keyin «Davom ettirish» rejim nomi bilan, holat tiklanadi; til almashsa ham", async () => {
    let s = createSiege(questions, false, () => 0.5, { scope: "era:temuriylar", label: "Temuriylar davri" }, null);
    s = siegeAnswer(siegeAnswer(s, 0, true), 1, false);
    saveSiege(s);
    render(<JangPage />);
    expect(screen.getByText(/Temuriylar davri · Qal'ani himoya qil · Lavhalar 2\/16/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Davom ettirish" }));
    expect(screen.getByRole("progressbar", { name: "Qo'shin kuchi" })).toHaveAttribute("aria-valuenow", "90");
    expect(screen.getByText("Devorgacha: 6 qadam")).toBeInTheDocument();

    switchLang("ru");
    expect(await screen.findByRole("progressbar", { name: "Сила войска" })).toHaveAttribute("aria-valuenow", "90");
    expect(screen.getByText("До стены: 6 шагов")).toBeInTheDocument();
  });
});
