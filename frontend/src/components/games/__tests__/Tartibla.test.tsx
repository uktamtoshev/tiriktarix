import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Tartibla from "../Tartibla";
import type { GameResult, RoundDto } from "@/lib/games";
import { setLiteSetting } from "@/lib/lite";

/**
 * Tartibla (B73): 5 qator, ▼ tartibni o'zgartiradi, «Tekshirish» serverga har voqeaning
 * joriy o'rnini yuboradi (fetch mock), keyin hukm bo'yicha yil va natija ko'rinadi.
 */
const tellMascotMock = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, getClientId: () => "bola-1", tellMascot: (...a: unknown[]) => tellMascotMock(...a) };
});
const sparksMock = vi.fn();
/* W4.5: oltin uchqunlar (lib/sparks) — canvas-confetti o'rniga */
vi.mock("@/lib/sparks", () => ({
  canSpark: () => true,
  fireSparks: (...a: unknown[]) => sparksMock(...a),
  fireSparksBurst: (...a: unknown[]) => sparksMock(...a),
}));

const ROUND: RoundDto = {
  roundId: "r-1",
  kind: "tartibla",
  era: "temuriylar",
  items: [1, 2, 3, 4, 5].map((n) => ({
    id: `e${n}`,
    labelUz: `Voqea ${n}`,
    labelRu: `Событие ${n}`,
    kind: "event",
  })),
  targets: [],
  questions: [],
  tolerance: 0,
};

const RESULT: GameResult = {
  score: 3,
  total: 5,
  xpEarned: 10,
  totalXp: 110,
  streakDays: 1,
  firstAttempt: true,
  newlyUnlocked: [],
  verdicts: [1, 2, 3, 4, 5].map((n) => ({
    itemId: `e${n}`,
    expected: String(n - 1),
    got: String(n - 1),
    ok: n <= 3,
    note: String(1300 + n * 10),
  })),
};

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  tellMascotMock.mockReset();
  sparksMock.mockReset();
  setLiteSetting("off");
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => RESULT });
  vi.stubGlobal("fetch", fetchMock);
  localStorage.clear();
});

function renderGame() {
  return render(<Tartibla round={ROUND} onAgain={vi.fn()} onOther={vi.fn()} onExpired={vi.fn()} />);
}

function labels(): string[] {
  return screen.getAllByTestId("tartibla-row").map((row) => /Voqea \d/.exec(row.textContent ?? "")?.[0] ?? "");
}

describe("Tartibla", () => {
  it("5 qatorni boshlang'ich tartibda chizadi", () => {
    renderGame();
    expect(labels()).toEqual(["Voqea 1", "Voqea 2", "Voqea 3", "Voqea 4", "Voqea 5"]);
  });

  it("▼ tugmasi qatorni pastga tushiradi", () => {
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Pastga: Voqea 1" }));
    expect(labels()).toEqual(["Voqea 2", "Voqea 1", "Voqea 3", "Voqea 4", "Voqea 5"]);
  });

  it("birinchi qatorda ▲ va oxirgisida ▼ o'chirilgan", () => {
    renderGame();
    expect(screen.getByRole("button", { name: "Yuqoriga: Voqea 1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pastga: Voqea 5" })).toBeDisabled();
  });

  it("«Tekshirish» submit ni o'rin bilan yuboradi va natijani ko'rsatadi", async () => {
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Pastga: Voqea 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Tekshirish" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/api/games/tartibla/submit");
    const body = JSON.parse(init.body as string);
    expect(body.roundId).toBe("r-1");
    expect(body.clientId).toBe("bola-1");
    expect(body.answers).toEqual([
      { itemId: "e2", value: "0" },
      { itemId: "e1", value: "1" },
      { itemId: "e3", value: "2" },
      { itemId: "e4", value: "3" },
      { itemId: "e5", value: "4" },
    ]);

    expect(await screen.findByTestId("game-result")).toBeInTheDocument();
    expect(screen.getByText("+10 XP")).toBeInTheDocument();
    // hukmdan keyin tugmalar yo'qoladi va xato qatorda to'g'ri o'rin ko'rinadi
    expect(screen.queryByRole("button", { name: "Tekshirish" })).toBeNull();
    expect(screen.getAllByText(/To'g'ri o'rin/)).toHaveLength(2);
  });

  it("yengil rejimda salyut yo'q, oddiy rejimda mukammal natijada bor", async () => {
    const perfect: GameResult = {
      ...RESULT,
      score: 5,
      verdicts: RESULT.verdicts.map((v) => ({ ...v, ok: true })),
    };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => perfect });

    setLiteSetting("on");
    const lite = renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Tekshirish" }));
    await screen.findByTestId("game-result");
    expect(sparksMock).not.toHaveBeenCalled();
    lite.unmount();

    setLiteSetting("off");
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Tekshirish" }));
    await screen.findByTestId("game-result");
    await waitFor(() => expect(sparksMock).toHaveBeenCalled());
  });
});
