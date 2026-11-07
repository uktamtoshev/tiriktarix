import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import ChopPage from "../page";
import type { PrintPack } from "@/lib/teacher";

/** B63: chop sahifasi — test (2 variant + kalit), kartochkalar (8 ta bir varaqda), panel chop etilmaydi. */
const fetchMock = vi.fn();
const replaceMock = vi.fn();
let search = "type=test&seed=7";

vi.mock("next/navigation", () => ({
  useParams: () => ({ scope: "era%3Atemuriylar" }),
  usePathname: () => "/oqituvchi/chop/era%3Atemuriylar",
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock("@/lib/teacher", async () => {
  const actual = await vi.importActual<typeof import("@/lib/teacher")>("@/lib/teacher");
  return { ...actual, fetchPrintPack: (...a: unknown[]) => fetchMock(...a) };
});

const PACK: PrintPack = {
  scope: "era:temuriylar",
  titleUz: "Temuriylar davri",
  titleRu: "Эпоха Темуридов",
  summaryUz: "Qisqa xulosa.",
  summaryRu: null,
  heroes: [{ slug: "a", nameUz: "Ism", nameRu: null, titleUz: "Unvon", titleRu: null, birthYear: 1336, deathYear: 1405 }],
  questions: Array.from({ length: 6 }, (_, i) => ({
    id: i + 1, questionUz: `Savol ${i + 1}`, questionRu: null, options: ["a", "b", "c", "d"], optionsRu: null,
    correctIndex: i % 4, explanationUz: `Izoh ${i + 1}`, explanationRu: null,
  })),
  cards: Array.from({ length: 10 }, (_, i) => ({
    id: i + 1, questionUz: `Karta ${i + 1}?`, questionRu: null, factUz: `Fakt ${i + 1}.`, factRu: null, source: "Manba",
  })),
  discussionUz: ["Muhokama: bir", "Muhokama: ikki", "Muhokama: uch"],
  discussionRu: [],
};

describe("Chop sahifasi", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    replaceMock.mockReset();
    fetchMock.mockResolvedValue(PACK);
    search = "type=test&seed=7";
  });
  afterEach(cleanup);

  it("test: Variant 1, Variant 2 va kalit varag'i; panel print:hidden", async () => {
    const { container } = render(<ChopPage />);
    await waitFor(() => expect(container.querySelectorAll(".tt-print .sheet")).toHaveLength(3));
    expect(fetchMock).toHaveBeenCalledWith("era:temuriylar", 10, 7);
    expect(screen.getAllByText(/Variant 1/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Variant 2/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Javoblar kaliti/).length).toBeGreaterThan(0);
    expect(container.querySelector(".print\\:hidden")).not.toBeNull();
  });

  it("kartochkalar: birinchi varaqda 8 ta, ikkinchisida 2 ta", async () => {
    search = "type=cards&seed=7";
    const { container } = render(<ChopPage />);
    await waitFor(() => expect(container.querySelectorAll(".tt-print .sheet")).toHaveLength(2));
    const sheets = container.querySelectorAll(".tt-print .sheet");
    expect(sheets[0].querySelectorAll(".border-dashed").length).toBeGreaterThanOrEqual(8);
    expect(sheets[0].querySelectorAll(".grid > div")).toHaveLength(8);
    expect(sheets[1].querySelectorAll(".grid > div")).toHaveLength(2);
  });

  it("paket: ikki varaq, uyga vazifa qatori", async () => {
    search = "type=packet&seed=7";
    const { container } = render(<ChopPage />);
    await waitFor(() => expect(container.querySelectorAll(".tt-print .sheet")).toHaveLength(2));
    expect(screen.getByText(/sinf kodi: _+/)).toBeTruthy();
    expect(screen.getByText("Qisqa xulosa.")).toBeTruthy();
  });

  it("seed yo'q — tasodifiy seed URL ga yoziladi", async () => {
    search = "type=test";
    render(<ChopPage />);
    await waitFor(() => expect(replaceMock).toHaveBeenCalled());
    expect(String(replaceMock.mock.calls[0][0])).toMatch(/seed=\d+/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("xato — Notice", async () => {
    fetchMock.mockRejectedValue(new Error("Xato: 403"));
    render(<ChopPage />);
    await waitFor(() => expect(screen.getByText("Xato: 403")).toBeTruthy());
  });
});
