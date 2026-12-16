import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import XaritalarPage from "../page";
import { setLiteSetting } from "@/lib/lite";

/**
 * B87. Xaritalar sahifasi: davrlar shkalasi, «Avto», «Shu davrda» plashkasi,
 * ?davr= va engil rejim. Mock faqat testda.
 */
const api = vi.fn();

vi.mock("@/lib/api", async (orig) => {
  const actual = await orig<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: (...args: unknown[]) => api(...args),
    fetchProgressSummary: () => Promise.resolve(null),
  };
});

const ERAS = [
  { code: "qadimgi", nameUz: "Qadimgi davr", yearFrom: -3000, yearTo: -330 },
  { code: "antik", nameUz: "Antik davr", yearFrom: -329, yearTo: 650 },
  { code: "arab", nameUz: "Arablar davri", yearFrom: 651, yearTo: 999 },
].map((e, i) => ({
  id: i + 1,
  ordinal: i + 1,
  descriptionUz: "",
  biographyUz: null,
  biographySources: null,
  biographyVerified: false,
  nameRu: null,
  descriptionRu: null,
  ...e,
}));

function layersOf(code: string) {
  const base = ERAS.findIndex((e) => e.code === code) * 10;
  return [
    {
      id: base + 1,
      kind: "TERRITORY",
      nameUz: `${code} hududi`,
      geometry: "M100 100 L200 100 L200 200 Z",
      descriptionUz: null,
      source: "Manba",
      verified: false,
      nameRu: null,
      descriptionRu: null,
    },
    {
      id: 999,
      kind: "CITY",
      nameUz: "Samarqand",
      geometry: "500,400",
      descriptionUz: null,
      source: "Manba",
      verified: true,
      nameRu: null,
      descriptionRu: null,
    },
  ];
}

function eventsOf(code: string) {
  const era = ERAS.find((e) => e.code === code)!;
  return [0, 1, 2, 3, 4].map((k) => ({
    id: era.id * 100 + k,
    eraId: era.id,
    titleUz: `${code} voqeasi ${k}`,
    yearFrom: era.yearFrom + k * 10,
    yearTo: null,
    locationUz: null,
    descriptionUz: "",
    titleRu: null,
    descriptionRu: null,
    locationRu: null,
  }));
}

function defaultApi(path: string): Promise<unknown> {
  if (path.startsWith("/api/eras")) return Promise.resolve(ERAS);
  const maps = path.match(/^\/api\/maps\?eraCode=(.+)$/);
  if (maps) return Promise.resolve(layersOf(maps[1]));
  const events = path.match(/^\/api\/events\?eraCode=(.+)$/);
  if (events) return Promise.resolve(eventsOf(events[1]));
  return Promise.resolve([]);
}

const calls = (prefix: string) => api.mock.calls.filter((c) => String(c[0]) === prefix).length;
const caption = () => screen.getByTestId("era-caption");
const autoBtn = () => screen.getByRole("button", { name: /Davrlarni avtomatik|Avto rejimni/ });

beforeEach(() => {
  api.mockReset();
  api.mockImplementation(defaultApi);
  window.localStorage.clear();
  window.history.replaceState(null, "", "/xaritalar");
});

afterEach(() => {
  vi.useRealTimers();
  setLiteSetting("auto");
  window.history.replaceState(null, "", "/");
});

describe("Xaritalar — davrlar shkalasi (B87)", () => {
  it("chipslar o'rnida yugurdak; plashkada 3 voqea va «Barcha voqealar» havolasi", async () => {
    render(<XaritalarPage />);
    const slider = await screen.findByRole("slider", { name: "Davrlar shkalasi" });
    expect(slider).toHaveValue("0");
    // Eski davr-chipslari yo'q: aria-pressed faqat «Avto» tugmasida
    const pressed = screen.getAllByRole("button").filter((b) => b.hasAttribute("aria-pressed"));
    expect(pressed).toHaveLength(1);
    expect(pressed[0]).toBe(autoBtn());

    const list = await screen.findByTestId("era-events");
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(3);
    // Birinchi va oxirgi voqea kiradi
    expect(links[0]).toHaveTextContent("qadimgi voqeasi 0");
    expect(links[2]).toHaveTextContent("qadimgi voqeasi 4");
    expect(links[0]).toHaveAttribute("href", `/voqealar?davr=qadimgi&q=${encodeURIComponent("-3000")}`);
    expect(screen.getByRole("link", { name: "Barcha voqealar →" })).toHaveAttribute(
      "href",
      "/voqealar?davr=qadimgi",
    );
    expect(caption()).toHaveTextContent("Qadimgi davr");
  });

  it("yugurdak 1 ga surilsa antik qatlamlari va voqealari so'raladi", async () => {
    render(<XaritalarPage />);
    const slider = await screen.findByRole("slider");
    await screen.findByRole("button", { name: "qadimgi hududi" });
    fireEvent.change(slider, { target: { value: "1" } });
    await waitFor(() => expect(calls("/api/maps?eraCode=antik")).toBe(1));
    await waitFor(() => expect(calls("/api/events?eraCode=antik")).toBe(1));
    expect(caption()).toHaveTextContent("Antik davr");
    expect(await screen.findByRole("button", { name: "antik hududi" })).toBeInTheDocument();

    // Qaytilganda kesh ishlaydi — qayta so'rov yo'q
    fireEvent.change(slider, { target: { value: "0" } });
    await waitFor(() => expect(caption()).toHaveTextContent("Qadimgi davr"));
    expect(calls("/api/maps?eraCode=qadimgi")).toBe(1);
  });

  it("«Avto» har 3 soniyada davrni almashtiradi va oxirida «Boshidan» bo'ladi", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<XaritalarPage />);
    await screen.findByRole("button", { name: "qadimgi hududi" });
    fireEvent.click(autoBtn());
    expect(autoBtn()).toHaveAttribute("aria-pressed", "true");
    // Keyingi davr oldindan yuklanadi
    await waitFor(() => expect(calls("/api/maps?eraCode=antik")).toBe(1));

    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(caption()).toHaveTextContent("Antik davr");

    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(caption()).toHaveTextContent("Arablar davri");
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(autoBtn()).toHaveAttribute("aria-pressed", "false");
    expect(autoBtn()).toHaveTextContent("Boshidan");
    // Antik oldindan yuklangan edi — ikkinchi so'rov ketmagan
    expect(calls("/api/maps?eraCode=antik")).toBe(1);

    // Qayta bosish — birinchi davrdan
    fireEvent.click(autoBtn());
    expect(caption()).toHaveTextContent("Qadimgi davr");
    expect(autoBtn()).toHaveAttribute("aria-pressed", "true");
  });

  it("«Avto» paytida yugurdakni surish uni to'xtatadi", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<XaritalarPage />);
    await screen.findByRole("button", { name: "qadimgi hududi" });
    fireEvent.click(autoBtn());
    fireEvent.change(screen.getByRole("slider"), { target: { value: "2" } });
    expect(autoBtn()).toHaveAttribute("aria-pressed", "false");
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(caption()).toHaveTextContent("Arablar davri");
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(caption()).toHaveTextContent("Arablar davri");
  });

  it("varaqdan chiqilsa «Avto» pauzaga turadi", async () => {
    render(<XaritalarPage />);
    await screen.findByRole("button", { name: "qadimgi hududi" });
    fireEvent.click(autoBtn());
    expect(autoBtn()).toHaveAttribute("aria-pressed", "true");
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    hidden.mockRestore();
    expect(autoBtn()).toHaveAttribute("aria-pressed", "false");
  });

  it("?davr=arab — sahifa darhol arablar davrida ochiladi", async () => {
    window.history.replaceState(null, "", "/xaritalar?davr=arab");
    render(<XaritalarPage />);
    await screen.findByRole("slider");
    expect(caption()).toHaveTextContent("Arablar davri");
    expect(screen.getByRole("slider")).toHaveValue("2");
    await waitFor(() => expect(calls("/api/maps?eraCode=arab")).toBe(1));
    expect(calls("/api/maps?eraCode=qadimgi")).toBe(0);
  });

  it("noma'lum ?davr= — birinchi davr", async () => {
    window.history.replaceState(null, "", "/xaritalar?davr=yoq");
    render(<XaritalarPage />);
    await screen.findByRole("slider");
    expect(caption()).toHaveTextContent("Qadimgi davr");
  });

  it("to'liq rejimda davr almashganda eski qatlam so'nadi (.tt-map-out)", async () => {
    // Aniq «o'chiq»: «auto» da 4 yadroli CI mashinasi sust qurilma deb topilib, engil rejim yoqiladi
    setLiteSetting("off");
    const { container } = render(<XaritalarPage />);
    await screen.findByRole("button", { name: "qadimgi hududi" });
    expect(container.querySelector("svg .tt-rise")).not.toBeNull();
    fireEvent.change(screen.getByRole("slider"), { target: { value: "1" } });
    // Eski qatlam 800 ms yashaydi — yangi davr yuklanishini kutmasdan tekshiramiz
    // (sekin CI da yuklanish 800 ms dan oshib, qatlam allaqachon olib tashlanishi mumkin)
    await waitFor(() => expect(container.querySelector("svg .tt-map-out")).not.toBeNull());
    await screen.findByRole("button", { name: "antik hududi" });
  });

  it("engil rejimda xaritada animatsiya sinflari yo'q", async () => {
    setLiteSetting("on");
    const { container } = render(<XaritalarPage />);
    await screen.findByRole("button", { name: "qadimgi hududi" });
    fireEvent.change(screen.getByRole("slider"), { target: { value: "1" } });
    await screen.findByRole("button", { name: "antik hududi" });
    expect(container.querySelectorAll("svg .tt-rise, svg .tt-route, svg .tt-map-out").length).toBe(0);
    // Faqat ko'rsatilayotgan davr yuklangan — qo'shnisi emas
    expect(calls("/api/maps?eraCode=arab")).toBe(0);
  });

  describe("W5.3 karvon", () => {
    const withRoute = (path: string) => {
      const maps = path.match(/^\/api\/maps\?eraCode=(.+)$/);
      if (!maps) return defaultApi(path);
      return Promise.resolve([
        ...layersOf(maps[1]),
        {
          id: 77,
          kind: "ROUTE",
          nameUz: "Ipak yo'li",
          geometry: "M100 300 L600 320",
          descriptionUz: null,
          source: "Manba",
          verified: false,
          nameRu: null,
          descriptionRu: null,
        },
      ]);
    };
    const mockReduced = (reduced: boolean) => {
      window.matchMedia = vi.fn().mockImplementation((q: string) => ({
        matches: reduced && q.includes("reduce"),
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
      })) as unknown as typeof window.matchMedia;
    };

    it("to'liq rejimda yo'l bo'ylab karvon yuradi, bosishni olmaydi", async () => {
      setLiteSetting("off");
      mockReduced(false);
      api.mockImplementation(withRoute);
      const { container } = render(<XaritalarPage />);
      await screen.findByRole("button", { name: "qadimgi hududi" });
      const caravan = await waitFor(() => {
        const c = container.querySelector("[data-caravan='77']");
        expect(c).not.toBeNull();
        return c!;
      });
      expect(caravan.closest("g[pointer-events='none']")).not.toBeNull();
      expect(caravan.querySelector("mpath")?.getAttribute("href")).toBe("#tt-route-path-77");
      expect(container.querySelector("#tt-route-path-77")).not.toBeNull();
    });

    it("engil rejimda va «harakatni kamaytirish»da karvon yo'q", async () => {
      api.mockImplementation(withRoute);
      setLiteSetting("on");
      mockReduced(false);
      const a = render(<XaritalarPage />);
      await screen.findByRole("button", { name: "qadimgi hududi" });
      expect(a.container.querySelector("[data-caravan]")).toBeNull();
      a.unmount();

      setLiteSetting("off");
      mockReduced(true);
      const b = render(<XaritalarPage />);
      await screen.findByRole("button", { name: "qadimgi hududi" });
      expect(b.container.querySelector("[data-caravan]")).toBeNull();
    });
  });

  it("qatlamlar xatosida OfflineNotice, «Qayta urinish» qayta so'raydi", async () => {
    let fail = true;
    api.mockImplementation((path: string) =>
      path.startsWith("/api/maps") && fail ? Promise.reject(new TypeError("net")) : defaultApi(path),
    );
    render(<XaritalarPage />);
    const retry = await screen.findByRole("button", { name: "Qayta urinish" });
    const before = calls("/api/maps?eraCode=qadimgi");
    fail = false;
    fireEvent.click(retry);
    await waitFor(() => expect(calls("/api/maps?eraCode=qadimgi")).toBe(before + 1));
    expect(await screen.findByRole("button", { name: "qadimgi hududi" })).toBeInTheDocument();
  });

  it("voqealar bo'sh — matn chiqadi, «Barcha voqealar» yo'q", async () => {
    api.mockImplementation((path: string) =>
      path.startsWith("/api/events") ? Promise.resolve([]) : defaultApi(path),
    );
    render(<XaritalarPage />);
    expect(await screen.findByText("Bu davr voqealari hali qo'shilmagan.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Barcha voqealar →" })).not.toBeInTheDocument();
  });
});
