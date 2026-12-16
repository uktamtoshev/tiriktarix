import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import StreakMilestone, { pickMilestoneItem } from "../StreakMilestone";
import StreakWeek from "../StreakWeek";
import { Lang, useLang } from "@/lib/lang";
import type { AvatarItem } from "@/lib/api";

/**
 * Seriya bosqichi ekrani (B05): uz/ru matnlar, «Davom etamiz» → milestone-seen + yopilish,
 * engil rejimda konfetti yo'q; haftalik 7 doira.
 */
const sparksMock = vi.hoisted(() => vi.fn());

const liteMock = vi.hoisted(() => vi.fn<() => boolean>(() => false));
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));
/* W4: marosim uchqunlari engil rejimni o'zi tekshiradi (lib/sparks.canSpark) */
vi.mock("@/lib/sparks", () => ({
  canSpark: () => !liteMock(),
  fireSparks: (...a: unknown[]) => sparksMock(...a),
}));

const seenMock = vi.hoisted(() => vi.fn<(m: number) => Promise<unknown>>(() => Promise.resolve({})));
const avatarMock = vi.hoisted(() => vi.fn());
const tokenMock = vi.hoisted(() => vi.fn<() => string | null>(() => null));
vi.mock("@/lib/api", () => ({
  markMilestoneSeen: (m: number) => seenMock(m),
  authApi: (path: string) => avatarMock(path),
  getToken: () => tokenMock(),
}));

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

function item(over: Partial<AvatarItem>): AvatarItem {
  return {
    code: "x",
    nameUz: "Nomi",
    nameRu: null,
    slot: "ACCESSORY",
    descriptionUz: "",
    descriptionRu: null,
    unlockType: "STREAK",
    unlockValue: 7,
    unlockRef: null,
    requirementUz: "",
    unlocked: false,
    progress: 0,
    target: 7,
    rarity: "COMMON",
    ...over,
  };
}

describe("StreakMilestone", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    sparksMock.mockClear();
    seenMock.mockClear();
    avatarMock.mockReset();
    liteMock.mockReturnValue(false);
    tokenMock.mockReturnValue(null);
  });

  it("uz: sarlavha, matn, jihoz va tugma; oltin uchqunlar otiladi", async () => {
    render(<StreakMilestone milestone={7} unlockedName="Haftalik kamar" onClose={() => {}} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("7 kunlik seriya!")).toBeInTheDocument();
    expect(screen.getByText("Muhr bosildi — tarix seni eslab qoldi")).toBeInTheDocument();
    expect(screen.getByText("Jihoz ochildi: Haftalik kamar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Davom etamiz!" })).toBeInTheDocument();
    await waitFor(() => expect(sparksMock).toHaveBeenCalled(), { timeout: 2000 });
  });

  it("ru: ruscha matnlar", () => {
    switchLang("ru");
    render(<StreakMilestone milestone={14} unlockedName="Амулет" onClose={() => {}} />);
    expect(screen.getByText("Серия 14 дней!")).toBeInTheDocument();
    expect(screen.getByText("Открыто снаряжение: Амулет")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Продолжаем!" })).toBeInTheDocument();
  });

  it("ru: sarlavhada son bilan to'g'ri kelishuv (3 дня, 7 дней)", () => {
    switchLang("ru");
    const { unmount } = render(<StreakMilestone milestone={3} onClose={() => {}} />);
    expect(screen.getByText("Серия 3 дня!")).toBeInTheDocument();
    unmount();
    render(<StreakMilestone milestone={7} onClose={() => {}} />);
    expect(screen.getByText("Серия 7 дней!")).toBeInTheDocument();
  });

  it("tugma milestone-seen yuboradi va yopadi", async () => {
    const onClose = vi.fn();
    render(<StreakMilestone milestone={7} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Davom etamiz!" }));
    expect(seenMock).toHaveBeenCalledWith(7);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("server xatosi bo'lsa ham ekran yopiladi", async () => {
    seenMock.mockRejectedValueOnce(new Error("offline"));
    const onClose = vi.fn();
    render(<StreakMilestone milestone={3} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Davom etamiz!" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("engil rejim: konfetti yo'q, animatsiya sinfi yo'q", () => {
    liteMock.mockReturnValue(true);
    render(<StreakMilestone milestone={30} unlockedName="Dubulg'a" onClose={() => {}} />);
    expect(sparksMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("milestone-seal").className).not.toContain("tt-seal-stamp");
  });

  it("jihoz nomi kirgan bolaga /api/avatar dan olinadi", async () => {
    tokenMock.mockReturnValue("t");
    avatarMock.mockResolvedValue({
      items: [item({ code: "a", nameUz: "Boshqa", unlockValue: 3 }), item({ code: "b", nameUz: "Haftalik kamar", unlocked: true })],
    });
    render(<StreakMilestone milestone={7} onClose={() => {}} />);
    expect(await screen.findByText("Jihoz ochildi: Haftalik kamar")).toBeInTheDocument();
  });

  it("pickMilestoneItem: avval ochilganini, aks holda birinchisini tanlaydi", () => {
    const items = [
      item({ code: "a", unlockValue: 14 }),
      item({ code: "b", unlockValue: 14, unlocked: true }),
      item({ code: "c", unlockValue: 7, unlockType: "LEVEL" }),
    ];
    expect(pickMilestoneItem(items, 14)?.code).toBe("b");
    expect(pickMilestoneItem(items, 7)).toBeNull();
    expect(pickMilestoneItem([item({ code: "z", unlockValue: 3 })], 3)?.code).toBe("z");
  });
});

describe("StreakWeek", () => {
  beforeEach(() => {
    switchLang("uz");
  });

  it("7 doira, uz kun nomlari (oxirgisi — bugun) va qalqonlar soni", () => {
    // Bugun — chorshanba (indeks 2): Payshanba(3)…Chorshanba
    render(<StreakWeek weekDays={[true, true, false, true, true, true, true]} streakDays={4} shields={1} todayIndex={2} />);
    const dots = screen.getAllByTestId("week-dot");
    expect(dots).toHaveLength(7);
    expect(dots.map((d) => d.getAttribute("data-active"))).toEqual(["true", "true", "false", "true", "true", "true", "true"]);
    const labels = ["Pa", "Ju", "Sh", "Ya", "Du", "Se", "Ch"];
    for (const l of labels) expect(screen.getByText(l)).toBeInTheDocument();
    expect(screen.getByText("Qalqon: 1/2")).toBeInTheDocument();
  });

  it("ru: ruscha kun nomlari va izoh", () => {
    switchLang("ru");
    render(<StreakWeek weekDays={[false, false, false, false, false, false, true]} streakDays={1} shields={0} todayIndex={6} />);
    expect(screen.getByText("Вс")).toBeInTheDocument();
    expect(screen.getByText("Пн")).toBeInTheDocument();
    expect(screen.getByText("Щит: 0/2")).toBeInTheDocument();
    expect(screen.getByText(/Щит сохраняет серию/)).toBeInTheDocument();
  });
});
