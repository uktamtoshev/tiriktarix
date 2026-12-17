import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import HeroChatPage from "../HeroChat";
import { Lang, useLang } from "@/lib/lang";

/**
 * Ajdod suhbati telefonda: ixcham ajdod qatori, kiritish maydoni (aria-label,
 * enterKeyHint, hisoblagich) va maskotni ko'taruvchi `data-chat` belgisi.
 */
const HERO = {
  id: 1,
  slug: "amir-temur",
  nameUz: "Amir Temur",
  nameRu: "Амир Темур",
  titleUz: "Sohibqiron",
  birthYear: 1336,
  deathYear: 1405,
  eraId: null,
  bioUz: "Bio",
  greetingUz: "Assalomu alaykum!",
  portraitEmoji: "👑",
  portraitUrl: null,
  portraitFullUrl: null,
  portraitKind: null,
  portraitCaptionUz: null,
  portraitSource: null,
  accent: "zar",
  summaryUz: JSON.stringify({ rows: [{ label: "Kim", value: "Qisqacha ma'lumot matni" }] }),
};

vi.mock("@/lib/api", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...real,
    getClientId: () => "bola-1",
    tellMascot: vi.fn(),
    api: vi.fn(async (path: string) => {
      if (path.startsWith("/api/heroes/")) return HERO;
      if (path.startsWith("/api/library/factcards")) {
        return [
          { id: 1, topicUz: "Tug'ilishi", topicRu: null, source: "Manba" },
          { id: 2, topicUz: "Saltanat", topicRu: null, source: "Manba" },
        ];
      }
      if (path.startsWith("/api/voice/status")) return { tts: false, stt: false, heroes: [] };
      return [];
    }),
  };
});
vi.mock("@/lib/backdrop", () => ({ useBackdropEraId: () => undefined }));
vi.mock("@/lib/lastActivity", () => ({ rememberLast: vi.fn() }));

/* `use(params)` allaqachon bajarilgan va'dani darrov o'qiydi — Suspense kerak emas */
const params = Object.assign(Promise.resolve({ slug: "amir-temur" }), {
  status: "fulfilled",
  value: { slug: "amir-temur" },
}) as Promise<{ slug: string }>;

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

async function renderPage() {
  const view = render(<HeroChatPage params={params} />);
  await screen.findByLabelText("Ajdodga savol");
  return view;
}

describe("Ajdod suhbati (telefon)", () => {
  beforeEach(() => {
    // jsdom da scrollIntoView yo'q
    Element.prototype.scrollIntoView = vi.fn();
    localStorage.clear();
    sessionStorage.clear();
    switchLang("uz");
  });

  it("kiritish maydoni aria-label va enterKeyHint=send ga ega", async () => {
    await renderPage();
    const input = screen.getByLabelText("Ajdodga savol");
    expect(input).toHaveAttribute("enterkeyhint", "send");
    expect(input).toHaveAttribute("maxlength", "500");
    expect(input).toHaveAttribute("autocomplete", "off");
  });

  it("yuborish tugmasi aria-label «Yuborish» ga ega", async () => {
    await renderPage();
    expect(screen.getByRole("button", { name: "Yuborish" })).toBeInTheDocument();
  });

  it("«Batafsil ▾» aria-expanded ni almashtiradi va kartani ochadi", async () => {
    await renderPage();
    const toggle = screen.getByRole("button", { name: /Batafsil/ });
    const cardBox = document.getElementById("ajdod-karta")!;
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(cardBox.className).toContain("hidden");
    expect(cardBox).toHaveTextContent("Qisqacha ma'lumot matni");

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent("Yig'ish ▴");
    expect(cardBox.className).not.toMatch(/(^|\s)hidden(\s|$)/);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("ruscha tilda yangi matnlar ruscha", async () => {
    switchLang("ru");
    render(<HeroChatPage params={params} />);
    expect(await screen.findByLabelText("Вопрос предку")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Подробнее/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Отправить" })).toBeInTheDocument();
  });

  it("hisoblagich 400 belgidan keyin chiqadi: 401 → «401/500»", async () => {
    await renderPage();
    const input = screen.getByLabelText("Ajdodga savol");
    fireEvent.change(input, { target: { value: "a".repeat(399) } });
    expect(screen.queryByText(/\/500$/)).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: "a".repeat(401) } });
    expect(screen.getByText("401/500")).toBeInTheDocument();
  });

  it("html ga data-chat qo'yiladi va sahifa yopilganda olinadi", async () => {
    const { unmount } = await renderPage();
    expect(document.documentElement).toHaveAttribute("data-chat");
    unmount();
    expect(document.documentElement).not.toHaveAttribute("data-chat");
  });

  it("telefonda (matchMedia mos kelmaydi) maydon o'zi fokus olmaydi", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    await renderPage();
    expect(screen.getByLabelText("Ajdodga savol")).not.toHaveFocus();
  });

  it("kompyuterda (≥1024px) maydon ochilganda fokus oladi", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    await renderPage();
    await waitFor(() => expect(screen.getByLabelText("Ajdodga savol")).toHaveFocus());
  });
});
