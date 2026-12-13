import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import KimBuTeaser from "../KimBuTeaser";
import { saveKimbuCache, tashkentToday } from "@/lib/kimbu";

/** «Kim bu?» tizeri (B47): keshdan darhol natija, xatoda — bo'sh, o'yin davomida — /kim-bu havolasi. */
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, getClientId: () => "bola-1" };
});

const fetchMock = vi.fn();

function json(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

const PLAYING = {
  date: tashkentToday(),
  maxAttempts: 4,
  options: [],
  hints: {
    open: 1,
    eraCode: "temuriylar",
    eraNameUz: "Temuriylar davri",
    eraNameRu: null,
    century: null,
    titleUz: null,
    titleRu: null,
    portraitUrl: null,
  },
  wrong: [],
  status: "PLAYING",
  attemptsUsed: 0,
  answerSlug: null,
  stats: null,
  xpEarned: null,
  totalXp: null,
  newlyUnlocked: [],
};

beforeEach(() => {
  fetchMock.mockReset();
  localStorage.clear();
  vi.stubGlobal("fetch", fetchMock);
});

describe("KimBuTeaser", () => {
  it("bugungi kesh — tarmoq javobidan oldin «✓ Bugun: 3/4 urinish»", async () => {
    saveKimbuCache("bola-1", tashkentToday(), { status: "SOLVED", attemptsUsed: 3, answerSlug: "x" });
    fetchMock.mockReturnValue(new Promise(() => {})); // tarmoq javob bermaydi
    render(<KimBuTeaser />);

    expect(screen.getByText("✓ Bugun: 3/4 urinish")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Natija va ulashish" })).toHaveAttribute("href", "/kim-bu");
  });

  it("keshsiz va tarmoq xatosi — hech narsa chizilmaydi", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const { container } = render(<KimBuTeaser />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });

  it("404 — hech narsa chizilmaydi", async () => {
    fetchMock.mockResolvedValue(json({ message: "Bugun jumboq yo'q" }, 404));
    const { container } = render(<KimBuTeaser />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
  });

  it("PLAYING — /kim-bu havolasi; xatodan keyin «Davom ettir · urinish 2/4»", async () => {
    fetchMock.mockResolvedValue(json(PLAYING));
    const { unmount } = render(<KimBuTeaser />);

    expect(await screen.findByRole("link", { name: "Topishga urinish" })).toHaveAttribute("href", "/kim-bu");
    expect(screen.getByText("Bugungi ajdodni 4 urinishda top")).toBeInTheDocument();
    unmount();

    fetchMock.mockResolvedValue(json({ ...PLAYING, wrong: ["a"], attemptsUsed: 1 }));
    render(<KimBuTeaser />);
    expect(await screen.findByRole("link", { name: "Davom ettir · urinish 2/4" })).toHaveAttribute("href", "/kim-bu");
  });
  it("asSection: bo'lim (#kim-bu) faqat tizer bilan; 404 da bo'sh polosa qolmaydi", async () => {
    fetchMock.mockResolvedValue(json({ message: "Bugun jumboq yo'q" }, 404));
    const { container, unmount } = render(<KimBuTeaser asSection />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(container).toBeEmptyDOMElement();
    unmount();

    fetchMock.mockResolvedValue(json(PLAYING));
    const shown = render(<KimBuTeaser asSection />);
    await screen.findByTestId("kimbu-teaser");
    expect(shown.container.querySelector("section#kim-bu")).not.toBeNull();
  });
});
