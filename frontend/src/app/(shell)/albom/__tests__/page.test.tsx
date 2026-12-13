import { act, render, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AlbomPage from "../page";
import type { Album } from "@/lib/album";
import { useLang } from "@/lib/lang";

/**
 * /albom (B48): davr bo'limlari ordinal tartibida, to'liq davr — zar hoshiya,
 * yangi kartalar bir marta nishonlanadi (keyingi kirishda — yo'q).
 */
const api = vi.fn();
const authApi = vi.fn();

vi.mock("@/lib/api", async (orig) => {
  const actual = await orig<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: (...args: unknown[]) => api(...args),
    authApi: (...args: unknown[]) => authApi(...args),
    getClientId: () => "c1",
    getToken: () => null,
    tellMascot: () => {},
  };
});

const liteMock = vi.hoisted(() => vi.fn<() => boolean>(() => false));
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));

const ERAS = [
  { id: 2, code: "temuriylar", nameUz: "Temuriylar", ordinal: 5, nameRu: null },
  { id: 1, code: "qadimgi", nameUz: "Qadimgi davr", ordinal: 1, nameRu: null },
];

function hero(id: number, slug: string, name: string, eraId: number | null, fameTier: string) {
  return {
    id, slug, nameUz: name, titleUz: "", birthYear: null, deathYear: null, eraId, bioUz: "",
    greetingUz: "", portraitEmoji: "👤", portraitUrl: null, portraitKind: null,
    portraitCaptionUz: null, portraitSource: null, accent: null, fameTier, fameScore: 0,
  };
}

const HEROES = [
  hero(1, "amir-temur", "Amir Temur", 2, "S"),
  hero(2, "tomaris", "To'maris", 1, "A"),
  hero(3, "noma", "Noma'lum", null, "C"),
];

const ALBUM: Album = {
  country: "UZ",
  opened: 1,
  total: 3,
  cards: {
    "amir-temur": { slug: "amir-temur", opened: true, via: "TALK", correct: 0, hasQuestions: true },
    tomaris: { slug: "tomaris", opened: false, via: null, correct: 1, hasQuestions: true },
    noma: { slug: "noma", opened: false, via: null, correct: 0, hasQuestions: false },
  },
};

beforeEach(() => {
  window.localStorage.clear();
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang("uz"));
  liteMock.mockReturnValue(true);
  api.mockReset();
  authApi.mockReset();
  api.mockImplementation((path: string) =>
    Promise.resolve(path.startsWith("/api/eras") ? ERAS : HEROES),
  );
  authApi.mockResolvedValue(ALBUM);
});

describe("Ajdodlar albomi sahifasi", () => {
  it("bo'limlar ordinal bo'yicha, to'liq davr zar hoshiyada, «Boshqa» — oxirida", async () => {
    render(<AlbomPage />);
    expect(await screen.findByText("1/3")).toBeInTheDocument();
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent ?? "");
    const order = ["Qadimgi davr", "Temuriylar", "Boshqa ajdodlar"].map((name) =>
      headings.findIndex((h) => h.includes(name)),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);

    const temur = screen.getByRole("region", { name: /Temuriylar/ });
    expect(temur).toHaveClass("tt-album-gold");
    expect(screen.getByText("👑 Davr to'liq yig'ildi!")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Boshqa ajdodlar" })).not.toHaveClass("tt-album-gold");
    // Mehmon — ro'yxatdan o'tish taklifi
    expect(screen.getByRole("link", { name: "Ro'yxatdan o'tish" })).toHaveAttribute("href", "/royxat");
  });

  it("birinchi tashrifda bayram (engil rejimda — «Yangi!»), qayta kirishda — yo'q", async () => {
    const first = render(<AlbomPage />);
    expect(await screen.findByText(/Yangi kartalar: 1!/)).toBeInTheDocument();
    expect(screen.getByText("Yangi!")).toBeInTheDocument();
    expect(document.querySelector(".tt-flip")).toBeNull();
    expect(JSON.parse(localStorage.getItem("tirik-albom-seen:c1") ?? "[]")).toEqual(["amir-temur"]);
    first.unmount();

    render(<AlbomPage />);
    expect(await screen.findByText("1/3")).toBeInTheDocument();
    expect(screen.queryByText(/Yangi kartalar/)).toBeNull();
    expect(screen.queryByText("Yangi!")).toBeNull();
  });
});

describe("Ajdodlar albomi — qurilma hisobga bog'langan, bola chiqib ketgan", () => {
  it("403: «Nimadir buzildi (403)» emas — kirish taklifi /kirish va /royxat havolalari bilan", async () => {
    const { ApiError } = await import("@/lib/api");
    authApi.mockRejectedValue(new ApiError("http", 403, "Bu profil sizniki emas"));
    render(<AlbomPage />);
    expect(await screen.findByText("Albomni ko'rish uchun hisobingga kir")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
    expect(screen.getByRole("link", { name: "Ro'yxatdan o'tish" })).toHaveAttribute("href", "/royxat");
    expect(screen.queryByText(/Nimadir buzildi/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Qayta urinish" })).toBeNull();
  });

  it("boshqa xato (500) — odatdagidek «Qayta urinish»", async () => {
    const { ApiError } = await import("@/lib/api");
    authApi.mockRejectedValue(new ApiError("http", 500));
    render(<AlbomPage />);
    expect(await screen.findByRole("button", { name: "Qayta urinish" })).toBeInTheDocument();
    expect(screen.queryByText("Albomni ko'rish uchun hisobingga kir")).toBeNull();
  });
});
