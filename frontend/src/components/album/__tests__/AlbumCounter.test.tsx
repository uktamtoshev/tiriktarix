import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import AlbumCounter from "../AlbumCounter";
import type { Album, AlbumCard } from "@/lib/album";
import { Lang, useLang } from "@/lib/lang";

/** Profildagi albom plitkasi (B48): «12/121», «+n yangi karta», xatoda — hech narsa. */
const authApiMock = vi.hoisted(() => vi.fn<(path: string) => Promise<unknown>>());
vi.mock("@/lib/api", () => ({
  authApi: (path: string) => authApiMock(path),
  getClientId: () => "c1",
}));

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

function album(opened: number, total: number): Album {
  const cards: Record<string, AlbumCard> = {};
  for (let i = 0; i < total; i++) {
    const slug = `h${i}`;
    cards[slug] = { slug, opened: i < opened, via: i < opened ? "TALK" : null, correct: 0, hasQuestions: true };
  }
  return { country: "UZ", opened, total, cards };
}

describe("AlbumCounter", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    authApiMock.mockReset();
  });

  it("«12/121» va /albom havolasi; birinchi tashrifgacha «yangi» yo'q", async () => {
    authApiMock.mockResolvedValue(album(12, 121));
    render(<AlbumCounter />);
    expect(await screen.findByText("12/121")).toBeInTheDocument();
    expect(authApiMock).toHaveBeenCalledWith("/api/profile/c1/album");
    expect(screen.getByRole("link", { name: "Albomni ochish" })).toHaveAttribute("href", "/albom");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "12");
    expect(screen.queryByText(/yangi karta/)).toBeNull();
  });

  it("ko'rilganlarda ikkita ochiq karta yo'q — «+2 yangi karta»", async () => {
    authApiMock.mockResolvedValue(album(12, 121));
    const seen = Array.from({ length: 10 }, (_, i) => `h${i}`);
    localStorage.setItem("tirik-albom-seen:c1", JSON.stringify(seen));
    render(<AlbumCounter />);
    expect(await screen.findByText("+2 yangi karta")).toBeInTheDocument();
  });

  it("RU — ko'plik shakli", async () => {
    switchLang("ru");
    authApiMock.mockResolvedValue(album(3, 5));
    localStorage.setItem("tirik-albom-seen:c1", JSON.stringify(["h0"]));
    render(<AlbumCounter />);
    expect(await screen.findByText("+2 новые карточки")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Открыть альбом" })).toBeInTheDocument();
  });

  it("endpoint xatosi — plitka chizilmaydi", async () => {
    authApiMock.mockRejectedValue(new Error("offline"));
    const { container } = render(<AlbumCounter />);
    await waitFor(() => expect(authApiMock).toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
    });
    expect(container).toBeEmptyDOMElement();
  });
});
