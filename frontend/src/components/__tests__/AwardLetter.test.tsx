import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import type { TeacherAwardView } from "@/lib/api";
import { Lang, useLang } from "@/lib/lang";

const markAwardSeen = vi.fn();
const thankAward = vi.fn();
const tellMascot = vi.fn();

vi.mock("@/lib/api", () => ({
  markAwardSeen: (...a: unknown[]) => markAwardSeen(...a),
  thankAward: (...a: unknown[]) => thankAward(...a),
  tellMascot: (...a: unknown[]) => tellMascot(...a),
}));

import AwardLetter from "../AwardLetter";

/** O'qituvchidan «muhrlangan xat» (B30): ochish, XP, maskot va yagona javob — «Rahmat». */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

const SEALED: TeacherAwardView = {
  id: 7,
  skillCode: "BARAKALLA",
  emoji: "🌟",
  titleUz: "Barakalla!",
  titleRu: "Молодец!",
  xp: 10,
  text: "Bugungi javobing a'lo edi",
  createdAt: "2026-11-12T10:00:00+05:00",
  seen: false,
  thanked: false,
  teacherName: "aziza",
};

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  markAwardSeen.mockReset().mockResolvedValue({ ...SEALED, seen: true });
  thankAward.mockReset().mockResolvedValue({ ...SEALED, seen: true, thanked: true });
  tellMascot.mockReset();
});
afterEach(() => vi.restoreAllMocks());

describe("AwardLetter", () => {
  it("ochilmagan xatda faqat «Ustozdan xat» ko'rinadi, matn va XP yashirin", () => {
    render(<AwardLetter award={SEALED} />);
    expect(screen.getByTestId("award-sealed")).toHaveTextContent("Ustozdan xat 💌");
    expect(screen.queryByText("Bugungi javobing a'lo edi")).toBeNull();
    expect(screen.queryByText("+10 XP")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("bosilsa ochiladi: server chaqiriladi, tafsilot, +XP, maskot va tirik-xp", async () => {
    const xp = vi.fn();
    window.addEventListener("tirik-xp", xp);
    const onChange = vi.fn();
    render(<AwardLetter award={SEALED} onChange={onChange} />);
    fireEvent.click(screen.getByTestId("award-sealed"));

    expect(await screen.findByTestId("award-opened")).toBeInTheDocument();
    expect(markAwardSeen).toHaveBeenCalledWith(7);
    expect(screen.getByText("Barakalla!")).toBeInTheDocument();
    expect(screen.getByText("+10 XP")).toBeInTheDocument();
    expect(screen.getByText(/aziza/)).toBeInTheDocument();
    expect(tellMascot).toHaveBeenCalledWith("celebrate", "Ustozing seni maqtadi! 🌟");
    expect(xp).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ seen: true }));
    window.removeEventListener("tirik-xp", xp);
  });

  it("allaqachon ochilgan xat maskotni qayta chaqirmaydi", () => {
    render(<AwardLetter award={{ ...SEALED, seen: true }} />);
    expect(screen.getByTestId("award-opened")).toBeInTheDocument();
    expect(tellMascot).not.toHaveBeenCalled();
    expect(markAwardSeen).not.toHaveBeenCalled();
  });

  it("«Rahmat» bir marta: bosilgach o'chadi va matn almashadi", async () => {
    render(<AwardLetter award={{ ...SEALED, seen: true }} />);
    fireEvent.click(screen.getByRole("button", { name: "Rahmat" }));
    const done = await screen.findByRole("button", { name: "Rahmat aytildi ✓" });
    expect(done).toBeDisabled();
    fireEvent.click(done);
    expect(thankAward).toHaveBeenCalledTimes(1);
    expect(thankAward).toHaveBeenCalledWith(7);
  });

  it("tarmoq xatosida xat yopiq qoladi va xabar chiqadi", async () => {
    markAwardSeen.mockRejectedValue(new Error("offline"));
    render(<AwardLetter award={SEALED} />);
    fireEvent.click(screen.getByTestId("award-sealed"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Ulanishda xato");
    expect(screen.getByTestId("award-sealed")).toBeInTheDocument();
    expect(tellMascot).not.toHaveBeenCalled();
  });

  it("rus tilida matnlar almashadi", async () => {
    switchLang("ru");
    render(<AwardLetter award={SEALED} />);
    expect(screen.getByTestId("award-sealed")).toHaveTextContent("Письмо от учителя 💌");
    fireEvent.click(screen.getByTestId("award-sealed"));
    await waitFor(() => expect(screen.getByTestId("award-opened")).toBeInTheDocument());
    expect(screen.getByText("Молодец!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Спасибо" })).toBeInTheDocument();
    expect(tellMascot).toHaveBeenCalledWith("celebrate", "Учитель тебя похвалил! 🌟");
  });
});
