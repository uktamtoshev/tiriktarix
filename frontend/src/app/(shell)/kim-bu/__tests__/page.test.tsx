import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import KimBuPage from "../page";

/**
 * /kim-bu: qurilmaning clientId si hisobga bog'langan, bola esa chiqib ketgan — server 403
 * beradi. Sahifa «Nimadir buzildi (403)» va befoyda «Qayta urinish» o'rniga kirish taklif qiladi.
 */
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, getClientId: () => "bola-1" };
});

const fetchMock = vi.fn();

function reply(status: number, body: unknown = {}) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  localStorage.clear();
  vi.stubGlobal("fetch", fetchMock);
});

describe("«Kim bu?» sahifasi", () => {
  it("403 — kirish taklifi, xato kodi va «Qayta urinish» yo'q", async () => {
    fetchMock.mockReturnValue(reply(403, { message: "Bu profil sizniki emas" }));
    render(<KimBuPage />);

    expect(await screen.findByText("«Kim bu?» jumbog'ini o'ynash uchun hisobingga kir")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
    expect(screen.queryByText(/Nimadir buzildi/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Qayta urinish" })).toBeNull();
  });

  it("500 — odatdagi xato paneli «Qayta urinish» bilan", async () => {
    fetchMock.mockReturnValue(reply(500));
    render(<KimBuPage />);

    expect(await screen.findByRole("button", { name: "Qayta urinish" })).toBeInTheDocument();
  });
});
