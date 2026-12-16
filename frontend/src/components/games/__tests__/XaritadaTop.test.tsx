import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import XaritadaTop from "../XaritadaTop";
import type { RoundDto } from "@/lib/games";

/**
 * Xaritada top (B73): xaritaga sichqoncha/tap bilan bosiladi; klaviaturada strelkalar belgini
 * siljitadi (Shift — tezroq), Enter/Probel belgi turgan nuqtani yuboradi. Server tekshiruvi mock.
 */
const checkMock = vi.fn();
/* Oltin uchqunlar (lib/sparks) — jsdom da kanvas yo'q, bezakni o'chiramiz */
vi.mock("@/lib/sparks", () => ({ canSpark: () => false, fireSparks: () => false, fireSparksBurst: () => false }));
vi.mock("@/lib/games", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/games")>();
  return { ...actual, gameApi: { ...actual.gameApi, check: (...a: unknown[]) => checkMock(...a), submit: vi.fn() } };
});
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, getClientId: () => "bola-1", tellMascot: vi.fn() };
});

const ROUND: RoundDto = {
  roundId: "r-1",
  kind: "xaritada",
  era: "temuriylar",
  items: [
    { id: "c1", labelUz: "Samarqand", labelRu: "Самарканд", kind: "city" },
    { id: "c2", labelUz: "Buxoro", labelRu: "Бухара", kind: "city" },
  ],
  targets: [],
  questions: [],
  tolerance: 45,
};

function setup() {
  render(<XaritadaTop round={ROUND} onAgain={vi.fn()} onOther={vi.fn()} onExpired={vi.fn()} />);
  return screen.getByRole("application");
}

beforeEach(() => {
  checkMock.mockReset();
  checkMock.mockResolvedValue({ ok: false, expected: null });
});

describe("XaritadaTop — klaviatura", () => {
  it("xarita fokus oladi va klaviatura ko'rsatmasi unga bog'langan", () => {
    const map = setup();
    expect(map).toHaveAttribute("tabindex", "0");
    const hint = document.getElementById(map.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toMatch(/Klaviatura/);
  });

  it("strelkalar belgini 20 birlikka siljitadi; Enter shu nuqtani yuboradi", async () => {
    const map = setup();
    // Boshlang'ich belgi — xarita markazi (500, 350)
    fireEvent.keyDown(map, { key: "ArrowRight" });
    fireEvent.keyDown(map, { key: "ArrowRight" });
    fireEvent.keyDown(map, { key: "ArrowDown" });
    expect(screen.getByTestId("map-cursor")).toBeInTheDocument();

    fireEvent.keyDown(map, { key: "Enter" });

    await waitFor(() => expect(checkMock).toHaveBeenCalledTimes(1));
    expect(checkMock).toHaveBeenCalledWith("xaritada", "r-1", "c1", "540,370", false);
  });

  it("Shift — 60 birlik; Probel ham yuboradi; chegaradan chiqmaydi", async () => {
    const map = setup();
    fireEvent.keyDown(map, { key: "ArrowLeft", shiftKey: true });
    fireEvent.keyDown(map, { key: " " });
    await waitFor(() => expect(checkMock).toHaveBeenCalledTimes(1));
    expect(checkMock.mock.calls[0][3]).toBe("440,350");
  });

  it("belgi xarita chegarasidan chiqmaydi", async () => {
    const map = setup();
    for (let i = 0; i < 40; i++) fireEvent.keyDown(map, { key: "ArrowLeft" });
    for (let i = 0; i < 40; i++) fireEvent.keyDown(map, { key: "ArrowUp" });
    fireEvent.keyDown(map, { key: "Enter" });
    await waitFor(() => expect(checkMock).toHaveBeenCalledTimes(1));
    expect(checkMock.mock.calls[0][3]).toBe("0,0");
  });

  it("boshqa tugmalar hech narsa yubormaydi", () => {
    const map = setup();
    fireEvent.keyDown(map, { key: "a" });
    fireEvent.keyDown(map, { key: "Tab" });
    expect(checkMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId("map-cursor")).not.toBeInTheDocument();
  });

  it("sichqoncha/tap avvalgidek ishlaydi: bosilgan nuqta yuboriladi, klaviatura belgisi yo'q", async () => {
    const map = setup();
    (map as unknown as SVGSVGElement).getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) as DOMMatrix;
    fireEvent.click(map, { clientX: 100, clientY: 200 });

    await waitFor(() => expect(checkMock).toHaveBeenCalledTimes(1));
    expect(checkMock).toHaveBeenCalledWith("xaritada", "r-1", "c1", "100,200", false);
    expect(screen.queryByTestId("map-cursor")).not.toBeInTheDocument();
  });

  it("to'g'ri javobdan keyin Enter qayta yubormaydi (javob qotgan)", async () => {
    checkMock.mockResolvedValue({ ok: true, expected: "500,350" });
    const map = setup();
    fireEvent.keyDown(map, { key: "Enter" });
    await screen.findByText("To'g'ri!");

    fireEvent.keyDown(map, { key: "Enter" });
    expect(checkMock).toHaveBeenCalledTimes(1);
  });
});

describe("XaritadaTop — «qiyin» rejim (B94)", () => {
  it("server attempts=1 yuborsa birinchi urinishning o'zi oxirgi: reveal=true ketadi", async () => {
    render(<XaritadaTop round={{ ...ROUND, tolerance: 25, attempts: 1 }} onAgain={vi.fn()} onOther={vi.fn()} onExpired={vi.fn()} />);
    expect(screen.getByText("1 ta urinish qoldi")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("application"), { key: "Enter" });
    await waitFor(() => expect(checkMock).toHaveBeenCalledTimes(1));
    expect(checkMock.mock.calls[0][4]).toBe(true);
  });

  it("attempts yo'q (eski raund) — oddiy 2 urinish", () => {
    setup();
    expect(screen.getByText("Urinishlar: 2")).toBeInTheDocument();
  });
});
