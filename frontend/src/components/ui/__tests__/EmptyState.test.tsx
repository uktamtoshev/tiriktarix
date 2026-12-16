import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

/**
 * EmptyState (W6.3): katalog bo'sh bo'lsa — «bo'sh zal» sarlavhasi tanlangan yozuvda;
 * qidiruv natijasiz bo'lsa — o'z matni, «bo'sh zal» deyilmaydi.
 * `vi.resetModules()` — til modul darajasidagi keshda turadi (lib/lang.tsx).
 */
async function load(lang: string) {
  window.localStorage.clear();
  window.localStorage.setItem("tirik-til", lang);
  vi.resetModules();
  return (await import("../EmptyState")).default;
}

describe("EmptyState", () => {
  it("standart sarlavha va izoh", async () => {
    const EmptyState = await load("uz");
    render(<EmptyState hint="Hozircha kitob yo'q." />);
    expect(screen.getByText("Bu xonada hali hech kim yo'q")).toBeInTheDocument();
    expect(screen.getByText("Hozircha kitob yo'q.")).toBeInTheDocument();
  });

  it("kirill yozuvida sarlavha kirillda", async () => {
    const EmptyState = await load("uz-cyrl");
    render(<EmptyState />);
    expect(screen.getByText("Бу хонада ҳали ҳеч ким йўқ")).toBeInTheDocument();
  });

  it("qidiruv — o'z matni, «bo'sh zal» yo'q", async () => {
    const EmptyState = await load("ru");
    const { container } = render(<EmptyState kind="search" title="«xyz» bo'yicha hech narsa topilmadi" />);
    expect(screen.getByText("«xyz» bo'yicha hech narsa topilmadi")).toBeInTheDocument();
    expect(screen.queryByText("В этом зале пока никого нет")).not.toBeInTheDocument();
    expect(container.querySelector('[data-empty-state="search"]')).not.toBeNull();
  });
});
