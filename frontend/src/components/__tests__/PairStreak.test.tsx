import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PairStreakCard, { PairStreakLine } from "../PairStreak";
import { type Lang, useLang } from "@/lib/lang";
import type { PairState } from "@/lib/pairStreak";
import { ApiError } from "@/lib/api";

/**
 * «Juft seriya» kartasi: holat boshqariladigan soxta `usePairStreak` dan keladi,
 * amallar — `vi.fn`. Sof yordamchilar (bosqich, olov o'lchami) haqiqiysi.
 */
let state: PairState | undefined;
const invitePair = vi.fn();
const acceptPair = vi.fn();
const declinePair = vi.fn();
const cancelPair = vi.fn();
const nudgePair = vi.fn();
const endPair = vi.fn();
const liteMock = vi.fn(() => false);
const myClass = vi.fn(() => ({ mine: undefined, inClass: true, error: undefined, refresh: vi.fn() }));

vi.mock("@/lib/pairStreak", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pairStreak")>()),
  usePairStreak: () => ({ data: state, error: undefined, refresh: vi.fn() }),
  invitePair: (...a: unknown[]) => invitePair(...a),
  acceptPair: (...a: unknown[]) => acceptPair(...a),
  declinePair: (...a: unknown[]) => declinePair(...a),
  cancelPair: (...a: unknown[]) => cancelPair(...a),
  nudgePair: (...a: unknown[]) => nudgePair(...a),
  endPair: (...a: unknown[]) => endPair(...a),
}));
vi.mock("@/lib/catalog", () => ({ useMyClass: () => myClass() }));
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));

const NONE: PairState = {
  status: "NONE",
  pairId: null,
  partner: null,
  streakDays: 0,
  bestDays: 0,
  atRisk: false,
  meToday: false,
  partnerToday: false,
  canNudge: false,
  nudgedToday: false,
  since: null,
  week: [],
  outgoing: null,
  incoming: [],
  candidates: [
    { profileId: 7, displayName: "Ali", rankEmoji: "⚔️" },
    { profileId: 8, displayName: null, rankEmoji: "🛡️" },
  ],
};

const ACTIVE: PairState = {
  ...NONE,
  status: "ACTIVE",
  pairId: 1,
  partner: { profileId: 7, displayName: "Ali", rankEmoji: "⚔️" },
  streakDays: 5,
  bestDays: 9,
  meToday: true,
  partnerToday: false,
  canNudge: true,
  since: "2026-12-01",
  week: [false, true, true, true, true, true, true],
  candidates: [],
};

const INVITE = { id: 3, profileId: 7, displayName: "Ali", rankEmoji: "⚔️", createdAt: "2026-12-10T05:00:00Z" };

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

/** Hamma tugma va havola-tugmalar barmoq uchun ≥44 px. */
function expectTapTargets(container: HTMLElement) {
  const controls = container.querySelectorAll("button, a");
  expect(controls.length).toBeGreaterThan(0);
  controls.forEach((el) => expect(el.className).toContain("min-h-[44px]"));
}

describe("PairStreakCard", () => {
  beforeEach(() => {
    state = undefined;
    for (const f of [invitePair, acceptPair, declinePair, cancelPair, nudgePair, endPair]) {
      f.mockReset();
      f.mockResolvedValue(NONE);
    }
    liteMock.mockReturnValue(false);
    switchLang("uz");
  });

  afterEach(() => {
    switchLang("uz");
  });

  it("ma'lumot yo'q yoki sinfda emas — hech narsa chizmaydi", () => {
    const { container, rerender } = render(<PairStreakCard inClass />);
    expect(container).toBeEmptyDOMElement();
    state = { ...NONE, status: "NO_CLASS" };
    rerender(<PairStreakCard inClass />);
    expect(container).toBeEmptyDOMElement();
    state = NONE;
    rerender(<PairStreakCard inClass={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("nomzodlar: «Taklif qilish» invitePair(id) ni chaqiradi", async () => {
    state = NONE;
    const { container } = render(<PairStreakCard inClass />);
    expect(screen.getByText("Kimni taklif qilasan?")).toBeInTheDocument();
    // Taxallussiz sinfdosh — «Sinfdosh»
    expect(screen.getByText("Sinfdosh")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ali: taklif qilish" }));
    expect(invitePair).toHaveBeenCalledWith(7);
    expectTapTargets(container);
  });

  it("server xatosi role=alert bilan ko'rsatiladi", async () => {
    state = NONE;
    invitePair.mockRejectedValue(new Error("Bu sinfdoshning jufti bor"));
    render(<PairStreakCard inClass />);
    await userEvent.click(screen.getByRole("button", { name: "Ali: taklif qilish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Bu sinfdoshning jufti bor");
  });

  it("ruscha rejimda server matni (o'zbekcha) emas — HTTP kodi bo'yicha ruscha xato", async () => {
    switchLang("ru");
    state = NONE;
    invitePair.mockRejectedValue(new ApiError("http", 409, "Bu sinfdoshning jufti bor"));
    render(<PairStreakCard inClass />);
    await userEvent.click(screen.getByRole("button", { name: "Пригласить Ali" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("У тебя или у одноклассника уже есть пара или приглашение.");
    expect(alert).not.toHaveTextContent("Bu sinfdoshning");
  });

  it("noma'lum kod ruscha rejimda — umumiy «Не получилось»", async () => {
    switchLang("ru");
    state = NONE;
    invitePair.mockRejectedValue(new ApiError("http", 500, "Ichki xato"));
    render(<PairStreakCard inClass />);
    await userEvent.click(screen.getByRole("button", { name: "Пригласить Ali" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Не получилось. Попробуй позже.");
  });

  it("kiruvchi taklif: «Qabul qilish» acceptPair(id), «Rad etish» declinePair(id)", async () => {
    state = { ...NONE, incoming: [INVITE] };
    const { container } = render(<PairStreakCard inClass />);
    expect(screen.getByText("Ali seni juft seriyaga taklif qilmoqda")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ali: taklifni qabul qilish" }));
    expect(acceptPair).toHaveBeenCalledWith(3);
    await userEvent.click(screen.getByRole("button", { name: "Ali: taklifni rad etish" }));
    expect(declinePair).toHaveBeenCalledWith(3);
    expectTapTargets(container);
  });

  it("chiquvchi taklif: holat va bekor qilish", async () => {
    state = { ...NONE, outgoing: INVITE, candidates: [] };
    render(<PairStreakCard inClass />);
    expect(screen.getByText("Taklif yuborildi: Ali. Javobini kutamiz.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Taklifni bekor qilish" }));
    expect(cancelPair).toHaveBeenCalledWith(3);
  });

  it("faol juftlik: olov, sherik, «Turtki» va tost", async () => {
    state = ACTIVE;
    const { container } = render(<PairStreakCard inClass />);
    expect(screen.getByRole("img", { name: "Juft seriya: 5 kun" })).toBeInTheDocument();
    expect(screen.getByText("Jufting: Ali")).toBeInTheDocument();
    expect(screen.getByText("Eng uzun: 9 kun")).toBeInTheDocument();
    expect(screen.getByText("Sen tayyorsan. Endi navbat juftingda: Ali")).toBeInTheDocument();
    expect(container.querySelector(".tt-flame")).not.toBeNull();
    expect(screen.getAllByTestId("pair-week-dot")).toHaveLength(7);
    await userEvent.click(screen.getByRole("button", { name: "Turtki yuborish: Ali" }));
    expect(nudgePair).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Turtki yuborildi 👋")).toBeInTheDocument();
    expectTapTargets(container);
  });

  it("bugun turtki yuborilgan — tugma o'chiq va izoh", () => {
    state = { ...ACTIVE, canNudge: false, nudgedToday: true };
    render(<PairStreakCard inClass />);
    expect(screen.getByRole("button", { name: "Turtki yuborish: Ali" })).toBeDisabled();
    expect(screen.getByText("Turtki yuborildi — ertaga yana mumkin")).toBeInTheDocument();
  });

  it("sherik bugun shug'ullangan — «Turtki» yo'q", () => {
    state = { ...ACTIVE, partnerToday: true, canNudge: false };
    render(<PairStreakCard inClass />);
    expect(screen.queryByRole("button", { name: "Turtki yuborish: Ali" })).toBeNull();
    expect(screen.getByText("Ikkalang ham bugun shug'ullandingiz — olov yonmoqda 🔥")).toBeInTheDocument();
  });

  it("«Juftni uzish»: avval tasdiq, endPair faqat «Ha, uzish» dan keyin", async () => {
    state = ACTIVE;
    render(<PairStreakCard inClass />);
    await userEvent.click(screen.getByRole("button", { name: "Juftni uzish" }));
    expect(endPair).not.toHaveBeenCalled();
    expect(screen.getByText("Rostdan ham uzasanmi? Umumiy olov yo'qoladi.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yo'q" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Yo'q" }));
    expect(endPair).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Juftni uzish" }));
    await userEvent.click(screen.getByRole("button", { name: "Ha, uzish" }));
    expect(endPair).toHaveBeenCalledTimes(1);
  });

  it("profil varianti: uzish tugmasi yo'q; juftsiz — /sinfim ga havola", () => {
    state = ACTIVE;
    const { rerender } = render(<PairStreakCard variant="profile" />);
    expect(screen.queryByRole("button", { name: "Juftni uzish" })).toBeNull();
    state = NONE;
    rerender(<PairStreakCard variant="profile" />);
    expect(screen.getByRole("link", { name: "Sinfdosh tanlash →" })).toHaveAttribute("href", "/sinfim#juft-seriya");
    expect(screen.queryByText("Kimni taklif qilasan?")).toBeNull();
  });

  it("ruscha matnlar", () => {
    switchLang("ru");
    state = ACTIVE;
    render(<PairStreakCard inClass />);
    expect(screen.getByText("Общий огонёк с одноклассником")).toBeInTheDocument();
    expect(screen.getByText("Твоя пара: Ali")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Подтолкнуть Ali" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Разорвать пару" })).toBeInTheDocument();
  });

  it("engil rejimda olovda tt-flame yo'q", () => {
    liteMock.mockReturnValue(true);
    state = ACTIVE;
    const { container } = render(<PairStreakCard inClass />);
    expect(container.querySelector(".tt-flame")).toBeNull();
    expect(screen.getByTestId("pair-flame")).toBeInTheDocument();
  });

  it("#juft-seriya langari — karta ko'rinishga suriladi", async () => {
    window.history.replaceState(null, "", "/sinfim#juft-seriya");
    const scroll = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scroll;
    try {
      state = NONE;
      render(<PairStreakCard inClass />);
      await waitFor(() => expect(scroll).toHaveBeenCalledWith({ block: "start", behavior: "smooth" }));
    } finally {
      Element.prototype.scrollIntoView = original;
      window.history.replaceState(null, "", "/");
    }
  });
});

describe("PairStreakLine", () => {
  beforeEach(() => {
    nudgePair.mockReset();
    nudgePair.mockResolvedValue(ACTIVE);
    liteMock.mockReturnValue(false);
    switchLang("uz");
  });

  it("juft yo'q — hech narsa", () => {
    state = NONE;
    const { container } = render(<PairStreakLine />);
    expect(container).toBeEmptyDOMElement();
  });

  it("faol juftlik — qator va «Turtki»", async () => {
    state = ACTIVE;
    const { container } = render(<PairStreakLine />);
    expect(screen.getByTestId("pair-streak-row")).toHaveTextContent("Juft seriya · 5 kun");
    await userEvent.click(screen.getByRole("button", { name: "Turtki yuborish: Ali" }));
    expect(nudgePair).toHaveBeenCalledTimes(1);
    expectTapTargets(container);
  });

  it("turtki kerak emas — kartaga havola", () => {
    state = { ...ACTIVE, partnerToday: true, canNudge: false };
    render(<PairStreakLine />);
    expect(screen.getByRole("link", { name: "Juft seriyani ochish" })).toHaveAttribute("href", "/sinfim#juft-seriya");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
