import { describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import HeroChatPage from "../HeroChat";
import { reload } from "@/lib/cache";
import { heroesKey } from "@/lib/catalog";
import { useCountry } from "@/lib/country";

/**
 * W3 / CLS: zaldan kelganda ajdod ro'yxat keshida bor — sahifa «Yuklanmoqda…»
 * siz darrov chiziladi, salom birinchi kadrda turadi. To'liq ma'lumot
 * (`/api/heroes/<slug>`) hali kelmagan bo'lsa ham.
 */
const LIST_HERO = {
  id: 7,
  slug: "spitamen",
  nameUz: "Spitamen",
  titleUz: "Sug'd sardori",
  birthYear: -370,
  deathYear: -328,
  eraId: null,
  bioUz: "Bio",
  greetingUz: "Salom, men Spitamenman!",
  portraitEmoji: "🛡️",
  portraitUrl: null,
  portraitKind: null,
  accent: "qon",
};

vi.mock("@/lib/api", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...real,
    getClientId: () => "bola-1",
    tellMascot: vi.fn(),
    api: vi.fn((path: string) => {
      // To'liq ajdod hech qachon kelmaydi — sahifa faqat keshdan chizilishi kerak
      if (path.startsWith("/api/heroes/")) return new Promise(() => {});
      if (path.startsWith("/api/voice/status")) return Promise.resolve({ tts: false, stt: false, heroes: [] });
      return Promise.resolve([]);
    }),
  };
});
vi.mock("@/lib/backdrop", () => ({ useBackdropEraId: () => undefined }));
vi.mock("@/lib/lastActivity", () => ({ rememberLast: vi.fn() }));

const params = Object.assign(Promise.resolve({ slug: "spitamen" }), {
  status: "fulfilled",
  value: { slug: "spitamen" },
}) as Promise<{ slug: string }>;

describe("Ajdod suhbati keshdan", () => {
  it("ro'yxat keshida bo'lsa — salom birinchi chizishdayoq, «Yuklanmoqda» yo'q", async () => {
    sessionStorage.clear();
    // jsdom da scrollIntoView yo'q
    Element.prototype.scrollIntoView = vi.fn();
    const { result } = renderHook(() => useCountry());
    await act(() => reload(heroesKey(result.current.country), async () => [LIST_HERO]));
    render(<HeroChatPage params={params} />);
    expect(screen.queryByText("Yuklanmoqda…")).toBeNull();
    expect(screen.getAllByText("Salom, men Spitamenman!").length).toBeGreaterThan(0);
  });
});
