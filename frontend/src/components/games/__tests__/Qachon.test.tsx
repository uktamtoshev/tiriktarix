import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Qachon from "../Qachon";
import type { GameResult, RoundDto } from "@/lib/games";
import { setLiteSetting } from "@/lib/lite";

/**
 * «Qachon?» (B86): surgich va ±tugmalar, «Javob berish» → check (fetch mock), shkalada
 * strelka va bir qatorli xulosa, 5 faktdan keyin submit, natijada «/ 500» va davr rekordi.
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
  kind: "qachon",
  era: "temuriylar",
  items: [
    { id: "e1", labelUz: "Voqea 1", labelRu: "Событие 1", kind: "event" },
    { id: "b2", labelUz: "Ajdod 2", labelRu: "Предок 2", kind: "birth" },
    { id: "e3", labelUz: "Voqea 3", labelRu: "Событие 3", kind: "event" },
    { id: "e4", labelUz: "Voqea 4", labelRu: "Событие 4", kind: "event" },
    { id: "e5", labelUz: "Voqea 5", labelRu: "Событие 5", kind: "event" },
  ],
  targets: [],
  questions: [],
  tolerance: 7,
  yearMin: 1370,
  yearMax: 1510,
};

const RESULT: GameResult = {
  score: 5,
  total: 5,
  xpEarned: 20,
  totalXp: 120,
  streakDays: 1,
  firstAttempt: true,
  newlyUnlocked: [],
  verdicts: ROUND.items.map((i, n) => ({
    itemId: i.id,
    expected: String(1370 + n * 10),
    got: n === 4 ? null : "1440",
    ok: n < 2,
    note: ["100", "62", "100", "50", "0"][n],
  })),
};

const fetchMock = vi.fn();

function json(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

beforeEach(() => {
  fetchMock.mockReset();
  tellMascotMock.mockReset();
  sparksMock.mockReset();
  setLiteSetting("off");
  fetchMock.mockImplementation(async (url: string) =>
    url.includes("/check") ? json({ ok: false, expected: "1370", points: 62 }) : json(RESULT),
  );
  vi.stubGlobal("fetch", fetchMock);
  localStorage.clear();
});

function renderGame(onExpired = vi.fn()) {
  render(<Qachon round={ROUND} onAgain={vi.fn()} onOther={vi.fn()} onExpired={onExpired} />);
  return onExpired;
}

function slider(): HTMLInputElement {
  return screen.getByRole("slider", { name: "Yilni tanla" }) as HTMLInputElement;
}

describe("Qachon", () => {
  it("birinchi faktni, o'rtadagi surgichni va aria-valuetext ni ko'rsatadi", () => {
    renderGame();
    expect(screen.getByTestId("qachon-card")).toBeInTheDocument();
    expect(screen.getByText("Bu qachon bo'lgan?")).toBeInTheDocument();
    expect(screen.getByText("Voqea 1")).toBeInTheDocument();
    expect(screen.getByText("1 / 5")).toBeInTheDocument();
    expect(slider().value).toBe("1440");
    expect(slider()).toHaveAttribute("aria-valuetext", "1440");
    expect(slider()).toHaveAttribute("min", "1370");
    expect(slider()).toHaveAttribute("max", "1510");
  });

  it("±tugmalar qiymatni o'zgartiradi va shkaladan chiqarmaydi", () => {
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "10 yil keyinroq" }));
    expect(slider().value).toBe("1450");
    fireEvent.click(screen.getByRole("button", { name: "1 yil oldinroq" }));
    expect(slider().value).toBe("1449");
    for (let i = 0; i < 20; i++) fireEvent.click(screen.getByRole("button", { name: "10 yil keyinroq" }));
    expect(slider().value).toBe("1510");
    for (let i = 0; i < 20; i++) fireEvent.click(screen.getByRole("button", { name: "10 yil oldinroq" }));
    expect(slider().value).toBe("1370");
    fireEvent.click(screen.getByRole("button", { name: "1 yil oldinroq" }));
    expect(slider().value).toBe("1370");
  });

  it("«Javob berish» joriy yilni yuboradi; strelka, xulosa va qulflangan surgich", async () => {
    renderGame();
    fireEvent.change(slider(), { target: { value: "1390" } });
    fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/api/games/qachon/check");
    expect(JSON.parse(init.body as string)).toMatchObject({ roundId: "r-1", itemId: "e1", value: "1390" });

    expect(await screen.findByTestId("qachon-arrow")).toBeInTheDocument();
    expect(screen.getByText(/Sening javobing: 1390 · To'g'ri: 1370 · 20 yil farq · \+62 ochko/)).toBeInTheDocument();
    expect(screen.getByText("Juda yaqin!")).toBeInTheDocument();
    expect(slider()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Keyingi" })).toBeInTheDocument();
  });

  it("aniq topilsa strelka yo'q va «Aniq yil!»", async () => {
    fetchMock.mockImplementation(async () => json({ ok: true, expected: "1440", points: 100 }));
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));
    expect(await screen.findByText(/Aniq yil!/)).toBeInTheDocument();
    expect(screen.queryByTestId("qachon-arrow")).toBeNull();
    expect(screen.getByText("Aniq!")).toBeInTheDocument();
  });

  it("yengil rejimda strelka animatsiyasiz", async () => {
    setLiteSetting("on");
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));
    const arrow = await screen.findByTestId("qachon-arrow");
    expect(arrow.className).not.toContain("transition-[width]");
    expect(arrow.style.width).not.toBe("0%");
  });

  it("5 faktdan keyin submit, «/ 500», rekord localStorage da, yengil rejimda salyut yo'q", async () => {
    setLiteSetting("on");
    renderGame();
    for (let n = 0; n < 5; n++) {
      fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));
      const nextName = n === 4 ? "Natija" : "Keyingi";
      fireEvent.click(await screen.findByRole("button", { name: nextName }, { timeout: 8000 }));
    }

    await screen.findByTestId("game-result", {}, { timeout: 8000 });
    await waitFor(() => expect(fetchMock.mock.calls.some(([u]) => String(u).includes("/submit"))).toBe(true), { timeout: 8000 });
    const submit = fetchMock.mock.calls.find(([u]) => String(u).includes("/submit")) as [string, RequestInit];
    expect(submit).toBeTruthy();
    const body = JSON.parse(submit[1].body as string);
    expect(body.answers).toHaveLength(5);
    expect(body.answers[0]).toEqual({ itemId: "e1", value: "1440" });

    await waitFor(() => expect(screen.getByTestId("game-result").textContent).toContain("312 / 500 ochko"), { timeout: 8000 });
    await waitFor(() => expect(localStorage.getItem("tirik-game-rec:qachon:temuriylar")).toBe("312"), { timeout: 8000 });
    expect(await screen.findByText("Yangi rekord!", {}, { timeout: 8000 })).toBeInTheDocument();
    const summary = screen.getByTestId("qachon-summary");
    expect(summary.querySelectorAll("li")).toHaveLength(5);
    expect(summary.textContent).toContain("javob yo'q");
    expect(sparksMock).not.toHaveBeenCalled();
    expect(tellMascotMock).not.toHaveBeenCalled();
  });

  it("«Keyingi» dan keyin fokus yangi fakt sarlavhasida, surgich o'rtaga qaytadi", async () => {
    renderGame();
    fireEvent.change(slider(), { target: { value: "1400" } });
    fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));
    fireEvent.click(await screen.findByRole("button", { name: "Keyingi" }));
    expect(screen.getByText("Tug'ilgan yili")).toBeInTheDocument();
    expect(document.activeElement?.tagName).toBe("H2");
    expect(slider().value).toBe("1440");
    expect(slider()).not.toBeDisabled();
  });

  it("check 404 → onExpired", async () => {
    fetchMock.mockImplementation(async () => json({}, 404));
    const onExpired = renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));
    await waitFor(() => expect(onExpired).toHaveBeenCalled());
  });

  it("check 500 → xato matni va «Qaytadan urinish» o'sha yilni qayta yuboradi", async () => {
    fetchMock.mockImplementation(async () => json({}, 500));
    renderGame();
    fireEvent.change(slider(), { target: { value: "1450" } });
    fireEvent.click(screen.getByRole("button", { name: "Javob berish" }));
    expect(await screen.findByText("Javobni tekshirib bo'lmadi")).toBeInTheDocument();
    expect(slider()).toBeDisabled();

    fetchMock.mockImplementation(async () => json({ ok: true, expected: "1450", points: 100 }));
    fireEvent.click(screen.getByRole("button", { name: "Qaytadan urinish" }));
    expect(await screen.findByText(/Aniq yil!/)).toBeInTheDocument();
    const last = fetchMock.mock.calls[fetchMock.mock.calls.length - 1] as [string, RequestInit];
    expect(JSON.parse(last[1].body as string).value).toBe("1450");
  });
});
