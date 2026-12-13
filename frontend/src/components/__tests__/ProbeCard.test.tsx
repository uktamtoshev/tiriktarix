import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import ProbeCard from "../ProbeCard";
import { Lang, useLang } from "@/lib/lang";
import type { ProbeQuestion, ProbeResult } from "@/lib/api";

/**
 * «Meni sinab ko'r» (B19): savol va uchta variant, to'g'ri javobda «+3 XP» va manba,
 * noto'g'rida kartochka matni, erkin matn rejimi, ruscha matnlar, yuklanmasa xabar.
 */
const startMock = vi.fn<() => Promise<ProbeQuestion>>();
const answerMock = vi.fn<(...args: unknown[]) => Promise<ProbeResult>>();
const mascotMock = vi.fn();

vi.mock("@/lib/api", () => ({
  startProbe: () => startMock(),
  answerProbe: (...args: unknown[]) => answerMock(...args),
  tellMascot: (...args: unknown[]) => mascotMock(...args),
}));
vi.mock("@/lib/lite", () => ({ useLite: () => false }));

const QUESTION: ProbeQuestion = {
  probeId: 12,
  factCardId: 345,
  questionUz: "Poytaxting qayer edi?",
  questionRu: "Где была твоя столица?",
  optionsUz: ["Samarqand edi.", "Buxoro edi.", "Xiva edi."],
  optionsRu: ["Самарканд.", "Бухара.", "Хива."],
  answered: 1,
};

function result(over: Partial<ProbeResult>): ProbeResult {
  return {
    correct: true,
    factUz: "Poytaxt Samarqand edi.",
    factRu: "Столицей был Самарканд.",
    source: "Tarixiy manba, 12-bet",
    xpEarned: 3,
    totalXp: 815,
    answered: 2,
    ...over,
  };
}

function switchLang(lang: Lang) {
  const { result: r } = renderHook(() => useLang());
  act(() => r.current.setLang(lang));
}

function renderCard(props: Partial<React.ComponentProps<typeof ProbeCard>> = {}) {
  const onDone = vi.fn();
  render(<ProbeCard slug="amir-temur" heroName="Amir Temur" accent="zar" onDone={onDone} {...props} />);
  return { onDone };
}

describe("ProbeCard", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    startMock.mockReset();
    answerMock.mockReset();
    mascotMock.mockReset();
    startMock.mockResolvedValue(QUESTION);
  });

  it("savol va uchta variantni chizadi", async () => {
    renderCard();

    expect(await screen.findByText("Poytaxting qayer edi?")).toBeInTheDocument();
    expect(screen.getByText("Meni sinab ko'r")).toBeInTheDocument();
    expect(screen.getByText("Amir Temur so'raydi:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Samarqand edi/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Buxoro edi/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Xiva edi/ })).toBeInTheDocument();
  });

  it("to'g'ri variant: «+3 XP», manba, maskot bayrami va onDone", async () => {
    answerMock.mockResolvedValue(result({}));
    const { onDone } = renderCard();

    fireEvent.click(await screen.findByRole("button", { name: /Samarqand edi/ }));

    expect(await screen.findByText("+3 XP")).toBeInTheDocument();
    expect(screen.getByText("To'g'ri! Pergamentga muhr bosildi")).toBeInTheDocument();
    expect(screen.getByText(/Tarixiy manba, 12-bet/)).toBeInTheDocument();
    expect(answerMock).toHaveBeenCalledWith("amir-temur", 12, 0, null);
    expect(mascotMock).toHaveBeenCalledWith("celebrate", expect.any(String));
    expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ correct: true, answered: 2 }));
  });

  it("noto'g'ri javob: kartochkaning o'z matni va manbasi, XP nishoni yo'q", async () => {
    answerMock.mockResolvedValue(result({ correct: false, xpEarned: 0 }));
    const { onDone } = renderCard();

    fireEvent.click(await screen.findByRole("button", { name: /Buxoro edi/ }));

    expect(await screen.findByText("Bu safar emas. Kartochkada shunday yozilgan:")).toBeInTheDocument();
    expect(screen.getByText("Poytaxt Samarqand edi.")).toBeInTheDocument();
    expect(screen.getByText(/Tarixiy manba, 12-bet/)).toBeInTheDocument();
    expect(screen.queryByText(/\+\d+ XP/)).not.toBeInTheDocument();
    expect(mascotMock).toHaveBeenCalledWith("happy", expect.any(String));
    expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ correct: false }));
  });

  it("«O'zim yozaman» maydonni ochadi va matnni yuboradi", async () => {
    answerMock.mockResolvedValue(result({}));
    renderCard();

    fireEvent.click(await screen.findByRole("button", { name: "O'zim yozaman" }));
    const input = screen.getByLabelText("Sening javobing");
    expect(input).toHaveAttribute("maxLength", "300");
    expect(screen.getByRole("button", { name: "Javob berish" })).toBeDisabled();

    fireEvent.change(input, { target: { value: "Samarqand" } });
    fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));

    await waitFor(() => expect(answerMock).toHaveBeenCalledWith("amir-temur", 12, null, "Samarqand"));
    expect(await screen.findByText("+3 XP")).toBeInTheDocument();
  });

  it("ruscha: savol, variantlar va tugmalar ruscha", async () => {
    switchLang("ru");
    answerMock.mockResolvedValue(result({}));
    renderCard();

    expect(await screen.findByText("Где была твоя столица?")).toBeInTheDocument();
    expect(screen.getByText("Проверь меня")).toBeInTheDocument();
    expect(screen.getByText("Amir Temur спрашивает:")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Самарканд\./ }));

    expect(await screen.findByText("Верно! На пергаменте поставлена печать")).toBeInTheDocument();
    expect(screen.getByText("Столицей был Самарканд.")).toBeInTheDocument();
  });

  it("ruscha variant yo'q bo'lsa o'zbekcha ko'rsatiladi", async () => {
    switchLang("ru");
    startMock.mockResolvedValue({ ...QUESTION, questionRu: null, optionsRu: null });
    renderCard();

    expect(await screen.findByText("Poytaxting qayer edi?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Buxoro edi/ })).toBeInTheDocument();
  });

  it("kartochka yetarli emas (404): xabar chiqadi va onFail chaqiriladi", async () => {
    startMock.mockRejectedValue(Object.assign(new Error("404"), { status: 404 }));
    const onFail = vi.fn();
    renderCard({ onFail });

    expect(await screen.findByText("Bu ajdodda sinov uchun kartochka yetarli emas")).toBeInTheDocument();
    expect(onFail).toHaveBeenCalled();
  });

  it("qurilma hisobga bog'langan (403): «aloqa yo'q» emas — kirish havolasi", async () => {
    startMock.mockRejectedValue(Object.assign(new Error("403"), { status: 403 }));
    renderCard();

    expect(await screen.findByText(/davom etish uchun hisobingga kir/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
    expect(screen.queryByText("Savol yuklanmadi. Yana urinib ko'r.")).not.toBeInTheDocument();
  });

  it("javob yuborilmasa xabar chiqadi va savol qaytadan javobga ochiq", async () => {
    answerMock.mockRejectedValue(new Error("network"));
    renderCard();

    fireEvent.click(await screen.findByRole("button", { name: /Samarqand edi/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Javob yuborilmadi");
    expect(screen.getByRole("button", { name: /Xiva edi/ })).toBeEnabled();
  });

  it("«Yana savol» onAgain ni chaqiradi va bir marta bosiladi", async () => {
    answerMock.mockResolvedValue(result({}));
    const onAgain = vi.fn();
    renderCard({ onAgain });

    fireEvent.click(await screen.findByRole("button", { name: /Samarqand edi/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Yana savol" }));

    expect(onAgain).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Yana savol" })).not.toBeInTheDocument();
  });
});
