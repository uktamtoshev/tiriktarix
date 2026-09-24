import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MyClass } from "@/lib/api";
import SinfimPage from "../page";

/**
 * Sahifa tokenga va /api/classroom/* ga bog'liq — ikkalasi mock qilinadi.
 * Mock faqat testda: ishlab chiqarish kodida soxta ma'lumot yo'q.
 */
const getToken = vi.fn<() => string | null>();
const authApi = vi.fn();

vi.mock("@/lib/api", () => ({
  getToken: () => getToken(),
  authApi: (...args: unknown[]) => authApi(...args),
}));

const klass: MyClass = { id: 1, code: "K7M3PX", nameUz: "7-A", schoolUz: "12-maktab" };

describe("«Mening sinfim» sahifasi", () => {
  beforeEach(() => {
    getToken.mockReset();
    authApi.mockReset();
  });

  it("mehmonga forma o'rniga kirish va ro'yxat havolalarini ko'rsatadi", async () => {
    getToken.mockReturnValue(null);

    render(<SinfimPage />);

    expect(await screen.findByText("Avval hisobingga kir")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
    expect(screen.getByRole("link", { name: "Ro'yxatdan o'tish" })).toHaveAttribute("href", "/royxat");
    expect(screen.queryByLabelText("Sinf kodi")).not.toBeInTheDocument();
    expect(authApi).not.toHaveBeenCalled();
  });

  it("kodni tozalab yuboradi va qo'shilgach sinfni ko'rsatadi", async () => {
    const user = userEvent.setup();
    getToken.mockReturnValue("t");
    authApi.mockImplementation(async (path: string) => (path === "/api/classroom/mine" ? null : klass));

    render(<SinfimPage />);

    const input = await screen.findByLabelText("Sinf kodi");
    await user.type(input, "k7m 3-px");
    expect(input).toHaveValue("K7M3PX");

    await user.click(screen.getByRole("button", { name: "Qo'shilish" }));

    expect(await screen.findByText("7-A")).toBeInTheDocument();
    expect(screen.getByText("12-maktab")).toBeInTheDocument();
    expect(authApi).toHaveBeenLastCalledWith("/api/classroom/join", {
      method: "POST",
      body: JSON.stringify({ code: "K7M3PX" }),
    });
  });

  it("noto'g'ri kodda server xabarini ko'rsatadi va formani saqlaydi", async () => {
    const user = userEvent.setup();
    getToken.mockReturnValue("t");
    authApi.mockImplementation(async (path: string) => {
      if (path === "/api/classroom/mine") return null;
      throw new Error("Bunday kodli sinf topilmadi. Kodni o'qituvchingdan qayta so'ra.");
    });

    render(<SinfimPage />);

    await user.type(await screen.findByLabelText("Sinf kodi"), "ZZZZZZ");
    await user.click(screen.getByRole("button", { name: "Qo'shilish" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Bunday kodli sinf topilmadi");
    expect(screen.getByLabelText("Sinf kodi")).toBeInTheDocument();
  });

  it("sinfdan chiqqach yana kod so'raydi", async () => {
    const user = userEvent.setup();
    getToken.mockReturnValue("t");
    authApi.mockImplementation(async (path: string) => (path === "/api/classroom/mine" ? klass : undefined));

    render(<SinfimPage />);

    expect(await screen.findByText("7-A")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sinfdan chiqish" }));

    expect(await screen.findByLabelText("Sinf kodi")).toBeInTheDocument();
    expect(screen.getByText("Sinfdan chiqding. Boshqa kod kiritsang bo'ladi.")).toBeInTheDocument();
    await waitFor(() => expect(authApi).toHaveBeenLastCalledWith("/api/classroom/leave", { method: "DELETE" }));
  });
});
