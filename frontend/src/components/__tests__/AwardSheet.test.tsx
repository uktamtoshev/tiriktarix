import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import AwardSheet, { AWARD_CLOSE_MS } from "../teacher/AwardSheet";
import { Lang, useLang } from "@/lib/lang";
import { AWARD_SKILLS } from "@/lib/teacher";

/** Maqtov varag'i (B30): oltita plitka, yuborish tugmasi, matn hisoblagichi, «Butun sinfga». */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

const fetchMock = vi.fn();

function answer(body: unknown) {
  fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => JSON.stringify(body) });
}

function lastBody(): Record<string, unknown> {
  const init = fetchMock.mock.calls.at(-1)?.[1] as RequestInit;
  return JSON.parse(init.body as string);
}

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  fetchMock.mockReset();
  answer({ awarded: 1, skipped: 0, skippedProfileIds: [] });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const PUPIL = [{ profileId: 12, name: "Ali Valiyev" }];

describe("AwardSheet", () => {
  it("oltita plitka o'zbekcha nom va +XP bilan chiqadi", () => {
    render(<AwardSheet classId={5} targets={PUPIL} onClose={() => {}} onDone={() => {}} />);
    const group = screen.getByRole("group", { name: "Plitkani tanlang" });
    expect(group.querySelectorAll("button")).toHaveLength(6);
    expect(screen.getByRole("button", { name: /Barakalla!/ })).toHaveTextContent("+10 XP");
    expect(screen.getByRole("button", { name: /Faol ishtirok/ })).toHaveTextContent("+5 XP");
    expect(screen.getByRole("button", { name: /Darsda javobingni kutaman/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Yana urinib ko'r/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tez o'sding/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sinfdoshga yordam/ })).toBeInTheDocument();
  });

  it("rus tilida nomlar va sarlavha almashadi", () => {
    switchLang("ru");
    render(<AwardSheet classId={5} targets={PUPIL} onClose={() => {}} onDone={() => {}} />);
    expect(screen.getByRole("heading", { name: "Отправить похвалу" })).toBeInTheDocument();
    for (const s of AWARD_SKILLS) {
      expect(screen.getByRole("button", { name: new RegExp(s.title.ru.replace("?", "\\?")) })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Отправить" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Отмена" })).toBeInTheDocument();
  });

  it("plitka tanlanmaguncha «Yuborish» o'chiq", () => {
    render(<AwardSheet classId={5} targets={PUPIL} onClose={() => {}} onDone={() => {}} />);
    const send = screen.getByRole("button", { name: "Yuborish" });
    expect(send).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Barakalla!/ }));
    expect(send).toBeEnabled();
    expect(screen.getByRole("button", { name: /Barakalla!/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("matn hisoblagichi 300 gacha sanaydi va maxLength 300", () => {
    render(<AwardSheet classId={5} targets={PUPIL} onClose={() => {}} onDone={() => {}} />);
    const note = screen.getByLabelText("Ikki og'iz so'z (ixtiyoriy)");
    expect(note).toHaveAttribute("maxlength", "300");
    expect(screen.getByTestId("award-count")).toHaveTextContent("0 / 300");
    fireEvent.change(note, { target: { value: "Zo'r javob!" } });
    expect(screen.getByTestId("award-count")).toHaveTextContent("11 / 300");
  });

  it("yuborish: fetch profileIds, skillCode va matn bilan chaqiriladi, natija qatori chiqadi", async () => {
    const onDone = vi.fn();
    answer({ awarded: 1, skipped: 0, skippedProfileIds: [] });
    render(<AwardSheet classId={5} targets={PUPIL} onClose={() => {}} onDone={onDone} />);
    fireEvent.click(screen.getByRole("button", { name: /Faol ishtirok/ }));
    fireEvent.change(screen.getByLabelText("Ikki og'iz so'z (ixtiyoriy)"), { target: { value: " Zo'r! " } });
    fireEvent.click(screen.getByRole("button", { name: "Yuborish" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const url = fetchMock.mock.calls[0][0] as string;
    expect(url).toMatch(/\/api\/teacher\/classes\/5\/award$/);
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe("POST");
    expect(lastBody()).toEqual({ profileIds: [12], skillCode: "FAOL", text: "Zo'r!" });
    expect(await screen.findByText("1 ta bolaga yuborildi")).toBeInTheDocument();
    expect(onDone).toHaveBeenCalledWith({ awarded: 1, skipped: 0, skippedProfileIds: [] });
  });

  it("«Butun sinfga» profileIds=null yuboradi", async () => {
    answer({ awarded: 3, skipped: 1, skippedProfileIds: [7] });
    render(<AwardSheet classId={5} targets={PUPIL} classSize={4} onClose={() => {}} onDone={() => {}} />);
    expect(screen.getByTestId("award-who")).toHaveTextContent("Ali Valiyev");
    fireEvent.click(screen.getByRole("button", { name: "Butun sinfga" }));
    expect(screen.getByTestId("award-who")).toHaveTextContent("Butun sinfga (4)");
    fireEvent.click(screen.getByRole("button", { name: /Barakalla!/ }));
    fireEvent.click(screen.getByRole("button", { name: "Yuborish" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(lastBody()).toEqual({ profileIds: null, skillCode: "BARAKALLA", text: null });
    expect(await screen.findByText("3 ta bolaga yuborildi, 1 ta bugun allaqachon maqtalgan")).toBeInTheDocument();
  });

  it("targets=\"class\" — doim butun sinf, almashtirgich yo'q", async () => {
    render(<AwardSheet classId={5} targets="class" onClose={() => {}} onDone={() => {}} />);
    expect(screen.queryByRole("button", { name: "Butun sinfga" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Tez o'sding/ }));
    fireEvent.click(screen.getByRole("button", { name: "Yuborish" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(lastBody().profileIds).toBeNull();
  });

  it("natijadan 1,5 soniya keyin o'zi yopiladi", async () => {
    const onClose = vi.fn();
    render(<AwardSheet classId={5} targets={PUPIL} onClose={onClose} onDone={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Barakalla!/ }));
    fireEvent.click(screen.getByRole("button", { name: "Yuborish" }));
    await screen.findByText("1 ta bolaga yuborildi");
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: AWARD_CLOSE_MS + 1500 });
  });

  it("server xatosi ko'rsatiladi va varaq ochiq qoladi", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: async () => ({ message: "Bu sinfda bunday o'quvchi yo'q" }) });
    const onClose = vi.fn();
    render(<AwardSheet classId={5} targets={PUPIL} onClose={onClose} onDone={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Barakalla!/ }));
    fireEvent.click(screen.getByRole("button", { name: "Yuborish" }));
    expect(await screen.findByText("Bu sinfda bunday o'quvchi yo'q")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Yuborish" })).toBeEnabled();
  });

  it("Esc va «Bekor qilish» yopadi", () => {
    const onClose = vi.fn();
    render(<AwardSheet classId={5} targets={PUPIL} onClose={onClose} onDone={() => {}} />);
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Bekor qilish" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
