import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ClassPreview, MyClass } from "@/lib/api";
import { peekInviteCode } from "@/lib/classInvite";
import SinfimPage from "../page";

/**
 * Sahifa tokenga va /api/classroom/* ga bog'liq — ikkalasi mock qilinadi.
 * Mock faqat testda: ishlab chiqarish kodida soxta ma'lumot yo'q.
 */
const getToken = vi.fn<() => string | null>();
const authApi = vi.fn();

// «Juft seriya» (B89) — o'z testlari bor; bu yerdagi @/lib/api moki yangi yo'lni bilmaydi
vi.mock("@/components/PairStreak", () => ({ default: () => null, PairStreakLine: () => null }));

vi.mock("@/lib/api", () => ({
  getToken: () => getToken(),
  authApi: (...args: unknown[]) => authApi(...args),
  // «Ustoz topshirig'i» kartasi (B27) — bu testlarda topshiriq yo'q
  fetchMyAssignments: () => Promise.resolve([]),
  // «Sinf reytingi» (B25) — bu testlarda reyting yo'q, bo'lim chizilmaydi
  fetchClassLeaderboard: () => Promise.resolve(null),
}));

const klass: MyClass = { id: 1, code: "K7M3PX", nameUz: "7-A", schoolUz: "12-maktab" };
const preview: ClassPreview = { code: "K7M3PX", nameUz: "7-A", schoolUz: "12-maktab", pupils: 12 };
const NOT_FOUND = "Bunday kodli sinf topilmadi. Kodni o'qituvchingdan qayta so'ra.";
/** authApi xatosi HTTP kodi bilan keladi (lib/api.ts): 404 — kod yo'q, kodsiz xato — tarmoq. */
const notFound = () => Object.assign(new Error(NOT_FOUND), { status: 404 });

describe("«Mening sinfim» sahifasi", () => {
  beforeEach(() => {
    getToken.mockReset();
    authApi.mockReset();
    sessionStorage.clear();
    window.history.replaceState(null, "", "/sinfim");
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
    authApi.mockImplementation(async (path: string) => {
      if (path === "/api/classroom/mine") return null;
      if (path.startsWith("/api/classroom/preview/")) return preview;
      return klass;
    });

    render(<SinfimPage />);

    const input = await screen.findByLabelText("Sinf kodi");
    await user.type(input, "k7m 3-px");
    expect(input).toHaveValue("K7M3PX");

    await user.click(await screen.findByRole("button", { name: "Ha, qo'shilish" }));

    expect(await screen.findByText("7-A")).toBeInTheDocument();
    expect(screen.getByText("12-maktab")).toBeInTheDocument();
    expect(authApi).toHaveBeenCalledWith("/api/classroom/join", {
      method: "POST",
      body: JSON.stringify({ code: "K7M3PX" }),
    });
  });

  it("noto'g'ri kodda server xabarini ko'rsatadi va formani saqlaydi", async () => {
    const user = userEvent.setup();
    getToken.mockReturnValue("t");
    authApi.mockImplementation(async (path: string) => {
      if (path === "/api/classroom/mine") return null;
      throw notFound();
    });

    render(<SinfimPage />);

    await user.type(await screen.findByLabelText("Sinf kodi"), "ZZZZZZ");

    expect(await screen.findByRole("alert")).toHaveTextContent("Bunday kodli sinf topilmadi");
    expect(screen.getByLabelText("Sinf kodi")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Qo'shilish" })).toBeDisabled();
  });

  it("tarmoq xatosida preview yiqilsa ham qo'shilish mumkin, «qayta tekshirish» so'rovni takrorlaydi", async () => {
    const user = userEvent.setup();
    getToken.mockReturnValue("t");
    let previewCalls = 0;
    authApi.mockImplementation(async (path: string) => {
      if (path === "/api/classroom/mine") return null;
      if (path.startsWith("/api/classroom/preview/")) {
        previewCalls += 1;
        if (previewCalls === 1) throw new Error("Failed to fetch");
        return preview;
      }
      return klass;
    });

    render(<SinfimPage />);

    await user.type(await screen.findByLabelText("Sinf kodi"), "K7M3PX");
    expect(await screen.findByText(/Kodni tekshirib bo'lmadi/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Qo'shilish" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Qayta tekshirish" }));
    expect(await screen.findByText("Sen «7-A» sinfiga qo'shilmoqchisan")).toBeInTheDocument();
    expect(previewCalls).toBe(2);
  });

  it("tarmoq xatosida «Qo'shilish» serverga to'g'ridan-to'g'ri yuboradi", async () => {
    const user = userEvent.setup();
    getToken.mockReturnValue("t");
    authApi.mockImplementation(async (path: string) => {
      if (path === "/api/classroom/mine") return null;
      if (path.startsWith("/api/classroom/preview/")) throw new Error("API xatosi: 503");
      return klass;
    });

    render(<SinfimPage />);

    await user.type(await screen.findByLabelText("Sinf kodi"), "K7M3PX");
    await user.click(await screen.findByRole("button", { name: "Qo'shilish" }));

    expect(await screen.findByText("12-maktab")).toBeInTheDocument();
    expect(authApi).toHaveBeenCalledWith("/api/classroom/join", {
      method: "POST",
      body: JSON.stringify({ code: "K7M3PX" }),
    });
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

  it("?kod= bilan kirgan o'quvchi: maydon to'ladi, sinf nomi va maktab ko'rinadi, tugma faol", async () => {
    getToken.mockReturnValue("t");
    window.history.replaceState(null, "", "/sinfim?kod=k7m3px");
    authApi.mockImplementation(async (path: string) => (path === "/api/classroom/mine" ? null : preview));

    render(<SinfimPage />);

    expect(await screen.findByLabelText("Sinf kodi")).toHaveValue("K7M3PX");
    expect(await screen.findByText("Sen «7-A» sinfiga qo'shilmoqchisan")).toBeInTheDocument();
    expect(screen.getByText("Maktab: 12-maktab")).toBeInTheDocument();
    expect(screen.getByText("O'quvchilar: 12")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ha, qo'shilish" })).toBeEnabled();
    expect(authApi).toHaveBeenCalledWith("/api/classroom/preview/K7M3PX");
  });

  it("?kod= noto'g'ri bo'lsa: server xabari ko'rinadi, tugma o'chiq", async () => {
    getToken.mockReturnValue("t");
    window.history.replaceState(null, "", "/sinfim?kod=ZZZZZZ");
    authApi.mockImplementation(async (path: string) => {
      if (path === "/api/classroom/mine") return null;
      throw notFound();
    });

    render(<SinfimPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Bunday kodli sinf topilmadi");
    expect(screen.getByLabelText("Sinf kodi")).toHaveValue("ZZZZZZ");
    expect(screen.getByRole("button", { name: "Qo'shilish" })).toBeDisabled();
  });

  it("mehmon ?kod= bilan: kod eslab qolinadi va yo'l-yo'riq ko'rsatiladi", async () => {
    getToken.mockReturnValue(null);
    window.history.replaceState(null, "", "/sinfim?kod=k7m3px");

    render(<SinfimPage />);

    expect(await screen.findByText("Sinf kodi: K7M3PX — kirgandan so'ng qo'shilasan")).toBeInTheDocument();
    await waitFor(() => expect(peekInviteCode()).toBe("K7M3PX"));
  });

  it("boshqa sinfdagi o'quvchiga boshqa kod haqida eslatma", async () => {
    getToken.mockReturnValue("t");
    window.history.replaceState(null, "", "/sinfim?kod=ABCDEF");
    authApi.mockImplementation(async (path: string) => (path === "/api/classroom/mine" ? klass : undefined));

    render(<SinfimPage />);

    expect(await screen.findByText("Bu boshqa sinf kodi — avval hozirgi sinfdan chiq.")).toBeInTheDocument();
  });
});
