import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import QalaFinish from "../QalaFinish";
import { Lang, useLang } from "@/lib/lang";
import { createSiege, siegeAnswer, type Siege } from "@/lib/sinfJangi";
import type { QuizQuestion } from "@/lib/api";

/** Qamal yakuni (B88): «Yorliq», «Sinfni maqtash» → AwardSheet, mag'lubiyatda «Revansh». */
const liteMock = vi.fn(() => false);
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));

const questions: QuizQuestion[] = Array.from({ length: 16 }, (_, i) => ({
  id: i + 1, questionUz: `Savol ${i + 1}`, options: ["a", "b", "c", "d"], questionRu: null, optionsRu: null,
}));

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

function played(classId: number | null, correct: boolean, n: number): Siege {
  let s = createSiege(questions, false, () => 0.5, { scope: "era:temuriylar", label: "Temuriylar" }, classId);
  for (let i = 0; i < n; i++) s = siegeAnswer(s, i, correct);
  return s;
}

const won = (classId: number | null = 5) => played(classId, true, 10);
const lost = () => played(5, false, 7);

const fetchMock = vi.fn();

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  liteMock.mockReturnValue(false);
  fetchMock.mockReset().mockResolvedValue({
    ok: true, status: 200, text: async () => JSON.stringify({ awarded: 24, skipped: 0, skippedProfileIds: [] }),
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const noop = () => {};

describe("QalaFinish", () => {
  it("g'alaba: sarlavha, YORLIQ, to'g'ri javoblar, muhr", () => {
    render(<QalaFinish siege={won()} className="7-A" classSize={24} busy={false} onRevansh={noop} onOtherTopic={noop} />);
    expect(screen.getByRole("heading", { name: /G'alaba! Qal'a omon qoldi/ })).toBeInTheDocument();
    expect(screen.getByText("YORLIQ · 7-A sinfi «Temuriylar» qal'asini himoya qildi")).toBeInTheDocument();
    expect(screen.getByText("To'g'ri javoblar: 10 / 10")).toBeInTheDocument();
    expect(document.querySelector(".tt-seal-stamp")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Yana o'ynash" })).toBeInTheDocument();
  });

  it("«Sinfni maqtash» AwardSheet ni butun sinfga ochadi va profileIds: null yuboradi", async () => {
    const onDone = vi.fn();
    render(<QalaFinish siege={won(5)} className="7-A" classSize={24} busy={false} onRevansh={onDone} onOtherTopic={noop} />);
    const praise = screen.getByRole("button", { name: "Sinfni maqtash" });
    expect(praise).toHaveFocus();
    fireEvent.click(praise);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByTestId("award-who")).toHaveTextContent("Butun sinfga (24)");

    fireEvent.click(screen.getByRole("button", { name: /Barakalla!/ }));
    fireEvent.click(screen.getByRole("button", { name: "Yuborish" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    expect(String(url)).toContain("/api/teacher/classes/5/award");
    expect(JSON.parse((init as RequestInit).body as string).profileIds).toBeNull();
    await waitFor(() => expect(screen.getByText(/Maqtov yuborildi/)).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Sinfni maqtash" })).toBeNull();
  });

  it("sinf tanlanmagan — tugma yo'q, maslahat bor", () => {
    render(<QalaFinish siege={won(null)} className={null} busy={false} onRevansh={noop} onOtherTopic={noop} />);
    expect(screen.queryByRole("button", { name: "Sinfni maqtash" })).toBeNull();
    expect(screen.getByText("Maqtov yuborish uchun boshlashda sinfni tanlang")).toBeInTheDocument();
    expect(screen.getByText("YORLIQ · Sinf «Temuriylar» qal'asini himoya qildi")).toBeInTheDocument();
  });

  it("mag'lubiyat: yumshoq matn, «Revansh» onRevansh ni chaqiradi", () => {
    const onRevansh = vi.fn();
    const onOther = vi.fn();
    render(<QalaFinish siege={lost()} className="7-A" busy={false} onRevansh={onRevansh} onOtherTopic={onOther} />);
    expect(screen.getByRole("heading", { name: /Qo'shin devorga yetib keldi/ })).toBeInTheDocument();
    expect(screen.getByText(/Hech kim yutqazmadi/)).toBeInTheDocument();
    expect(screen.queryByText(/YORLIQ/)).toBeNull();
    const rev = screen.getByRole("button", { name: "Revansh" });
    expect(rev).toHaveFocus();
    fireEvent.click(rev);
    expect(onRevansh).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Boshqa mavzu" }));
    expect(onOther).toHaveBeenCalledTimes(1);
  });

  it("held — «Qal'a qamaldan omon chiqdi!»", () => {
    const s: Siege = { ...won(), outcome: "held", armyHp: 10 };
    render(<QalaFinish siege={s} className="7-A" busy={false} onRevansh={noop} onOtherTopic={noop} />);
    expect(screen.getByRole("heading", { name: /Qal'a qamaldan omon chiqdi!/ })).toBeInTheDocument();
  });

  it("rus tilida sarlavhalar", () => {
    switchLang("ru");
    const { unmount } = render(<QalaFinish siege={won()} className="7-A" busy={false} onRevansh={noop} onOtherTopic={noop} />);
    expect(screen.getByRole("heading", { name: /Победа! Крепость выстояла/ })).toBeInTheDocument();
    expect(screen.getByText("ГРАМОТА · Класс 7-A защитил крепость «Temuriylar»")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Похвалить класс" })).toBeInTheDocument();
    unmount();
    render(<QalaFinish siege={lost()} className="7-A" busy={false} onRevansh={noop} onOtherTopic={noop} />);
    expect(screen.getByRole("heading", { name: /Войско дошло до стены/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Реванш" })).toBeInTheDocument();
  });

  it("engil rejimda muhr animatsiyasiz", () => {
    liteMock.mockReturnValue(true);
    render(<QalaFinish siege={won()} className="7-A" busy={false} onRevansh={noop} onOtherTopic={noop} />);
    expect(document.querySelector(".tt-seal-stamp")).toBeNull();
  });
});
