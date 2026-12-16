import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import KimBuGame from "../KimBuGame";
import type { KimBuDay } from "@/lib/kimbu";
import { useLang } from "@/lib/lang";
import { setLiteSetting } from "@/lib/lite";

/**
 * «Kim bu?» (B47): olti medalyon, birinchi maslahat, tanlash → «Javob: …» → POST,
 * noto'g'ri medalyon o'chadi va 2-maslahat ochiladi, SOLVED → natija va ulashish havolasi.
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

const OPTIONS = ["a", "b", "c", "d", "e", "f"].map((s, i) => ({
  slug: `ajdod-${s}`,
  nameUz: `Ajdod ${s.toUpperCase()}`,
  nameRu: `Предок ${s.toUpperCase()}`,
  portraitEmoji: "👑",
  accent: i % 2 ? "feruza" : "zar",
}));

const HINTS_1 = {
  open: 1,
  eraCode: "temuriylar",
  eraNameUz: "Temuriylar davri",
  eraNameRu: "Эпоха Тимуридов",
  century: null,
  titleUz: null,
  titleRu: null,
  portraitUrl: null,
};

const PLAYING: KimBuDay = {
  date: "2026-12-10",
  maxAttempts: 4,
  options: OPTIONS,
  hints: HINTS_1,
  wrong: [],
  status: "PLAYING",
  attemptsUsed: 0,
  answerSlug: null,
  stats: null,
  xpEarned: null,
  totalXp: null,
  newlyUnlocked: [],
};

const AFTER_WRONG: KimBuDay = {
  ...PLAYING,
  hints: { ...HINTS_1, open: 2, century: 14 },
  wrong: ["ajdod-a"],
  attemptsUsed: 1,
};

const SOLVED: KimBuDay = {
  ...PLAYING,
  hints: {
    ...HINTS_1,
    open: 4,
    century: 14,
    titleUz: "Sohibqiron",
    titleRu: "Сахибкиран",
    portraitUrl: "/portretlar/x.jpg",
  },
  wrong: ["ajdod-a", "ajdod-b"],
  status: "SOLVED",
  attemptsUsed: 3,
  answerSlug: "ajdod-c",
  stats: { finished: 100, solved: 41, solvedPct: 41 },
  xpEarned: 9,
  totalXp: 109,
};

const fetchMock = vi.fn();

function json(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  tellMascotMock.mockReset();
  sparksMock.mockReset();
  localStorage.clear();
  setLiteSetting("off");
  vi.stubGlobal("fetch", fetchMock);
});

function medallions() {
  return screen.getAllByRole("listitem").filter((li) => li.querySelector("button[aria-pressed]"));
}

describe("KimBuGame", () => {
  it("olti medalyon, faqat 1-maslahat ochiq, tanlovsiz tugma o'chiq", () => {
    render(<KimBuGame initial={PLAYING} />);

    expect(medallions()).toHaveLength(6);
    expect(screen.getByText(/Temuriylar davri/)).toBeInTheDocument();
    expect(screen.getByText("2-maslahat — xatodan keyin ochiladi")).toBeInTheDocument();
    expect(screen.getByText("4-maslahat — xatodan keyin ochiladi")).toBeInTheDocument();
    expect(screen.getByText("Urinish 1/4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ajdodni tanla" })).toBeDisabled();
  });

  it("tanlash → POST /api/kimbu/guess; noto'g'ri medalyon o'chadi, 2-maslahat ochiladi", async () => {
    fetchMock.mockResolvedValue(json(AFTER_WRONG));
    render(<KimBuGame initial={PLAYING} />);

    const a = screen.getByRole("button", { name: /Ajdod A/ });
    fireEvent.click(a);
    expect(a).toHaveAttribute("aria-pressed", "true");
    // qayta bosish — tanlov bekor
    fireEvent.click(a);
    expect(a).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(a);
    fireEvent.click(screen.getByRole("button", { name: "Javob: Ajdod A" }));

    await waitFor(() => expect(screen.getByRole("button", { name: "Ajdod A — noto'g'ri" })).toBeDisabled());
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/api/kimbu/guess");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ clientId: "bola-1", date: "2026-12-10", slug: "ajdod-a" });
    expect(screen.getByText(/XIV asr/)).toBeInTheDocument();
    expect(screen.getByText("Urinish 2/4")).toBeInTheDocument();
    expect(screen.getByText("3-maslahat — xatodan keyin ochiladi")).toBeInTheDocument();
  });

  it("SOLVED: natija, ulashish havolasi, albom; salyut va kesh", async () => {
    fetchMock.mockResolvedValue(json(SOLVED));
    const xp = vi.fn();
    window.addEventListener("tirik-xp", xp);
    render(<KimBuGame initial={AFTER_WRONG} />);

    fireEvent.click(screen.getByRole("button", { name: /Ajdod C/ }));
    fireEvent.click(screen.getByRole("button", { name: "Javob: Ajdod C" }));

    expect(await screen.findByText("Topding! Bu — Ajdod C")).toBeInTheDocument();
    expect(screen.getByText("Kim bu? · 3/4 urinish")).toBeInTheDocument();
    expect(screen.getByText("Bugun 41% topdi")).toBeInTheDocument();
    expect(screen.getByText("+9 XP")).toBeInTheDocument();
    const tg = screen.getByRole("link", { name: "Telegramda ulashish" });
    expect(tg.getAttribute("href")!.startsWith("https://t.me/share/url?url=")).toBe(true);
    expect(tg.getAttribute("href")).toContain("%2Fkim-bu");
    expect(decodeURIComponent(tg.getAttribute("href")!)).not.toContain("Ajdod C");
    expect(screen.getByRole("link", { name: "Albomni ochish" })).toHaveAttribute("href", "/albom");
    expect(screen.getByRole("link", { name: "Ajdod C bilan gaplashish" })).toHaveAttribute(
      "href",
      "/qahramonlar/ajdod-c",
    );
    await waitFor(() => expect(sparksMock).toHaveBeenCalled());
    expect(tellMascotMock).toHaveBeenCalledWith("celebrate", expect.any(String));
    expect(xp).toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem("tirik-kimbu:bola-1:2026-12-10")!)).toEqual({
      status: "SOLVED",
      attemptsUsed: 3,
      answerSlug: "ajdod-c",
    });
    window.removeEventListener("tirik-xp", xp);
  });

  it("yengil rejimda salyut yo'q, mozaika xiralashmaydi", async () => {
    setLiteSetting("on");
    fetchMock.mockResolvedValue(json(SOLVED));
    const playing4 = { ...AFTER_WRONG, hints: { ...SOLVED.hints, open: 4 }, wrong: ["ajdod-a", "ajdod-b", "ajdod-d"] };
    render(<KimBuGame initial={{ ...playing4, status: "PLAYING", answerSlug: null, stats: null, xpEarned: null }} />);

    expect(screen.getByTestId("kimbu-mosaic").className).not.toContain("tt-kimbu-mosaic-soft");
    expect(screen.getByAltText("Ajdod portreti (xira)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Ajdod C/ }));
    fireEvent.click(screen.getByRole("button", { name: "Javob: Ajdod C" }));
    expect(await screen.findByText("Topding! Bu — Ajdod C")).toBeInTheDocument();
    expect(sparksMock).not.toHaveBeenCalled();
  });

  it("400 — boshqa oynada o'yin tugagan: yangi holat va natija saqlanadi (kesh, XP hodisasi)", async () => {
    fetchMock.mockResolvedValueOnce(json({ message: "Bu variant tanlangan" }, 400));
    fetchMock.mockResolvedValueOnce(json({ ...SOLVED, xpEarned: null, totalXp: null }));
    const xp = vi.fn();
    window.addEventListener("tirik-xp", xp);
    render(<KimBuGame initial={AFTER_WRONG} />);

    fireEvent.click(screen.getByRole("button", { name: /Ajdod C/ }));
    fireEvent.click(screen.getByRole("button", { name: "Javob: Ajdod C" }));

    expect(await screen.findByText("Topding! Bu — Ajdod C")).toBeInTheDocument();
    expect(String(fetchMock.mock.calls[1][0])).toContain("/api/kimbu/today");
    expect(xp).toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem("tirik-kimbu:bola-1:2026-12-10")!)).toMatchObject({ status: "SOLVED" });
    window.removeEventListener("tirik-xp", xp);
  });

  it("409 — «Jumboq yangilandi» va «Yangilash»", async () => {
    fetchMock.mockResolvedValueOnce(json({ message: "Jumboq yangilandi" }, 409));
    render(<KimBuGame initial={PLAYING} />);

    fireEvent.click(screen.getByRole("button", { name: /Ajdod B/ }));
    fireEvent.click(screen.getByRole("button", { name: "Javob: Ajdod B" }));

    expect(await screen.findByRole("button", { name: "Yangilash" })).toBeInTheDocument();
    fetchMock.mockResolvedValueOnce(json({ ...PLAYING, date: "2026-12-11" }));
    fireEvent.click(screen.getByRole("button", { name: "Yangilash" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Yangilash" })).not.toBeInTheDocument());
    expect(screen.getByText(/11\.12\.2026/)).toBeInTheDocument();
  });

  it("ruscha interfeys", async () => {
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("ru"));
    try {
      render(<KimBuGame initial={{ ...SOLVED, xpEarned: null }} />);
      expect(screen.getByRole("link", { name: "Поделиться в Telegram" })).toBeInTheDocument();
      expect(screen.getByText("Верно! Это Предок C")).toBeInTheDocument();
      expect(screen.getByText("Kim bu? · 3/4 попытки")).toBeInTheDocument();
      expect(screen.getByText(/XIV век/)).toBeInTheDocument();
    } finally {
      act(() => result.current.setLang("uz"));
    }
  });
});
