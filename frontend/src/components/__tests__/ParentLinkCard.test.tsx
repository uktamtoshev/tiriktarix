import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ParentLinkCard from "../ParentLinkCard";
import { type Lang, useLang } from "@/lib/lang";
import { ApiError } from "@/lib/api";

/**
 * «Ota-onamga ko'rsat» (B50) profil kartasi: `@/lib/api` soxta — rol, token va
 * `authApi` javoblari testda boshqariladi; lib/parentLink ning haqiqiy tarmoq funksiyalari
 * shu soxta `authApi` orqali ishlaydi.
 */
const authApi = vi.fn();
let role: "USER" | "TEACHER" | "ADMIN" = "USER";
let token: string | null = "jwt";
let applicant = false;

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  authApi: (...a: unknown[]) => authApi(...a),
  getToken: () => token,
  getRole: () => role,
  isTeacherApplicant: () => applicant,
}));
vi.mock("@/lib/lite", () => ({ useLite: () => false }));

const TOKEN = "Ab3_-".repeat(8) + "xyz";
const NONE = { token: null, createdAt: null, viewCount: 0, lastViewedAt: null };
const LINK = { token: TOKEN, createdAt: "2026-12-10T05:00:00Z", viewCount: 3, lastViewedAt: "2026-12-12T08:00:00Z" };

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

/** authApi(path, init) — usul bo'yicha javob. */
function serve(get: unknown, post: unknown = LINK, del: unknown = NONE) {
  authApi.mockImplementation(async (_path: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const r = method === "GET" ? get : method === "POST" ? post : del;
    if (r instanceof Error) throw r;
    return r;
  });
}

describe("ParentLinkCard", () => {
  beforeEach(() => {
    authApi.mockReset();
    role = "USER";
    token = "jwt";
    applicant = false;
    switchLang("uz");
  });

  afterEach(() => {
    switchLang("uz");
  });

  it("o'qituvchi, mehmon va ariza bergan hisobda hech narsa chizilmaydi", async () => {
    serve(NONE);
    role = "TEACHER";
    const a = render(<ParentLinkCard />);
    await act(async () => {});
    expect(a.container).toBeEmptyDOMElement();
    a.unmount();

    role = "USER";
    token = null;
    const b = render(<ParentLinkCard />);
    await act(async () => {});
    expect(b.container).toBeEmptyDOMElement();
    b.unmount();

    token = "jwt";
    applicant = true;
    const c = render(<ParentLinkCard />);
    await act(async () => {});
    expect(c.container).toBeEmptyDOMElement();
    expect(authApi).not.toHaveBeenCalled();
  });

  it("havola yo'q → «Havola yaratish» POST yuboradi, keyin Telegram havolasi chiqadi", async () => {
    serve(NONE, LINK);
    render(<ParentLinkCard />);
    await userEvent.click(await screen.findByRole("button", { name: "Havola yaratish" }));
    expect(authApi).toHaveBeenCalledWith("/api/me/parent-link", { method: "POST", body: JSON.stringify({ rotate: false }) });
    const tg = await screen.findByRole("link", { name: "Telegramda yuborish" });
    const href = tg.getAttribute("href") ?? "";
    expect(href.startsWith("https://t.me/share/url?url=")).toBe(true);
    expect(href).toContain(encodeURIComponent(`/ota-ona/${TOKEN}`));
    expect(screen.getByRole("textbox", { name: "Havola" })).toHaveValue(`${window.location.origin}/ota-ona/${TOKEN}`);
    expect(screen.getByRole("link", { name: "Kartani ko'rish" })).toHaveAttribute("href", `/ota-ona/${TOKEN}?preview=1`);
    expect(screen.getByText(/Ota-onang 3 marta ochdi · oxirgi:/)).toBeInTheDocument();
  });

  it("«Nusxa olish» buferga yozadi va «Nusxalandi ✓» ko'rsatadi", async () => {
    serve(LINK);
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<ParentLinkCard />);
    await userEvent.click(await screen.findByRole("button", { name: "Nusxa olish" }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/ota-ona/${TOKEN}`);
    expect(await screen.findByText("Nusxalandi ✓")).toBeInTheDocument();
  });

  it("«Havolani o'chirish» → tasdiqlash (fokus «Yo'q» da) → DELETE", async () => {
    serve(LINK);
    render(<ParentLinkCard />);
    await userEvent.click(await screen.findByRole("button", { name: "Havolani o'chirish" }));
    expect(screen.getByText("O'chirilsa, ota-onang kartani ko'ra olmaydi.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yo'q" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Ha, o'chirish" }));
    expect(authApi).toHaveBeenCalledWith("/api/me/parent-link", { method: "DELETE" });
    expect(await screen.findByRole("button", { name: "Havola yaratish" })).toBeInTheDocument();
  });

  it("«Yangi havola» → tasdiqlash → POST rotate=true", async () => {
    serve(LINK, { ...LINK, token: "Z".repeat(43), viewCount: 0, lastViewedAt: null });
    render(<ParentLinkCard />);
    await userEvent.click(await screen.findByRole("button", { name: "Yangi havola" }));
    await userEvent.click(screen.getByRole("button", { name: "Ha" }));
    expect(authApi).toHaveBeenCalledWith("/api/me/parent-link", { method: "POST", body: JSON.stringify({ rotate: true }) });
    expect(await screen.findByText("Hali ochilmagan")).toBeInTheDocument();
  });

  it("429 — server matni role=alert da", async () => {
    serve(NONE, new Error("Bugun juda ko'p yangi havola — ertaga urinib ko'r"));
    render(<ParentLinkCard />);
    await userEvent.click(await screen.findByRole("button", { name: "Havola yaratish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Bugun juda ko'p yangi havola");
  });

  it("ruscha: 429 — o'zbekcha server matni emas, ruscha xato", async () => {
    switchLang("ru");
    serve(NONE, new ApiError("http", 429, "Bugun juda ko'p yangi havola — ertaga urinib ko'r"));
    render(<ParentLinkCard />);
    await userEvent.click(await screen.findByRole("button", { name: "Создать ссылку" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Сегодня создано слишком много новых ссылок");
    expect(alert).not.toHaveTextContent("havola");
  });

  it("GET xatosi — karta chizilmaydi", async () => {
    serve(new Error("offline"));
    const { container } = render(<ParentLinkCard />);
    await waitFor(() => expect(authApi).toHaveBeenCalled());
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it("ruscha: ko'rishlar soni ko'plikda; tugmalar ≥44 px", async () => {
    switchLang("ru");
    serve({ ...LINK, viewCount: 2 });
    const { container } = render(<ParentLinkCard />);
    expect(await screen.findByText(/Родители открыли 2 раза · последний:/)).toBeInTheDocument();
    container.querySelectorAll("a, button").forEach((el) => expect(el.className).toContain("min-h-[44px]"));
  });
});
